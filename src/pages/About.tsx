import { motion } from "framer-motion";
import { Wrench, ShoppingCart, Droplets, Settings, CheckCircle2 } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SectionHeading from "@/components/ui/SectionHeading";
import { Card, CardContent } from "@/components/ui/card";

const services = [
  {
    icon: Wrench,
    title: "Truck Radiator Repair",
    description: "Leak fixing, cleaning, core replacement, and comprehensive radiator restoration for all truck models.",
  },
  {
    icon: ShoppingCart,
    title: "New Radiator Sales",
    description: "Premium quality radiators available for multiple truck brands and models. Authentic parts only.",
  },
  {
    icon: Droplets,
    title: "Coolants & Engine Oils",
    description: "Genuine, long-life coolants and engine oils designed for optimal truck performance and longevity.",
  },
  {
    icon: Settings,
    title: "Servicing & Maintenance",
    description: "Preventive checks and fast service to keep your radiator system running efficiently year-round.",
  },
];

const whyChooseUs = [
  "Years of practical experience in truck radiator solutions",
  "Honest advice, no unnecessary replacements",
  "Local service with personal support and care",
  "Fast turnaround time for urgent repairs",
  "Trusted by regular transport customers and fleet operators",
];

const About = () => {
  return (
    <Layout>
      {/* Hero Section */}
      <section className="bg-primary py-12 lg:py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl lg:text-5xl">
              About Shri Vishwakarma Radiator
            </h1>
            <p className="mt-4 text-lg text-primary-foreground/80 leading-relaxed">
              Trusted truck radiator specialists with years of hands-on experience in sales, repair, and servicing.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container space-y-16">
          {/* Who We Are */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto"
          >
            <SectionHeading title="Who We Are" />
            <div className="mt-6 space-y-4 text-muted-foreground leading-relaxed">
              <p className="text-lg">
                Shri Vishwakarma Radiator is a locally trusted workshop and store specializing in truck radiators, cooling systems, and related spare parts.
              </p>
              <p>
                We work closely with truck owners, transport businesses, and fleet operators to ensure reliable cooling performance and long engine life. Our team brings practical expertise and genuine commitment to every repair, sale, and service.
              </p>
            </div>
          </motion.div>

          {/* What We Do */}
          <div>
            <SectionHeading
              title="What We Do"
              subtitle="Comprehensive radiator solutions for your trucking needs"
            />
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Card className="shadow-soft h-full transition-all hover:shadow-medium hover:scale-[1.02]">
                    <CardContent className="p-6 text-center">
                      <div className="flex justify-center mb-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
                          <service.icon className="h-6 w-6 text-accent" />
                        </div>
                      </div>
                      <h3 className="font-display text-lg font-semibold mb-2">{service.title}</h3>
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Why Choose Us */}
          <div>
            <SectionHeading
              title="Why Choose Us"
              subtitle="What sets us apart in radiator services"
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
              {whyChooseUs.map((point, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="flex items-start gap-3 p-4 rounded-lg bg-card shadow-soft"
                >
                  <CheckCircle2 className="h-5 w-5 text-accent mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground">{point}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Our Mission */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto"
          >
            <SectionHeading title="Our Mission" />
            <div className="mt-6 p-6 rounded-xl bg-card shadow-soft border-l-4 border-accent">
              <p className="text-lg text-muted-foreground leading-relaxed">
                Our mission is to keep trucks running smoothly by providing dependable radiator solutions, quality products, and professional service at fair prices.
              </p>
            </div>
          </motion.div>

          {/* Closing Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center py-8"
          >
            <p className="font-display text-xl font-semibold text-foreground">
              Your truck's cooling system is our responsibility.
            </p>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default About;

