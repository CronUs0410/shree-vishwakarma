import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, Timestamp, addDoc, where } from "firebase/firestore";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import Layout from "@/components/layout/Layout";
import SectionHeading from "@/components/ui/SectionHeading";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";
import { serviceRequestSchema, type ServiceRequestFormData } from "@/lib/validations";

type ServiceDoc = {
  name: string;
  description: string;
  isActive: boolean;
};

type Service = ServiceDoc & { id: string };

const Services = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRequestFormOpen, setIsRequestFormOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userPhone, setUserPhone] = useState<string>("");
  const [didAutoOpen, setDidAutoOpen] = useState(false);

  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const preselectServiceId = useMemo(() => {
    const sp = new URLSearchParams(location.search);
    const sid = sp.get("serviceId");
    return sid ? String(sid) : "";
  }, [location.search]);

  const form = useForm<ServiceRequestFormData>({
    resolver: zodResolver(serviceRequestSchema),
    defaultValues: {
      vehicleType: undefined,
      serviceId: "",
      description: "",
      preferredDate: undefined,
      phone: "",
    },
  });

  // Load services
  useEffect(() => {
    const q = query(collection(db, "services"), where("isActive", "==", true));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: Service[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ServiceDoc) }));
        setServices(next);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load services", err);
        toast({
          title: "Failed to load services",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
        setLoading(false);
      },
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    if (didAutoOpen) return;
    if (!preselectServiceId) return;
    if (loading) return;

    const exists = services.some((s) => s.id === preselectServiceId);
    if (!exists) {
      setDidAutoOpen(true);
      return;
    }

    if (!user) {
      setDidAutoOpen(true);
      navigate("/login", { state: { from: location } });
      return;
    }

    setSelectedServiceId(preselectServiceId);
    form.reset({
      vehicleType: undefined,
      serviceId: preselectServiceId,
      description: "",
      preferredDate: undefined,
      phone: userPhone,
    });
    setIsRequestFormOpen(true);
    setDidAutoOpen(true);
  }, [didAutoOpen, preselectServiceId, loading, services, user, navigate, location, form, userPhone]);

  // Load user phone number if available
  useEffect(() => {
    if (!user) {
      setUserPhone("");
      return;
    }

    const loadUserPhone = async () => {
      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          const phone = String(data?.phone ?? "");
          if (phone) {
            setUserPhone(phone);
            form.setValue("phone", phone);
          }
        }
      } catch (err) {
        console.error("Failed to load user phone", err);
      }
    };

    loadUserPhone();
  }, [user, form]);

  const handleRequestSubmit = async (data: ServiceRequestFormData) => {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }

    setIsSubmitting(true);
    try {
      // Get selected service details
      const selectedService = services.find((s) => s.id === data.serviceId);
      if (!selectedService) {
        toast({
          title: "Service not found",
          variant: "destructive",
        });
        return;
      }

      // Convert preferredDate to Firestore Timestamp
      const preferredDateTimestamp = Timestamp.fromDate(data.preferredDate);

      // Create service request document
      await addDoc(collection(db, "serviceRequests"), {
        userId: user.uid,
        userName: user.displayName || "",
        userPhone: data.phone,
        vehicleType: data.vehicleType,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        description: data.description || "",
        preferredDate: preferredDateTimestamp,
        status: "pending",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast({ title: "Service request submitted successfully" });
      setIsRequestFormOpen(false);
      form.reset();
      navigate("/my-services");
    } catch (err: any) {
      console.error("Failed to submit service request", err);
      toast({
        title: "Failed to submit service request",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const content = useMemo(() => {
    if (loading) {
      return (
        <div className="py-16 text-center text-muted-foreground">Loading services...</div>
      );
    }

    if (services.length === 0) {
      return (
        <div className="py-16 text-center">
          <p className="text-muted-foreground">No services available right now.</p>
        </div>
      );
    }

    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((svc, idx) => (
          <motion.div
            key={svc.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.05 }}
          >
            <Card className="shadow-soft h-full">
              <CardHeader>
                <CardTitle className="font-display">{svc.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex h-full flex-col gap-4">
                <p className="text-sm text-muted-foreground">{svc.description}</p>
                <div className="mt-auto">
                  <Button
                    className="w-full"
                    onClick={() => {
                      if (!user) {
                        navigate("/login", { state: { from: location } });
                        return;
                      }
                      setSelectedServiceId(svc.id);
                      form.reset({
                        vehicleType: undefined,
                        serviceId: svc.id,
                        description: "",
                        preferredDate: undefined,
                        phone: userPhone,
                      });
                      setIsRequestFormOpen(true);
                    }}
                  >
                    Request Service
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    );
  }, [loading, services, user, navigate, location]);

  return (
    <Layout>
      <section className="bg-primary py-12 lg:py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl">
              Services
            </h1>
            <p className="mt-2 text-primary-foreground/70">
              Professional radiator solutions for your fleet
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container">
          <SectionHeading
            title="Available Services"
            subtitle="Only active services are shown here."
          />
          <div className="mt-8">{content}</div>
        </div>
      </section>

      {/* Service Request Form Dialog */}
      <Dialog open={isRequestFormOpen} onOpenChange={setIsRequestFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Request Service</DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleRequestSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="vehicleType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle Type *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select vehicle type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Truck">Truck</SelectItem>
                        <SelectItem value="Bus">Bus</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="serviceId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a service" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {services.map((svc) => (
                          <SelectItem key={svc.id} value={svc.id}>
                            {svc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Additional details about your service request..."
                        rows={4}
                        maxLength={500}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                    <p className="text-xs text-muted-foreground">
                      {field.value?.length || 0}/500 characters
                    </p>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="preferredDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred Date *</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        {...field}
                        value={field.value ? field.value.toISOString().split("T")[0] : ""}
                        onChange={(e) => {
                          const date = e.target.value ? new Date(e.target.value) : undefined;
                          field.onChange(date);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+91 9876543210"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsRequestFormOpen(false);
                    form.reset();
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit Request"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default Services;
