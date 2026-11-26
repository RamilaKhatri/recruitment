import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
)
  .trim()
  .replace(/\/$/, "");

const inputClassName =
  "block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300";

const passwordRules = (password) => {
  const rules = [
    { label: "At least 8 characters", valid: password.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "One lowercase letter", valid: /[a-z]/.test(password) },
    { label: "One number", valid: /\d/.test(password) },
    { label: "One special character", valid: /[^A-Za-z0-9]/.test(password) }
  ];

  return rules;
};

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

  const navigate = useNavigate();

  const updateField = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const validate = () => {
    if (!form.name.trim()) return "Full name is required.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Enter a valid email address.";
    }

    const failedRule = passwordRules(form.password).find(
      (rule) => !rule.valid
    );

    if (failedRule) return `Password must include ${failedRule.label.toLowerCase()}.`;

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }

    return null;
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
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
        setError(data.message || "Unable to create your account.");
        return;
      }

      navigate("/login", {
        replace: true,
        state: {
          success: "Account created successfully. Please log in."
        }
      });
    } catch (requestError) {
      console.error("Registration error:", requestError);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const passwordField = (field, label, show, toggleShow) => (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      <span className="relative block">
        <input
          type={show ? "text" : "password"}
          placeholder="At least 8 characters"
          value={form[field]}
          autoComplete={field === "password" ? "new-password" : "new-password"}
          onChange={updateField(field)}
          required
          className={`${inputClassName} pr-11`}
        />
        <button
          type="button"
          aria-label={show ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={show}
          onClick={toggleShow}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 transition hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold tracking-wide text-white shadow-sm">
            RMS
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
            Candidate Registration
          </p>
        </div>

        <form
          onSubmit={handleRegister}
          className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8"
        >
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
              Create your account
            </h1>
            <p className="text-sm text-slate-500">
              Apply for jobs and track your recruitment progress.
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

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="block text-sm font-medium text-slate-700">
                Full Name
              </span>
              <input
                type="text"
                placeholder="Your full name"
                value={form.name}
                autoComplete="name"
                onChange={updateField("name")}
                required
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="block text-sm font-medium text-slate-700">
                Email Address
              </span>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                autoComplete="email"
                onChange={updateField("email")}
                required
                className={inputClassName}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="block text-sm font-medium text-slate-700">
                Phone Number <span className="text-slate-400">(optional)</span>
              </span>
              <input
                type="tel"
                placeholder="Your phone number"
                value={form.phone}
                autoComplete="tel"
                onChange={updateField("phone")}
                className={inputClassName}
              />
            </label>

            {passwordField(
              "password",
              "Password",
              showPassword,
              () => setShowPassword((current) => !current)
            )}

            {passwordField(
              "confirmPassword",
              "Confirm Password",
              showConfirmPassword,
              () => setShowConfirmPassword((current) => !current)
            )}
          </div>

          <ul className="grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
            {passwordRules(form.password).map((rule) => (
              <li
                key={rule.label}
                className={rule.valid ? "text-emerald-600" : "text-slate-500"}
              >
                {rule.valid ? "✓" : "•"} {rule.label}
              </li>
            ))}
          </ul>

          <button type="submit" disabled={loading} className={primaryButtonClassName}>
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Login
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}

export default Register;
