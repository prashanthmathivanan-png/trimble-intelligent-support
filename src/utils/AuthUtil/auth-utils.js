import { SHA256, enc } from "crypto-js";
import { setItemInLocalStorage } from "../LocalstorageUtil/localstorage-utils";

// Function to generate a code verifier
function generateCodeVerifier() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const codeVerifier = Array.from(array)
    .map((byte) => String.fromCharCode((byte % 26) + 97)) // Convert to lowercase letters
    .join("");
  setItemInLocalStorage("codeVerifier", codeVerifier);
  return codeVerifier;
}

// Function to generate a code challenge from a code verifier
function generateCodeChallenge(verifier) {
  const hash = SHA256(verifier);
  const codeChallenger = enc.Base64.stringify(hash)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return codeChallenger;
}

function getCurrentTimeInSec() {
  return Math.floor(Date.now() / 1000);
}

const CODE_VERIFIER_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz1234567890.,-_~";

// Generate and export the code verifier and code challenge
export const codeVerifier = () => generateCodeVerifier();
export const codeChallenger = (codeVerifier) =>
  generateCodeChallenge(codeVerifier);
export const currentTimeInSec = () => getCurrentTimeInSec();
