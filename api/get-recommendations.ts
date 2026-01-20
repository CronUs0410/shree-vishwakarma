const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? "";
const GEMINI_API_URL = GEMINI_API_KEY
  ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`
  : "";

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
    if (!GEMINI_API_URL) {
      res.status(500).json({ error: "Missing GEMINI_API_KEY" });
      return;
    }

    const { products, currentProductId, type } = req.body ?? {};

    if (!Array.isArray(products) || products.length === 0) {
      res.status(400).json({ error: "Invalid products array" });
      return;
    }

    const productsList = products
      .map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description || "",
        category: p.categoryName || "",
      }))
      .slice(0, 50);

    let prompt = "";

    if (type === "featured") {
      prompt = `You are analyzing products for a truck radiator business. Here are the available products:\n\n${productsList
        .map((p: any, i: number) => `${i + 1}. ${p.name} (ID: ${p.id}) - ${p.description || p.category}`)
        .join("\\n")}\n\nSelect the 4 BEST products that would be most attractive to truck owners looking for radiators, coolants, or spare parts. Consider:\n- Popular items that truck owners commonly need\n- Quality products with good descriptions\n- Diverse categories (not all same type)\n\nRespond ONLY with a JSON array of exactly 4 product IDs in this format:\n[\"productId1\", \"productId2\", \"productId3\", \"productId4\"]`;
    } else {
      const currentProduct = products.find((p: any) => p.id === currentProductId);
      if (!currentProduct) {
        res.status(400).json({ error: "Current product not found" });
        return;
      }

      const otherProducts = products.filter((p: any) => p.id !== currentProductId);

      prompt = `You are analyzing products for a truck radiator business. A customer is viewing this product:\n\nProduct: ${currentProduct.name} (ID: ${currentProduct.id})\nDescription: ${currentProduct.description || "N/A"}\nCategory: ${currentProduct.categoryName || "N/A"}\n\nHere are other available products:\n\n${otherProducts
        .map((p: any, i: number) => `${i + 1}. ${p.name} (ID: ${p.id}) - ${p.description || p.categoryName || ""}`)
        .join("\\n")}\n\nSelect the 4 MOST RELATED products that a customer viewing \"${currentProduct.name}\" would likely be interested in. Consider:\n- Similar category or type\n- Complementary products (e.g., if viewing radiator, suggest coolants)\n- Products that make sense together\n\nRespond ONLY with a JSON array of exactly 4 product IDs in this format:\n[\"productId1\", \"productId2\", \"productId3\", \"productId4\"]`;
    }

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
      res.status(500).json({ error: "Failed to get recommendations" });
      return;
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    const jsonMatch = String(text).match(/\["[\w-]+"(?:,"[\w-]+")*\]/);
    if (!jsonMatch) {
      const shuffled = [...products].sort(() => 0.5 - Math.random());
      res.status(200).json({ productIds: shuffled.slice(0, 4).map((p: any) => p.id) });
      return;
    }

    let recommendedIds: any[];
    try {
      recommendedIds = JSON.parse(jsonMatch[0]);
    } catch {
      const shuffled = [...products].sort(() => 0.5 - Math.random());
      res.status(200).json({ productIds: shuffled.slice(0, 4).map((p: any) => p.id) });
      return;
    }

    const validIds = recommendedIds.filter((id: any) => products.some((p: any) => p.id === id));

    if (validIds.length < 4) {
      const remaining = products
        .filter((p: any) => !validIds.includes(p.id) && p.id !== currentProductId)
        .sort(() => 0.5 - Math.random())
        .slice(0, 4 - validIds.length)
        .map((p: any) => p.id);
      validIds.push(...remaining);
    }

    res.status(200).json({ productIds: validIds.slice(0, 4) });
  } catch (err) {
    console.error("get-recommendations failed", err);
    res.status(500).json({ error: "Failed to get recommendations", productIds: [] });
  }
}
