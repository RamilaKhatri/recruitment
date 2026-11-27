import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";

import { getApiUrl } from "../config/api";
import {
  AuthAlert,
  AuthCard,
  AuthCheckbox,
  AuthFooterLink,
  AuthHeader,
  AuthLayout,
  PasswordField,
  SubmitButton,
  TextField
} from "../components/auth/AuthUI";
import { getApiErrorMessage, isValidEmail } from "../utils/authValidation";
import { setSession } from "../utils/auth";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.success || "";

  const clearFieldError = (field) => {
    setErrors((current) => ({ ...current, [field]: "" }));
    setError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!isValidEmail(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setError("");
    setLoading(true);

    try {
      const response = await fetch(getApiUrl("api/auth/login"), {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: email.trim(), password, remember })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(getApiErrorMessage(data, "Unable to sign in. Please try again."));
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
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="RMS Recruitment Platform"
      heading="Find opportunities. Build your future."
      description="A secure workspace where candidates and HR administrators manage every step of the hiring journey."
    >
      <AuthCard>
        <AuthHeader
          eyebrow="Secure sign in"
          title="Welcome back"
          description="Sign in to continue to your RMS workspace."
        />

        <div className="mt-6 space-y-3">
          {successMessage && <AuthAlert tone="success">{successMessage}</AuthAlert>}
          {error && <AuthAlert tone="error">{error}</AuthAlert>}
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-5" noValidate>
          <div className="space-y-4">
            <TextField
              label="Email Address"
              name="email"
              type="email"
              icon={Mail}
              placeholder="Enter your email address"
              value={email}
              autoComplete="username"
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              error={errors.email}
              required
              disabled={loading}
            />

            <PasswordField
              label="Password"
              name="password"
              placeholder="Enter your password"
              value={password}
              show={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              error={errors.password}
              required
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <AuthCheckbox
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              label="Remember me"
              description="Stay signed in on this device."
            />
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-[#205C46] transition hover:text-[#173F31] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <SubmitButton loading={loading} loadingLabel="Signing in...">
            Sign In
          </SubmitButton>

          <AuthFooterLink
            prompt="Don't have an account?"
            to="/register"
            label="Create a candidate account."
          />
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export default Login;
