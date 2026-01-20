import express from "express";
import cors from "cors";
import crypto from "crypto";
import admin from "firebase-admin";

const app = express();
app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

if (admin.apps.length === 0) {
  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawServiceAccount) {
    let parsed;
    try {
      parsed = JSON.parse(rawServiceAccount);
    } catch {
      throw new Error("Invalid FIREBASE_SERVICE_ACCOUNT_JSON (must be valid JSON string)");
    }

    admin.initializeApp({
      credential: admin.credential.cert(parsed),
    });
  } else {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
  }
}

const firestore = admin.firestore();

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME ?? "dcxzvkwj3";
const API_KEY = process.env.CLOUDINARY_API_KEY ?? "527748549195213";
const API_SECRET = process.env.CLOUDINARY_API_SECRET ?? "wiECBRWBu_Kkk9E1aZ3quvxq_9M";

function signCloudinaryParams(params, apiSecret) {
  const keys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort();

  const toSign = keys.map((k) => `${k}=${params[k]}`).join("&");

  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}

app.post("/cloudinary-sign", (req, res) => {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = typeof req.body?.folder === "string" && req.body.folder ? req.body.folder : "products";

  const signature = signCloudinaryParams({ folder, timestamp }, API_SECRET);

  res.json({
    cloudName: CLOUD_NAME,
    apiKey: API_KEY,
    timestamp,
    signature,
    folder,
  });
});

async function requireAuth(req, res, next) {
  try {
    const authHeader = String(req.headers.authorization ?? "");
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = match?.[1];
    if (!token) return res.status(401).json({ error: "Missing Authorization Bearer token" });

    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    return next();
  } catch (err) {
    const isProd = String(process.env.NODE_ENV ?? "").toLowerCase() === "production";
    const message = err instanceof Error ? err.message : "Unauthorized";
    console.error("Auth failed", message);
    return res.status(401).json({
      error: isProd ? "Unauthorized" : `Unauthorized: ${message}`,
    });
  }
}

async function requireAdmin(req, res, next) {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Unauthorized" });

    const snap = await firestore.doc(`users/${uid}`).get();
    const role = snap.exists ? String(snap.data()?.role ?? "") : "";
    if (role !== "admin") return res.status(403).json({ error: "Forbidden" });
    return next();
  } catch (err) {
    console.error("Admin check failed", err);
    return res.status(403).json({ error: "Forbidden" });
  }
}

