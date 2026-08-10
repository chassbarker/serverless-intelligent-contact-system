"use strict";

const CATEGORY_KEYWORDS = Object.freeze({
  support: ["help", "broken", "problem", "issue", "error", "support"],
  career: ["job", "career", "hiring", "position", "opportunity", "resume"],
  "project-inquiry": [
    "project",
    "website",
    "application",
    "developer",
    "development",
    "quote",
    "proposal",
  ],
});

function containsKeyword(message, keyword) {
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escapedKeyword}\\b`, "i");

  return pattern.test(message);
}

function classifyMessage(message) {
  if (typeof message !== "string" || message.trim() === "") {
    return "general";
  }

  const normalizedMessage = message.trim();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (
      keywords.some((keyword) => containsKeyword(normalizedMessage, keyword))
    ) {
      return category;
    }
  }

  return "general";
}

module.exports = {
  CATEGORY_KEYWORDS,
  classifyMessage,
};
