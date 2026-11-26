const DEFAULT_API_BASE_URL = "http://localhost:5000";

const normalizeBaseUrl = (value) =>
  String(value || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, "");

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const getApiUrl = (path = "") => {
  const suffix = String(path).replace(/^\/+/, "");

  return suffix ? `${API_BASE_URL}/${suffix}` : API_BASE_URL;
};
