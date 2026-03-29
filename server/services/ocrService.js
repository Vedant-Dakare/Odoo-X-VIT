const CATEGORY_MAP = {
  Shopping: "Miscellaneous",
  Travel: "Travel",
  "Meals & Entertainment": "Meals & Entertainment",
  "Software & Subscriptions": "Software & Subscriptions",
  Groceries: "Miscellaneous",
  "Gas & Fuel": "Travel",
  Accommodation: "Accommodation",
  Medical: "Medical",
  "Office Supplies": "Office Supplies",
  Marketing: "Marketing",
  Utilities: "Utilities",
  Education: "Training & Education",
  Miscellaneous: "Miscellaneous",
};

function normalizeCategory(category) {
  return CATEGORY_MAP[category] || "Miscellaneous";
}

function normalizeOCRData(data) {
  return {
    amount: data.amount ? Number(data.amount) : null,
    currency: data.currency || "USD",
    date: data.date || null,
    merchant: data.vendor || data.merchant || null,
    description: data.vendor || data.description || "Receipt expense",
    category: normalizeCategory(data.category),
    notes: data.raw_text ? data.raw_text.slice(0, 300) : "",
    confidence: data.confidence ?? null,
    raw: data,
  };
}

export const OCRService = {
  async scanReceipt(file) {
    const endpoint = import.meta.env.VITE_OCR_API_URL || "http://127.0.0.1:5001/extract";
    const formData = new FormData();
    formData.append("image", file, file.name || "receipt.jpg");

    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });
    } catch {
      throw new Error("Cannot reach OCR service at http://127.0.0.1:5001. Start ocr/ocr_service.py first.");
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "OCR service failed");
    }

    return normalizeOCRData(data);
  },
};
