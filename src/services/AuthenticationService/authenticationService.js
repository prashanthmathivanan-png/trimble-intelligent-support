import {
  codeChallenger,
  codeVerifier,
  currentTimeInSec,
} from "../../utils/AuthUtil/auth-utils";
import {
  getItemFromLocalStorage,
  setItemInLocalStorage,
  removeAllItemsFromLocalStorage,
} from "../../utils/LocalstorageUtil/localstorage-utils";
import { env, get } from "../../config/prod-config";

class AuthenticationService {
  constructor() {}

  GetAuthCodeUrl() {
    return getAuthCodeUrl();
  }

  LogoutUser() {
    return getLogoutUrl();
  }

  async ValidateAuthentication() {
    let accessToken = getItemFromLocalStorage("accessToken");
    let authCode = getItemFromLocalStorage("authCode");
    let refreshToken = getItemFromLocalStorage("refreshToken");
    let expiresInTime = getItemFromLocalStorage("expiresIn");
    if (
      accessToken &&
      accessToken !== "undefined" &&
      authCode &&
      refreshToken &&
      expiresInTime
    ) {
      return await this.CheckTokenValidity();
    }
    return false;
  }

  async GetAuthCodeFromURLAndStoreInLocalStorage(URL) {
    const codeRegex = /[?&]code=([^&]+)/;
    const match = codeRegex.exec(URL);
    const authCodeValue = match && decodeURIComponent(match[1]);
    if (authCodeValue) {
      setItemInLocalStorage("authCode", authCodeValue);
    }
  }

  async GetAccessToken() {
    let authorization_code = getItemFromLocalStorage("authCode");
    let parameters = {
      grant_type: "authorization_code",
      code: authorization_code,
      tenantDomain: get("tenantDomain"),
      redirect_uri: get("redirectUrl"),
      client_id: get("clientId"),
      code_verifier: getItemFromLocalStorage("codeVerifier"),
      code_challenge: codeChallenger(codeVerifier()),
      code_challenge_method: "S256",
    };
    const formBody = Object.entries(parameters)
      .map(
        ([key, value]) =>
          encodeURIComponent(key) + "=" + encodeURIComponent(value ?? ""),
      )
      .join("&");
    const response = await fetch(get("accessTokenUrl"), {
      headers: new Headers({
        "Content-Type": "application/x-www-form-urlencoded",
      }),
      method: "POST",
      body: formBody,
    });
    const responseData = await response.json();
    setItemInLocalStorage("idToken", responseData.id_token);
    setItemInLocalStorage("accessToken", responseData.access_token);
    setItemInLocalStorage("refreshToken", responseData.refresh_token);
    setItemInLocalStorage(
      "expiresIn",
      currentTimeInSec() + responseData.expires_in,
    );
    return responseData.access_token;
  }

  async CheckTokenValidity() {
    const tokenExpiryTime = parseInt(getItemFromLocalStorage("expiresIn"));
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
      refresh_token: getItemFromLocalStorage("refreshToken"),
      client_id: get("clientId"),
      code_verifier: getItemFromLocalStorage("codeVerifier"),
      code_challenge: codeChallenger(codeVerifier()),
      code_challenge_method: "S256",
    };
    const formBody = Object.entries(parameters)
      .map(
        ([key, value]) =>
          encodeURIComponent(key) + "=" + encodeURIComponent(value ?? ""),
      )
      .join("&");
    const response = await fetch(get("accessTokenUrl"), {
      headers: new Headers({
        "Content-Type": "application/x-www-form-urlencoded",
      }),
      method: "POST",
      body: formBody,
    });

    if (response.status !== 200) {
      removeAllItemsFromLocalStorage();
      return false;
    }

    const responseData = await response.json();
    setItemInLocalStorage("idToken", responseData.id_token);
    setItemInLocalStorage("refreshToken", responseData.refresh_token);
    setItemInLocalStorage("accessToken", responseData.access_token);
    setItemInLocalStorage(
      "expiresIn",
      currentTimeInSec() + responseData.expires_in,
    );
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
  logoutUrl += "?post_logout_redirect_uri=" + get("logoutRedirectUrl");
  localStorage.clear();
  return logoutUrl;
};

export default AuthenticationService;
