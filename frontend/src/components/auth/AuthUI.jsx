import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRoundCheck
} from "lucide-react";

import { passwordRules } from "../../utils/authValidation";

function AuthBrand({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex items-center justify-center rounded-xl font-bold tracking-wide ${
          compact
            ? "h-10 w-10 bg-[#205C46] text-xs text-white"
            : "h-11 w-11 border border-white/20 bg-white/10 text-sm text-white backdrop-blur"
        }`}
      >
        RMS
      </span>
      <span className={compact ? "min-w-0" : "min-w-0"}>
        <strong
          className={`block truncate font-semibold ${
            compact ? "text-sm text-[#233A30]" : "text-white"
          }`}
        >
          Recruitment Management System
        </strong>
        <span
          className={`block truncate text-xs ${
            compact ? "text-[#829087]" : "text-white/70"
          }`}
        >
          RMS Recruitment Platform
        </span>
      </span>
    </div>
  );
}

function AuthIllustration() {
  const stages = [
    { icon: UserRoundCheck, label: "Candidate profile" },
    { icon: BriefcaseBusiness, label: "Role matching" },
    { icon: ShieldCheck, label: "Interview process" }
  ];

  return (
    <div className="relative mt-10 w-full max-w-md">
      <div className="absolute -right-5 -top-5 h-24 w-24 rounded-3xl border border-white/10 bg-white/5" aria-hidden="true" />
      <div className="relative rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/60">
              Recruitment workflow
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              One connected hiring journey
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {stages.map((stage, index) => {
            const Icon = stage.icon;

            return (
              <div
                key={stage.label}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 text-[#233A30] shadow-[0_12px_30px_rgba(18,51,38,0.18)]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F2EC] text-[#205C46]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{stage.label}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F5F7F8]">
                    <div
                      className="h-full rounded-full bg-[#347653]"
                      style={{ width: `${72 - index * 16}%` }}
                    />
                  </div>
                </div>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E8F2EC] text-[#258653]">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AuthLayout({
  eyebrow,
  heading,
  description,
  footerNote = "Connecting talent with opportunity.",
  contentClassName = "max-w-md xl:max-w-lg",
  children
}) {
  return (
    <div className="auth-workspace min-h-screen bg-[#F5F7F8] text-[#233A30]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="relative hidden w-[46%] shrink-0 flex-col justify-between overflow-hidden bg-[#205C46] px-10 py-10 text-white lg:flex xl:px-14">
          <div
            className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#347653]/30 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-[#E8F2EC]/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <AuthBrand />
          </div>

          <div className="relative my-10">
            {eyebrow && (
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B9D2C4]">
                {eyebrow}
              </p>
            )}
            <h1 className="mt-4 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
              {heading}
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-white/75">{description}</p>
            <AuthIllustration />
          </div>

          <p className="relative text-xs font-medium tracking-wide text-white/60">{footerNote}</p>
        </aside>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          <div className={`w-full ${contentClassName}`}>
            <div className="mb-6 lg:hidden">
              <AuthBrand compact />
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export function AuthCard({ children }) {
  return (
    <section className="rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-[0_18px_45px_rgba(32,92,70,0.08)] sm:p-8">
      {children}
    </section>
  );
}

export function AuthHeader({ eyebrow, title, description }) {
  return (
    <div className="space-y-2">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#347653]">
          {eyebrow}
        </p>
      )}
      <h2 className="text-2xl font-semibold tracking-tight text-[#233A30] sm:text-[1.75rem]">
        {title}
      </h2>
      <p className="text-sm leading-6 text-[#829087]">{description}</p>
    </div>
  );
}

export function AuthAlert({ tone = "error", children }) {
  const styles =
    tone === "success"
      ? "border-[#B9D2C4] bg-[#E8F2EC] text-[#258653]"
      : tone === "info"
        ? "border-[#B9D2C4] bg-[#F5F7F8] text-[#347653]"
        : "border-red-200 bg-red-50 text-[#D9534F]";
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm leading-6 ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function TextField({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  autoComplete,
  icon: Icon,
  error,
  required = false,
  disabled = false
}) {
  const inputId = `auth-${name}`;
  const errorId = `${inputId}-error`;

  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <span className="flex items-center gap-1 text-sm font-medium text-[#51675C]">
        {label}
        {required && <span className="text-[#D9534F]">*</span>}
      </span>
      <span className="relative block">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829087]"
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`block w-full rounded-xl border bg-white py-2.5 text-sm text-[#233A30] placeholder:text-[#829087] transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#F5F7F8] ${
            Icon ? "pl-10 pr-3" : "px-3"
          } ${
            error
              ? "border-[#D9534F] focus:border-[#D9534F] focus:ring-red-100"
              : "border-[#E5EAE7] focus:border-[#347653] focus:ring-[#E8F2EC]"
          }`}
        />
      </span>
      {error && (
        <span id={errorId} className="block text-xs font-medium text-[#D9534F]">
          {error}
        </span>
      )}
    </label>
  );
}

export function PasswordField({
  label,
  name,
  placeholder = "Enter your password",
  value,
  onChange,
  show,
  onToggle,
  error,
  autoComplete = "current-password",
  required = true,
  disabled = false
}) {
  const inputId = `auth-${name}`;
  const errorId = `${inputId}-error`;

  return (
    <label className="block space-y-1.5" htmlFor={inputId}>
      <span className="flex items-center gap-1 text-sm font-medium text-[#51675C]">
        {label}
        {required && <span className="text-[#D9534F]">*</span>}
      </span>
      <span className="relative block">
        <LockKeyhole
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829087]"
          aria-hidden="true"
        />
        <input
          id={inputId}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`block w-full rounded-xl border bg-white py-2.5 pl-10 pr-11 text-sm text-[#233A30] placeholder:text-[#829087] transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#F5F7F8] ${
            error
              ? "border-[#D9534F] focus:border-[#D9534F] focus:ring-red-100"
              : "border-[#E5EAE7] focus:border-[#347653] focus:ring-[#E8F2EC]"
          }`}
        />
        <button
          type="button"
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          onClick={onToggle}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-[#829087] transition hover:text-[#205C46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653]"
        >
          {show ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </span>
      {error && (
        <span id={errorId} className="block text-xs font-medium text-[#D9534F]">
          {error}
        </span>
      )}
    </label>
  );
}

export function PasswordRules({ password }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {passwordRules(password).map((rule) => (
        <li
          key={rule.label}
          className={`flex items-center gap-1.5 text-xs ${
            rule.valid ? "text-[#258653]" : "text-[#829087]"
          }`}
        >
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
              rule.valid ? "bg-[#E8F2EC] text-[#258653]" : "bg-[#F5F7F8] text-[#829087]"
            }`}
          >
            <Check className="h-3 w-3" aria-hidden="true" />
          </span>
          {rule.label}
        </li>
      ))}
    </ul>
  );
}

export function AuthCheckbox({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#51675C]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#B9D2C4] accent-[#205C46] focus:ring-[#347653]"
      />
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-[#829087]">{description}</span>}
      </span>
    </label>
  );
}

export function SubmitButton({ loading, loadingLabel, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#205C46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173F31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#B9D2C4]"
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {loading ? loadingLabel : children}
    </button>
  );
}

export function AuthFooterLink({ prompt, to, label }) {
  return (
    <p className="text-center text-sm text-[#829087]">
      {prompt}{" "}
      <Link
        to={to}
        className="inline-flex items-center gap-1 font-semibold text-[#205C46] transition hover:text-[#173F31] hover:underline"
      >
        {label}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </p>
  );
}

export function AuthBackLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
    >
      <ArrowRight className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
      {children}
    </Link>
  );
}
