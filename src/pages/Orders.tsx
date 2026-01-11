import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Package, ChevronRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import productRadiator from "@/assets/product-radiator-1.jpg";

// Sample orders - will be fetched from Firestore
const orders = [
  {
    id: "ORD-2024-001",
    date: "2024-01-15",
    status: "delivered",
    total: 14200,
    items: [
      { name: "Heavy Duty Truck Radiator", image: productRadiator, quantity: 1 },
      { name: "Premium Engine Coolant 5L", image: productRadiator, quantity: 2 },
    ],
  },
  {
    id: "ORD-2024-002",
    date: "2024-01-20",
    status: "shipped",
    total: 18500,
    items: [
      { name: "Aluminum Core Radiator - Tata Prima", image: productRadiator, quantity: 1 },
    ],
  },
  {
    id: "ORD-2024-003",
    date: "2024-01-22",
    status: "processing",
    total: 3050,
    items: [
      { name: "Diesel Engine Oil 15W-40", image: productRadiator, quantity: 1 },
      { name: "Radiator Hose Kit", image: productRadiator, quantity: 1 },
    ],
  },
];

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  processing: { label: "Processing", variant: "secondary" },
  shipped: { label: "Shipped", variant: "default" },
  delivered: { label: "Delivered", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
};

const Orders = () => {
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

        {orders.length > 0 ? (
          <div className="mt-8 space-y-4">
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <Link
                  to={`/orders/${order.id}`}
                  className="block rounded-xl bg-card p-6 shadow-soft transition-all hover:shadow-medium"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    {/* Order Info */}
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                        <Package className="h-6 w-6 text-accent" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-display font-semibold text-card-foreground">
                            {order.id}
                          </h3>
                          <Badge variant={statusConfig[order.status].variant}>
                            {statusConfig[order.status].label}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Placed on {new Date(order.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                        <p className="mt-1 text-sm">
                          {order.items.length} item(s) • ₹{order.total.toLocaleString()}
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
                    <div className="flex items-center gap-2">
                      {["processing", "shipped", "delivered"].map((step, idx) => {
                        const steps = ["processing", "shipped", "delivered"];
                        const currentIdx = steps.indexOf(order.status);
                        const isCompleted = idx <= currentIdx;
                        const isActive = idx === currentIdx;

                        return (
                          <div key={step} className="flex items-center flex-1 last:flex-none">
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                                isCompleted
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <span
                              className={`ml-2 text-xs font-medium capitalize ${
                                isActive ? "text-accent" : "text-muted-foreground"
                              }`}
                            >
                              {step}
                            </span>
                            {idx < 2 && (
                              <div
                                className={`mx-2 h-0.5 flex-1 ${
                                  idx < currentIdx ? "bg-accent" : "bg-muted"
                                }`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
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