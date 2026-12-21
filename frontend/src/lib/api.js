import { translate } from "../i18n/runtime";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(
  /\/+$/,
  ""
);

const TOKEN_STORAGE_KEY = "covoitcampus_jwt";

let coldStartListener = null;

export function setColdStartListener(listener) {
  coldStartListener = listener;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = "api_error", errors = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

async function request(path, { method = "GET", body = null, auth = true, signal } = {}) {
  const headers = {};
  if (body !== null) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  let slowTimer = null;
  if (coldStartListener) {
    slowTimer = window.setTimeout(() => {
      coldStartListener(true);
    }, 2200);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const detail = data?.detail;
      if (detail && typeof detail === "object") {
        throw new ApiError(translate(detail.message || "Request failed."), {
          status: response.status,
          code: detail.code || "api_error",
          errors: detail.errors || null,
        });
      }
      throw new ApiError(
        typeof detail === "string"
          ? translate(detail)
          : translate("Request failed with status {status}.", { status: response.status }),
        { status: response.status }
      );
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err?.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      translate(
        "Could not reach the CoVoitCampus server. If using free hosting, it may still be waking up."
      ),
      { status: 0, code: "network_error" }
    );
  } finally {
    if (slowTimer !== null) {
      window.clearTimeout(slowTimer);
    }
    if (coldStartListener) {
      coldStartListener(false);
    }
  }
}

export const api = {
  baseUrl: API_BASE_URL,

  health() {
    return request("/health", { auth: false });
  },

  register(payload) {
    return request("/auth/register", { method: "POST", body: payload, auth: false });
  },

  login(payload) {
    return request("/auth/login", { method: "POST", body: payload, auth: false });
  },

  logout() {
    return request("/auth/logout", { method: "POST" });
  },

  me() {
    return request("/auth/me");
  },

  updateProfile(payload) {
    return request("/users/me", { method: "PATCH", body: payload });
  },

  searchRides(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "" && value !== false) {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    return request(`/rides${qs ? `?${qs}` : ""}`, { auth: false });
  },

  getRide(rideId) {
    return request(`/rides/${rideId}`, { auth: false });
  },

  previewFare(rideId, seats, frontSeatComfort) {
    const qs = new URLSearchParams({
      seats: String(seats),
      front_seat_comfort: String(Boolean(frontSeatComfort)),
    });
    return request(`/rides/${rideId}/fare-preview?${qs.toString()}`, { auth: false });
  },

  createRide(payload) {
    return request("/rides", { method: "POST", body: payload });
  },

  updateRide(rideId, payload) {
    return request(`/rides/${rideId}`, { method: "PATCH", body: payload });
  },

  cancelRide(rideId) {
    return request(`/rides/${rideId}`, { method: "DELETE" });
  },

  myRides() {
    return request("/rides/me");
  },

  requestBooking(rideId, payload) {
    return request(`/rides/${rideId}/bookings`, { method: "POST", body: payload });
  },

  myBookings() {
    return request("/bookings/me");
  },

  rideBookings(rideId) {
    return request(`/rides/${rideId}/bookings`);
  },

  acceptBooking(bookingId) {
    return request(`/bookings/${bookingId}/accept`, { method: "PATCH" });
  },

  rejectBooking(bookingId) {
    return request(`/bookings/${bookingId}/reject`, { method: "PATCH" });
  },

  cancelBooking(bookingId) {
    return request(`/bookings/${bookingId}/cancel`, { method: "PATCH" });
  },

  estimateRoute(payload, { signal } = {}) {
    return request("/routing/estimate", { method: "POST", body: payload, auth: false, signal });
  },

  searchLocations(query = "", remote = false, { signal } = {}) {
    const qs = new URLSearchParams({ q: query, remote: String(remote) });
    return request(`/routing/locations?${qs.toString()}`, { auth: false, signal });
  },

  getFuelConfig() {
    return request("/routing/fuel-config", { auth: false });
  },
};
