import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronLeft, Package, MapPin, Truck, CheckCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import productRadiator from "@/assets/product-radiator-1.jpg";
import productCoolant from "@/assets/product-coolant.jpg";

// Sample order data - will be fetched from Firestore
const sampleOrder = {
  id: "ORD-2024-002",
  date: "2024-01-20",
  status: "shipped",
  total: 18500,
  subtotal: 18500,
  delivery: 0,
  savings: 3500,
  address: {
    name: "Rahul Sharma",
    phone: "+91 98765 43210",
    address: "123 Industrial Area, Near Highway Crossing",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
  },
  items: [
    {
      id: "1",
      name: "Aluminum Core Radiator - Tata Prima",
      image: productRadiator,
      price: 18500,
      mrp: 22000,
      quantity: 1,
    },
  ],
  timeline: [
    { status: "ordered", date: "2024-01-20 10:30 AM", completed: true },
    { status: "confirmed", date: "2024-01-20 11:00 AM", completed: true },
    { status: "shipped", date: "2024-01-21 02:00 PM", completed: true },
    { status: "out_for_delivery", date: "", completed: false },
    { status: "delivered", date: "", completed: false },
  ],
};

const statusLabels: Record<string, string> = {
  ordered: "Order Placed",
  confirmed: "Order Confirmed",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
};

const OrderDetails = () => {
  const { id } = useParams();
  const order = sampleOrder; // Will be fetched based on id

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
                {order.id}
              </h1>
              <Badge className="bg-accent text-accent-foreground">
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
            </div>
            <p className="mt-1 text-muted-foreground">
              Placed on {new Date(order.date).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <Button variant="outline">Download Invoice</Button>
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
                {order.timeline.map((step, index) => (
                  <div key={step.status} className="flex gap-4">
                    {/* Timeline Line */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          step.completed
                            ? "bg-accent text-accent-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {step.completed ? (
                          <CheckCircle className="h-5 w-5" />
                        ) : (
                          <Clock className="h-5 w-5" />
                        )}
                      </div>
                      {index < order.timeline.length - 1 && (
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
                      {step.date && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {step.date}
                        </p>
                      )}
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
                  <div key={item.id} className="flex gap-4">
                    <div className="h-20 w-20 overflow-hidden rounded-lg bg-muted shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-card-foreground">{item.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">Qty: {item.quantity}</p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display font-bold text-accent">
                          ₹{item.price.toLocaleString()}
                        </span>
                        <span className="text-sm text-muted-foreground line-through">
                          ₹{item.mrp.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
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
                <p className="font-medium">{order.address.name}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {order.address.address}
                </p>
                <p className="text-sm text-muted-foreground">
                  {order.address.city}, {order.address.state} - {order.address.pincode}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{order.address.phone}</p>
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
                <span className="font-medium text-success">FREE</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-medium text-success">-₹{order.savings.toLocaleString()}</span>
              </div>

              <div className="border-t border-border pt-4">
                <div className="flex justify-between">
                  <span className="font-display font-semibold">Total Paid</span>
                  <span className="font-display text-xl font-bold text-accent">
                    ₹{order.total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-sm text-muted-foreground">Need help with your order?</p>
              <Button variant="outline" className="w-full mt-3">
                Contact Support
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
};

export default OrderDetails;