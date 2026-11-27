import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { getApiUrl } from "../config/api";
import {
  AuthAlert,
  AuthCard,
  AuthHeader,
  AuthLayout,
  PasswordField,
  PasswordRules,
  SubmitButton
} from "../components/auth/AuthUI";
import { getApiErrorMessage, getPasswordError } from "../utils/authValidation";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    const passwordError = getPasswordError(password);

    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError("");
      return;
    }

    if (!token) {
      setError("This reset link is missing its token.");
      return;
    }

    setErrors({});
    setError("");
    setLoading(true);

    try {
      const response = await fetch(getApiUrl("api/auth/reset-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(getApiErrorMessage(data, "Unable to reset your password. Please try again."));
        return;
      }

      navigate("/login", {
        replace: true,
        state: { success: "Password reset successfully. Please log in." }
      });
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Password Recovery"
      heading="Get back to your workspace."
      description="Choose a strong new password and continue securely to your RMS portal."
    >
      <AuthCard>
        <AuthHeader
          eyebrow="Reset password"
          title="Set a new password"
          description="Choose a strong password you haven't used before."
        />

        <div className="mt-6 space-y-3">
          {error && <AuthAlert tone="error">{error}</AuthAlert>}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-4">
            <PasswordField
              label="New Password"
              name="new-password"
              placeholder="Enter your new password"
              value={password}
              show={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({ ...current, password: "" }));
                setError("");
              }}
              error={errors.password}
              autoComplete="new-password"
              required
              disabled={loading}
            />

            <PasswordField
              label="Confirm New Password"
              name="confirm-new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              show={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((current) => !current)}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setErrors((current) => ({ ...current, confirmPassword: "" }));
                setError("");
              }}
              error={errors.confirmPassword}
              autoComplete="new-password"
              required
              disabled={loading}
            />
          </div>

          <div className="rounded-xl border border-[#E5EAE7] bg-[#F5F7F8] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#829087]">
              Password requirements
            </p>
            <div className="mt-3">
              <PasswordRules password={password} />
            </div>
          </div>

          <SubmitButton loading={loading} loadingLabel="Updating...">
            Reset Password
          </SubmitButton>

          <p className="text-center text-sm text-[#829087]">
            <Link
              to="/login"
              className="font-semibold text-[#205C46] transition hover:text-[#173F31] hover:underline"
            >
              Back to login
            </Link>
          </p>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export default ResetPassword;
