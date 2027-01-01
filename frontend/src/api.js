import axios from "axios";

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const api = axios.create({ baseURL: `${BACKEND_URL}/api`, withCredentials: true });

export const errorText = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export default api;
