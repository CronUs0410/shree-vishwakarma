// Utility functions for Gemini AI recommendations

const API_BASE_URL = import.meta.env.VITE_ORDER_API_URL ?? "";

export interface ProductForRecommendation {
  id: string;
  name: string;
  description?: string;
  categoryName?: string;
}

/**
 * Get AI-powered featured product recommendations
 */
export async function getFeaturedProducts(
  products: ProductForRecommendation[]
): Promise<string[]> {
  try {
    // If no products, return empty
    if (!products || products.length === 0) {
      return [];
    }

    const response = await fetch(`${API_BASE_URL}/api/get-recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        products,
        type: "featured",
      }),
    });

    if (!response.ok) {
      console.warn("Gemini API failed, using fallback");
      return [];
    }

    const data = await response.json();
    const productIds = data.productIds || [];
    
    // Validate that returned IDs exist in products
    const validIds = productIds.filter((id: string) => 
      products.some((p) => p.id === id)
    );
    
    return validIds.length > 0 ? validIds : [];
  } catch (error) {
    console.warn("Error fetching featured products from Gemini, using fallback:", error);
    return [];
  }
}

/**
 * Get AI-powered related product recommendations
 */
export async function getRelatedProducts(
  products: ProductForRecommendation[],
  currentProductId: string
): Promise<string[]> {
  try {
    // If no products, return empty
    if (!products || products.length === 0) {
      return [];
    }

    const response = await fetch(`${API_BASE_URL}/api/get-recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        products,
        currentProductId,
        type: "related",
      }),
    });

    if (!response.ok) {
      console.warn("Gemini API failed, using fallback");
      return [];
    }

    const data = await response.json();
    const productIds = data.productIds || [];
    
    // Validate that returned IDs exist in products and exclude current product
    const validIds = productIds.filter((id: string) => 
      id !== currentProductId && products.some((p) => p.id === id)
    );
    
    return validIds.length > 0 ? validIds : [];
  } catch (error) {
    console.warn("Error fetching related products from Gemini, using fallback:", error);
    return [];
  }
}

