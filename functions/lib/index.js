"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signCloudinaryUploadCallable = exports.signCloudinaryUpload = void 0;
const https_1 = require("firebase-functions/v2/https");
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const cloudinary_1 = require("cloudinary");
(0, app_1.initializeApp)();
const CLOUDINARY_CLOUD_NAME = "dcxzvkwj3";
const CLOUDINARY_API_KEY = "527748549195213";
const CLOUDINARY_API_SECRET = "wiECBRWBu_Kkk9E1aZ3quvxq_9M";
cloudinary_1.v2.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
});
async function assertAdmin(uid) {
    const db = (0, firestore_1.getFirestore)();
    const userSnap = await db.collection("users").doc(uid).get();
    const role = userSnap.exists ? userSnap.data()?.role : undefined;
    if (role !== "admin") {
        throw new https_1.HttpsError("permission-denied", "Admin access required");
    }
}
function extractBearerToken(req) {
    const authHeader = req.headers?.authorization || req.headers?.Authorization;
    if (typeof authHeader !== "string")
        return null;
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    return match?.[1] ?? null;
}
exports.signCloudinaryUpload = (0, https_1.onRequest)({
    cors: false,
}, async (req, res) => {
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
        const decoded = await (0, auth_1.getAuth)().verifyIdToken(token);
        await assertAdmin(decoded.uid);
        let body = req.body;
        if (!body && req.rawBody) {
            try {
                body = JSON.parse(req.rawBody.toString("utf8"));
            }
            catch {
                body = undefined;
            }
        }
        const folder = typeof body?.folder === "string" ? body.folder : "products";
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = cloudinary_1.v2.utils.api_sign_request({ folder, timestamp }, CLOUDINARY_API_SECRET);
        res.status(200).json({
            signature,
            timestamp,
            apiKey: CLOUDINARY_API_KEY,
            cloudName: CLOUDINARY_CLOUD_NAME,
            folder,
        });
    }
    catch (err) {
        console.error("sign-cloudinary-upload failed", err);
        res.status(500).json({ error: err?.message ?? "Internal error" });
    }
});
exports.signCloudinaryUploadCallable = (0, https_1.onCall)(async (request) => {
    if (!request.auth?.uid) {
        throw new https_1.HttpsError("unauthenticated", "Authentication required");
    }
    await assertAdmin(request.auth.uid);
    const folder = typeof request.data?.folder === "string" ? request.data.folder : "products";
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary_1.v2.utils.api_sign_request({ folder, timestamp }, CLOUDINARY_API_SECRET);
    return {
        cloudName: CLOUDINARY_CLOUD_NAME,
        apiKey: CLOUDINARY_API_KEY,
        folder,
        timestamp,
        signature,
    };
});
