import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  ONBOARDING_STATUSES,
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const statCards = [
  { key: "total", label: "Total", tone: "indigo" },
  { key: "INITIATED", label: "Initiated", tone: "sky" },
  { key: "DOCUMENTS_PENDING", label: "Documents pending", tone: "amber" },
  { key: "IN_PROGRESS", label: "In progress", tone: "violet" },
  { key: "COMPLETED", label: "Completed", tone: "emerald" }
];

const statToneClasses = {
  indigo: "text-indigo-700 bg-indigo-50",
  sky: "text-sky-700 bg-sky-50",
  amber: "text-amber-800 bg-amber-50",
  violet: "text-violet-700 bg-violet-50",
  emerald: "text-emerald-700 bg-emerald-50"
};

function HROnboarding() {
  const [onboardings, setOnboardings] = useState([]);
  const [eligible, setEligible] = useState([]);
  const [awaiting, setAwaiting] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [initiating, setInitiating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [onboardingResponse, eligibleResponse] = await Promise.all([
        api.get("/admin/onboarding"),
        api.get("/admin/onboarding/eligible-candidates")
      ]);

      setOnboardings(onboardingResponse.data.onboardings || []);
      setStats(onboardingResponse.data.stats || {});
      setEligible(eligibleResponse.data.candidates || []);
      setAwaiting(eligibleResponse.data.awaitingAcceptance || []);
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load onboarding data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const filteredOnboardings = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return onboardings.filter((onboarding) => {
      if (filter !== "all" && onboarding.status !== filter) return false;
      if (!search) return true;

      return [
        onboarding.employee?.employeeCode,
        onboarding.employee?.candidate?.name,
        onboarding.employee?.candidate?.email,
        onboarding.employee?.jobTitle
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search));
    });
  }, [filter, onboardings, searchTerm]);

  const matchesSearch = (candidate) => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return true;

    return [
      candidate.candidate?.name,
      candidate.candidate?.email,
      candidate.jobTitle,
      candidate.department?.name
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(search));
  };

  const visibleEligible = eligible.filter(matchesSearch);
  const visibleAwaiting = awaiting.filter(matchesSearch);

  const openInitiateForm = (offerId) => {
    setNotice("");
    setEmailNotice("");
    setActionError("");
    setSelectedOfferId(offerId || eligible[0]?.offerId || "");
    setFormOpen(true);
  };

  const handleInitiate = async (event) => {
    event.preventDefault();
    setNotice("");
    setEmailNotice("");
    setActionError("");

    if (!selectedOfferId) {
      setActionError("Select an accepted offer to initiate onboarding.");
      return;
    }

    setInitiating(true);

    try {
      const response = await api.post("/admin/onboarding/initiate", {
        offerId: selectedOfferId
      });
      const successMessage =
        response.data.message || "Onboarding initiated successfully.";

      setNotice(
        response.data.emailSent
          ? successMessage
          : `${successMessage} Email notification was not sent.`
      );
      setEmailNotice(
        response.data.emailSent
          ? ""
          : response.data.emailError || "The email notification was not sent."
      );
      setFormOpen(false);
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to initiate onboarding.")
      );
    } finally {
      setInitiating(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            HR workspace
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Employee Onboarding
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Initiate onboarding for accepted offers, track documents and tasks,
            and complete the joining process.
          </p>
        </div>
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={() => openInitiateForm()}
          disabled={loading}
        >
          Initiate Onboarding
          {eligible.length > 0 ? ` (${eligible.length})` : ""}
        </button>
      </section>

      {notice && (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          {notice}
        </div>
      )}
      {emailNotice && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          role="status"
        >
          {emailNotice}
        </div>
      )}
      {actionError && (
        <div
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {!loading && !error && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((card) => (
            <div className={`${cardClassName} p-5`} key={card.key}>
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <p
                className={`mt-2 rounded-lg px-2 py-1 text-2xl font-bold ${statToneClasses[card.tone]}`}
              >
                {stats[card.key] || 0}
              </p>
            </div>
          ))}
        </section>
      )}

      {!loading && !error && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              ["all", "All"],
              ...ONBOARDING_STATUSES.map((status) => [
                status,
                getStatusLabel(status)
              ])
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  filter === value
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            className={`${inputClassName} sm:max-w-xs`}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search employee, email or job title"
            aria-label="Search onboarding records"
          />
        </div>
      )}

      {!loading && !error && (
        <section className={`${cardClassName} overflow-hidden`}>
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Candidate offers
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Accepted offers are ready to initiate. Sent offers are awaiting
                the candidate's response.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                {visibleEligible.length} ready
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">
                {visibleAwaiting.length} awaiting
              </span>
            </div>
          </div>

          {visibleEligible.length === 0 && visibleAwaiting.length === 0 && (
            <StateMessage
              title="No candidate offers"
              message="Offers will appear here after they are created. Onboarding becomes available when a candidate accepts."
            />
          )}

          {visibleEligible.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-emerald-50/60">
                  <tr>
                    {[
                      "Candidate",
                      "Position",
                      "Accepted",
                      "Joining date",
                      "Status",
                      "Action"
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEligible.map((candidate) => (
                    <tr key={candidate.offerId}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {candidate.candidate?.name || "Candidate"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {candidate.candidate?.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-700">
                        {candidate.jobTitle || "N/A"}
                        <p className="text-xs text-slate-500">
                          {candidate.department?.name || "No department"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDateTime(candidate.acceptedAt)}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDate(candidate.joiningDate)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={candidate.offerStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
                          onClick={() => openInitiateForm(candidate.offerId)}
                        >
                          Initiate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {visibleAwaiting.length > 0 && (
            <div className="overflow-x-auto border-t border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-amber-50/60">
                  <tr>
                    {[
                      "Candidate",
                      "Position",
                      "Offer sent",
                      "Joining date",
                      "Status",
                      "Next step"
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleAwaiting.map((candidate) => (
                    <tr key={candidate.offerId}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {candidate.candidate?.name || "Candidate"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {candidate.candidate?.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-700">
                        {candidate.jobTitle || "N/A"}
                        <p className="text-xs text-slate-500">
                          {candidate.department?.name || "No department"}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDateTime(candidate.sentAt)}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDate(candidate.joiningDate)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={candidate.offerStatus} />
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">
                        Awaiting candidate acceptance
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading onboarding"
          message="Fetching onboarding records and eligible candidates."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Onboarding unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={loadData}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && filteredOnboardings.length === 0 && (
        <StateMessage
          title="No onboarding records"
          message="Initiate onboarding when a candidate has accepted an offer."
        />
      )}

      {!loading && !error && filteredOnboardings.length > 0 && (
        <section className={`${cardClassName} overflow-x-auto`}>
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Employee",
                  "Position",
                  "Joining date",
                  "Status",
                  "Progress",
                  "Started",
                  "Action"
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOnboardings.map((onboarding) => (
                <tr key={onboarding.id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {onboarding.employee?.candidate?.name || "Candidate"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {onboarding.employee?.employeeCode ||
                        onboarding.employee?.candidate?.email}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-700">
                    {onboarding.employee?.jobTitle || "N/A"}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-700">
                    {formatDate(onboarding.employee?.joiningDate)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={onboarding.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${onboarding.progress?.percent || 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-600">
                        {onboarding.progress?.percent || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatDateTime(onboarding.startedAt)}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
                      to={`/hr/onboarding/${onboarding.id}`}
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Initiate onboarding"
        >
          <form
            className="w-full max-w-xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6"
            onSubmit={handleInitiate}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Initiate onboarding
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Select a candidate who has accepted an offer.
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={() => setFormOpen(false)}
              >
                Close
              </button>
            </div>

            {eligible.length === 0 ? (
              <div
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
                role="status"
              >
                No candidates have accepted an offer yet. Sent offers are shown
                in the candidate offers table as awaiting acceptance.
              </div>
            ) : (
              <label className="block text-sm font-medium text-slate-700">
                Accepted offer
                <select
                  className={`mt-1.5 ${inputClassName}`}
                  value={selectedOfferId}
                  onChange={(event) => setSelectedOfferId(event.target.value)}
                >
                  {eligible.map((candidate) => (
                    <option key={candidate.offerId} value={candidate.offerId}>
                      {candidate.candidate?.name || "Candidate"} ·{" "}
                      {candidate.jobTitle || "Offer"} · Joining{" "}
                      {formatDate(candidate.joiningDate)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {actionError && (
              <p
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                role="alert"
              >
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={initiating || !eligible.length}
              >
                {initiating ? "Working..." : "Initiate Onboarding"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default HROnboarding;
