import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Plus, Check, ChevronRight } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, getDoc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Layout from "@/components/layout/Layout";
import { addressSchema, type AddressFormData } from "@/lib/validations";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { toast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

type SavedAddress = {
  id: string;
  name: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

type BuyNowItem = {
  productId: string;
  name: string;
  price: number;
  mrp: number;
  image: string;
  quantity: number;
};

// Delivery location restrictions (UI level only)
const DELIVERY_CITY = "Mundra";
const DELIVERY_STATE = "Gujarat";
const DELIVERY_PINCODE = "370421";

const Checkout = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { items: cartItems, subtotal: cartSubtotal, itemCount: cartItemCount, clearCart } = useCart();

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  // Buy Now mode state
  const [buyNowMode, setBuyNowMode] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<BuyNowItem | null>(null);
  const [loadingBuyNow, setLoadingBuyNow] = useState(false);

  const form = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      pincode: DELIVERY_PINCODE,
      address: "",
      city: DELIVERY_CITY,
      state: DELIVERY_STATE,
    },
  });

  useEffect(() => {
    if (!user) return;

    const addressesRef = collection(db, "users", user.uid, "addresses");
    const unsub = onSnapshot(
      addressesRef,
      (snap) => {
        const next = snap.docs
          .map((d) => {
            const data = d.data() as any;
            return {
              id: d.id,
             // name: String(data.name ?? "Home"),
              fullName: String(data.fullName ?? ""),
              phone: String(data.phone ?? ""),
              address: String(data.address ?? ""),
              city: String(data.city ?? ""),
              state: String(data.state ?? ""),
              pincode: String(data.pincode ?? ""),
              isDefault: !!data.isDefault,
            } satisfies SavedAddress;
          })
          .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

        setSavedAddresses(next);

        setSelectedAddress((prev) => {
          if (prev && next.some((a) => a.id === prev)) return prev;
          const def = next.find((a) => a.isDefault);
          return def?.id ?? next[0]?.id ?? "";
        });
      },
      (err) => {
        console.error("Failed to load addresses", err);
        toast({
          title: "Failed to load addresses",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => unsub();
  }, [user]);

  // Handle Buy Now mode - fetch product data
  useEffect(() => {
    const mode = searchParams.get("mode");
    const productId = searchParams.get("productId");
    const qty = searchParams.get("qty");

    if (mode === "buynow" && productId && qty) {
      setBuyNowMode(true);
      setLoadingBuyNow(true);

      const fetchProduct = async () => {
        try {
          const productRef = doc(db, "products", productId);
          const productSnap = await getDoc(productRef);

          if (!productSnap.exists()) {
            toast({
              title: "Product not found",
              variant: "destructive",
            });
            navigate("/products");
            return;
          }

          const data = productSnap.data() as any;
          const quantity = Number(qty) || 1;

          setBuyNowItem({
            productId: productSnap.id,
            name: String(data.name ?? ""),
            price: Number(data.price ?? 0),
            mrp: Number(data.mrp ?? 0),
            image: Array.isArray(data.images) && data.images.length > 0 ? data.images[0] : "",
            quantity,
          });
        } catch (err: any) {
          console.error("Failed to load product", err);
          toast({
            title: "Failed to load product",
            description: err?.message ?? "Please try again.",
            variant: "destructive",
          });
          navigate("/products");
        } finally {
          setLoadingBuyNow(false);
        }
      };

      fetchProduct();
    } else {
      setBuyNowMode(false);
      setBuyNowItem(null);
    }
  }, [searchParams, navigate]);

  // Determine which items to use (buynow or cart)
  const checkoutItems = useMemo(() => {
    if (buyNowMode && buyNowItem) {
      return [buyNowItem];
    }
    return cartItems;
  }, [buyNowMode, buyNowItem, cartItems]);

  // Calculate subtotal and item count based on mode
  const subtotal = useMemo(() => {
    if (buyNowMode && buyNowItem) {
      return buyNowItem.price * buyNowItem.quantity;
    }
    return cartSubtotal;
  }, [buyNowMode, buyNowItem, cartSubtotal]);

  const itemCount = useMemo(() => {
    if (buyNowMode && buyNowItem) {
      return buyNowItem.quantity;
    }
    return cartItemCount;
  }, [buyNowMode, buyNowItem, cartItemCount]);

  const orderSummary = useMemo(() => {
    const savings = checkoutItems.reduce((acc, item) => acc + (item.mrp - item.price) * item.quantity, 0);
    const deliveryCharge = subtotal > 5000 ? 0 : itemCount > 0 ? 30 : 0;
    const total = subtotal + deliveryCharge;
    return { savings, deliveryCharge, total };
  }, [checkoutItems, subtotal, itemCount]);

  const onSubmit = async (data: AddressFormData) => {
    if (!user) return;

    // Validate delivery location (UI level validation)
    if (data.city !== DELIVERY_CITY || data.state !== DELIVERY_STATE || data.pincode !== DELIVERY_PINCODE) {
      toast({
        title: "Delivery location restriction",
        description: `Currently delivery is available only in ${DELIVERY_CITY} (${DELIVERY_PINCODE}), ${DELIVERY_STATE}`,
        variant: "destructive",
      });
      return;
    }

    try {
      const addressesRef = collection(db, "users", user.uid, "addresses");

      // Always save with delivery location values
      const docRef = await addDoc(addressesRef, {
        // name: "Home",
        fullName: data.fullName,
        phone: data.phone,
        pincode: DELIVERY_PINCODE,
        address: data.address,
        city: DELIVERY_CITY,
        state: DELIVERY_STATE,
        isDefault: savedAddresses.length === 0,
        createdAt: serverTimestamp(),
      });

      setSelectedAddress(docRef.id);
      setShowAddressForm(false);
      form.reset({
        fullName: "",
        phone: "",
        pincode: DELIVERY_PINCODE,
        address: "",
        city: DELIVERY_CITY,
        state: DELIVERY_STATE,
      });
      toast({ title: "Address saved" });
    } catch (err: any) {
      console.error("Failed to save address", err);
      toast({
        title: "Failed to save address",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  const placeOrder = async () => {
    if (!user) return;
    
    // Check if we have items to order
    if (checkoutItems.length === 0) {
      toast({ title: "No items to order", variant: "destructive" });
      return;
    }

    const address = savedAddresses.find((a) => a.id === selectedAddress);
    if (!address) {
      toast({ title: "Please select an address", variant: "destructive" });
      return;
    }

    // Validate delivery location before placing order (UI level validation)
    if (address.city !== DELIVERY_CITY || address.state !== DELIVERY_STATE || address.pincode !== DELIVERY_PINCODE) {
      toast({
        title: "Delivery location restriction",
        description: `Currently delivery is available only in ${DELIVERY_CITY} (${DELIVERY_PINCODE}), ${DELIVERY_STATE}`,
        variant: "destructive",
      });
      return;
    }

    setPlacingOrder(true);
    try {
      const token = await user.getIdToken();
      const baseUrl = import.meta.env.VITE_ORDER_API_URL ?? "";

      const res = await fetch(`${baseUrl}/api/place-cod-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: checkoutItems.map((i) => ({
            productId: i.productId,
            name: i.name,
            quantity: i.quantity,
            priceSnapshot: i.price,
            mrpSnapshot: i.mrp,
            image: i.image,
          })),
          addressSnapshot: {
            name: address.name,
            fullName: address.fullName,
            phone: address.phone,
            line1: address.address,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
          },
          subtotal,
          deliveryCharge: orderSummary.deliveryCharge,
          totalAmount: orderSummary.total,
        }),
      });

      if (!res.ok) {
        let msg = "Please try again.";
        try {
          const json = (await res.json()) as any;
          if (json?.error) msg = String(json.error);
        } catch {
          // ignore
        }

        if (res.status === 409) {
          toast({
            title: "Stock changed, please retry",
            description: msg,
            variant: "destructive",
          });
          return;
        }

        throw new Error(msg);
      }

      let orderId = "";
      try {
        const json = (await res.json()) as any;
        orderId = String(json?.orderId ?? "");
      } catch {
        // ignore
      }

      // Only clear cart if NOT in buynow mode
      if (!buyNowMode) {
        await clearCart();
      }

      toast({ title: "Order placed successfully" });
      navigate(orderId ? `/orders/${orderId}` : "/orders");
    } catch (err: any) {
      console.error("Failed to place order", err);
      toast({
        title: "Failed to place order",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPlacingOrder(false);
    }
  };

  // Show loading state while fetching buynow product
  if (loadingBuyNow) {
    return (
      <Layout>
        <div className="container py-8 lg:py-12">
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading product details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            Checkout
          </h1>
          <p className="mt-2 text-muted-foreground">
            Complete your order in a few simple steps
          </p>
        </motion.div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Left Column - Address Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="rounded-xl bg-card p-6 shadow-soft"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10">
                    <MapPin className="h-5 w-5 text-accent" />
                  </div>
                  <h2 className="font-display text-lg font-semibold">Delivery Address</h2>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => setShowAddressForm(!showAddressForm)}
                >
                  <Plus className="h-4 w-4" />
                  Add New
                </Button>
              </div>

              {/* Saved Addresses - Radio-style with expand/collapse */}
              <RadioGroup value={selectedAddress} onValueChange={setSelectedAddress}>
                <div className="space-y-3">
                  {savedAddresses.map((address) => {
                    const isSelected = selectedAddress === address.id;
                    return (
                      <div
                        key={address.id}
                        className={`relative rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                          isSelected
                            ? "border-accent bg-accent/5"
                            : "border-border hover:border-accent/50"
                        }`}
                        onClick={() => setSelectedAddress(address.id)}
                      >
                        <div className="flex items-start gap-3">
                          <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Label htmlFor={address.id} className="font-semibold cursor-pointer">
                                {address.name}
                              </Label>
                              {address.isDefault && (
                                <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full">
                                  Default
                                </span>
                              )}
                            </div>
                            {/* Show full details only when selected */}
                            {isSelected ? (
                              <>
                                <p className="mt-2 text-sm font-medium">{address.fullName}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {address.address}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {address.city}, {address.state} - {address.pincode}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">{address.phone}</p>
                              </>
                            ) : (
                              <p className="mt-2 text-sm text-muted-foreground line-clamp-1">
                                {address.fullName} • {address.city}, {address.state}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </RadioGroup>

              {/* Add New Address Form */}
              {showAddressForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-6 border-t border-border pt-6"
                >
                  <h3 className="font-display font-semibold mb-4">Add New Address</h3>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <FormField
                          control={form.control}
                          name="fullName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter full name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input placeholder="+91 9876543210" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="pincode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pincode</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder={DELIVERY_PINCODE} 
                                maxLength={6} 
                                {...field} 
                                value={DELIVERY_PINCODE}
                                disabled
                                readOnly
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="sm:col-span-2">
                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full Address</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="House no., Street, Landmark"
                                  rows={3}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder={DELIVERY_CITY} 
                                {...field} 
                                value={DELIVERY_CITY}
                                disabled
                                readOnly
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder={DELIVERY_STATE} 
                                {...field} 
                                value={DELIVERY_STATE}
                                disabled
                                readOnly
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="sm:col-span-2 flex gap-3">
                        <Button type="submit" className="gap-2">
                          <Check className="h-4 w-4" />
                          Save Address
                        </Button>
                        <Button type="button" variant="outline" onClick={() => {
                          setShowAddressForm(false);
                          form.reset({
                            fullName: "",
                            phone: "",
                            pincode: DELIVERY_PINCODE,
                            address: "",
                            city: DELIVERY_CITY,
                            state: DELIVERY_STATE,
                          });
                        }}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </Form>
                </motion.div>
              )}
            </motion.div>
          </div>

          {/* Right Column - Order Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="h-fit rounded-xl bg-card p-6 shadow-soft lg:sticky lg:top-24"
          >
            <h2 className="font-display text-lg font-semibold text-card-foreground">
              Bill Summary
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Items ({itemCount})</span>
                <span className="font-medium">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery Charges</span>
                <span className="font-medium">
                  {orderSummary.deliveryCharge === 0 ? (
                    <span className="text-success">FREE</span>
                  ) : (
                    `₹${orderSummary.deliveryCharge}`
                  )}
                </span>
              </div>
              {orderSummary.savings > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Savings</span>
                  <span className="font-medium text-success">-₹{orderSummary.savings.toLocaleString()}</span>
                </div>
              )}

              <div className="border-t border-border pt-4">
                <div className="flex justify-between">
                  <span className="font-display font-semibold">Amount to Pay</span>
                  <span className="font-display text-xl font-bold text-accent">
                    ₹{orderSummary.total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <Button
              className="w-full gap-2 mt-6"
              size="lg"
              disabled={!selectedAddress || placingOrder || checkoutItems.length === 0 || loadingBuyNow}
              onClick={placeOrder}
            >
              {placingOrder ? "Placing Order..." : "Place Order"}
              <ChevronRight className="h-4 w-4" />
            </Button>

            <p className="mt-4 text-xs text-muted-foreground text-center">
              By placing this order, you agree to our Terms & Conditions
            </p>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
};

export default Checkout;
