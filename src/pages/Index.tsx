import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Star, Phone } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import ServiceCard from "@/components/ui/ServiceCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { db } from "@/lib/firebase";
import { getFeaturedProducts } from "@/lib/gemini";
import heroImage from "@/assets/hero-radiator.jpg";

const stats = [
  { value: "15+", label: "Years Experience" },
  { value: "5000+", label: "Happy Customers" },
  { value: "10000+", label: "Repairs Done" },
  { value: "24/7", label: "Support Available" },
];

const Index = () => {
  const [services, setServices] = useState<Array<{ id: string; title: string; description: string }>>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Array<{ id: string; name: string; image: string; price: number; mrp: number; stock: number }>>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Fetch services from Firestore
  useEffect(() => {
    const q = query(collection(db, "services"), where("isActive", "==", true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const fetchedServices = snap.docs.map((d, index) => {
          const data = d.data() as any;
          return {
            id: d.id,
            title: data.name || "",
            description: data.description || "",
          };
        });
        setServices(fetchedServices.slice(0, 4)); // Limit to 4 services for homepage
        setLoadingServices(false);
      },
      (err) => {
        console.error("Failed to load services", err);
        setLoadingServices(false);
      }
    );
    return () => unsub();
  }, []);

  // Fetch products and get AI recommendations
  useEffect(() => {
    const q = query(collection(db, "products"), where("isActive", "==", true));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const allProducts = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            name: data.name ?? "",
            description: data.description ?? "",
            categoryName: data.categoryName ?? "",
            images: Array.isArray(data.images) ? data.images : [],
            price: Number(data.price ?? 0),
            mrp: Number(data.mrp ?? 0),
            stock: Number(data.stock ?? 0),
            isActive: !!data.isActive,
          };
        });

        if (allProducts.length === 0) {
          setFeaturedProducts([]);
          setLoadingProducts(false);
          return;
        }

        // Get AI-powered featured product IDs
        try {
          const productsForAI = allProducts.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            categoryName: p.categoryName,
          }));

          const recommendedIds = await getFeaturedProducts(productsForAI);
          console.log("Featured product IDs from Gemini:", recommendedIds);

          // Map IDs to product objects - if empty or less than 4, fill with fallback
          let featured: Array<{ id: string; name: string; image: string; price: number; mrp: number; stock: number }> = [];
          
          if (recommendedIds.length > 0) {
            // Use Gemini recommendations
            featured = allProducts
              .filter((p) => recommendedIds.includes(p.id))
              .slice(0, 4)
              .map((p) => ({
                id: p.id,
                name: p.name,
                image: p.images?.[0] ?? "",
                price: p.price,
                mrp: p.mrp,
                stock: p.stock,
              }));
          }
          
          // If we don't have 4 products from Gemini, fill with first available products
          if (featured.length < 4 && allProducts.length > 0) {
            const existingIds = new Set(featured.map((p) => p.id));
            const additional = allProducts
              .filter((p) => !existingIds.has(p.id))
              .slice(0, 4 - featured.length)
              .map((p) => ({
                id: p.id,
                name: p.name,
                image: p.images?.[0] ?? "",
                price: p.price,
                mrp: p.mrp,
                stock: p.stock,
              }));
            featured = [...featured, ...additional].slice(0, 4);
          }
          
          console.log("Final featured products:", featured.length);

          setFeaturedProducts(featured);
        } catch (error) {
          console.error("Failed to get featured products", error);
          // Fallback: show first 4 products
          const fallback = allProducts.slice(0, 4).map((p) => ({
            id: p.id,
            name: p.name,
            image: p.images?.[0] ?? "",
            price: p.price,
            mrp: p.mrp,
            stock: p.stock,
          }));
          setFeaturedProducts(fallback);
        } finally {
          setLoadingProducts(false);
        }
      },
      (err) => {
        console.error("Failed to load products", err);
        setLoadingProducts(false);
      }
    );
    return () => unsub();
  }, []);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary">
        <div className="absolute inset-0">
          <img
            src={heroImage}
            alt="Truck Radiator Workshop"
            className="h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/95 to-primary/80" />
        </div>

        <div className="container relative py-20 lg:py-32">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-block rounded-full bg-accent/20 px-4 py-1.5 text-sm font-medium text-accent mb-6">
                Trusted Since 2008
              </span>
              <h1 className="font-display text-4xl font-bold text-primary-foreground sm:text-5xl lg:text-6xl">
                Quality Truck Radiators
                <span className="block text-accent">& Expert Service</span>
              </h1>
              <p className="mt-6 text-lg text-primary-foreground/80 leading-relaxed">
                Your one-stop destination for premium truck radiators, professional repairs, 
                and genuine spare parts. Keeping your fleet cool and running smoothly.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-8 flex flex-wrap gap-4"
            >
              <Button size="lg" className="gap-2 bg-accent hover:bg-accent/90 text-accent-foreground">
                <Link to="/products" className="flex items-center gap-2">
                  Browse Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="gap-2 border-primary-foreground/30  hover:bg-primary-foreground/10">
                <Phone className="h-4 w-4" />
                Call Now
              </Button>
            </motion.div>


          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-b border-border bg-gradient-to-b from-card to-muted/30 py-12">
        <div className="container">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="text-center p-6 rounded-xl bg-card/50 hover:bg-card transition-colors border border-border/50"
              >
                <div className="font-display text-4xl font-bold text-accent lg:text-5xl mb-2">
                  {stat.value}
                </div>
                <div className="text-sm font-medium text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 lg:py-28 bg-card">
        <div className="container">
          <div className="mb-12">
            <SectionHeading
              title="Our Services"
              subtitle="Comprehensive radiator solutions for all your trucking needs. Expert technicians, quality parts, and reliable service."
              centered
            />
          </div>

          {loadingServices ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-56 bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          ) : services.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service, index) => (
                <Link key={service.id} to={`/services?serviceId=${service.id}`} className="block">
                  <ServiceCard title={service.title} description={service.description} index={index} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 rounded-xl bg-muted/50 border border-border">
              <p className="text-muted-foreground">No services available right now.</p>
            </div>
          )}
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="bg-gradient-to-b from-secondary/30 via-secondary/50 to-secondary/30 py-20 lg:py-28">
        <div className="container">
          <div className="flex items-end justify-between mb-12 lg:mb-16">
            <div className="flex-1">
              <SectionHeading
                title="Featured Products"
                subtitle="AI-powered recommendations: Top-selling radiators, coolants, and spare parts for your trucks."
              />
            </div>
            <Link to="/products" className="hidden sm:block">
              <Button variant="outline" size="lg" className="gap-2 border-2">
                View All Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {loadingProducts ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-96 bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 rounded-xl bg-card/50 border border-border">
              <p className="text-muted-foreground">No featured products available right now.</p>
            </div>
          )}

          <div className="mt-10 text-center sm:hidden">
            <Link to="/products">
              <Button variant="outline" size="lg" className="gap-2 border-2">
                View All Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-28">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/95 to-primary/90 p-10 text-center lg:p-20 shadow-2xl border border-primary-foreground/10"
          >
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
            
            <div className="relative z-10">
              <h2 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl lg:text-5xl mb-4">
                Need Emergency Radiator Repair?
              </h2>
              <p className="mt-4 text-lg text-primary-foreground/90 max-w-2xl mx-auto leading-relaxed">
                Our expert team is available for urgent repairs. Get your truck back on the road quickly with our fast service.
              </p>
              <div className="mt-10 flex flex-wrap justify-center gap-4">
                <Button size="lg" className="gap-2 bg-accent hover:bg-accent/90 text-accent-foreground h-14 px-8 text-base font-semibold shadow-lg">
                  <Phone className="h-5 w-5" />
                  +91 94996 67884
                </Button>
                <Link to="/services">
                <Button size="lg" variant="outline" className="gap-2 border-primary-foreground/90 h-14 px-8 hover:bg-primary-foreground/10">
                Request Service
              </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;

