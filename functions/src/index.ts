import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { v2 as cloudinary } from "cloudinary";

initializeApp();

const CLOUDINARY_CLOUD_NAME = "dcxzvkwj3";
const CLOUDINARY_API_KEY = "527748549195213";
const CLOUDINARY_API_SECRET = "wiECBRWBu_Kkk9E1aZ3quvxq_9M";

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

async function assertAdmin(uid: string) {
  const db = getFirestore();
  const userSnap = await db.collection("users").doc(uid).get();
  const role = userSnap.exists ? (userSnap.data() as any)?.role : undefined;
  if (role !== "admin") {
    throw new HttpsError("permission-denied", "Admin access required");
  }
}

function extractBearerToken(req: any): string | null {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (typeof authHeader !== "string") return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
}

export const signCloudinaryUpload = onRequest(
  {
    cors: false,
  },
  async (req, res) => {
    try {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

      if (req.method === "OPTIONS") {
        res.status(204).send("");
        return;
      }

      if (req.method !== "POST") {
        res.status(405).json({ error: "Method not allowed" });
        return;
      }

      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: "Missing Authorization Bearer token" });
        return;
      }

      const decoded = await getAuth().verifyIdToken(token);
      await assertAdmin(decoded.uid);

      let body: any = req.body;
      if (!body && req.rawBody) {
        try {
          body = JSON.parse(req.rawBody.toString("utf8"));
        } catch {
          body = undefined;
        }
      }

      const folder = typeof body?.folder === "string" ? body.folder : "products";
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, CLOUDINARY_API_SECRET);

      res.status(200).json({
        signature,
        timestamp,
        apiKey: CLOUDINARY_API_KEY,
        cloudName: CLOUDINARY_CLOUD_NAME,
        folder,
      });
    } catch (err: any) {
      console.error("sign-cloudinary-upload failed", err);
      res.status(500).json({ error: err?.message ?? "Internal error" });
    }
  },
);

export const signCloudinaryUploadCallable = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Authentication required");
  }

  await assertAdmin(request.auth.uid);

  const folder = typeof request.data?.folder === "string" ? request.data.folder : "products";
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, CLOUDINARY_API_SECRET);

  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    folder,
    timestamp,
    signature,
  };
});
