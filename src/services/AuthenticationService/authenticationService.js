import { codeChallenger, codeVerifier, currentTimeInSec } from "../../utils/AuthUtil/auth-utils";
import { getItem, setItem, clearAuthData } from "../../utils/StorageUtil/storage-utils";
import { get } from "../../config/prod-config";
import { clearDismissedBanners } from "../../utils/BannerStorage/banner-storage";

class AuthenticationService {
  constructor() {}

  GetAuthCodeUrl() {
    return getAuthCodeUrl();
  }

  LogoutUser() {
    return getLogoutUrl();
  }

  async ValidateAuthentication() {
    let accessToken = getItem("accessToken");
    let authCode = getItem("authCode");
    let refreshToken = getItem("refreshToken");
    let expiresInTime = getItem("expiresIn");
    if (accessToken && accessToken !== "undefined" && authCode && refreshToken && expiresInTime) {
      return await this.CheckTokenValidity();
    }
    return false;
  }

  async GetAuthCodeFromURLAndStoreInLocalStorage(URL) {
    const codeRegex = /[?&]code=([^&]+)/;
    const match = codeRegex.exec(URL);
    const authCodeValue = match && decodeURIComponent(match[1]);
    if (authCodeValue) {
      setItem("authCode", authCodeValue);
    }
  }

  async GetAccessToken() {
    let authorization_code = getItem("authCode");
    let parameters = {
      grant_type: "authorization_code",
      code: authorization_code,
      tenantDomain: get("tenantDomain"),
      redirect_uri: get("redirectUrl"),
      client_id: get("clientId"),
      code_verifier: getItem("codeVerifier"),
      code_challenge: codeChallenger(codeVerifier()),
      code_challenge_method: "S256",
    };
    const formBody = Object.entries(parameters)
      .map(([key, value]) => encodeURIComponent(key) + "=" + encodeURIComponent(value ?? ""))
      .join("&");
    const response = await fetch(get("accessTokenUrl"), {
      headers: new Headers({
        "Content-Type": "application/x-www-form-urlencoded",
      }),
      method: "POST",
      body: formBody,
    });
    const responseData = await response.json();
    setItem("idToken", responseData.id_token);
    setItem("accessToken", responseData.access_token);
    setItem("refreshToken", responseData.refresh_token);
    setItem("expiresIn", currentTimeInSec() + responseData.expires_in);
    return responseData.access_token;
  }

  async CheckTokenValidity() {
    const tokenExpiryTime = parseInt(getItem("expiresIn"));
    if (tokenExpiryTime) {
      if (tokenExpiryTime - currentTimeInSec() < 120) {
        return this.RefreshUsingRefreshToken();
      } else {
        return true;
      }
    } else {
      return true;
    }
  }

  async RefreshUsingRefreshToken() {
    let parameters = {
      grant_type: "refresh_token",
      refresh_token: getItem("refreshToken"),
      client_id: get("clientId"),
      code_verifier: getItem("codeVerifier"),
      code_challenge: codeChallenger(codeVerifier()),
      code_challenge_method: "S256",
    };
    const formBody = Object.entries(parameters)
      .map(([key, value]) => encodeURIComponent(key) + "=" + encodeURIComponent(value ?? ""))
      .join("&");
    const response = await fetch(get("accessTokenUrl"), {
      headers: new Headers({
        "Content-Type": "application/x-www-form-urlencoded",
      }),
      method: "POST",
      body: formBody,
    });

    if (response.status !== 200) {
      clearDismissedBanners();
      clearAuthData();
      return false;
    }

    const responseData = await response.json();
    setItem("idToken", responseData.id_token);
    setItem("refreshToken", responseData.refresh_token);
    setItem("accessToken", responseData.access_token);
    setItem("expiresIn", currentTimeInSec() + responseData.expires_in);
    return true;
  }
}

const getAuthCodeUrl = () => {
  let authCodeUrl = get("authCodeUrl");
  authCodeUrl += "?client_id=" + get("clientId");
  authCodeUrl += "&response_type=code";
  authCodeUrl += "&scope=openid " + get("applicationName");
  authCodeUrl += "&redirect_uri=" + get("redirectUrl");
  authCodeUrl += "&code_challenge=" + codeChallenger(codeVerifier());
  authCodeUrl += "&code_challenge_method=S256";
  return authCodeUrl;
};

const getLogoutUrl = () => {
  let logoutUrl = get("logoutUrl");
  logoutUrl +=
    "?id_token_hint=" +
    getItem("idToken") +
    "&post_logout_redirect_uri=" +
    get("logoutRedirectUrl");
  return logoutUrl;
};

export default AuthenticationService;
