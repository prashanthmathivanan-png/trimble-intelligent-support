import { CasesService } from "../../../../../services/CaseManagementServices/casesService";

/**
 * Add a comment to a case
 * @param {string} caseNumber - Case number to add comment to
 * @param {string} commentText - The comment text
 * @returns {Promise<Object>} Result with success status and comment data or error
 */
export const addComment = async (caseNumber, commentText) => {
  try {
    if (!commentText || !commentText.trim()) {
      throw new Error("Comment text is required");
    }

    const response = await CasesService.addCaseComment(caseNumber, {
      comment: commentText.trim(),
    });

    return {
      success: true,
      comment: response,
    };
  } catch (error) {
    console.error("Error adding comment:", error);
    return {
      success: false,
      error: error.message || "Failed to add comment",
    };
  }
};

/**
 * Fetch comments for a specific case with optional cursor-based pagination
 * @param {string} caseNumber - Case number to fetch comments for
 * @param {Object} options - Fetch options
 * @param {string} options.cursor - Optional pagination cursor
 * @param {string} options.direction - Pagination direction ("next" or "prev")
 * @param {number} options.limit - Number of comments to fetch (default: 50)
 * @param {boolean} options.sortCreatedAtDesc - Sort order (default: true)
 * @returns {Promise<Object>} Comments and pagination data
 */
export const fetchComments = async (caseNumber, options = {}) => {
  const { cursor, direction, limit = 50, sortCreatedAtDesc = true } = options;

  try {
    const params = {
      limit,
      sortCreatedAtDesc,
    };

    if (cursor) {
      params.cursor = cursor;
    }
    if (direction) {
      params.direction = direction;
    }

    const response = await CasesService.getCaseComments(caseNumber, params);

    return {
      success: true,
      comments: response.comments || [],
      pagination: response.pagination || {
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
        totalCount: null,
      },
    };
  } catch (error) {
    console.error("Error fetching comments:", error);
    return {
      success: false,
      error: error.message || "Failed to load comments",
      comments: [],
      pagination: {
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
        totalCount: null,
      },
    };
  }
};

/**
 * Format comment data for display
 * @param {Object} comment - Raw comment data from API
 * @returns {Object} Formatted comment
 */
export const formatComment = (comment) => {
  return {
    ...comment,
    id: comment.id || comment.commentId,
    author: comment.createdBy || "Unknown",
    avatar: getInitials(comment.createdBy || "Unknown"),
    text: comment.body || "",
    timestamp: formatTimestamp(comment.createdAt),
  };
};

/**
 * Get initials from a name
 * @param {string} name - Full name
 * @returns {string} Initials (e.g., "John Doe" -> "JD")
 */
export const getInitials = (name) => {
  if (!name) return "??";

  const parts = name.trim().split(" ");
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * Format timestamp for display
 * @param {string|Date} timestamp - Timestamp to format
 * @returns {string} Formatted timestamp (e.g., "06 December 2025 13:36")
 */
export const formatTimestamp = (timestamp) => {
  if (!timestamp) return "";

  try {
    const date = new Date(timestamp);

    const options = {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    };

    return date.toLocaleString("en-GB", options);
  } catch (error) {
    console.error("Error formatting timestamp:", error);
    return timestamp;
  }
};

/**
 * Debounce function for scroll handling
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function with cancel method
 */
export const debounce = (fn, delay) => {
  let timeoutId;
  const debounced = (...args) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
  debounced.cancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
  };
  return debounced;
};
