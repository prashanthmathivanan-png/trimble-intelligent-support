// Environment configuration
const APP_URL_BASE = import.meta.env.VITE_APP_BASE + "/authenticated";
const APP_POST_LOGOUT_REDIRECT_URL = import.meta.env.VITE_APP_BASE + "/authentication";

// TID Configuration
const TID_URL_BASE = import.meta.env.VITE_TID_URL_BASE;

export const env = {
  // Authentication settings
  clientId: import.meta.env.VITE_CLIENT_ID,
  applicationName: "SmartEntryPortal",
  authCodeUrl: `${TID_URL_BASE}/oauth/authorize`,
  accessTokenUrl: `${TID_URL_BASE}/oauth/token`,
  logoutUrl: `${TID_URL_BASE}/oauth/logout`,
  redirectUrl: `${APP_URL_BASE}`,
  tenantDomain: "Trimble.com",
  logoutRedirectUrl: `${APP_POST_LOGOUT_REDIRECT_URL}`,
  applicationHomeUrl: `${APP_URL_BASE}`,
  redirectPath: "/app/auth/tid-redirect",
  registerPath: "/app/sign-out",

  // API configuration
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  apiAccountManagementUrl: import.meta.env.VITE_API_ACCOUNT_MANAGEMENT_URL,
  API_USE_MOCK: true,
};

export const get = (key) => {
  return env[key];
};
