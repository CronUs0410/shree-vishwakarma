import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronLeft, MapPin, CheckCircle, Clock, Package } from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Layout from "@/components/layout/Layout";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

const statusLabels: Record<string, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function normalizeOrderStatus(status: string) {
  const s = String(status ?? "").toLowerCase();
  if (s === "processing") return "confirmed";
  return s || "placed";
}

const statusConfig: Record<string, { label: string; className: string }> = {
  placed: { label: "Placed", className: "bg-accent/10 text-accent" },
  confirmed: { label: "Confirmed", className: "bg-warning/10 text-warning" },
  shipped: { label: "Shipped", className: "bg-accent/10 text-accent" },
  delivered: { label: "Delivered", className: "bg-success/10 text-success" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive" },
};

const steps = ["placed", "confirmed", "shipped", "delivered"] as const;

type OrderDoc = {
  id: string;
  userId: string;
  createdAt: Date | null;
  status: string;
  paymentMethod: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  addressSnapshot: {
    name?: string;
    fullName?: string;
    phone?: string;
    line1?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items: Array<{
    productId: string;
    name: string;
    image: string;
    quantity: number;
    priceSnapshot: number;
    mrpSnapshot: number;
  }>;
};

function shortOrderId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

const OrderDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<OrderDoc | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (!id) return;

    const ref = doc(db, "orders", id);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setOrder(null);
          setNotFound(true);
          setLoading(false);
          return;
        }

        const data = snap.data() as any;
        if (String(data.userId ?? "") !== user.uid) {
          toast({ title: "Unauthorized", variant: "destructive" });
          navigate("/orders", { replace: true });
          return;
        }

        const createdAt = data.createdAt;
        const date = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;
        const items = Array.isArray(data.items) ? data.items : [];
        const address = data.addressSnapshot ?? {};

        setOrder({
          id: snap.id,
          userId: String(data.userId ?? ""),
          createdAt: date,
          status: normalizeOrderStatus(data.status ?? "placed"),
          paymentMethod: String(data.paymentMethod ?? "COD"),
          subtotal: Number(data.subtotal ?? 0),
          deliveryCharge: Number(data.deliveryCharge ?? 0),
          totalAmount: Number(data.totalAmount ?? data.total ?? 0),
          addressSnapshot: {
            name: String(address.name ?? ""),
            fullName: String(address.fullName ?? ""),
            phone: String(address.phone ?? ""),
            line1: String(address.line1 ?? address.address ?? ""),
            city: String(address.city ?? ""),
            state: String(address.state ?? ""),
            pincode: String(address.pincode ?? ""),
          },
          items: items.map((i: any) => ({
            productId: String(i.productId ?? ""),
            name: String(i.name ?? ""),
            image: String(i.image ?? ""),
            quantity: Number(i.quantity ?? 0),
            priceSnapshot: Number(i.priceSnapshot ?? i.price ?? 0),
            mrpSnapshot: Number(i.mrpSnapshot ?? i.mrp ?? 0),
          })),
        });
        setNotFound(false);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load order", err);
        toast({
          title: "Failed to load order",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
        setLoading(false);
      },
    );

    return () => unsub();
  }, [id, user]);

  const savings = useMemo(() => {
    if (!order) return 0;
    return order.items.reduce((acc, item) => acc + (item.mrpSnapshot - item.priceSnapshot) * item.quantity, 0);
  }, [order]);

  const safeStatus = order?.status && statusConfig[order.status] ? order.status : "placed";
  const canCancel = safeStatus === "placed" || safeStatus === "confirmed";

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!user) {
      toast({ title: "Please login again", variant: "destructive" });
      return;
    }

    if (!(safeStatus === "placed" || safeStatus === "confirmed")) {
      toast({
        title: "Cannot cancel",
        description: "This order cannot be cancelled now.",
        variant: "destructive",
      });
      return;
    }

    try {
      setCancelling(true);
      const token = await user.getIdToken();
      const baseUrl = import.meta.env.VITE_ORDER_API_URL ?? "";

      const res = await fetch(`${baseUrl}/api/cancel-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId: order.id }),
      });

      if (!res.ok) {
        let msg = "Please try again.";
        try {
          const json = (await res.json()) as any;
          if (json?.error) msg = String(json.error);
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      toast({ title: "Order cancelled" });
    } catch (err: any) {
      console.error("Failed to cancel order", err);
      toast({
        title: "Failed to cancel",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancelling(false);
    }
  };

  const timeline = useMemo(() => {
    if (!order) return [] as Array<{ status: string; completed: boolean }>;
    if (order.status === "cancelled") {
      return [{ status: "cancelled", completed: true }];
    }

    const idx = steps.indexOf((order.status as any) ?? "placed");
    const safeIdx = idx >= 0 ? idx : 0;
    return steps.map((s, i) => ({ status: s, completed: i <= safeIdx }));
  }, [order]);

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        {/* Back Link */}
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        {loading ? (
          <div className="mt-12 rounded-xl bg-card p-8 text-center shadow-soft text-muted-foreground">
            Loading order...
          </div>
        ) : !order ? (
          <div className="mt-12 rounded-xl bg-card p-8 text-center shadow-soft">
            <h1 className="font-display text-2xl font-bold text-foreground">Order not found</h1>
            <p className="mt-2 text-muted-foreground">
              {notFound ? "We couldn't find this order." : "This order is not available."}
            </p>
            <Link to="/orders" className="inline-block mt-6">
              <Button variant="outline">Back to Orders</Button>
            </Link>
          </div>
        ) : (
          <div>
            {/* Order Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="font-display text-2xl font-bold text-foreground">
                    {shortOrderId(order.id)}
                  </h1>
                  <Badge className={`${statusConfig[safeStatus].className} border-0`}>
                    {statusConfig[safeStatus].label}
                  </Badge>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {order.createdAt
                    ? `Placed on ${order.createdAt.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}`
                    : "-"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Payment: {order.paymentMethod}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {canCancel ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" disabled={cancelling}>
                        {cancelling ? "Cancelling..." : "Cancel Order"}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. Your order will be marked as cancelled.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelling}>No, keep it</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={cancelling}
                          onClick={(e) => {
                            e.preventDefault();
                            void handleCancelOrder();
                          }}
                        >
                          Yes, cancel
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <Button variant="outline" disabled>
                    Cannot cancel now
                  </Button>
                )}
              </div>
            </motion.div>

            <div className="mt-8 grid gap-8 lg:grid-cols-3">
              {/* Left Column */}
              <div className="lg:col-span-2 space-y-6">
                {/* Order Status Timeline */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="rounded-xl bg-card p-6 shadow-soft"
                >
                  <h2 className="font-display text-lg font-semibold mb-6">Order Status</h2>
                  <div className="space-y-0">
                    {timeline.map((step, index) => (
                      <div key={step.status} className="flex gap-4">
                        {/* Timeline Line */}
                        <div className="flex flex-col items-center">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full ${
                              step.completed
                                ? step.status === "cancelled"
                                  ? "bg-destructive text-destructive-foreground"
                                  : "bg-accent text-accent-foreground"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {step.completed ? (
                              <CheckCircle className="h-5 w-5" />
                            ) : (
                              <Clock className="h-5 w-5" />
                            )}
                          </div>
                          {index < timeline.length - 1 && (
                            <div
                              className={`w-0.5 flex-1 my-1 min-h-[40px] ${
                                step.completed ? "bg-accent" : "bg-muted"
                              }`}
                            />
                          )}
                        </div>

                        {/* Content */}
                        <div className="pb-6">
                          <h3
                            className={`font-semibold ${
                              step.completed ? "text-foreground" : "text-muted-foreground"
                            }`}
                          >
                            {statusLabels[step.status]}
                          </h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Order Items */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="rounded-xl bg-card p-6 shadow-soft"
                >
                  <h2 className="font-display text-lg font-semibold mb-6">Order Items</h2>
                  <div className="space-y-4">
                    {order.items.map((item) => (
                      <Link
                        key={item.productId}
                        to={`/products/${item.productId}`}
                        className="block rounded-lg p-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex gap-4">
                          <div className="h-20 w-20 overflow-hidden rounded-lg bg-muted shrink-0">
                            <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-card-foreground">{item.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">Qty: {item.quantity}</p>
                            <div className="mt-1 flex items-baseline gap-2">
                              <span className="font-display font-bold text-accent">₹{item.priceSnapshot.toLocaleString()}</span>
                              {item.mrpSnapshot > item.priceSnapshot && (
                                <span className="text-sm text-muted-foreground line-through">₹{item.mrpSnapshot.toLocaleString()}</span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Subtotal: ₹{(item.priceSnapshot * item.quantity).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.div>

                {/* Delivery Address */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="rounded-xl bg-card p-6 shadow-soft"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10">
                      <MapPin className="h-5 w-5 text-accent" />
                    </div>
                    <h2 className="font-display text-lg font-semibold">Delivery Address</h2>
                  </div>
                  <div className="ml-13">
                    <p className="font-medium">{order.addressSnapshot.fullName || order.addressSnapshot.name || ""}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {order.addressSnapshot.line1}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.addressSnapshot.city}, {order.addressSnapshot.state} - {order.addressSnapshot.pincode}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">{order.addressSnapshot.phone}</p>
                  </div>
                </motion.div>
              </div>

              {/* Right Column - Bill Summary */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="h-fit rounded-xl bg-card p-6 shadow-soft lg:sticky lg:top-24"
              >
                <h2 className="font-display text-lg font-semibold text-card-foreground">
                  Bill Summary
                </h2>

                <div className="mt-6 space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">₹{order.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delivery Charges</span>
                    <span className="font-medium">
                      {order.deliveryCharge === 0 ? "FREE" : `₹${order.deliveryCharge.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="font-medium text-success">-₹{savings.toLocaleString()}</span>
                  </div>

                  <div className="border-t border-border pt-4">
                    <div className="flex justify-between">
                      <span className="font-display font-semibold">Total Paid</span>
                      <span className="font-display text-xl font-bold text-accent">
                        ₹{order.totalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default OrderDetails;