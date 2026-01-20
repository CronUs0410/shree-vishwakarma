import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Layout from "@/components/layout/Layout";
import { useCart } from "@/contexts/CartContext";

const Cart = () => {
  const { items: cartItems, subtotal, itemCount, loading, updateQuantity, removeFromCart } = useCart();

  const savings = cartItems.reduce((acc, item) => acc + (item.mrp - item.price) * item.quantity, 0);
  const deliveryCharge = subtotal > 5000 ? 0 : 30;
  const total = subtotal + deliveryCharge;

  return (
    <Layout>
      <div className="container py-8 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            Shopping Cart
          </h1>
          <p className="mt-2 text-muted-foreground">
            {itemCount} items in your cart
          </p>
        </motion.div>

        {cartItems.length > 0 ? (
          <div className="mt-8 grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item, index) => (
                <motion.div
                  key={item.productId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="flex gap-4 rounded-xl bg-card p-4 shadow-soft sm:p-6"
                >
                  {/* Product Image */}
                  <Link to={`/products/${item.productId}`} className="shrink-0">
                    <div className="h-24 w-24 overflow-hidden rounded-lg bg-muted sm:h-32 sm:w-32">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </Link>

                  {/* Product Details */}
                  <div className="flex flex-1 flex-col">
                    <Link to={`/products/${item.productId}`}>
                      <h3 className="font-display font-semibold text-card-foreground hover:text-accent transition-colors line-clamp-2">
                        {item.name}
                      </h3>
                    </Link>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display text-lg font-bold text-accent">
                        ₹{item.price.toLocaleString()}
                      </span>
                      <span className="text-sm text-muted-foreground line-through">
                        ₹{item.mrp.toLocaleString()}
                      </span>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-4">
                      {/* Quantity Controls */}
                      <div className="flex items-center rounded-lg border border-border">
                        <button
                          className="p-2 hover:bg-muted transition-colors"
                          disabled={loading}
                          onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-10 text-center font-medium">{item.quantity}</span>
                        <button
                          className="p-2 hover:bg-muted transition-colors"
                          disabled={loading}
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Remove Button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={loading}
                        onClick={() => removeFromCart(item.productId)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-fit rounded-xl bg-card p-6 shadow-soft lg:sticky lg:top-24"
            >
              <h2 className="font-display text-lg font-semibold text-card-foreground">
                Order Summary
              </h2>

              <div className="mt-6 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery</span>
                  <span className="font-medium">
                    {deliveryCharge === 0 ? (
                      <span className="text-success">FREE</span>
                    ) : (
                      `₹${deliveryCharge}`
                    )}
                  </span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">You Save</span>
                    <span className="font-medium text-success">₹{savings.toLocaleString()}</span>
                  </div>
                )}

                <div className="border-t border-border pt-4">
                  <div className="flex justify-between">
                    <span className="font-display font-semibold">Total</span>
                    <span className="font-display text-xl font-bold text-accent">
                      ₹{total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {deliveryCharge > 0 && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Add ₹{(5000 - subtotal).toLocaleString()} more for free delivery
                </p>
              )}

              <Link to="/checkout" className="block mt-6">
                <Button className="w-full gap-2" size="lg">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>

              <Link to="/products" className="block mt-3">
                <Button variant="outline" className="w-full">
                  Continue Shopping
                </Button>
              </Link>
            </motion.div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-16 flex flex-col items-center text-center"
          >
            <div className="rounded-full bg-muted p-6">
              <ShoppingBag className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="mt-6 font-display text-xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-muted-foreground">
              Looks like you haven't added anything to your cart yet.
            </p>
            <Link to="/products" className="mt-6">
              <Button className="gap-2">
                Browse Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        )}
      </div>
    </Layout>
  );
};

export default Cart;