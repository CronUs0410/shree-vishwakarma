import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Wrench, Truck, Shield, Clock, ArrowRight, Star, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import ServiceCard from "@/components/ui/ServiceCard";
import SectionHeading from "@/components/ui/SectionHeading";
import heroImage from "@/assets/hero-radiator.jpg";
import productRadiator from "@/assets/product-radiator-1.jpg";
import productCoolant from "@/assets/product-coolant.jpg";
import productOil from "@/assets/product-oil.jpg";
import productSpares from "@/assets/product-spares.jpg";

const services = [
  {
    icon: Wrench,
    title: "Radiator Repair",
    description: "Expert repair services for all types of truck radiators. We fix leaks, blockages, and restore optimal cooling performance.",
  },
  {
    icon: Truck,
    title: "New Radiators",
    description: "Premium quality radiators for all major truck brands. Genuine and aftermarket options available at competitive prices.",
  },
  {
    icon: Shield,
    title: "Quality Parts",
    description: "Genuine spare parts, coolants, and oils from trusted manufacturers. Keep your truck running at peak efficiency.",
  },
  {
    icon: Clock,
    title: "Quick Service",
    description: "Fast turnaround times to minimize your downtime. Emergency services available for urgent repairs.",
  },
];

// Sample products for display - will be replaced with actual data
const featuredProducts = [
  { id: "1", name: "Heavy Duty Truck Radiator - Universal Fit", image: productRadiator, price: 12500, mrp: 15000 },
  { id: "2", name: "Premium Engine Coolant 5L - Long Life Formula", image: productCoolant, price: 850, mrp: 1000 },
  { id: "3", name: "Diesel Engine Oil 15W-40 - 7L Pack", image: productOil, price: 2200, mrp: 2500 },
  { id: "4", name: "Radiator Hose & Clamp Kit - Complete Set", image: productSpares, price: 450, mrp: 600 },
];

const stats = [
  { value: "15+", label: "Years Experience" },
  { value: "5000+", label: "Happy Customers" },
  { value: "10000+", label: "Repairs Done" },
  { value: "24/7", label: "Support Available" },
];

const Index = () => {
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
              <Button size="lg" variant="outline" className="gap-2 border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
                <Phone className="h-4 w-4" />
                Call Now
              </Button>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-12 flex items-center gap-6"
            >
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-accent text-accent" />
                ))}
              </div>
              <span className="text-sm text-primary-foreground/70">
                Rated 4.9/5 by 500+ customers
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-b border-border bg-card py-8">
        <div className="container">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="font-display text-3xl font-bold text-accent lg:text-4xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 lg:py-24">
        <div className="container">
          <SectionHeading
            title="Our Services"
            subtitle="Comprehensive radiator solutions for all your trucking needs. Expert technicians, quality parts, and reliable service."
            centered
          />

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service, index) => (
              <ServiceCard key={service.title} {...service} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="bg-secondary/50 py-16 lg:py-24">
        <div className="container">
          <div className="flex items-end justify-between mb-8 lg:mb-12">
            <SectionHeading
              title="Featured Products"
              subtitle="Top-selling radiators, coolants, and spare parts for your trucks."
            />
            <Link to="/products">
              <Button variant="outline" className="hidden sm:flex gap-2">
                View All Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>

          <div className="mt-8 text-center sm:hidden">
            <Link to="/products">
              <Button variant="outline" className="gap-2">
                View All Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="rounded-2xl bg-primary p-8 text-center lg:p-16"
          >
            <h2 className="font-display text-2xl font-bold text-primary-foreground sm:text-3xl lg:text-4xl">
              Need Emergency Radiator Repair?
            </h2>
            <p className="mt-4 text-primary-foreground/80 max-w-xl mx-auto">
              Our expert team is available for urgent repairs. Get your truck back on the road quickly with our fast service.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Button size="lg" className="gap-2 bg-accent hover:bg-accent/90 text-accent-foreground">
                <Phone className="h-4 w-4" />
                +91 98765 43210
              </Button>
              <Link to="/contact">
                <Button size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
                  Request Service
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;