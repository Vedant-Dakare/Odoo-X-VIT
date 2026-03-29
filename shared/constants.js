export const DB_NAME = "ReimburseFlowDB";
export const DB_VERSION = 1;
export const STORES = ["companies", "users", "expenses", "approval_rules", "approval_requests", "sessions"];

export const TOKEN_KEY = "rf_token";

export const CATEGORIES = [
  "Travel",
  "Meals & Entertainment",
  "Accommodation",
  "Office Supplies",
  "Software & Subscriptions",
  "Marketing",
  "Training & Education",
  "Medical",
  "Utilities",
  "Miscellaneous",
];

export const CAT_ICONS = {
  Travel: "✈️",
  "Meals & Entertainment": "🍽️",
  Accommodation: "🏨",
  "Office Supplies": "📎",
  "Software & Subscriptions": "💻",
  Marketing: "📣",
  "Training & Education": "🎓",
  Medical: "🏥",
  Utilities: "⚡",
  Miscellaneous: "📦",
};

export const STATUS_COLOR = {
  pending: "#F59E0B",
  approved: "#10B981",
  rejected: "#EF4444",
  in_review: "#818CF8",
  draft: "#64748B",
};

export const STATUS_ICON = {
  pending: "⏳",
  approved: "✅",
  rejected: "❌",
  in_review: "🔄",
};
