import { useSyncExternalStore } from "react";

const TOKEN_KEY = "token";
const USER_KEY = "user";
const listeners = new Set();

const API_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
)
  .trim()
  .replace(/\/$/, "");

const notify = () => {
  listeners.forEach((listener) => listener());
};

export const subscribeAuth = (listener) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
};

const getSnapshot = () =>
  JSON.stringify({
    token: getToken(),
    user: getStoredUser()
  });

export const useAuth = () => {
  const snapshot = useSyncExternalStore(
    subscribeAuth,
    getSnapshot,
    getSnapshot
  );

  const { token, user } = JSON.parse(snapshot);

  return {
    token,
    user,
    isHR: user?.role === "HR_ADMIN",
    isCandidate: user?.role === "CANDIDATE"
  };
};

export const setSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  notify();
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  notify();
};

export const refreshSession = async () => {
  try {
    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.token || !data.user) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
};

export const logoutSession = async () => {
  try {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });
  } catch {
    return;
  } finally {
    clearSession();
  }
};
