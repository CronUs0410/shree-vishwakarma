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

function normalizeStatus(status: any): string {
  const s = String(status ?? "").toLowerCase();
  if (s === "processing") return "confirmed";
  if (s === "pending") return "placed";
  return s || "placed";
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

    const orderId = String(req.body?.orderId ?? "");
    if (!orderId) {
      res.status(400).json({ error: "Missing orderId" });
      return;
    }

    const firestore = admin.firestore();
    const orderRef = firestore.collection("orders").doc(orderId);

    await firestore.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("Order not found");

      const data = orderSnap.data() ?? {};
      const ownerId = String(data.userId ?? "");
      if (ownerId !== uid) throw new Error("Unauthorized");

      const normalized = normalizeStatus(data.status);
      if (normalized === "cancelled") return;

      const canCancel = normalized === "placed" || normalized === "confirmed";
      if (!canCancel) throw new Error("Order cannot be cancelled at this stage");

      const alreadyRestored = data.stockRestored === true;
      const orderItems = Array.isArray(data.items) ? data.items : [];

      if (!alreadyRestored) {
        const qtyByProduct = new Map<string, number>();
        for (const item of orderItems) {
          const productId = String(item?.productId ?? "");
          const qty = Number(item?.quantity ?? 0);
          if (!productId || qty <= 0) continue;
          qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + qty);
        }

        const productRefsMap = new Map<string, FirebaseFirestore.DocumentReference>();
        for (const [productId] of qtyByProduct) {
          productRefsMap.set(productId, firestore.collection("products").doc(productId));
        }

        const stockByProduct = new Map<string, number | null>();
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
          if (!productRef || currentStock === null || typeof currentStock !== "number") continue;
          tx.update(productRef, { stock: currentStock + qty });
        }
      }

      tx.update(orderRef, {
        status: "cancelled",
        stockRestored: true,
        cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    res.status(200).json({ ok: true });
  } catch (err: any) {
    const msg = err instanceof Error ? err.message : "Transaction failed";
    if (msg === "Unauthorized") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    if (msg === "Order cannot be cancelled at this stage") {
      res.status(409).json({ error: msg });
      return;
    }
    console.error("cancel-order failed", err);
    res.status(500).json({ error: msg });
  }
}
