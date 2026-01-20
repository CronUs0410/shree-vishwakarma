import { motion } from "framer-motion";
import { ShoppingCart, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";

interface ProductCardProps {
  id: string;
  name: string;
  image: string;
  price: number;
  mrp: number;
  stock?: number;
}

const ProductCard = ({ id, name, image, price, mrp, stock = 0 }: ProductCardProps) => {
  const discount = Math.round(((mrp - price) / mrp) * 100);
  const isOutOfStock = stock === 0;
  const isLowStock = stock > 0 && stock <= 10;

  const { addToCart, loading } = useCart();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="group relative overflow-hidden rounded-xl bg-card shadow-soft transition-all duration-300 hover:shadow-medium"
    >
      {/* Discount Badge */}
      {discount > 0 && (
        <div className="absolute left-3 top-3 z-10 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
          {discount}% OFF
        </div>
      )}

      {/* Stock Badge */}
      {isOutOfStock && (
        <div className="absolute right-3 top-3 z-10 rounded-full bg-destructive px-2.5 py-1 text-xs font-bold text-destructive-foreground">
          Out of Stock
        </div>
      )}

      {/* Image Container */}
      <Link to={`/products/${id}`} className="block overflow-hidden">
        <div className="relative aspect-square overflow-hidden bg-muted">
          <img
            src={image}
            alt={name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          {/* Hover Overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-primary/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <Button variant="secondary" size="sm" className="gap-2">
              <Eye className="h-4 w-4" />
              Quick View
            </Button>
          </div>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        <Link to={`/products/${id}`}>
          <h3 className="font-display text-sm font-semibold text-card-foreground line-clamp-2 hover:text-accent transition-colors">
            {name}
          </h3>
        </Link>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-display text-lg font-bold text-accent">
            ₹{price.toLocaleString()}
          </span>
          {mrp > price && (
            <span className="text-sm text-muted-foreground line-through">
              ₹{mrp.toLocaleString()}
            </span>
          )}
        </div>

        {isLowStock && (
          <div className="mt-1 text-xs font-medium text-muted-foreground">
            Only {stock} left in stock
          </div>
        )}

        <Button
          className="mt-3 w-full gap-2"
          size="sm"
          disabled={isOutOfStock || loading}
          onClick={() =>
            addToCart({
              id,
              name,
              price,
              mrp,
              image,
            })
          }
        >
          <ShoppingCart className="h-4 w-4" />
          {isOutOfStock ? "Out of Stock" : "Add to Cart"}
        </Button>
      </div>
    </motion.div>
  );
};

export default ProductCard;