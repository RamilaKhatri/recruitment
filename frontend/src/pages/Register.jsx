import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Phone, UserRound } from "lucide-react";

import { getApiUrl } from "../config/api";
import {
  AuthAlert,
  AuthCard,
  AuthFooterLink,
  AuthHeader,
  AuthLayout,
  PasswordField,
  PasswordRules,
  SubmitButton,
  TextField
} from "../components/auth/AuthUI";
import {
  getApiErrorMessage,
  getPasswordError,
  isValidEmail
} from "../utils/authValidation";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setError("");
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Full name is required.";
    }

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    const passwordError = getPasswordError(form.password);

    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    return nextErrors;
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setError("");
    setLoading(true);

    try {
      const response = await fetch(getApiUrl("api/auth/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(getApiErrorMessage(data, "Unable to create your account. Please try again."));
        return;
      }

      navigate("/login", {
        replace: true,
        state: {
          success: "Account created successfully. Please log in."
        }
      });
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Candidate Registration"
      heading="Start your career journey."
      description="Create your candidate account to explore roles, submit applications, and track your progress in one secure workspace."
      footerNote="Candidate-only registration with role-based access from day one."
      contentClassName="max-w-xl xl:max-w-2xl"
    >
      <AuthCard>
        <AuthHeader
          eyebrow="Candidate account"
          title="Create your account"
          description="Join RMS and discover opportunities that match your skills."
        />

        {error && (
          <div className="mt-6">
            <AuthAlert tone="error">{error}</AuthAlert>
          </div>
        )}

        <form onSubmit={handleRegister} className="mt-6 space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <TextField
                label="Full Name"
                name="name"
                type="text"
                icon={UserRound}
                placeholder="Enter your full name"
                value={form.name}
                autoComplete="name"
                onChange={updateField("name")}
                error={errors.name}
                required
                disabled={loading}
              />
            </div>

            <div className="sm:col-span-2">
              <TextField
                label="Email Address"
                name="email"
                type="email"
                icon={Mail}
                placeholder="Enter your email address"
                value={form.email}
                autoComplete="email"
                onChange={updateField("email")}
                error={errors.email}
                required
                disabled={loading}
              />
            </div>

            <div className="sm:col-span-2">
              <TextField
                label="Phone Number"
                name="phone"
                type="tel"
                icon={Phone}
                placeholder="Enter your phone number (optional)"
                value={form.phone}
                autoComplete="tel"
                onChange={updateField("phone")}
                error={errors.phone}
                disabled={loading}
              />
            </div>

            <PasswordField
              label="Password"
              name="password"
              placeholder="Create a strong password"
              value={form.password}
              show={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
              onChange={updateField("password")}
              error={errors.password}
              autoComplete="new-password"
              required
              disabled={loading}
            />

            <PasswordField
              label="Confirm Password"
              name="confirmPassword"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              show={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((current) => !current)}
              onChange={updateField("confirmPassword")}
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
              <PasswordRules password={form.password} />
            </div>
          </div>

          <SubmitButton loading={loading} loadingLabel="Creating account...">
            Create Account
          </SubmitButton>

          <AuthFooterLink
            prompt="Already have an account?"
            to="/login"
            label="Sign in."
          />
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export default Register;
