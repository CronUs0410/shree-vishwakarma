import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingCart, Minus, Plus, ChevronLeft, Check, Truck, Shield, RefreshCw } from "lucide-react";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { db } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { getRelatedProducts } from "@/lib/gemini";

interface Product {
  id: string;
  name: string;
  description: string;
  images: string[];
  price: number;
  mrp: number;
  stock: number;
  categoryId: string;
  categoryName: string;
  isActive: boolean;
}

interface Category {
  id: string;
  isActive: boolean;
}

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [product, setProduct] = useState<Product | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<Array<{ id: string; name: string; image: string; price: number; mrp: number; stock?: number }>>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  const { addToCart, loading: cartLoading } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    if (!id) return;

    const unsubProduct = onSnapshot(
      doc(db, "products", id),
      (snap) => {
        if (!snap.exists()) {
          setProduct(null);
          setCategory(null);
          setLoading(false);
          return;
        }

        const data = snap.data() as any;
        const p: Product = {
          id: snap.id,
          name: data.name ?? "",
          description: data.description ?? "",
          images: Array.isArray(data.images) ? data.images : [],
          price: Number(data.price ?? 0),
          mrp: Number(data.mrp ?? 0),
          stock: Number(data.stock ?? 0),
          categoryId: data.categoryId ?? "",
          categoryName: data.categoryName ?? "",
          isActive: !!data.isActive,
        };
        setProduct(p);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to load product", err);
        toast({
          title: "Failed to load product",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
        setLoading(false);
      },
    );

    return () => unsubProduct();
  }, [id]);

  useEffect(() => {
    if (!product?.categoryId) {
      setCategory(null);
      return;
    }

    const unsubCategory = onSnapshot(
      doc(db, "categories", product.categoryId),
      (snap) => {
        if (!snap.exists()) {
          setCategory({ id: product.categoryId, isActive: false });
          return;
        }
        const data = snap.data() as any;
        setCategory({ id: snap.id, isActive: !!data.isActive });
      },
      (err) => {
        console.error("Failed to load category", err);
        setCategory({ id: product.categoryId, isActive: false });
      },
    );

    return () => unsubCategory();
  }, [product?.categoryId]);

  // Fetch all products for recommendations
  useEffect(() => {
    const q = query(collection(db, "products"), where("isActive", "==", true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const products = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            name: data.name ?? "",
            description: data.description ?? "",
            images: Array.isArray(data.images) ? data.images : [],
            price: Number(data.price ?? 0),
            mrp: Number(data.mrp ?? 0),
            stock: Number(data.stock ?? 0),
            categoryId: data.categoryId ?? "",
            categoryName: data.categoryName ?? "",
            isActive: !!data.isActive,
          };
        });
        setAllProducts(products);
      },
      (err) => {
        console.error("Failed to load products for recommendations", err);
      }
    );
    return () => unsub();
  }, []);

  // Get AI recommendations when product and allProducts are available
  useEffect(() => {
    if (!product || !id || allProducts.length === 0) {
      setRelatedProducts([]);
      return;
    }

    const fetchRelated = async () => {
      setLoadingRelated(true);
      try {
        // Prepare products for Gemini (exclude current product)
        const productsForAI = allProducts
          .filter((p) => p.id !== id && p.isActive)
          .map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            categoryName: p.categoryName,
          }));

        if (productsForAI.length === 0) {
          setRelatedProducts([]);
          setLoadingRelated(false);
          return;
        }

        // Get recommended product IDs from Gemini
        const recommendedIds = await getRelatedProducts(productsForAI, id);

        // Map IDs to product objects - if empty, use fallback
        let recommended = allProducts
          .filter((p) => {
            if (p.id === id) return false;
            if (recommendedIds.length > 0) {
              return recommendedIds.includes(p.id);
            }
            return true; // If no recommendations, use all other products
          })
          .slice(0, 4)
          .map((p) => ({
            id: p.id,
            name: p.name,
            image: p.images?.[0] ?? "",
            price: p.price,
            mrp: p.mrp,
            stock: p.stock,
          }));

        // If we don't have enough products, fill with random ones
        if (recommended.length < 4 && productsForAI.length > 0) {
          const existingIds = new Set(recommended.map((p) => p.id));
          const additional = allProducts
            .filter((p) => p.id !== id && !existingIds.has(p.id) && p.isActive)
            .sort(() => 0.5 - Math.random())
            .slice(0, 4 - recommended.length)
            .map((p) => ({
              id: p.id,
              name: p.name,
              image: p.images?.[0] ?? "",
              price: p.price,
              mrp: p.mrp,
              stock: p.stock,
            }));
          recommended = [...recommended, ...additional].slice(0, 4);
        }

        setRelatedProducts(recommended);
      } catch (error) {
        console.error("Failed to get recommendations", error);
        // Fallback: show random products
        const fallback = allProducts
          .filter((p) => p.id !== id && p.isActive)
          .sort(() => 0.5 - Math.random())
          .slice(0, 4)
          .map((p) => ({
            id: p.id,
            name: p.name,
            image: p.images?.[0] ?? "",
            price: p.price,
            mrp: p.mrp,
            stock: p.stock,
          }));
        setRelatedProducts(fallback);
      } finally {
        setLoadingRelated(false);
      }
    };

    fetchRelated();
  }, [product, id, allProducts]);

  const isVisibleToUser = useMemo(() => {
    if (!product) return false;
    if (!product.isActive) return false;
    if (category && !category.isActive) return false;
    return true;
  }, [product, category]);

  const maxAvailable = product?.stock ?? 0;
  const isOutOfStock = maxAvailable === 0;

  const handleIncrease = () => {
    setQuantity((q) => q + 1);
  };

  const handleAddToCart = async () => {
    if (!product) return;
    if (isOutOfStock) return;
    if (quantity > maxAvailable) {
      toast({
        title: `Only ${maxAvailable} items available in stock`,
        variant: "destructive",
      });
      setQuantity(Math.max(1, maxAvailable));
      return;
    }

    await addToCart(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        mrp: product.mrp,
        image: product.images?.[0] ?? "",
      },
      quantity,
    );
  };

  const handleOrderNow = () => {
    if (!product) return;
    if (isOutOfStock) return;

    // Validate quantity vs stock
    if (quantity > maxAvailable) {
      toast({
        title: `Only ${maxAvailable} items available`,
        variant: "destructive",
      });
      setQuantity(Math.max(1, maxAvailable));
      return;
    }

    // Check if user is logged in
    if (!user) {
      // Redirect to login with return path
      navigate(`/login?redirect=/products/${id}`);
      return;
    }

    // Navigate to checkout with buynow mode
    navigate(`/checkout?mode=buynow&productId=${product.id}&qty=${quantity}`);
  };

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        {/* Breadcrumb */}
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-accent transition-colors mb-8"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Products
        </Link>

        {loading || !product || !isVisibleToUser ? (
          <div className="mt-12 rounded-2xl bg-card p-12 text-center shadow-soft border border-border">
            <h1 className="font-display text-3xl font-bold text-foreground">Product not found</h1>
            <p className="mt-3 text-muted-foreground">This product is not available yet.</p>
            <Link to="/products" className="inline-block mt-8">
              <Button variant="outline" size="lg">Back to Products</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
              {/* Image Gallery */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
                className="space-y-"
              >
                {/* Main Image */}
                <div className="relative overflow-hidden rounded-2xl bg-muted aspect-square shadow-medium group">
                  <img
                    src={product.images[selectedImage]}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {Math.round(((product.mrp - product.price) / product.mrp) * 100) > 0 && (
                    <Badge className="absolute left-4 top-4 bg-accent text-accent-foreground text-sm font-bold px-3 py-1.5 shadow-lg">
                      {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
                    </Badge>
                  )}
                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                {/* Thumbnails */}
                {product.images.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto py-2">
                    {product.images.map((image, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedImage(index)}
                        className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border-2 ring-2 ring-transparent transition-all duration-300 ${
                          selectedImage === index
                            ? "border-accent ring-accent/30"
                            : "border-border hover:border-accent/50"
                        }`}
                      >
                        <img
                          src={image}
                          alt={`${product.name} view ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {selectedImage === index && (
                          <div className="absolute inset-0 bg-accent/10" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* Product Info */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col space-y-6"
              >
                <div className="space-y-4">
                  <Badge variant="secondary" className="w-fit text-sm px-3 py-1.5">
                    {product.categoryName}
                  </Badge>

                  <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl leading-tight">
                    {product.name}
                  </h1>

                  {/* Price */}
                  <div className="flex flex-wrap items-baseline gap-3 pt-2">
                    <span className="font-display text-4xl font-bold text-accent">
                      ₹{product.price.toLocaleString()}
                    </span>
                    {product.mrp > product.price && (
                      <>
                        <span className="text-xl text-muted-foreground line-through">
                          ₹{product.mrp.toLocaleString()}
                        </span>
                        <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                          Save ₹{(product.mrp - product.price).toLocaleString()}
                        </Badge>
                      </>
                    )}
                  </div>

                  {/* Stock Status */}
                  <div className="flex items-center gap-3 pt-2">
                    {!isOutOfStock ? (
                      <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2">
                        <Check className="h-5 w-5 text-success" />
                        <span className="text-sm font-semibold text-success">In Stock</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2">
                        <span className="text-sm font-semibold text-destructive">Out of Stock</span>
                      </div>
                    )}
                    {!isOutOfStock && maxAvailable <= 10 && (
                      <span className="text-sm font-medium text-muted-foreground">
                        Only {maxAvailable} left
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="rounded-xl bg-muted/50 p-6 border border-border">
                  <h3 className="font-semibold text-foreground mb-2">Description</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {product.description}
                  </p>
                </div>

                {/* Quantity & Actions */}
                <div className="space-y-6 pt-6 border-t border-border">
                  {/* Quantity Selector */}
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold text-foreground">Quantity:</span>
                    <div className="flex items-center rounded-xl border-2 border-border overflow-hidden">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="p-3 hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={quantity <= 1}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-16 text-center font-bold text-lg">{quantity}</span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="p-3 hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={isOutOfStock}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-3 sm:flex-row pt-2">
                    <Button
                      size="lg"
                      className="flex-1 gap-2 h-12 text-base font-semibold"
                      disabled={isOutOfStock}
                      onClick={handleAddToCart}
                    >
                      <ShoppingCart className="h-5 w-5" />
                      Add to Cart
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="flex-1 h-12 text-base font-semibold border-2 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                      disabled={isOutOfStock}
                      onClick={handleOrderNow}
                    >
                      Order Now
                    </Button>
                  </div>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
                  {[
                    { icon: Truck, label: "Fast Delivery", desc: "Quick shipping" },
                    { icon: Shield, label: "Warranty", desc: "Quality assured" },
                    { icon: RefreshCw, label: "Easy Returns", desc: "Hassle-free" },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col items-center gap-2 text-center p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="p-2 rounded-lg bg-accent/10">
                        <item.icon className="h-5 w-5 text-accent" />
                      </div>
                      <span className="text-xs font-semibold text-foreground">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Related Products */}
            {relatedProducts.length > 0 && (
              <section className="mt-20 lg:mt-28 pt-12 border-t border-border">
                <div className="mb-8">
                  <SectionHeading
                    title="You May Also Like"
                    subtitle=" Our Recommendations based on this product"
                  />
                </div>
                {loadingRelated ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-96 bg-muted animate-pulse rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {relatedProducts.map((product) => (
                      <ProductCard key={product.id} {...product} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default ProductDetails;