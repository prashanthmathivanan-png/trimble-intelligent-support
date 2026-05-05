/**
 * Constants for Email Timeline Feature
 */

// API pagination limits (from OpenAPI spec)
export const EMAIL_PAGINATION_LIMITS = {
  THREADS_DEFAULT: 25, // API default is 25, max 100
  THREADS_MAX: 100,
  REPLIES_DEFAULT: 5, // API default is 5, max 10
  REPLIES_MAX: 10,
};

// UI constants
export const EMAIL_UI_CONSTANTS = {
  PREVIEW_MAX_LENGTH: 100,
  FILE_NAME_MAX_LENGTH: 25,
};

// Animation durations (in ms)
export const EMAIL_ANIMATIONS = {
  EXPAND_DURATION: 400,
  FADE_DURATION: 300,
  STAGGER_DELAY: 50,
};

// Error messages
export const EMAIL_ERROR_MESSAGES = {
  NO_THREADS: "No emails yet",
  LOADING_FAILED: "Failed to load email threads",
  THREAD_NOT_FOUND: "Email thread not found",
  NO_DETAILS: "No email details found in this case",
  GENERIC_ERROR:
    "There was an error loading the emails. Please try again later",
};
