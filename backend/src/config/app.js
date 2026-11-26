const DEFAULT_FRONTEND_URL = "http://localhost:5173";

export const getAllowedFrontendOrigins = () =>
  Array.from(
    new Set(
      [
        ...(process.env.FRONTEND_URL || "").split(","),
        DEFAULT_FRONTEND_URL,
        "http://127.0.0.1:5173"
      ]
        .map((origin) => origin.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    )
  );

export const getFrontendUrl = () =>
  getAllowedFrontendOrigins()[0] || DEFAULT_FRONTEND_URL;
