import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingCart, Minus, Plus, ChevronLeft, Check, Truck, Shield, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import SectionHeading from "@/components/ui/SectionHeading";
import productRadiator from "@/assets/product-radiator-1.jpg";
import productCoolant from "@/assets/product-coolant.jpg";
import productOil from "@/assets/product-oil.jpg";
import productSpares from "@/assets/product-spares.jpg";

// Sample product data - will be fetched from Firestore
const sampleProduct = {
  id: "1",
  name: "Heavy Duty Truck Radiator - Universal Fit",
  description: "Premium quality aluminum core radiator designed for heavy-duty trucks. Features enhanced cooling capacity, corrosion-resistant construction, and universal mounting points for easy installation. Suitable for long-haul trucking and demanding conditions.",
  images: [productRadiator, productRadiator, productRadiator],
  price: 12500,
  mrp: 15000,
  inStock: true,
  category: "Radiators",
  features: [
    "Aluminum core for superior heat dissipation",
    "Brass tanks for durability",
    "Universal fit for most truck models",
    "Pressure tested for leak-free performance",
    "1 Year warranty included",
  ],
};

const relatedProducts = [
  { id: "2", name: "Premium Engine Coolant 5L", image: productCoolant, price: 850, mrp: 1000 },
  { id: "4", name: "Radiator Hose & Clamp Kit", image: productSpares, price: 450, mrp: 600 },
  { id: "3", name: "Diesel Engine Oil 15W-40", image: productOil, price: 2200, mrp: 2500 },
  { id: "5", name: "Aluminum Core Radiator - Tata Prima", image: productRadiator, price: 18500, mrp: 22000 },
];

const ProductDetails = () => {
  const { id } = useParams();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const product = sampleProduct; // Will be fetched based on id
  const discount = Math.round(((product.mrp - product.price) / product.mrp) * 100);

  return (
    <Layout>
      <div className="container py-6 lg:py-10">
        {/* Breadcrumb */}
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Products
        </Link>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Image Gallery */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Main Image */}
            <div className="relative overflow-hidden rounded-xl bg-muted aspect-square">
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              {discount > 0 && (
                <Badge className="absolute left-4 top-4 bg-accent text-accent-foreground">
                  {discount}% OFF
                </Badge>
              )}
            </div>

            {/* Thumbnails */}
            <div className="mt-4 flex gap-3">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`relative h-20 w-20 overflow-hidden rounded-lg border-2 transition-colors ${
                    selectedImage === index ? "border-accent" : "border-transparent"
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} view ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </motion.div>

          {/* Product Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col"
          >
            <Badge variant="secondary" className="w-fit mb-4">
              {product.category}
            </Badge>

            <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              {product.name}
            </h1>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-accent">
                ₹{product.price.toLocaleString()}
              </span>
              {product.mrp > product.price && (
                <span className="text-lg text-muted-foreground line-through">
                  ₹{product.mrp.toLocaleString()}
                </span>
              )}
              {discount > 0 && (
                <span className="text-sm font-medium text-success">
                  Save ₹{(product.mrp - product.price).toLocaleString()}
                </span>
              )}
            </div>

            {/* Stock Status */}
            <div className="mt-4 flex items-center gap-2">
              {product.inStock ? (
                <>
                  <Check className="h-5 w-5 text-success" />
                  <span className="text-sm font-medium text-success">In Stock</span>
                </>
              ) : (
                <span className="text-sm font-medium text-destructive">Out of Stock</span>
              )}
            </div>

            {/* Description */}
            <p className="mt-6 text-muted-foreground leading-relaxed">
              {product.description}
            </p>

            {/* Features */}
            <ul className="mt-6 space-y-2">
              {product.features.map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <Check className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {/* Quantity & Actions */}
            <div className="mt-8 space-y-4">
              {/* Quantity Selector */}
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">Quantity:</span>
                <div className="flex items-center rounded-lg border border-border">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 hover:bg-muted transition-colors"
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2 hover:bg-muted transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className="flex-1 gap-2" disabled={!product.inStock}>
                  <ShoppingCart className="h-5 w-5" />
                  Add to Cart
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                  disabled={!product.inStock}
                >
                  Order Now
                </Button>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6">
              {[
                { icon: Truck, label: "Fast Delivery" },
                { icon: Shield, label: "Warranty" },
                { icon: RefreshCw, label: "Easy Returns" },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-2 text-center">
                  <item.icon className="h-6 w-6 text-accent" />
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Related Products */}
        <section className="mt-16 lg:mt-24">
          <SectionHeading
            title="You May Also Like"
            subtitle="Related products that complement your purchase"
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((product) => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default ProductDetails;