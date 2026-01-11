import { useState } from "react";
import { motion } from "framer-motion";
import { Filter, Grid3X3, LayoutList, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Layout from "@/components/layout/Layout";
import ProductCard from "@/components/ui/ProductCard";
import SectionHeading from "@/components/ui/SectionHeading";
import { sanitizeSearchQuery } from "@/lib/validations";
import productRadiator from "@/assets/product-radiator-1.jpg";
import productCoolant from "@/assets/product-coolant.jpg";
import productOil from "@/assets/product-oil.jpg";
import productSpares from "@/assets/product-spares.jpg";

// Categories - will be fetched from backend
const categories = [
  { id: "all", name: "All Products" },
  { id: "radiators", name: "Radiators" },
  { id: "coolants", name: "Coolants" },
  { id: "oils", name: "Oils & Lubricants" },
  { id: "spares", name: "Spare Parts" },
];

// Sample products - will be fetched from Firestore
const sampleProducts = [
  { id: "1", name: "Heavy Duty Truck Radiator - Universal Fit", image: productRadiator, price: 12500, mrp: 15000, category: "radiators" },
  { id: "2", name: "Premium Engine Coolant 5L - Long Life Formula", image: productCoolant, price: 850, mrp: 1000, category: "coolants" },
  { id: "3", name: "Diesel Engine Oil 15W-40 - 7L Pack", image: productOil, price: 2200, mrp: 2500, category: "oils" },
  { id: "4", name: "Radiator Hose & Clamp Kit - Complete Set", image: productSpares, price: 450, mrp: 600, category: "spares" },
  { id: "5", name: "Aluminum Core Radiator - Tata Prima", image: productRadiator, price: 18500, mrp: 22000, category: "radiators" },
  { id: "6", name: "Concentrated Coolant 1L - Red Formula", image: productCoolant, price: 320, mrp: 400, category: "coolants" },
  { id: "7", name: "Transmission Fluid ATF - 4L", image: productOil, price: 1800, mrp: 2100, category: "oils" },
  { id: "8", name: "Thermostat Assembly - Universal", image: productSpares, price: 650, mrp: 800, category: "spares", inStock: false },
];

const Products = () => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Sanitize search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeSearchQuery(e.target.value);
    setSearchQuery(sanitized);
  };

  const filteredProducts = sampleProducts.filter((product) => {
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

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
                <ProductCard key={product.id} {...product} />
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
