import { getStatusLabel } from "../../constants/hr";

const badgeStyles = {
  submitted: "bg-sky-50 text-sky-700 ring-sky-200",
  under_review: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  shortlisted: "bg-violet-50 text-violet-700 ring-violet-200",
  interview: "bg-amber-50 text-amber-800 ring-amber-200",
  selected: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  withdrawn: "bg-slate-100 text-slate-600 ring-slate-200",
  published: "bg-blue-50 text-blue-700 ring-blue-200",
  closed: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  draft: "bg-orange-50 text-orange-700 ring-orange-200",
  scheduled: "bg-sky-50 text-sky-700 ring-sky-200",
  rescheduled: "bg-amber-50 text-amber-800 ring-amber-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  sent: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  expired: "bg-orange-50 text-orange-700 ring-orange-200",
  initiated: "bg-sky-50 text-sky-700 ring-sky-200",
  documents_pending: "bg-amber-50 text-amber-800 ring-amber-200",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  on_hold: "bg-orange-50 text-orange-700 ring-orange-200",
  pending_onboarding: "bg-slate-100 text-slate-600 ring-slate-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  terminated: "bg-rose-50 text-rose-700 ring-rose-200",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unknown: "bg-slate-100 text-slate-600 ring-slate-200"
};

function StatusBadge({ status }) {
  const normalized = String(status || "unknown").toLowerCase();

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        badgeStyles[normalized] || badgeStyles.unknown
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

export default StatusBadge;
