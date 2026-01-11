import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Plus, Check, ChevronRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Layout from "@/components/layout/Layout";
import { addressSchema, type AddressFormData } from "@/lib/validations";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Sample saved addresses - will be fetched from Firestore
const savedAddresses = [
  {
    id: "1",
    name: "Warehouse Address",
    fullName: "Rahul Sharma",
    phone: "+91 98765 43210",
    address: "123 Industrial Area, Near Highway Crossing",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    isDefault: true,
  },
  {
    id: "2",
    name: "Office Address",
    fullName: "Rahul Sharma",
    phone: "+91 98765 43210",
    address: "456 Business Park, Tower B, Floor 5",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400002",
    isDefault: false,
  },
];

// Sample order summary
const orderSummary = {
  subtotal: 14200,
  delivery: 0,
  savings: 1650,
  total: 14200,
  itemCount: 3,
};

const Checkout = () => {
  const [selectedAddress, setSelectedAddress] = useState(savedAddresses[0]?.id || "");
  const [showAddressForm, setShowAddressForm] = useState(false);

  const form = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      pincode: "",
      address: "",
      city: "",
      state: "",
    },
  });

  const onSubmit = (data: AddressFormData) => {
    // Will be connected to backend - data is already validated
    console.log("Validated address data:", data);
    setShowAddressForm(false);
    form.reset();
  };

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

              {/* Saved Addresses */}
              <RadioGroup value={selectedAddress} onValueChange={setSelectedAddress}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {savedAddresses.map((address) => (
                    <div
                      key={address.id}
                      className={`relative rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                        selectedAddress === address.id
                          ? "border-accent bg-accent/5"
                          : "border-border hover:border-accent/50"
                      }`}
                      onClick={() => setSelectedAddress(address.id)}
                    >
                      <div className="flex items-start gap-3">
                        <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Label htmlFor={address.id} className="font-semibold cursor-pointer">
                              {address.name}
                            </Label>
                            {address.isDefault && (
                              <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-medium">{address.fullName}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {address.address}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {address.city}, {address.state} - {address.pincode}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">{address.phone}</p>
                        </div>
                      </div>
                    </div>
                  ))}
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
                              <Input placeholder="400001" maxLength={6} {...field} />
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
                              <Input placeholder="City" {...field} />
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
                              <Input placeholder="State" {...field} />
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
                          form.reset();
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
                <span className="text-muted-foreground">Items ({orderSummary.itemCount})</span>
                <span className="font-medium">₹{orderSummary.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery Charges</span>
                <span className="font-medium text-success">FREE</span>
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

            <Button className="w-full gap-2 mt-6" size="lg" disabled={!selectedAddress}>
              Place Order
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
