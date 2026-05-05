import { describe, it, expect, beforeEach } from "vitest";
import { env, get, setEnvironment } from "../prod-config";

describe("Production Config", () => {
  let initialRedirectUrl;
  let initialLogoutRedirectUrl;
  let initialApplicationHomeUrl;

  beforeEach(() => {
    // Save initial values to restore after tests
    initialRedirectUrl = env.redirectUrl;
    initialLogoutRedirectUrl = env.logoutRedirectUrl;
    initialApplicationHomeUrl = env.applicationHomeUrl;
  });

  afterEach(() => {
    // Restore initial values after each test
    env.redirectUrl = initialRedirectUrl;
    env.logoutRedirectUrl = initialLogoutRedirectUrl;
    env.applicationHomeUrl = initialApplicationHomeUrl;
  });

  it("should have all required environment properties", () => {
    // Test that the env object has expected properties
    expect(env).toHaveProperty("clientId");
    expect(env).toHaveProperty("applicationName");
    expect(env).toHaveProperty("authCodeUrl");
    expect(env).toHaveProperty("accessTokenUrl");
    expect(env).toHaveProperty("logoutUrl");
    expect(env).toHaveProperty("redirectUrl");
    expect(env).toHaveProperty("tenantDomain");
    expect(env).toHaveProperty("logoutRedirectUrl");
    expect(env).toHaveProperty("applicationHomeUrl");
    expect(env).toHaveProperty("redirectPath");
    expect(env).toHaveProperty("registerPath");
  });

  it("should return values from env object using get function", () => {
    // Test the get function with existing keys
    expect(get("clientId")).toBe(env.clientId);
    expect(get("applicationName")).toBe(env.applicationName);
    expect(get("authCodeUrl")).toBe(env.authCodeUrl);
    expect(get("redirectUrl")).toBe(env.redirectUrl);
    expect(get("logoutUrl")).toBe(env.logoutUrl);

    // Test with a non-existent key
    expect(get("nonExistentKey")).toBe(undefined);
  });
});
