// api.js: ALL communication with the Express API happens in this file.
// No other file in the client calls fetch().
//
// Online: VITE_API_URL is the Vercel API address. Locally: falls back to your laptop's Express.
const API = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "") + "/api";

// What every failed request throws, so pages only need to read: message, status, errors, fields.
//   status 0   = the server could not be reached, or it answered with something that is not our API
//   status 400 = validation failed; "fields" maps a field name to its message, e.g. { name: "Name is required" }
//   status 404 = not found
export class ApiError extends Error {
  constructor(message, status, errors = [], fields = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.fields = fields;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(API + path, {
      ...options,
      // Only requests with a body need this header (it also avoids an extra CORS preflight on GET).
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err; // a cancelled request is not an error to show
    throw new ApiError("Cannot reach the server. Please check your connection and try again.", 0);
  }

  if (response.status === 204) return null; // success without a body (DELETE)

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const unexpected = "The server returned an unexpected response. Please try again later.";
  if (!response.ok) {
    // An error that is not JSON did not come from our API (for example a wrong VITE_API_URL).
    if (data === null || typeof data !== "object") throw new ApiError(unexpected, 0);
    throw new ApiError(
      data.error || "Something went wrong. Please try again.",
      response.status,
      Array.isArray(data.errors) ? data.errors : [],
      data.fields && typeof data.fields === "object" ? data.fields : {}
    );
  }
  if (data === null) throw new ApiError(unexpected, 0);
  return data;
}

// ---- properties (full CRUD) ----

// filters: { q, status, gender_policy, owner_id }. Empty values are left out of the URL.
export function getProperties(filters = {}, signal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value).trim());
    }
  }
  const query = params.toString();
  return request("/properties" + (query ? "?" + query : ""), { signal });
}

export function getProperty(id, signal) {
  return request(`/properties/${encodeURIComponent(id)}`, { signal });
}

export function createProperty(data) {
  return request("/properties", { method: "POST", body: JSON.stringify(data) });
}

export function updateProperty(id, data) {
  return request(`/properties/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(data) });
}

export function deleteProperty(id) {
  return request(`/properties/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// ---- lookup tables (read only, used for dropdowns) ----

export function getOwners() {
  return request("/owners");
}

export function getCampuses() {
  return request("/campuses");
}
