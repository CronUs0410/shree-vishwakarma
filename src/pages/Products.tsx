import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Filter, Search, X } from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { sanitizeSearchQuery } from "@/lib/validations";
import { db } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  mrp: number;
  stock: number;
  images: string[];
}

const Products = () => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Sanitize search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeSearchQuery(e.target.value);
    setSearchQuery(sanitized);
  };

  useEffect(() => {
    const catsQ = collection(db, "categories");
    const unsubCats = onSnapshot(
      catsQ,
      (snap) => {
        const next = snap.docs
          .map((d) => {
            const data = d.data() as { name?: string; isActive?: boolean };
            return {
              id: d.id,
              name: data.name ?? "",
              isActive: !!data.isActive,
            };
          })
          .filter((c) => c.isActive)
          .map(({ id, name }) => ({ id, name }))
          .sort((a, b) => a.name.localeCompare(b.name));

        setCategories(next);
      },
      (err) => {
        console.error("Failed to load categories", err);
        toast({
          title: "Failed to load categories",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    const productsQ = query(collection(db, "products"), where("isActive", "==", true));
    const unsubProducts = onSnapshot(
      productsQ,
      (snap) => {
        setProducts(
          snap.docs.map((d) => {
            const data = d.data() as any;
            return {
              id: d.id,
              name: data.name ?? "",
              categoryId: data.categoryId ?? "",
              price: Number(data.price ?? 0),
              mrp: Number(data.mrp ?? 0),
              stock: Number(data.stock ?? 0),
              images: Array.isArray(data.images) ? data.images : [],
            };
          }),
        );
      },
      (err) => {
        console.error("Failed to load products", err);
        toast({
          title: "Failed to load products",
          description: err?.message ?? "Please try again.",
          variant: "destructive",
        });
      },
    );

    return () => {
      unsubCats();
      unsubProducts();
    };
  }, []);

  const activeCategoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return products.filter((product) => {
      if (!activeCategoryIds.has(product.categoryId)) return false;
      const matchesCategory = selectedCategory === "all" || product.categoryId === selectedCategory;
      const matchesSearch = !searchQuery || product.name.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategoryIds, selectedCategory, searchQuery]);

  return (
    <Layout>
      {/* Page Header */}
      <section className="bg-primary py-12 lg:py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl">
              Our Products
            </h1>
            <p className="mt-2 text-primary-foreground/70">
              Quality radiators, coolants, oils, and spare parts
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8 lg:py-12">
        <div className="container">
          {/* Filters Bar */}
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products..."
                value={searchQuery}
                onChange={handleSearchChange}
                maxLength={100}
                className="pl-10"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </button>
              )}
            </div>

            {/* Category Filter - Desktop */}
            <div className="hidden lg:flex lg:items-center lg:gap-2">
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.id)}
                  className={selectedCategory === category.id ? "bg-accent hover:bg-accent/90" : ""}
                >
                  {category.name}
                </Button>
              ))}
            </div>

            {/* Mobile Filter Toggle */}
            <Button
              variant="outline"
              className="lg:hidden gap-2"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
            >
              <Filter className="h-4 w-4" />
              Filter
            </Button>
          </div>

          {/* Mobile Categories */}
          {isFilterOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 flex flex-wrap gap-2 lg:hidden"
            >
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.id)}
                  className={selectedCategory === category.id ? "bg-accent hover:bg-accent/90" : ""}
                >
                  {category.name}
                </Button>
              ))}
            </motion.div>
          )}

          {/* Results Count */}
          <div className="mb-6 text-sm text-muted-foreground">
            Showing {filteredProducts.length} products
          </div>

          {/* Products Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  image={product.images?.[0] ?? ""}
                  price={product.price}
                  mrp={product.mrp}
                  stock={product.stock}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="text-muted-foreground">No products found matching your criteria.</p>
              <Button
                variant="link"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="mt-2"
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Products;
