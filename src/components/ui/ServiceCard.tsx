import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface ServiceCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  index?: number;
}

const ServiceCard = ({ icon: Icon, title, description, index = 0 }: ServiceCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -4 }}
      className="group relative overflow-hidden rounded-xl bg-card p-6 shadow-soft transition-all duration-300 hover:shadow-medium"
    >
      {/* Icon Container */}
      <div className="mb-4 inline-flex rounded-xl bg-accent/10 p-3 transition-colors group-hover:bg-accent">
        <Icon className="h-6 w-6 text-accent transition-colors group-hover:text-accent-foreground" />
      </div>

      {/* Content */}
      <h3 className="font-display text-lg font-semibold text-card-foreground mb-2">
        {title}
      </h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>

      {/* Decorative Element */}
      <div className="absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-accent/5 transition-transform duration-500 group-hover:scale-150" />
    </motion.div>
  );
};

export default ServiceCard;