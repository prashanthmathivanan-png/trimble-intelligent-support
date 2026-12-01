import { CASE_REASONS } from "../data/caseReasons";

/**
 * Keyword/phrase hints per ticket option id. Single words also match plurals
 * and longer forms ("repairs" -> "repair"). Add phrases here to teach the
 * search new intents. Deterministic on purpose: no backend or LLM needed.
 */
const INTENT_KEYWORDS = {
  "technical-support": [
    "technical", "tech support", "software", "hardware", "bug", "error", "not working",
    "issue", "problem", "configuration", "configure", "firmware", "connect", "license",
    "setup", "set up", "how to", "help with",
  ],
  "repair-support": [
    "repair", "broken", "damaged", "damage", "fix", "troubleshoot", "troubleshooting",
    "diagnose", "malfunction", "faulty",
  ],
  "admin-support": [
    "admin", "administrative", "administration", "warranty registration", "register",
    "registration", "account", "transfer", "ownership", "invoice", "billing",
  ],
  "tpp-support": [
    "tpp", "protection plan", "trimble protection plan", "extended warranty", "coverage",
  ],
  "service-part-support": [
    "service part", "parts", "part", "spare", "order", "catalog", "accessory", "cable",
    "battery", "shipment status", "tracking",
  ],
  "service-request": [
    "rma", "service request", "send in", "send back", "replace", "replacement",
    "return for repair",
  ],
  "tech-upgrade": ["upgrade", "trade up", "trade in", "new technology", "tech upgrade"],
  "inventory-stock-return": [
    "stock return", "inventory", "return stock", "sales return", "unused", "overstock",
    "return inventory",
  ],
  misshipment: [
    "misshipment", "wrong item", "wrong product", "incorrect", "unexpected", "wrong",
    "missing item", "shipped wrong", "received wrong", "not what i ordered",
  ],
  "warranty-claim": [
    "warranty claim", "claim", "reimbursement", "reimburse", "fees", "labor", "labour",
    "dealer warranty",
  ],
};

const STOPWORDS = new Set([
  "i", "need", "want", "to", "with", "help", "a", "an", "the", "for", "my", "me", "please",
  "can", "you", "have", "is", "on", "of", "and", "about", "get", "create", "open", "raise",
  "ticket", "case", "request", "support",
]);

const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Flatten reasons into selectable ticket options, keeping the parent label. */
const flattenOptions = (reasons) =>
  reasons.flatMap((reason) =>
    reason.children?.length
      ? reason.children.map((child) => ({ ...child, category: reason.label }))
      : [{ ...reason, category: null }]
  );

const OPTIONS = flattenOptions(CASE_REASONS);

const scoreOption = (option, query, tokens) => {
  const keywords = [...(INTENT_KEYWORDS[option.id] || []), normalize(option.label)];
  let score = 0;

  keywords.forEach((kw) => {
    const words = kw.split(" ");
    if (words.length > 1) {
      if (` ${query} `.includes(` ${kw} `)) score += words.length * 3;
    } else if (tokens.some((t) => t === kw || (t.length > kw.length && t.startsWith(kw)))) {
      score += 3;
    }
  });

  // Exact label typed (e.g. "admin support") should win outright.
  if (query.includes(normalize(option.label))) score += 6;

  return score;
};

/**
 * Maps free text to the best matching ticket options.
 * @param {string} text
 * @param {number} [limit]
 * @returns {Array} options (with `category`) sorted best-first
 */
export const matchCaseIntent = (text, limit = 4) => {
  const query = normalize(text || "");
  if (query.length < 2) return [];

  // Stopwords are dropped for single-word matching; phrases use the full query.
  const tokens = query.split(" ").filter((t) => !STOPWORDS.has(t) || t === "support");

  return OPTIONS.map((option, index) => ({
    option,
    index,
    score: scoreOption(option, query, tokens),
  }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((m) => m.option);
};
