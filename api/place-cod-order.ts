import admin from "firebase-admin";

function initAdmin() {
  if (admin.apps.length > 0) return;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKeyRaw) {
    throw new Error("Missing Firebase Admin env vars");
  }

  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

function extractBearer(req: any): string | null {
  const header = String(req.headers?.authorization ?? "");
  const m = header.match(/^Bearer\s+(.+)$/i);
  return m?.[1] ?? null;
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    initAdmin();

    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: "Missing Authorization Bearer token" });
      return;
    }

    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;

    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const addressSnapshot = req.body?.addressSnapshot ?? null;
    const subtotal = Number(req.body?.subtotal ?? 0);
    const deliveryCharge = Number(req.body?.deliveryCharge ?? 0);
    const totalAmount = Number(req.body?.totalAmount ?? subtotal + deliveryCharge);

    if (items.length === 0) {
      res.status(400).json({ error: "No items" });
      return;
    }

    if (!addressSnapshot) {
      res.status(400).json({ error: "Missing addressSnapshot" });
      return;
    }

    const firestore = admin.firestore();
    const orderRef = firestore.collection("orders").doc();

    await firestore.runTransaction(async (tx) => {
      const qtyByProduct = new Map<string, number>();
      for (const item of items) {
        const productId = String(item?.productId ?? "");
        const qty = Number(item?.quantity ?? 0);
        if (!productId || qty <= 0) {
          throw new Error("Invalid order items");
        }
        qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + qty);
      }

      const productRefsMap = new Map<string, FirebaseFirestore.DocumentReference>();
      for (const [productId] of qtyByProduct) {
        productRefsMap.set(productId, firestore.collection("products").doc(productId));
      }

      const stockByProduct = new Map<string, number>();
      for (const [productId, productRef] of productRefsMap) {
        const productSnap = await tx.get(productRef);
        if (!productSnap.exists) {
          throw new Error(`Product not found: ${productId}`);
        }
        stockByProduct.set(productId, Number(productSnap.data()?.stock ?? 0));
      }

      for (const [productId, requestedQty] of qtyByProduct) {
        const availableStock = stockByProduct.get(productId) ?? 0;
        if (availableStock < requestedQty) {
          throw new Error("Insufficient stock");
        }
      }

      for (const [productId, requestedQty] of qtyByProduct) {
        const currentStock = stockByProduct.get(productId) ?? 0;
        const productRef = productRefsMap.get(productId);
        if (!productRef) continue;
        tx.update(productRef, { stock: currentStock - requestedQty });
      }

      tx.set(orderRef, {
        userId: uid,
        items,
        addressSnapshot,
        paymentMethod: "COD",
        subtotal,
        deliveryCharge,
        totalAmount,
        status: "pending",
        stockDeducted: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await firestore.doc(`carts/${uid}`).set(
      {
        items: [],
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    res.status(200).json({ orderId: orderRef.id });
  } catch (err: any) {
    const msg = err instanceof Error ? err.message : "Transaction failed";
    console.error("place-cod-order failed", err);

    if (String(msg).includes("Insufficient stock")) {
      res.status(409).json({ error: "Insufficient stock" });
      return;
    }

    res.status(500).json({ error: msg });
  }
}
