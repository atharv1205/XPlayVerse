import axios from "axios";

// Without an address the API is on the same host as the site.
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || window.location.origin;

const api = axios.create({ baseURL: `${BACKEND_URL}/api`, withCredentials: true });

export const errorText = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export default api;
