import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Eye } from "lucide-react";
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AdminOrderRow = {
  id: string;
  customer: string;
  phone: string;
  date: Date | null;
  amount: number;
  status: string;
  items: number;
};

type AdminOrderDetails = {
  id: string;
  userId?: string;
  status: string;
  paymentMethod?: string;
  totalAmount: number;
  createdAt: Date | null;
  updatedAt: Date | null;
  addressSnapshot?: any;
  items: Array<{
    productId?: string;
    name?: string;
    image?: string;
    price?: number;
    priceSnapshot?: number;
    mrpSnapshot?: number;
    quantity?: number;
  }>;
};

function normalizeOrderStatus(status: string) {
  const s = String(status ?? "").toLowerCase();
  if (s === "processing") return "confirmed";
  return s || "placed";
}

const statusOptions = [
  { value: "all", label: "All Orders" },
  { value: "placed", label: "Placed" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const statusConfig: Record<string, { label: string; className: string }> = {
  placed: { label: "Placed", className: "bg-accent/10 text-accent" },
  confirmed: { label: "Confirmed", className: "bg-warning/10 text-warning" },
  shipped: { label: "Shipped", className: "bg-accent/10 text-accent" },
  delivered: { label: "Delivered", className: "bg-success/10 text-success" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive" },
};

const AdminOrders = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewOrderId, setViewOrderId] = useState<string>("");
  const [viewLoading, setViewLoading] = useState(false);
  const [viewOrder, setViewOrder] = useState<AdminOrderDetails | null>(null);

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: AdminOrderRow[] = snap.docs.map((d) => {
          const data = d.data() as any;
          const address = data.addressSnapshot ?? {};
          const createdAt = data.createdAt;
          const date = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;

          const items = Array.isArray(data.items) ? data.items : [];
          return {
            id: d.id,
            customer: String(address.fullName ?? address.name ?? "Customer"),
            phone: String(address.phone ?? ""),
            date,
            amount: Number(data.totalAmount ?? data.total ?? 0),
            status: normalizeOrderStatus(data.status ?? "placed"),
            items: items.length,
          };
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
  }, []);

  useEffect(() => {
    if (!viewOpen || !viewOrderId) {
      setViewOrder(null);
      setViewLoading(false);
      return;
    }

    setViewLoading(true);
    const unsub = onSnapshot(
      doc(db, "orders", viewOrderId),
      (snap) => {
        if (!snap.exists()) {
          setViewOrder(null);
          setViewLoading(false);
          return;
        }

        const data = snap.data() as any;
        const createdAt = data.createdAt;
        const updatedAt = data.updatedAt;
        const createdAtDate = createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate() : null;
        const updatedAtDate = updatedAt && typeof updatedAt.toDate === "function" ? updatedAt.toDate() : null;

        const items = Array.isArray(data.items) ? data.items : [];

        setViewOrder({
          id: snap.id,
          userId: data.userId,
          status: normalizeOrderStatus(data.status ?? "placed"),
          paymentMethod: String(data.paymentMethod ?? data.payment ?? "COD"),
          totalAmount: Number(data.totalAmount ?? data.total ?? 0),
          createdAt: createdAtDate,
          updatedAt: updatedAtDate,
          addressSnapshot: data.addressSnapshot ?? null,
          items: items.map((it: any) => ({
            productId: it?.productId,
            name: it?.name,
            image: it?.image,
            price: Number(it?.price ?? it?.priceSnapshot ?? it?.unitPrice ?? it?.productPrice ?? 0),
            priceSnapshot: Number(it?.priceSnapshot ?? 0),
            mrpSnapshot: Number(it?.mrpSnapshot ?? 0),
            quantity: Number(it?.quantity ?? 0),
          })),
        });
        setViewLoading(false);
      },
      (err) => {
        console.error("Failed to load order details", err);
        setViewLoading(false);
        toast({
          title: "Failed to load order",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => unsub();
  }, [viewOpen, viewOrderId]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customer.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      if (newStatus === "cancelled") {
        if (!user) {
          toast({ title: "Please login again", variant: "destructive" });
          return;
        }

        const token = await user.getIdToken();
        const baseUrl = import.meta.env.VITE_ORDER_API_URL ?? "";

        const res = await fetch(`${baseUrl}/api/admin-cancel-order`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderId }),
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
        return;
      }

      await updateDoc(doc(db, "orders", orderId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });

      toast({ title: "Order status updated" });
    } catch (err: any) {
      console.error("Failed to update order status", err);
      toast({
        title: "Failed to update status",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="font-display text-2xl font-bold text-foreground">Orders</h1>
        <p className="mt-1 text-muted-foreground">Manage and track customer orders</p>
      </motion.div>

      {/* Search & Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search orders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      {/* Orders Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="mt-6"
      >
        <Card className="shadow-soft">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left text-sm text-muted-foreground">
                    <th className="p-4 font-medium">Order ID</th>
                    <th className="p-4 font-medium">Customer</th>
                    <th className="p-4 font-medium">Date</th>
                    <th className="p-4 font-medium">Items</th>
                    <th className="p-4 font-medium">Amount</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td className="p-6 text-muted-foreground" colSpan={7}>
                        Loading orders...
                      </td>
                    </tr>
                  )}

                  {!loading && filteredOrders.length === 0 && (
                    <tr>
                      <td className="p-6 text-muted-foreground" colSpan={7}>
                        No orders found.
                      </td>
                    </tr>
                  )}

                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="p-4 font-medium">{order.id}</td>
                      <td className="p-4">
                        <div>
                          <p className="font-medium">{order.customer}</p>
                          <p className="text-sm text-muted-foreground">{order.phone}</p>
                        </div>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {order.date
                          ? order.date.toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </td>
                      <td className="p-4">{order.items} item(s)</td>
                      <td className="p-4 font-display font-semibold">₹{order.amount.toLocaleString()}</td>
                      <td className="p-4">
                        <Select
                          value={order.status}
                          onValueChange={(value) => handleStatusChange(order.id, value)}
                        >
                          <SelectTrigger className="w-[140px] h-8">
                            <Badge
                              className={`${(statusConfig[order.status] ?? statusConfig.placed).className} border-0`}
                            >
                              {(statusConfig[order.status] ?? statusConfig.placed).label}
                            </Badge>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="placed">Placed</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="shipped">Shipped</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-2"
                          onClick={() => {
                            setViewOrderId(order.id);
                            setViewOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Dialog
        open={viewOpen}
        onOpenChange={(open) => {
          setViewOpen(open);
          if (!open) {
            setViewOrderId("");
            setViewOrder(null);
            setViewLoading(false);
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Order Details</DialogTitle>
          </DialogHeader>

          {viewLoading ? (
            <div className="py-8 text-sm text-muted-foreground">Loading order...</div>
          ) : !viewOrder ? (
            <div className="py-8 text-sm text-muted-foreground">Order not found.</div>
          ) : (
            <div className="grid gap-6">
              <div className="grid gap-3 rounded-lg border border-border p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs text-muted-foreground">Order ID</div>
                    <div className="font-medium break-all">{viewOrder.id}</div>
                  </div>
                  <Badge className={`${(statusConfig[viewOrder.status] ?? statusConfig.placed).className} border-0 w-fit`}>
                    {(statusConfig[viewOrder.status] ?? statusConfig.placed).label}
                  </Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Created</div>
                    <div className="text-sm">
                      {viewOrder.createdAt
                        ? viewOrder.createdAt.toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Payment</div>
                    <div className="text-sm">{viewOrder.paymentMethod || "COD"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Total</div>
                    <div className="text-sm font-semibold">₹{Number(viewOrder.totalAmount || 0).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="grid gap-2 rounded-lg border border-border p-4">
                <div className="font-medium">Delivery Address</div>
                {viewOrder.addressSnapshot ? (
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    <div className="text-foreground font-medium">
                      {String(viewOrder.addressSnapshot.fullName ?? viewOrder.addressSnapshot.name ?? "Customer")}
                    </div>
                    {viewOrder.addressSnapshot.phone ? <div>{String(viewOrder.addressSnapshot.phone)}</div> : null}
                    {viewOrder.addressSnapshot.addressLine1 ? <div>{String(viewOrder.addressSnapshot.addressLine1)}</div> : null}
                    {viewOrder.addressSnapshot.addressLine2 ? <div>{String(viewOrder.addressSnapshot.addressLine2)}</div> : null}
                    <div>
                      {[
                        viewOrder.addressSnapshot.city,
                        viewOrder.addressSnapshot.state,
                        viewOrder.addressSnapshot.pincode,
                      ]
                        .filter(Boolean)
                        .map((v: any) => String(v))
                        .join(", ")}
                    </div>
                    {viewOrder.addressSnapshot.landmark ? <div>Landmark: {String(viewOrder.addressSnapshot.landmark)}</div> : null}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">No address snapshot saved.</div>
                )}
              </div>

              <div className="grid gap-3 rounded-lg border border-border p-4">
                <div className="font-medium">Items</div>
                <div className="grid gap-3">
                  {viewOrder.items.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No items.</div>
                  ) : (
                    viewOrder.items.map((it, idx) => {
                      const qty = Number(it.quantity ?? 0);
                      const price = Number(it.price ?? it.priceSnapshot ?? 0);
                      const subtotal = qty * price;
                      return (
                        <div key={`${it.productId ?? "item"}-${idx}`} className="flex gap-3 rounded-lg border border-border/60 p-3">
                          <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                            {it.image ? (
                              <img src={String(it.image)} alt={String(it.name ?? "")}
                                className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">{String(it.name ?? "Item")}</div>
                            <div className="text-sm text-muted-foreground">
                              Qty: {qty} · Price: ₹{price.toLocaleString()}
                            </div>
                          </div>
                          <div className="text-sm font-semibold">₹{subtotal.toLocaleString()}</div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setViewOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminOrders;