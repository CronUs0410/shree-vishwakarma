import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Wrench, Clock, CheckCircle2, AlertCircle, XCircle, AlertTriangle } from "lucide-react";
import { collection, onSnapshot, query, where, orderBy, Timestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import Layout from "@/components/layout/Layout";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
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

const MyServices = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [indexError, setIndexError] = useState(false);
  const [firebaseConsoleLink, setFirebaseConsoleLink] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "serviceRequests"),
      where("userId", "==", user.uid),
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
          };
        });

        setRequests(next);
        setLoading(false);
      },
      (err: any) => {
        console.error("Failed to load service requests", err);
        setLoading(false);

        // Check for missing Firestore index error
        if (err?.code === "failed-precondition" || err?.code === 9) {
          console.error("Firestore index missing - composite index required for userId + createdAt");
          console.error("Error details:", err);
          
          // Extract Firebase Console link from error message if available
          const errorMessage = String(err?.message || "");
          // Try multiple patterns to extract the Firebase Console link
          const consoleLinkMatch = errorMessage.match(/https:\/\/console\.firebase\.google\.com\/[^\s\)]+/);
          const consoleLink = consoleLinkMatch ? consoleLinkMatch[0] : null;
          
          if (consoleLink) {
            console.log("🔗 Firebase Console link (click to create index):", consoleLink);
            setFirebaseConsoleLink(consoleLink);
          } else {
            // Also check error object directly for link
            const directLink = (err as any)?.serverResponse?.[0]?.indexUrl || null;
            if (directLink) {
              console.log("🔗 Firebase Console link (click to create index):", directLink);
              setFirebaseConsoleLink(directLink);
            }
          }
          
          setIndexError(true);
          toast({
            title: "Index Required",
            description: consoleLink 
              ? "Click the link in the alert below to create the Firestore index." 
              : "Please create the Firestore composite index. Check console for link.",
            variant: "destructive",
          });
        } else {
          setIndexError(false);
          setFirebaseConsoleLink(null);
          toast({
            title: "Failed to load service requests",
            description: err?.message ?? "Please try again.",
            variant: "destructive",
          });
        }
      },
    );

    return () => unsub();
  }, [user]);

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
    <Layout>
      <div className="container py-8 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            My Service Requests
          </h1>
          <p className="mt-2 text-muted-foreground">
            View and track your service requests
          </p>
        </motion.div>

        <div className="mt-8">
          {indexError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6"
            >
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Index Required</AlertTitle>
                <AlertDescription>
                  Service requests are being prepared. A Firestore composite index needs to be created.
                  <br />
                  <strong className="mt-2 block">Index Configuration:</strong>
                  <br />
                  Collection: <code className="text-xs bg-muted px-1 py-0.5 rounded">serviceRequests</code>
                  <br />
                  Fields: <code className="text-xs bg-muted px-1 py-0.5 rounded">userId</code> (Ascending), <code className="text-xs bg-muted px-1 py-0.5 rounded">createdAt</code> (Descending)
                  <br />
                  {firebaseConsoleLink ? (
                    <div className="mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => window.open(firebaseConsoleLink, "_blank")}
                        className="w-full sm:w-auto"
                      >
                        Create Index in Firebase Console
                      </Button>
                      <p className="text-xs mt-2 text-muted-foreground">
                        Or check the browser console for the direct link.
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs mt-2 block">
                      Check the browser console for the direct Firebase Console link, or create it manually in Firebase Console.
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            </motion.div>
          )}

          {loading ? (
            <div className="py-16 text-center text-muted-foreground">
              Loading service requests...
            </div>
          ) : requests.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="py-16 text-center rounded-xl bg-card p-8 shadow-soft"
            >
              <Wrench className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h2 className="font-display text-lg font-semibold mb-2">
                No Service Requests Yet
              </h2>
              <p className="text-muted-foreground mb-6">
                You haven't submitted any service requests yet.
              </p>
              <Button asChild>
                <Link to="/services">Request Service</Link>
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {requests.map((request, idx) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <Card className="shadow-soft">
                    <CardContent className="p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="font-display text-lg font-semibold">
                              {request.serviceName}
                            </h3>
                            {getStatusBadge(request.status)}
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2 text-sm text-muted-foreground">
                            <div>
                              <span className="font-medium text-foreground">Vehicle Type: </span>
                              {request.vehicleType}
                            </div>
                            <div>
                              <span className="font-medium text-foreground">Preferred Date: </span>
                              {formatDate(request.preferredDate)}
                            </div>
                            <div>
                              <span className="font-medium text-foreground">Created: </span>
                              {formatDate(request.createdAt)}
                            </div>
                            {request.description && (
                              <div className="sm:col-span-2">
                                <span className="font-medium text-foreground">Description: </span>
                                <span className="text-muted-foreground">{request.description}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MyServices;

