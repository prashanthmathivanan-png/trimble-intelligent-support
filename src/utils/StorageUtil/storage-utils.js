import {
  isSensitiveKey,
  getToken,
  setToken,
  removeToken,
  clearAllTokens,
} from "../TokenStore/token-store";
import { SESSION_STORAGE_KEYS } from "./storage-constants";

export function getItem(key) {
  if (isSensitiveKey(key)) {
    return getToken(key);
  }
  if (SESSION_STORAGE_KEYS.has(key)) {
    return sessionStorage.getItem(key);
  }
  return localStorage.getItem(key);
}

export function setItem(key, value) {
  if (isSensitiveKey(key)) {
    setToken(key, value);
    return;
  }
  if (SESSION_STORAGE_KEYS.has(key)) {
    sessionStorage.setItem(key, value);
    return;
  }
  localStorage.setItem(key, value);
}

export function updateItem(key, value) {
  const existingData = localStorage.getItem(key);

  if (!existingData) {
    localStorage.setItem(key, JSON.stringify(value));
    return;
  }

  try {
    const parsedExisting = JSON.parse(existingData);

    // Create a map for faster lookups of existing items
    const existingMap = new Map();
    parsedExisting.forEach((item) => {
      const itemKey = JSON.stringify(item);
      existingMap.set(itemKey, true);
    });

    const updatedList = [...parsedExisting];
    value.forEach((item) => {
      const itemKey = JSON.stringify(item);
      if (!existingMap.has(itemKey)) {
        updatedList.push(item);
      }
    });

    localStorage.setItem(key, JSON.stringify(updatedList));
  } catch {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export function getList(key) {
  const data = localStorage.getItem(key);

  if (!data) {
    return [];
  }

  try {
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function removeItem(key) {
  if (isSensitiveKey(key)) {
    removeToken(key);
    return;
  }
  if (SESSION_STORAGE_KEYS.has(key)) {
    sessionStorage.removeItem(key);
    return;
  }
  localStorage.removeItem(key);
}

export function removeAllItems() {
  clearAllTokens();
  sessionStorage.clear();
  localStorage.clear();
}

/**
 * Clears only auth-related data (in-memory tokens + auth sessionStorage keys).
 * Preserves localStorage (notification state, tab tracking, etc.) so that
 * non-auth data survives token expiry and silent re-authentication.
 */
export function clearAuthData() {
  clearAllTokens();
  SESSION_STORAGE_KEYS.forEach((key) => sessionStorage.removeItem(key));
}
