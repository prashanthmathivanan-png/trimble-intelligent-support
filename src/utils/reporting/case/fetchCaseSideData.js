import { CasesService } from "../../../services/CaseManagementServices/casesService";
import { EmailsService } from "../../../services/CaseManagementServices/emailsService";
import { extractTextFromHtml } from "../../HtmlUtils/extractTextFromHtml";

const COMMENTS_PAGE_LIMIT = 100;
const EMAIL_THREADS_PAGE_LIMIT = 100;
const EMAIL_REPLIES_PAGE_LIMIT = 10;

/**
 * Converts email bodies to plain text for PDF export.
 * HTML is sanitized via DOMPurify (extractTextFromHtml) — never assigned to innerHTML.
 */
const toPlainText = (body = "", bodyType = "text") => {
  if (!body) return "";
  if (bodyType !== "html") {
    return String(body).trim();
  }
  return extractTextFromHtml(String(body));
};

/**
 * Advances a cursor-based pagination loop, stopping on missing/repeated cursors.
 * @param {Set<string>} seenCursors
 * @param {string|null|undefined} nextCursor
 * @param {boolean} hasNext
 * @returns {{ continue: boolean, cursor: string|null }}
 */
const advanceCursor = (seenCursors, nextCursor, hasNext) => {
  if (!hasNext || !nextCursor) {
    return { continue: false, cursor: null };
  }
  if (seenCursors.has(nextCursor)) {
    return { continue: false, cursor: null };
  }
  seenCursors.add(nextCursor);
  return { continue: true, cursor: nextCursor };
};

/**
 * Fetches all comments for a case (paginated).
 * @param {string} caseNumber
 * @returns {Promise<Array<{ author: string, text: string, createdAt: string }>>}
 */
export const fetchCasePdfComments = async (caseNumber) => {
  if (!caseNumber) return [];

  const comments = [];
  const seenCursors = new Set();
  let cursor;
  let hasNext = true;

  while (hasNext) {
    const response = await CasesService.getCaseComments(caseNumber, {
      limit: COMMENTS_PAGE_LIMIT,
      sortCreatedAtDesc: true,
      ...(cursor ? { cursor, direction: "next" } : {}),
    });

    const page = response.comments || [];
    page.forEach((comment) => {
      comments.push({
        author: comment.createdBy || "Unknown",
        text: comment.body || "",
        createdAt: comment.createdAt || "",
      });
    });

    const next = advanceCursor(
      seenCursors,
      response.pagination?.nextCursor,
      Boolean(response.pagination?.hasNext)
    );
    hasNext = next.continue;
    cursor = next.cursor;
  }

  return comments;
};

/**
 * Fetches email threads and their replies for PDF export (paginated).
 * @param {string} caseNumber
 * @returns {Promise<Array<object>>}
 */
export const fetchCasePdfEmails = async (caseNumber) => {
  if (!caseNumber) return [];

  const threads = [];
  const seenThreadCursors = new Set();
  let cursor;
  let hasNext = true;

  while (hasNext) {
    const response = await EmailsService.getCaseEmailThreads(caseNumber, {
      limit: EMAIL_THREADS_PAGE_LIMIT,
      ...(cursor ? { cursor, direction: "next" } : {}),
    });

    threads.push(...(response.threads || []));
    const next = advanceCursor(
      seenThreadCursors,
      response.pagination?.nextCursor,
      Boolean(response.pagination?.hasNext)
    );
    hasNext = next.continue;
    cursor = next.cursor;
  }

  const emailThreads = [];

  for (const thread of threads) {
    const threadKey = thread.threadKey;
    if (!threadKey) continue;

    const replies = [];
    const seenReplyCursors = new Set();
    let replyCursor;
    let hasMoreReplies = true;

    while (hasMoreReplies) {
      const replyResponse = await EmailsService.getCaseEmailThreadReplies(caseNumber, threadKey, {
        limit: EMAIL_REPLIES_PAGE_LIMIT,
        ...(replyCursor ? { cursor: replyCursor, direction: "next" } : {}),
      });

      (replyResponse.replies || []).forEach((reply) => {
        replies.push({
          fromAddress: reply.fromAddress || thread.fromAddress || "",
          to: reply.to || thread.to || "",
          subject: reply.subject || thread.subject || "",
          createdAt: reply.createdAt || "",
          body: toPlainText(reply.body || "", reply.bodyType || "text"),
        });
      });

      const next = advanceCursor(
        seenReplyCursors,
        replyResponse.pagination?.nextCursor,
        Boolean(replyResponse.pagination?.hasNext)
      );
      hasMoreReplies = next.continue;
      replyCursor = next.cursor;
    }

    emailThreads.push({
      subject: thread.subject || "Untitled thread",
      fromAddress: thread.fromAddress || "",
      to: thread.to || "",
      createdAt: thread.createdAt || "",
      replies,
    });
  }

  return emailThreads;
};
