import { store } from "@/app/store";
import { setTokenExpired } from "@/app/store/authSlice";
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://greatpurpletree86.conveyor.cloud//",
});

// Variables for handling concurrent token refreshes
let isRefreshing = false;
let refreshSubscribers: {
  resolve: (token: string) => void;
  reject: (err: any) => void;
}[] = [];
let lastRefreshFailedTime = 0;

const subscribeTokenRefresh = (
  resolve: (token: string) => void,
  reject: (err: any) => void,
) => {
  refreshSubscribers.push({ resolve, reject });
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((sub) => sub.resolve(token));
  refreshSubscribers = [];
};

const onRefreshFailed = (error: any) => {
  refreshSubscribers.forEach((sub) => sub.reject(error));
  refreshSubscribers = [];
};

interface JWTPayload {
  exp?: number;
  [key: string]: any;
}

const parseJwt = (token: string): JWTPayload | null => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

const logoutUser = () => {
  store.dispatch(setTokenExpired());
  localStorage.removeItem("token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("userData");
  window.location.href = "/login";
};

const performTokenRefresh = async (
  forceLogoutOnFailure: boolean = true,
): Promise<string> => {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      subscribeTokenRefresh(resolve, reject);
    });
  }

  isRefreshing = true;
  const refreshToken = localStorage.getItem("refresh_token");
  if (!refreshToken) {
    isRefreshing = false;
    if (forceLogoutOnFailure) {
      logoutUser();
    }
    throw new Error("No refresh token");
  }

  try {
    const response = await axios.post(
      "api/v1/users/refresh_token",
      { refresh_token: refreshToken },
      {
        baseURL: api.defaults.baseURL,
        timeout: 5000, // 5-second timeout to prevent indefinite hangs
      },
    );

    const newToken =
      response.data.access_token ||
      response.data.token ||
      response.data.accessToken;
    const newRefreshToken =
      response.data.refresh_token || response.data.refreshToken || refreshToken;

    if (newToken) {
      localStorage.setItem("token", newToken);
      localStorage.setItem("refresh_token", newRefreshToken);

      isRefreshing = false;
      lastRefreshFailedTime = 0; // Reset failure timer on success
      onRefreshed(newToken);
      return newToken;
    } else {
      throw new Error("Invalid token received");
    }
  } catch (err) {
    isRefreshing = false;
    onRefreshFailed(err);
    lastRefreshFailedTime = Date.now(); // Record failure timestamp
    if (forceLogoutOnFailure) {
      logoutUser();
    }
    throw err;
  }
};

api.interceptors.request.use(
  async (config) => {
    let token = localStorage.getItem("token");
    if (token) {
      const payload = parseJwt(token);
      if (payload && payload.exp) {
        const expirationTime = payload.exp * 1000;
        const now = Date.now();
        const timeToExpire = expirationTime - now;

        // Check if token will expire within 90 seconds (1.5 minutes)
        // AND ensure we haven't failed a refresh in the last 60 seconds (throttling)
        if (
          timeToExpire < 90000 &&
          Date.now() - lastRefreshFailedTime > 60000
        ) {
          try {
            token = await performTokenRefresh(false);
          } catch (error) {
            console.warn(
              "Proactive token refresh failed, proceeding with current token:",
              error,
            );
          }
        }
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If the error is 401 and we haven't already retried this request
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const token = await performTokenRefresh(true);
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch (err) {
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
