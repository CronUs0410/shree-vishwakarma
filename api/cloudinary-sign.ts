import crypto from "crypto";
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

function signCloudinaryParams(params: Record<string, any>, apiSecret: string) {
  const keys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort();

  const toSign = keys.map((k) => `${k}=${params[k]}`).join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}

function extractBearer(req: any): string | null {
  const header = String(req.headers.authorization ?? "");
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

    const firestore = admin.firestore();
    const userSnap = await firestore.doc(`users/${uid}`).get();
    const role = userSnap.exists ? String(userSnap.data()?.role ?? "") : "";
    if (role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      res.status(500).json({ error: "Missing Cloudinary env vars" });
      return;
    }

    const folder = typeof req.body?.folder === "string" && req.body.folder ? req.body.folder : "products";
    const timestamp = Math.round(Date.now() / 1000);
    const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

    res.status(200).json({
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
    });
  } catch (err: any) {
    console.error("cloudinary-sign failed", err);
    res.status(500).json({ error: err?.message ?? "Internal error" });
  }
}
