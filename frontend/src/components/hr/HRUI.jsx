import { ChevronRight } from "lucide-react";

const statTones = {
  primary: {
    icon: "bg-hr-surface-muted text-hr-primary",
    accent: "bg-hr-primary"
  },
  secondary: {
    icon: "bg-hr-surface-muted text-hr-secondary",
    accent: "bg-hr-secondary"
  },
  success: {
    icon: "bg-emerald-50 text-hr-success",
    accent: "bg-hr-success"
  },
  warning: {
    icon: "bg-amber-50 text-hr-warning",
    accent: "bg-hr-warning"
  },
  danger: {
    icon: "bg-rose-50 text-hr-danger",
    accent: "bg-hr-danger"
  }
};

const progressTones = {
  primary: "bg-hr-primary",
  secondary: "bg-hr-secondary",
  success: "bg-hr-success",
  warning: "bg-hr-warning",
  danger: "bg-hr-danger"
};

export function HRPageHeader({ eyebrow, title, description, actions }) {
  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-hr-secondary">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-hr-text sm:text-[1.75rem]">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-hr-muted">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </section>
  );
}

export function HRCard({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-hr-border bg-hr-surface shadow-[0_1px_2px_rgba(35,58,48,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}

export function HRCardHeader({ title, description, icon: Icon, action }) {
  return (
    <header className="flex flex-col gap-3 border-b border-hr-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-surface-muted text-hr-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-hr-text">{title}</h3>
          {description && (
            <p className="mt-0.5 truncate text-xs text-hr-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function HRStatCard({ label, value, hint, icon: Icon, tone = "primary" }) {
  const styles = statTones[tone] || statTones.primary;

  return (
    <article className="relative overflow-hidden rounded-2xl border border-hr-border bg-hr-surface p-5 shadow-[0_1px_2px_rgba(35,58,48,0.04)]">
      <span className={`absolute inset-x-0 top-0 h-1 ${styles.accent}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-hr-muted">{label}</p>
          <strong className="mt-3 block text-3xl font-semibold tracking-tight text-hr-text">
            {value}
          </strong>
          {hint && <p className="mt-1 text-xs text-hr-muted">{hint}</p>}
        </div>
        {Icon && (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </div>
    </article>
  );
}

export function HRProgressBar({ value, max, tone = "primary" }) {
  const percentage = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-hr-background">
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${
          progressTones[tone] || progressTones.primary
        }`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

export function HRListRowLink({ to, label }) {
  return (
    <a
      className="inline-flex items-center gap-1 text-xs font-semibold text-hr-primary transition hover:text-hr-primary-dark"
      href={to}
    >
      {label}
      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}
