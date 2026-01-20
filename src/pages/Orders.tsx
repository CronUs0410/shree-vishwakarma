import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Package, ChevronRight, ShoppingBag } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

type UserOrderRow = {
  id: string;
  createdAt: Date | null;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  items: Array<{ productId: string; name: string; image: string; quantity: number }>;
};

function normalizeOrderStatus(status: string) {
  const s = String(status ?? "").toLowerCase();
  if (s === "processing") return "confirmed";
  return s || "placed";
}

function shortOrderId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  placed: { label: "Placed", className: "bg-accent/10 text-accent" },
  confirmed: { label: "Confirmed", className: "bg-warning/10 text-warning" },
  shipped: { label: "Shipped", className: "bg-accent/10 text-accent" },
  delivered: { label: "Delivered", className: "bg-success/10 text-success" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive" },
};

const steps = ["placed", "confirmed", "shipped", "delivered"] as const;

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<UserOrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: UserOrderRow[] = snap.docs.map((d) => {
          const data = d.data() as any;
          const createdAt = data.createdAt;
          const date = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;
          const items = Array.isArray(data.items) ? data.items : [];

          return {
            id: d.id,
            createdAt: date,
            status: normalizeOrderStatus(data.status ?? "placed"),
            totalAmount: Number(data.totalAmount ?? data.total ?? 0),
            paymentMethod: String(data.paymentMethod ?? "COD"),
            items: items.map((i: any) => ({
              productId: String(i.productId ?? ""),
              name: String(i.name ?? ""),
              image: String(i.image ?? ""),
              quantity: Number(i.quantity ?? 0),
            })),
          };
        });

        next.sort((a, b) => {
          const ta = a.createdAt?.getTime() ?? 0;
          const tb = b.createdAt?.getTime() ?? 0;
          return tb - ta;
        });

        setOrders(next);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load orders", err);
        setLoading(false);
        toast({
          title: "Failed to load orders",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => unsub();
  }, [user]);

  const hasOrders = useMemo(() => orders.length > 0, [orders.length]);

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            My Orders
          </h1>
          <p className="mt-2 text-muted-foreground">
            Track and manage your orders
          </p>
        </motion.div>

        {loading ? (
          <div className="mt-8 rounded-xl bg-card p-6 shadow-soft text-muted-foreground">
            Loading your orders...
          </div>
        ) : hasOrders ? (
          <div className="mt-8 space-y-4">
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <Link to={`/orders/${order.id}`} className="block rounded-xl bg-card p-6 shadow-soft transition-all hover:shadow-medium">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    {/* Order Info */}
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                        <Package className="h-6 w-6 text-accent" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-display font-semibold text-card-foreground">
                            {shortOrderId(order.id)}
                          </h3>
                          <Badge className={`${(statusConfig[order.status] ?? statusConfig.placed).className} border-0`}>
                            {(statusConfig[order.status] ?? statusConfig.placed).label}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {order.createdAt
                            ? `Placed on ${order.createdAt.toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}`
                            : "-"}
                        </p>
                        <p className="mt-1 text-sm">
                          {order.items.length} item(s) • ₹{order.totalAmount.toLocaleString()} • {order.paymentMethod}
                        </p>
                      </div>
                    </div>

                    {/* Product Images Preview */}
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-3">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <div
                            key={idx}
                            className="h-12 w-12 overflow-hidden rounded-lg border-2 border-card bg-muted"
                          >
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                        {order.items.length > 3 && (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-card bg-muted text-sm font-medium">
                            +{order.items.length - 3}
                          </div>
                        )}
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Status Timeline */}
                  <div className="mt-6 pt-4 border-t border-border">
                    {order.status === "cancelled" ? (
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium bg-destructive text-destructive-foreground">
                          1
                        </div>
                        <span className="text-xs font-medium text-destructive">Cancelled</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        {steps.map((step, idx) => {
                          const currentIdx = steps.indexOf((order.status as any) ?? "placed");
                          const safeCurrentIdx = currentIdx >= 0 ? currentIdx : 0;
                          const isCompleted = idx <= safeCurrentIdx;
                          const isActive = idx === safeCurrentIdx;

                          return (
                            <div key={step} className="flex items-center flex-1 last:flex-none">
                              <div
                                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                                  isCompleted ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {idx + 1}
                              </div>
                              <span className={`ml-2 text-xs font-medium capitalize ${isActive ? "text-accent" : "text-muted-foreground"}`}>
                                {step}
                              </span>
                              {idx < steps.length - 1 && (
                                <div className={`mx-2 h-0.5 flex-1 ${idx < safeCurrentIdx ? "bg-accent" : "bg-muted"}`} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-16 flex flex-col items-center text-center"
          >
            <div className="rounded-full bg-muted p-6">
              <ShoppingBag className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="mt-6 font-display text-xl font-semibold">No orders yet</h2>
            <p className="mt-2 text-muted-foreground">
              You haven't placed any orders yet. Start shopping!
            </p>
            <Link to="/products" className="mt-6">
              <Button className="gap-2">
                Browse Products
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        )}
      </div>
    </Layout>
  );
};

export default Orders;