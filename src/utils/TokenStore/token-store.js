/**
 * In-memory token store with XOR obfuscation.
 *
 * Threat model:
 *   - Protects against: browser DevTools storage inspection,
 *     passive heap snapshots, accidental logging.
 *   - Does NOT protect against: XSS (an attacker with JS execution
 *     can call getToken() directly). Defense against XSS is
 *     handled separately via CSP.
 */
import { SENSITIVE_KEYS } from "../StorageUtil/storage-constants";

const PAD_SIZE = 64;

const _internal = (() => {
  const pad = crypto.getRandomValues(new Uint8Array(PAD_SIZE));
  const store = Object.create(null);

  function obfuscate(value) {
    const bytes = new TextEncoder().encode(value);
    const masked = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      masked[i] = bytes[i] ^ pad[i % PAD_SIZE];
    }
    let binary = "";
    for (let i = 0; i < masked.length; i++) {
      binary += String.fromCharCode(masked[i]);
    }
    return btoa(binary);
  }

  function deobfuscate(encoded) {
    const masked = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
    const bytes = new Uint8Array(masked.length);
    for (let i = 0; i < masked.length; i++) {
      bytes[i] = masked[i] ^ pad[i % PAD_SIZE];
    }
    return new TextDecoder().decode(bytes);
  }

  return Object.freeze({
    get(key) {
      return key in store ? deobfuscate(store[key]) : null;
    },
    set(key, value) {
      store[key] = obfuscate(String(value));
    },
    remove(key) {
      delete store[key];
    },
    clearAll() {
      for (const key of Object.keys(store)) {
        delete store[key];
      }
    },
  });
})();

export function isSensitiveKey(key) {
  return SENSITIVE_KEYS.has(key);
}

export function getToken(key) {
  return _internal.get(key);
}

export function setToken(key, value) {
  _internal.set(key, value);
}

export function removeToken(key) {
  _internal.remove(key);
}

export function clearAllTokens() {
  _internal.clearAll();
}
