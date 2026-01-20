import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ClipboardList, IndianRupee, Package, ShoppingCart } from "lucide-react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/firebase";

type DashboardOrderRow = {
  id: string;
  customer: string;
  amount: number;
  status: string;
  createdAt: Date | null;
};

type LowStockRow = {
  id: string;
  name: string;
  stock: number;
  isActive: boolean;
};

const statusBadgeClass: Record<string, string> = {
  placed: "bg-accent/10 text-accent",
  confirmed: "bg-warning/10 text-warning",
  shipped: "bg-accent/10 text-accent",
  delivered: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
};

function normalizeOrderStatus(status: string) {
  const s = String(status ?? "").toLowerCase();
  if (s === "processing") return "confirmed";
  return s || "placed";
}

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<DashboardOrderRow[]>([]);
  const [recentOrders, setRecentOrders] = useState<DashboardOrderRow[]>([]);
  const [lowStock, setLowStock] = useState<LowStockRow[]>([]);
  const [pendingServiceRequests, setPendingServiceRequests] = useState(0);

  useEffect(() => {
    let done = 0;
    const markDone = () => {
      done += 1;
      if (done >= 3) setLoading(false);
    };

    const unsubOrdersAll = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc")),
      (snap) => {
        const next = snap.docs.map((d) => {
          const data = d.data() as any;
          const address = data.addressSnapshot ?? {};
          const createdAt = data.createdAt;
          const createdAtDate = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;
          return {
            id: d.id,
            customer: String(address.fullName ?? address.name ?? "Customer"),
            amount: Number(data.totalAmount ?? data.total ?? 0),
            status: normalizeOrderStatus(data.status ?? "placed"),
            createdAt: createdAtDate,
          } satisfies DashboardOrderRow;
        });
        setOrders(next);
        markDone();
      },
      () => {
        markDone();
      },
    );

    const unsubOrdersRecent = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(6)),
      (snap) => {
        const next = snap.docs.map((d) => {
          const data = d.data() as any;
          const address = data.addressSnapshot ?? {};
          const createdAt = data.createdAt;
          const createdAtDate = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;
          return {
            id: d.id,
            customer: String(address.fullName ?? address.name ?? "Customer"),
            amount: Number(data.totalAmount ?? data.total ?? 0),
            status: normalizeOrderStatus(data.status ?? "placed"),
            createdAt: createdAtDate,
          } satisfies DashboardOrderRow;
        });
        setRecentOrders(next);
      },
    );

    const unsubProducts = onSnapshot(
      query(collection(db, "products"), orderBy("createdAt", "desc")),
      (snap) => {
        const next = snap.docs
          .map((d) => {
            const data = d.data() as any;
            return {
              id: d.id,
              name: String(data.name ?? ""),
              stock: Number(data.stock ?? 0),
              isActive: !!data.isActive,
            } satisfies LowStockRow;
          })
          .filter((p) => p.isActive)
          .sort((a, b) => a.stock - b.stock)
          .slice(0, 6);
        setLowStock(next);
        markDone();
      },
      () => {
        markDone();
      },
    );

    const unsubServiceRequests = onSnapshot(
      query(collection(db, "serviceRequests"), orderBy("createdAt", "desc")),
      (snap) => {
        let pending = 0;
        snap.docs.forEach((d) => {
          const data = d.data() as any;
          const status = String(data.status ?? "pending");
          if (status === "pending") pending += 1;
        });
        setPendingServiceRequests(pending);
        markDone();
      },
      () => {
        markDone();
      },
    );

    return () => {
      unsubOrdersAll();
      unsubOrdersRecent();
      unsubProducts();
      unsubServiceRequests();
    };
  }, []);

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
    const cancelledCount = orders.filter((o) => o.status === "cancelled").length;

    const lowStockCount = lowStock.filter((p) => p.stock <= 5).length;
    return { totalOrders, totalRevenue, cancelledCount, lowStockCount };
  }, [orders, lowStock]);

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Welcome back! Here's what's happening.</p>
      </motion.div>

      {/* Stats Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Orders</CardTitle>
            <ShoppingCart className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{loading ? "—" : metrics.totalOrders}</div>
            <div className="mt-1 text-sm text-muted-foreground">All time</div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
            <IndianRupee className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{loading ? "—" : `₹${metrics.totalRevenue.toLocaleString()}`}</div>
            <div className="mt-1 text-sm text-muted-foreground">Excludes cancelled</div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Service Requests</CardTitle>
            <ClipboardList className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{loading ? "—" : pendingServiceRequests}</div>
            <div className="mt-1 text-sm text-muted-foreground">Needs action</div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock</CardTitle>
            <AlertTriangle className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{loading ? "—" : metrics.lowStockCount}</div>
            <div className="mt-1 text-sm text-muted-foreground">Stock ≤ 5</div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-5">
        {/* Recent Orders */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="lg:col-span-3"
        >
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border text-left text-sm text-muted-foreground">
                      <th className="pb-3 font-medium">Order ID</th>
                      <th className="pb-3 font-medium">Customer</th>
                      <th className="pb-3 font-medium">Amount</th>
                      <th className="pb-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td className="py-6 text-sm text-muted-foreground" colSpan={4}>
                          Loading...
                        </td>
                      </tr>
                    ) : recentOrders.length === 0 ? (
                      <tr>
                        <td className="py-6 text-sm text-muted-foreground" colSpan={4}>
                          No orders yet.
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => (
                        <tr key={order.id} className="border-b border-border last:border-0">
                          <td className="py-4 font-medium">
                            <span className="font-mono text-xs">{order.id}</span>
                          </td>
                          <td className="py-4">
                            <div className="font-medium">{order.customer}</div>
                            <div className="text-xs text-muted-foreground">
                              {order.createdAt
                                ? order.createdAt.toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "-"}
                            </div>
                          </td>
                          <td className="py-4 font-display font-semibold">₹{order.amount.toLocaleString()}</td>
                          <td className="py-4">
                            <Badge className={`${statusBadgeClass[order.status] ?? "bg-muted text-muted-foreground"} border-0 capitalize`}>
                              {order.status}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Low Stock */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="lg:col-span-2"
        >
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Low Stock Products</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="py-6 text-sm text-muted-foreground">Loading...</div>
              ) : lowStock.length === 0 ? (
                <div className="py-6 text-sm text-muted-foreground">No products.</div>
              ) : (
                <div className="grid gap-3">
                  {lowStock.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{p.name || "(Unnamed)"}</div>
                        <div className="text-xs text-muted-foreground font-mono truncate">{p.id}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`${p.stock <= 5 ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"} border-0`}>
                          {p.stock}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;