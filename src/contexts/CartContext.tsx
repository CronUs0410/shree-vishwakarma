import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type DocumentReference,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  mrp: number;
  image: string;
  quantity: number;
};

type FirestoreCartItem = {
  productId: string;
  quantity: number;
  priceSnapshot: number;
  mrpSnapshot: number;
  name: string;
  image: string;
};

type FirestoreCartDoc = {
  items: FirestoreCartItem[];
  updatedAt?: unknown;
};

type AddToCartProduct = {
  id: string;
  name: string;
  price: number;
  mrp: number;
  image: string;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  loading: boolean;
  addToCart: (product: AddToCartProduct, qty?: number) => Promise<void>;
  updateQuantity: (productId: string, qty: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  syncGuestCartToUser: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

const LOCAL_STORAGE_KEY = "svr_cart";

function safeParseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as any;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((i) => ({
        productId: String(i.productId ?? ""),
        name: String(i.name ?? ""),
        price: Number(i.price ?? 0),
        mrp: Number(i.mrp ?? 0),
        image: String(i.image ?? ""),
        quantity: Number(i.quantity ?? 0),
      }))
      .filter((i) => i.productId && i.quantity > 0);
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
}

async function getLatestStock(productId: string): Promise<number> {
  const snap = await getDoc(doc(db, "products", productId));
  if (!snap.exists()) return 0;
  const data = snap.data() as any;
  return Number(data.stock ?? 0);
}

function toCartItemFromProduct(product: AddToCartProduct, qty: number): CartItem {
  return {
    productId: product.id,
    name: product.name,
    price: product.price,
    mrp: product.mrp,
    image: product.image,
    quantity: qty,
  };
}

function toFirestoreCartItems(items: CartItem[]): FirestoreCartItem[] {
  return items.map((i) => ({
    productId: i.productId,
    quantity: i.quantity,
    priceSnapshot: i.price,
    mrpSnapshot: i.mrp,
    name: i.name,
    image: i.image,
  }));
}

function fromFirestoreCartItems(items: FirestoreCartItem[]): CartItem[] {
  return (items ?? [])
    .map((i) => ({
      productId: i.productId,
      quantity: Number(i.quantity ?? 0),
      price: Number(i.priceSnapshot ?? 0),
      mrp: Number(i.mrpSnapshot ?? 0),
      name: String(i.name ?? ""),
      image: String(i.image ?? ""),
    }))
    .filter((i) => i.productId && i.quantity > 0);
}

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => safeParseCart(localStorage.getItem(LOCAL_STORAGE_KEY)));
  const [loading, setLoading] = useState(false);

  const hasSyncedGuestRef = useRef(false);

  const cartRef: DocumentReference<FirestoreCartDoc> | null = useMemo(() => {
    if (!user) return null;
    return doc(db, "carts", user.uid) as DocumentReference<FirestoreCartDoc>;
  }, [user]);

  useEffect(() => {
    if (!user) {
      hasSyncedGuestRef.current = false;
      const guest = safeParseCart(localStorage.getItem(LOCAL_STORAGE_KEY));
      setItems(guest);
      return;
    }

    if (!cartRef) return;

    const unsub = onSnapshot(
      cartRef,
      (snap) => {
        const data = snap.exists() ? (snap.data() as FirestoreCartDoc) : null;
        const next = fromFirestoreCartItems(data?.items ?? []);
        setItems(next);
      },
      (err) => {
        console.error("Failed to load cart", err);
      },
    );

    return () => unsub();
  }, [user, cartRef]);

  const persist = async (next: CartItem[]) => {
    setItems(next);

    if (!user) {
      writeGuestCart(next);
      return;
    }

    if (!cartRef) return;

    await setDoc(
      cartRef,
      {
        items: toFirestoreCartItems(next),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  };

  const addToCart = async (product: AddToCartProduct, qty: number = 1) => {
    if (qty <= 0) return;

    setLoading(true);
    try {
      const stock = await getLatestStock(product.id);

      const existing = items.find((i) => i.productId === product.id);
      const currentQty = existing?.quantity ?? 0;
      const desired = currentQty + qty;

      if (desired > stock) {
        toast({
          title: `Only ${stock} items in stock`,
          variant: "destructive",
        });
        return;
      }

      const next = existing
        ? items.map((i) => (i.productId === product.id ? { ...i, quantity: desired } : i))
        : [...items, toCartItemFromProduct(product, qty)];

      await persist(next);
      toast({ title: "Added to cart" });
    } catch (err: any) {
      console.error("Failed to add to cart", err);
      toast({
        title: "Failed to add to cart",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId: string, qty: number) => {
    if (qty <= 0) {
      await removeFromCart(productId);
      return;
    }

    setLoading(true);
    try {
      const stock = await getLatestStock(productId);
      if (qty > stock) {
        toast({
          title: `Only ${stock} items in stock`,
          variant: "destructive",
        });

        const current = items.find((i) => i.productId === productId);
        const rollbackQty = Math.max(1, Math.min(stock, current?.quantity ?? 1));
        const rolled = items.map((i) => (i.productId === productId ? { ...i, quantity: rollbackQty } : i));
        await persist(rolled);
        return;
      }

      const next = items.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i));
      await persist(next);
    } catch (err: any) {
      console.error("Failed to update quantity", err);
      toast({
        title: "Failed to update cart",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (productId: string) => {
    setLoading(true);
    try {
      const next = items.filter((i) => i.productId !== productId);
      await persist(next);
    } catch (err: any) {
      console.error("Failed to remove item", err);
      toast({
        title: "Failed to update cart",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    setLoading(true);
    try {
      await persist([]);
      if (!user) localStorage.removeItem(LOCAL_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  };

  const syncGuestCartToUser = async () => {
    if (!user) return;
    if (hasSyncedGuestRef.current) return;

    const guest = safeParseCart(localStorage.getItem(LOCAL_STORAGE_KEY));
    if (guest.length === 0) {
      hasSyncedGuestRef.current = true;
      return;
    }

    setLoading(true);
    try {
      const ref = doc(db, "carts", user.uid) as DocumentReference<FirestoreCartDoc>;
      const snap = await getDoc(ref);
      const serverItems = snap.exists() ? fromFirestoreCartItems((snap.data() as FirestoreCartDoc).items ?? []) : [];

      const merged = new Map<string, CartItem>();
      for (const it of serverItems) merged.set(it.productId, it);

      for (const g of guest) {
        const existing = merged.get(g.productId);
        const desired = (existing?.quantity ?? 0) + g.quantity;
        const stock = await getLatestStock(g.productId);
        const finalQty = Math.min(desired, stock);
        if (finalQty <= 0) continue;

        merged.set(g.productId, {
          productId: g.productId,
          name: existing?.name ?? g.name,
          price: existing?.price ?? g.price,
          mrp: existing?.mrp ?? g.mrp,
          image: existing?.image ?? g.image,
          quantity: finalQty,
        });
      }

      const next = Array.from(merged.values());

      await setDoc(
        ref,
        {
          items: toFirestoreCartItems(next),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      localStorage.removeItem(LOCAL_STORAGE_KEY);
      hasSyncedGuestRef.current = true;
      toast({ title: "Cart synced" });
    } catch (err: any) {
      console.error("Failed to sync cart", err);
      toast({
        title: "Failed to sync cart",
        description: err?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void syncGuestCartToUser();
  }, [user]);

  const itemCount = useMemo(() => items.reduce((acc, i) => acc + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((acc, i) => acc + i.price * i.quantity, 0), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      loading,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      syncGuestCartToUser,
    }),
    [items, itemCount, subtotal, loading],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