app.post("/place-cod-order", requireAuth, async (req, res) => {
  const uid = req.user.uid;
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const addressSnapshot = req.body?.addressSnapshot ?? null;
  const subtotal = Number(req.body?.subtotal ?? 0);
  const deliveryCharge = Number(req.body?.deliveryCharge ?? 0);
  const totalAmount = Number(req.body?.totalAmount ?? subtotal + deliveryCharge);

  if (items.length === 0) return res.status(400).json({ error: "No items" });
  if (!addressSnapshot) return res.status(400).json({ error: "Missing addressSnapshot" });

  try {
    const orderRef = firestore.collection("orders").doc();

    await firestore.runTransaction(async (tx) => {
      // ============================================
      // PREPARE: No Firestore operations here
      // ============================================
      
      // Step 1: Aggregate quantities by product
      const qtyByProduct = new Map();
      for (const item of items) {
        const productId = String(item?.productId ?? "");
        const qty = Number(item?.quantity ?? 0);
        if (!productId || qty <= 0) {
          throw new Error("Invalid order items");
        }
        const existingQty = qtyByProduct.get(productId) ?? 0;
        qtyByProduct.set(productId, existingQty + qty);
      }

      // Step 2: Prepare all product document references
      const productRefsMap = new Map();
      for (const [productId] of qtyByProduct) {
        const ref = firestore.collection("products").doc(productId);
        productRefsMap.set(productId, ref);
      }

      // ============================================
      // PHASE 1: ALL READS - Must complete before any writes
      // ============================================
      
      const stockByProduct = new Map();
      // Read all product documents sequentially
      for (const [productId, productRef] of productRefsMap) {
        const productSnap = await tx.get(productRef);
        if (!productSnap.exists) {
          throw new Error(`Product not found: ${productId}`);
        }
        const currentStock = Number(productSnap.data()?.stock ?? 0);
        stockByProduct.set(productId, currentStock);
      }

      // ============================================
      // VALIDATE: No Firestore operations here
      // ============================================
      
      // Check stock availability for all products
      for (const [productId, requestedQty] of qtyByProduct) {
        const availableStock = stockByProduct.get(productId) ?? 0;
        if (availableStock < requestedQty) {
          throw new Error("Insufficient stock");
        }
      }

      // ============================================
      // PHASE 2: ALL WRITES - Only after all reads complete
      // ============================================
      
      // Update stock for all products
      for (const [productId, requestedQty] of qtyByProduct) {
        const currentStock = stockByProduct.get(productId) ?? 0;
        const newStock = currentStock - requestedQty;
        const productRef = productRefsMap.get(productId);
        tx.update(productRef, { stock: newStock });
      }

      // Create order document
      tx.set(orderRef, {
        userId: uid,
        items,
        addressSnapshot,
        paymentMethod: "COD",
        subtotal,
        deliveryCharge,
        totalAmount,
        status: "placed",
        stockDeducted: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      
      // ============================================
      // Transaction ends here - no more Firestore ops
      // ============================================
    });

    return res.json({ orderId: orderRef.id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transaction failed";
    console.error("place-cod-order failed", err);
    
    // Check for insufficient stock error (may include product ID)
    if (msg.includes("Insufficient stock")) {
      return res.status(409).json({ error: "Insufficient stock" });
    }
    
    return res.status(500).json({ error: msg });
  }
});

app.post("/admin/cancel-order", requireAuth, requireAdmin, async (req, res) => {
  const orderId = String(req.body?.orderId ?? "");
  if (!orderId) return res.status(400).json({ error: "Missing orderId" });

  try {
    const orderRef = firestore.collection("orders").doc(orderId);

    await firestore.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("Order not found");

      const data = orderSnap.data() ?? {};
      const alreadyRestored = data.stockRestored === true;
      const orderItems = Array.isArray(data.items) ? data.items : [];

      if (!alreadyRestored) {
        const qtyByProduct = new Map();
        for (const item of orderItems) {
          const productId = String(item?.productId ?? "");
          const qty = Number(item?.quantity ?? 0);
          if (!productId || qty <= 0) continue;
          const existingQty = qtyByProduct.get(productId) ?? 0;
          qtyByProduct.set(productId, existingQty + qty);
        }

        const productRefsMap = new Map();
        for (const [productId] of qtyByProduct) {
          productRefsMap.set(productId, firestore.collection("products").doc(productId));
        }

        const stockByProduct = new Map();
        for (const [productId, productRef] of productRefsMap) {
          const productSnap = await tx.get(productRef);
          if (!productSnap.exists) {
            stockByProduct.set(productId, null);
            continue;
          }
          stockByProduct.set(productId, Number(productSnap.data()?.stock ?? 0));
        }

        for (const [productId, qty] of qtyByProduct) {
          const productRef = productRefsMap.get(productId);
          const currentStock = stockByProduct.get(productId);
          if (!productRef || currentStock === null) continue;
          tx.update(productRef, { stock: currentStock + qty });
        }
      }

      tx.update(orderRef, {
        status: "cancelled",
        stockRestored: true,
        cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transaction failed";
    console.error("admin/cancel-order failed", err);
    return res.status(500).json({ error: msg });
  }
});

app.post("/cancel-order", requireAuth, async (req, res) => {
  const uid = req.user?.uid;
  const orderId = String(req.body?.orderId ?? "");
  if (!uid) return res.status(401).json({ error: "Unauthorized" });
  if (!orderId) return res.status(400).json({ error: "Missing orderId" });

  try {
    const orderRef = firestore.collection("orders").doc(orderId);

    await firestore.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("Order not found");

      const data = orderSnap.data() ?? {};
      const ownerId = String(data.userId ?? "");
      if (ownerId !== uid) throw new Error("Unauthorized");

      const currentStatus = String(data.status ?? "placed").toLowerCase();
      const normalized = currentStatus === "processing" ? "confirmed" : currentStatus;

      if (normalized === "cancelled") {
        return;
      }

      const canCancel = normalized === "placed" || normalized === "confirmed";
      if (!canCancel) {
        throw new Error("Order cannot be cancelled at this stage");
      }

      const alreadyRestored = data.stockRestored === true;
      const orderItems = Array.isArray(data.items) ? data.items : [];

      if (!alreadyRestored) {
        const qtyByProduct = new Map();
        for (const item of orderItems) {
          const productId = String(item?.productId ?? "");
          const qty = Number(item?.quantity ?? 0);
          if (!productId || qty <= 0) continue;
          const existingQty = qtyByProduct.get(productId) ?? 0;
          qtyByProduct.set(productId, existingQty + qty);
        }

        const productRefsMap = new Map();
        for (const [productId] of qtyByProduct) {
          productRefsMap.set(productId, firestore.collection("products").doc(productId));
        }

        const stockByProduct = new Map();
        for (const [productId, productRef] of productRefsMap) {
          const productSnap = await tx.get(productRef);
          if (!productSnap.exists) {
            stockByProduct.set(productId, null);
            continue;
          }
          stockByProduct.set(productId, Number(productSnap.data()?.stock ?? 0));
        }

        for (const [productId, qty] of qtyByProduct) {
          const productRef = productRefsMap.get(productId);
          const currentStock = stockByProduct.get(productId);
          if (!productRef || currentStock === null) continue;
          tx.update(productRef, { stock: currentStock + qty });
        }
      }

      tx.update(orderRef, {
        status: "cancelled",
        stockRestored: true,
        cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transaction failed";
    if (msg === "Unauthorized") return res.status(403).json({ error: "Forbidden" });
    if (msg === "Order cannot be cancelled at this stage") return res.status(409).json({ error: msg });
    console.error("cancel-order failed", err);
    return res.status(500).json({ error: msg });
  }
});

const GEMINI_API_KEY = "AIzaSyBfx6_2q124Oo3CrDOT_pCKkhvDpYofilc";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// Gemini AI endpoint for product recommendations
app.post("/api/get-recommendations", async (req, res) => {
  try {
    const { products, currentProductId, type } = req.body; // type: 'featured' or 'related'
    
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: "Invalid products array" });
    }

    // Prepare product list for Gemini
    const productsList = products.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || "",
      category: p.categoryName || "",
    })).slice(0, 50); // Limit to 50 products for better performance

    let prompt = "";
    if (type === "featured") {
      // For featured products: select best/most popular products
      prompt = `You are analyzing products for a truck radiator business. Here are the available products:

${productsList.map((p, i) => `${i + 1}. ${p.name} (ID: ${p.id}) - ${p.description || p.category}`).join("\n")}

Select the 4 BEST products that would be most attractive to truck owners looking for radiators, coolants, or spare parts. Consider:
- Popular items that truck owners commonly need
- Quality products with good descriptions
- Diverse categories (not all same type)

Respond ONLY with a JSON array of exactly 4 product IDs in this format:
["productId1", "productId2", "productId3", "productId4"]`;
    } else {
      // For related products: find similar to current product
      const currentProduct = products.find((p) => p.id === currentProductId);
      if (!currentProduct) {
        return res.status(400).json({ error: "Current product not found" });
      }

      const otherProducts = products.filter((p) => p.id !== currentProductId);
      prompt = `You are analyzing products for a truck radiator business. A customer is viewing this product:

Product: ${currentProduct.name} (ID: ${currentProduct.id})
Description: ${currentProduct.description || "N/A"}
Category: ${currentProduct.categoryName || "N/A"}

Here are other available products:

${otherProducts.map((p, i) => `${i + 1}. ${p.name} (ID: ${p.id}) - ${p.description || p.category}`).join("\n")}

Select the 4 MOST RELATED products that a customer viewing "${currentProduct.name}" would likely be interested in. Consider:
- Similar category or type
- Complementary products (e.g., if viewing radiator, suggest coolants)
- Products that make sense together

Respond ONLY with a JSON array of exactly 4 product IDs in this format:
["productId1", "productId2", "productId3", "productId4"]`;
    }

    // Call Gemini API
    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API error:", errorText);
      return res.status(500).json({ error: "Failed to get recommendations" });
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    
    // Extract JSON array from response
    const jsonMatch = text.match(/\["[\w-]+"(?:,"[\w-]+")*\]/);
    if (!jsonMatch) {
      console.error("Failed to parse Gemini response:", text);
      // Fallback: return random 4 products
      const shuffled = [...products].sort(() => 0.5 - Math.random());
      return res.json({ productIds: shuffled.slice(0, 4).map((p) => p.id) });
    }

    let recommendedIds;
    try {
      recommendedIds = JSON.parse(jsonMatch[0]);
    } catch {
      // Fallback if JSON parse fails
      const shuffled = [...products].sort(() => 0.5 - Math.random());
      return res.json({ productIds: shuffled.slice(0, 4).map((p) => p.id) });
    }

    // Validate and filter to only include product IDs that exist
    const validIds = recommendedIds.filter((id) => products.some((p) => p.id === id));
    
    // If we don't have 4 valid IDs, fill with random products
    if (validIds.length < 4) {
      const remaining = products
        .filter((p) => !validIds.includes(p.id) && p.id !== currentProductId)
        .sort(() => 0.5 - Math.random())
        .slice(0, 4 - validIds.length)
        .map((p) => p.id);
      validIds.push(...remaining);
    }

    return res.json({ productIds: validIds.slice(0, 4) });
  } catch (err) {
    console.error("get-recommendations failed", err);
    // Fallback: return empty or random products
    return res.status(500).json({ error: "Failed to get recommendations", productIds: [] });
  }
});

app.listen(5005, () => {
  console.log("Cloudinary local server running at http://localhost:5005");
});
