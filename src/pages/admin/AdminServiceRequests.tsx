import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, CheckCircle2, AlertCircle, XCircle, ClipboardList } from "lucide-react";
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

type ServiceRequestStatus = "pending" | "accepted" | "in_progress" | "completed" | "cancelled";

type ServiceRequest = {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  vehicleType: string;
  serviceId: string;
  serviceName: string;
  description: string;
  preferredDate: Date | null;
  status: ServiceRequestStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
};

const statusConfig: Record<ServiceRequestStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  accepted: { label: "Accepted", variant: "default", icon: CheckCircle2 },
  in_progress: { label: "In Progress", variant: "outline", icon: AlertCircle },
  completed: { label: "Completed", variant: "default", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", variant: "destructive", icon: XCircle },
};

const formatDate = (date: Date | null): string => {
  if (!date) return "N/A";
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
};

const formatDateTime = (date: Date | null): string => {
  if (!date) return "N/A";
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

// Allowed status transitions
const getAllowedStatuses = (currentStatus: ServiceRequestStatus): ServiceRequestStatus[] => {
  switch (currentStatus) {
    case "pending":
      return ["accepted", "cancelled"];
    case "accepted":
      return ["in_progress", "cancelled"];
    case "in_progress":
      return ["completed"];
    case "completed":
      return []; // No transitions from completed
    case "cancelled":
      return []; // No transitions from cancelled
    default:
      return [];
  }
};

const AdminServiceRequests = () => {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatuses, setUpdatingStatuses] = useState<Set<string>>(new Set());

  useEffect(() => {
    const q = query(
      collection(db, "serviceRequests"),
      orderBy("createdAt", "desc"),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: ServiceRequest[] = snap.docs.map((d) => {
          const data = d.data() as any;

          // Handle Firestore Timestamp for preferredDate
          let preferredDate: Date | null = null;
          if (data.preferredDate) {
            if (data.preferredDate instanceof Timestamp) {
              preferredDate = data.preferredDate.toDate();
            } else if (typeof data.preferredDate.toDate === "function") {
              preferredDate = data.preferredDate.toDate();
            }
          }

          // Handle Firestore Timestamp for createdAt
          let createdAt: Date | null = null;
          if (data.createdAt) {
            if (data.createdAt instanceof Timestamp) {
              createdAt = data.createdAt.toDate();
            } else if (typeof data.createdAt.toDate === "function") {
              createdAt = data.createdAt.toDate();
            }
          }

          // Handle Firestore Timestamp for updatedAt
          let updatedAt: Date | null = null;
          if (data.updatedAt) {
            if (data.updatedAt instanceof Timestamp) {
              updatedAt = data.updatedAt.toDate();
            } else if (typeof data.updatedAt.toDate === "function") {
              updatedAt = data.updatedAt.toDate();
            }
          }

          return {
            id: d.id,
            userId: String(data.userId ?? ""),
            userName: String(data.userName ?? ""),
            userPhone: String(data.userPhone ?? ""),
            vehicleType: String(data.vehicleType ?? ""),
            serviceId: String(data.serviceId ?? ""),
            serviceName: String(data.serviceName ?? ""),
            description: String(data.description ?? ""),
            preferredDate,
            status: (String(data.status ?? "pending") as ServiceRequestStatus) || "pending",
            createdAt,
            updatedAt,
          };
        });

        setRequests(next);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load service requests", err);
        setLoading(false);
        toast({
          title: "Failed to load service requests",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => unsub();
  }, []);

  const handleStatusChange = async (requestId: string, newStatus: ServiceRequestStatus) => {
    setUpdatingStatuses((prev) => new Set(prev).add(requestId));

    try {
      await updateDoc(doc(db, "serviceRequests", requestId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });

      toast({ title: "Service request status updated" });
    } catch (err: any) {
      console.error("Failed to update service request status", err);
      toast({
        title: "Failed to update status",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatuses((prev) => {
        const next = new Set(prev);
        next.delete(requestId);
        return next;
      });
    }
  };

  const getStatusBadge = (status: ServiceRequestStatus) => {
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Service Requests</h1>
            <p className="text-muted-foreground mt-1">Manage customer service requests</p>
          </div>
        </div>

        {/* Requests Table */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="rounded-lg border border-border bg-card overflow-hidden"
        >
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">Customer</TableHead>
                    <TableHead className="font-semibold hidden md:table-cell">Vehicle Type</TableHead>
                    <TableHead className="font-semibold hidden lg:table-cell">Service</TableHead>
                    <TableHead className="font-semibold hidden sm:table-cell">Preferred Date</TableHead>
                    <TableHead className="font-semibold hidden sm:table-cell">Created</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Loading service requests...
                      </TableCell>
                    </TableRow>
                  ) : requests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center">
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                            <ClipboardList className="h-8 w-8" />
                          </div>
                          <p className="text-lg font-medium">No service requests yet</p>
                          <p className="text-sm">Customer requests will appear here</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    requests.map((request, index) => {
                      const allowedStatuses = getAllowedStatuses(request.status);
                      const isUpdating = updatingStatuses.has(request.id);

                      return (
                        <TableRow
                          key={request.id}
                          className="group hover:bg-muted/30 transition-colors"
                        >
                          <TableCell>
                            <div>
                              <p className="font-medium">{request.userName || "N/A"}</p>
                              {request.userPhone && (
                                <p className="text-sm text-muted-foreground">{request.userPhone}</p>
                              )}
                              <p className="text-xs text-muted-foreground md:hidden mt-1">
                                {request.vehicleType} • {request.serviceName}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">{request.vehicleType}</TableCell>
                          <TableCell className="hidden lg:table-cell">{request.serviceName}</TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground">
                            {formatDate(request.preferredDate)}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground">
                            {formatDate(request.createdAt)}
                          </TableCell>
                          <TableCell>
                            {allowedStatuses.length > 0 ? (
                              <Select
                                value={request.status}
                                onValueChange={(value) => handleStatusChange(request.id, value as ServiceRequestStatus)}
                                disabled={isUpdating}
                              >
                                <SelectTrigger className="w-[140px] h-8 border-0 p-0">
                                  <SelectValue>
                                    {getStatusBadge(request.status)}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  {/* Show current status first (even if not in allowed transitions) */}
                                  <SelectItem value={request.status}>
                                    <div className="flex items-center gap-2">
                                      {React.createElement(statusConfig[request.status].icon, { className: "h-4 w-4" })}
                                      {statusConfig[request.status].label} (Current)
                                    </div>
                                  </SelectItem>
                                  {/* Show allowed transitions */}
                                  {allowedStatuses.map((status) => {
                                    const config = statusConfig[status];
                                    const Icon = config.icon;
                                    return (
                                      <SelectItem key={status} value={status}>
                                        <div className="flex items-center gap-2">
                                          <Icon className="h-4 w-4" />
                                          {config.label}
                                        </div>
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            ) : (
                              getStatusBadge(request.status)
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminServiceRequests;
