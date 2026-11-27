import { useState } from "react";
import { Mail } from "lucide-react";

import { getApiUrl } from "../config/api";
import {
  AuthAlert,
  AuthBackLink,
  AuthCard,
  AuthHeader,
  AuthLayout,
  SubmitButton,
  TextField
} from "../components/auth/AuthUI";
import { getApiErrorMessage, isValidEmail } from "../utils/authValidation";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setFieldError("Email address is required.");
      return;
    }

    if (!isValidEmail(email)) {
      setFieldError("Enter a valid email address.");
      return;
    }

    setFieldError("");
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(getApiUrl("api/auth/forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(getApiErrorMessage(data, "Unable to request a password reset. Please try again."));
        return;
      }

      setMessage(data.message);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account Recovery"
      heading="Secure access. Simple recovery."
      description="Reset your RMS password through a secure link sent to your registered email address."
    >
      <AuthCard>
        <AuthHeader
          eyebrow="Password recovery"
          title="Forgot password"
          description="Enter your email and we'll send reset instructions."
        />

        <div className="mt-6 space-y-3">
          {message && <AuthAlert tone="success">{message}</AuthAlert>}
          {error && <AuthAlert tone="error">{error}</AuthAlert>}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <TextField
            label="Email Address"
            name="email"
            type="email"
            icon={Mail}
            placeholder="Enter your email address"
            value={email}
            autoComplete="email"
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldError("");
              setError("");
              setMessage("");
            }}
            error={fieldError}
            required
            disabled={loading}
          />

          <SubmitButton loading={loading} loadingLabel="Sending...">
            Send Reset Link
          </SubmitButton>

          <div className="text-center">
            <AuthBackLink to="/login">Back to login</AuthBackLink>
          </div>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export default ForgotPassword;
