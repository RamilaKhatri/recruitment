import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { setSession } from "../utils/auth";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
)
  .trim()
  .replace(/\/$/, "");

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Login failed.");
        return;
      }

      const role = data.user?.role;

      if (role !== "CANDIDATE" && role !== "HR_ADMIN") {
        setError("This account cannot access the portal.");
        return;
      }

      setSession(data.token, data.user);

      navigate(role === "HR_ADMIN" ? "/hr/dashboard" : "/dashboard", {
        replace: true
      });
    } catch (requestError) {
      console.error("Login error:", requestError);
      setError("Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8"
      >
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold tracking-wide text-white">
            RMS
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Portal Login
          </h1>
          <p className="text-sm text-slate-500">
            Sign in as a candidate or HR administrator.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
          >
            {error}
          </div>
        )}

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">
              Email address
            </span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              autoComplete="username"
              onChange={(event) => setEmail(event.target.value)}
              required
              className="block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">
              Password
            </span>
            <input
              type="password"
              placeholder="Your password"
              value={password}
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              className="block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </main>
  );
}

export default Login;
