import { useCallback, useEffect, useMemo, useState } from "react";

import api, { getErrorMessage } from "../../utils/api";
import {
  EMPLOYMENT_TYPES,
  OFFER_STATUSES,
  formatAmount,
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const inputBaseClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const fieldClassName = `mt-1.5 ${inputBaseClassName}`;

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const tableHeaderClassName =
  "px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500";

const emptyForm = {
  applicationId: "",
  status: "DRAFT",
  salary: "",
  currency: "NPR",
  jobTitle: "",
  employmentType: "FULL_TIME",
  joiningDate: "",
  expiryDate: "",
  benefits: "",
  offerLetterUrl: "",
  internalNotes: "",
  message: ""
};

const statCards = [
  { key: "total", label: "Total offers", tone: "indigo" },
  { key: "DRAFT", label: "Drafts", tone: "slate" },
  { key: "SENT", label: "Awaiting response", tone: "amber" },
  { key: "ACCEPTED", label: "Accepted", tone: "emerald" },
  { key: "REJECTED", label: "Rejected", tone: "rose" },
  { key: "WITHDRAWN", label: "Withdrawn", tone: "rose" },
  { key: "EXPIRED", label: "Expired", tone: "orange" }
];

const statToneClasses = {
  indigo: "text-indigo-700 bg-indigo-50",
  slate: "text-slate-700 bg-slate-100",
  amber: "text-amber-800 bg-amber-50",
  emerald: "text-emerald-700 bg-emerald-50",
  rose: "text-rose-700 bg-rose-50",
  orange: "text-orange-700 bg-orange-50"
};

const toInputDate = (date) => date.toISOString().slice(0, 10);
const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const isDraft = (offer) => offer.status === "DRAFT";
const isSent = (offer) => offer.status === "SENT";

function HROffers() {
  const [offers, setOffers] = useState([]);
  const [selectedApplications, setSelectedApplications] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [editingOffer, setEditingOffer] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");
  const [detailsOffer, setDetailsOffer] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [offersResponse, applicationsResponse] = await Promise.all([
        api.get("/admin/offers"),
        api.get("/admin/applications")
      ]);

      const eligibleStatuses = ["SHORTLISTED", "INTERVIEW", "SELECTED"];

      setOffers(offersResponse.data.offers || []);
      setStats(offersResponse.data.stats || {});
      setSelectedApplications(
        (applicationsResponse.data.applications || []).filter((application) =>
          eligibleStatuses.includes(application.status)
        )
      );
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load offer data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const filteredOffers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return offers.filter((offer) => {
      if (filter === "draft" && !isDraft(offer)) return false;
      if (filter === "sent" && !isSent(offer)) return false;
      if (
        filter === "closed" &&
        !["ACCEPTED", "REJECTED", "WITHDRAWN", "EXPIRED"].includes(
          offer.status
        )
      ) {
        return false;
      }

      if (!search) return true;

      return [
        offer.application?.candidate?.name,
        offer.application?.candidate?.email,
        offer.application?.jobVacancy?.title,
        offer.jobVacancy?.title,
        offer.status
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search));
    });
  }, [filter, offers, searchTerm]);

  const clearMessages = () => {
    setNotice("");
    setEmailNotice("");
    setActionError("");
  };

  const openCreateForm = () => {
    clearMessages();
    setFormMode("create");
    setEditingOffer(null);
    setForm({
      ...emptyForm,
      status: "DRAFT",
      joiningDate: toInputDate(addDays(45)),
      expiryDate: toInputDate(addDays(10))
    });
    setFormOpen(true);
  };

  const openForm = (offer, mode) => {
    clearMessages();
    setFormMode(mode);
    setEditingOffer(offer);
    setForm({
      applicationId: offer.applicationId,
      status: offer.status,
      salary: String(offer.salary ?? ""),
      currency: offer.currency || "NPR",
      jobTitle:
        offer.jobTitle || offer.application?.jobVacancy?.title || "",
      employmentType: offer.employmentType,
      joiningDate: offer.joiningDate
        ? new Date(offer.joiningDate).toISOString().slice(0, 10)
        : "",
      expiryDate: offer.expiryDate
        ? new Date(offer.expiryDate).toISOString().slice(0, 10)
        : "",
      benefits: offer.benefits || "",
      offerLetterUrl: offer.offerLetterUrl || "",
      internalNotes: offer.internalNotes || "",
      message: ""
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setFormMode("create");
    setEditingOffer(null);
    setForm(emptyForm);
  };

  const showEmailResult = (response, successMessage) => {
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
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    clearMessages();

    if (
      !form.applicationId ||
      !form.salary ||
      !form.jobTitle ||
      !form.joiningDate ||
      !form.expiryDate
    ) {
      setActionError(
        "Application, job title, salary, joining date and expiry date are required."
      );
      return;
    }

    if (new Date(form.expiryDate) <= new Date()) {
      setActionError("Expiry date must be in the future.");
      return;
    }

    if (formMode === "create" && !OFFER_STATUSES.includes(form.status)) {
      setActionError("Select a valid offer status.");
      return;
    }

    const payload = {
      salary: form.salary,
      currency: form.currency.trim().toUpperCase() || "NPR",
      jobTitle: form.jobTitle.trim(),
      employmentType: form.employmentType,
      joiningDate: form.joiningDate,
      expiryDate: form.expiryDate,
      benefits: form.benefits.trim() || null,
      offerLetterUrl: form.offerLetterUrl.trim() || null,
      internalNotes: form.internalNotes.trim() || null
    };

    if (formMode === "create") {
      payload.applicationId = form.applicationId;
      payload.status = form.status;
      if (form.status === "SENT" && form.message.trim()) {
        payload.message = form.message.trim();
      }
    }

    if (formMode === "revise" && form.message.trim()) {
      payload.message = form.message.trim();
    }

    setSaving(true);

    try {
      const response = await (formMode === "create"
        ? api.post("/admin/offers", payload)
        : formMode === "edit"
          ? api.put(`/admin/offers/${editingOffer.id}`, payload)
          : api.patch(`/admin/offers/${editingOffer.id}/revise`, payload));

      if (formMode === "revise") {
        showEmailResult(response, "Offer revised.");
      } else if (formMode === "create") {
        const createdStatus = response.data.offer?.status || form.status;
        const successMessage =
          response.data.message || `Offer created as ${createdStatus}.`;

        if (createdStatus === "SENT") {
          showEmailResult(response, successMessage);
        } else {
          setNotice(successMessage);
          setEmailNotice("");
        }
      } else {
        setNotice(response.data.message || "Offer saved.");
      }

      closeForm();
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to save offer.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOfferAction = async (offer, action) => {
    if (action === "withdraw") {
      if (
        !window.confirm(`Withdraw the offer for ${offer.application?.candidate?.name || "this candidate"}?`)
      ) {
        return;
      }
    }

    clearMessages();
    setActionId(offer.id);

    try {
      const response = await api.patch(
        `/admin/offers/${offer.id}/${action}`,
        action === "withdraw" ? { reason: "Withdrawn by HR" } : {}
      );

      const successMessage = {
        send: "Offer sent.",
        resend: "Offer notification resent.",
        withdraw: "Offer withdrawn."
      }[action];

      showEmailResult(response, successMessage || "Offer updated.");
      setDetailsOffer(null);
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update offer.")
      );
    } finally {
      setActionId("");
    }
  };

  const renderActions = (offer) => {
    const actionLabel = {
      send: "Send",
      resend: "Resend",
      withdraw: actionId === offer.id ? "Working..." : "Withdraw"
    };

    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${smallButtonClassName} border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100`}
          onClick={() => setDetailsOffer(offer)}
        >
          Details
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
          onClick={() => openForm(offer, "edit")}
          disabled={!isDraft(offer) || Boolean(actionId)}
        >
          Edit Draft
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
          onClick={() => handleOfferAction(offer, "send")}
          disabled={!isDraft(offer) || Boolean(actionId)}
        >
          {actionId === offer.id ? "Working..." : "Send Offer"}
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100`}
          onClick={() => openForm(offer, "revise")}
          disabled={!isSent(offer)
 || Boolean(actionId)}
        >
          Revise
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100`}
          onClick={() => handleOfferAction(offer, "resend")}
          disabled={!isSent(offer)
 || Boolean(actionId)}
        >
          Resend Offer
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
          onClick={() => handleOfferAction(offer, "withdraw")}
          disabled={!["DRAFT", "SENT"].includes(offer.status)
 || Boolean(actionId)}
        >
          {actionLabel.withdraw}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Offers
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create, send and track offers for selected candidates.
          </p>
        </div>
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={openCreateForm}
          disabled={selectedApplications.length === 0}
          title={
            selectedApplications.length === 0
              ? "Select a candidate first"
              : "Create a new offer"
          }
        >
          Create Offer
        </button>
      </div>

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
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statCards.map((stat) => (
            <div className={`${cardClassName} p-5`} key={stat.key}>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
                <span
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-bold ${statToneClasses[stat.tone]}`}
                >
                  {stats[stat.key] || 0}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}

      {!loading && !error && (
        <section className={`${cardClassName} p-4 sm:p-5`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                ["all", "All"],
                ["draft", "Draft"],
                ["sent", "Sent"],
                ["closed", "Closed"]
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    filter === value
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="w-full lg:w-72">
              <input
                className={inputBaseClassName}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search offers"
                aria-label="Search offers"
              />
            </div>
          </div>
        </section>
      )}

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading offers"
          message="Fetching offers and selected applications."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Offers unavailable"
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

      {!loading && !error && (
        <section className={cardClassName}>
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              Offer records
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Showing {filteredOffers.length} of {offers.length}
            </p>
          </div>

          {filteredOffers.length === 0 ? (
            <StateMessage
              title="No offers to display"
              message={
                selectedApplications.length === 0
                  ? "Select a candidate first, then create an offer."
                  : "Try another filter or create a new offer."
              }
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[72rem] divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={tableHeaderClassName}>Candidate</th>
                      <th className={tableHeaderClassName}>Job title</th>
                      <th className={tableHeaderClassName}>Salary</th>
                      <th className={tableHeaderClassName}>Joining date</th>
                      <th className={tableHeaderClassName}>Expiry date</th>
                      <th className={tableHeaderClassName}>Status</th>
                      <th className={tableHeaderClassName}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOffers.map((offer) => (
                      <tr
                        className="transition-colors hover:bg-slate-50/70"
                        key={offer.id}
                      >
                        <td className="px-5 py-4 align-top">
                          <span className="block text-sm font-semibold text-slate-900">
                            {offer.application?.candidate?.name || "N/A"}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            {offer.application?.candidate?.email || ""}
                          </span>
                        </td>
                         <td className="px-5 py-4 align-top text-sm text-slate-700">
                           {offer.jobTitle ||
                             offer.application?.jobVacancy?.title ||
                             offer.jobVacancy?.title ||
                             "N/A"}
                         </td>

                        <td className="whitespace-nowrap px-5 py-4 align-top text-sm text-slate-700">
                          {formatAmount(offer.salary, offer.currency)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top text-sm text-slate-700">
                          {formatDate(offer.joiningDate)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top text-sm text-slate-700">
                          {formatDate(offer.expiryDate)}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <StatusBadge status={offer.status} />
                        </td>
                        <td className="px-5 py-4 align-top">
                          {renderActions(offer)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 xl:hidden">
                {filteredOffers.map((offer) => (
                  <div className="space-y-3 p-5" key={offer.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <strong className="block text-sm font-semibold text-slate-900">
                          {offer.application?.candidate?.name || "N/A"}
                        </strong>
                         <span className="mt-1 block text-xs text-slate-500">
                           {offer.jobTitle ||
                             offer.application?.jobVacancy?.title ||
                             offer.jobVacancy?.title ||
                             "N/A"}
                         </span>

                      </div>
                      <StatusBadge status={offer.status} />
                    </div>
                    <div className="grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                      <p>
                        <span className="font-semibold">Salary:</span>{" "}
                        {formatAmount(offer.salary, offer.currency)}
                      </p>
                      <p>
                        <span className="font-semibold">Joining:</span>{" "}
                        {formatDate(offer.joiningDate)}
                      </p>
                      <p>
                        <span className="font-semibold">Expires:</span>{" "}
                        {formatDate(offer.expiryDate)}
                      </p>
                    </div>
                    {renderActions(offer)}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={formMode === "create" ? "Create offer" : "Offer details"}
        >
          <form
            className="w-full max-w-3xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6"
            onSubmit={handleFormSubmit}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {formMode === "create"
                    ? "Create offer"
                    : formMode === "edit"
                      ? "Edit draft offer"
                                            : "Revise sent offer"
}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {formMode === "create"
                    ? "Choose a selected candidate and set the offer details."
                    : "Update the offer and notify the candidate where applicable."}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeForm}
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Selected application
                </span>
                <select
                  className={fieldClassName}
                  name="applicationId"
                  value={form.applicationId}
                  onChange={handleFormChange}
                  required
                  disabled={formMode !== "create"}
                >
                  <option value="">Select an application</option>
                  {selectedApplications.map((application) => (
                    <option key={application.id} value={application.id}>
                      {application.candidate?.name || "Candidate"} —{" "}
                      {application.jobVacancy?.title || "Vacancy"}
                    </option>
                  ))}
                </select>
                {formMode === "create" && selectedApplications.length === 0 && (
                  <span className="mt-1.5 block text-xs text-rose-600">
                    No shortlisted, interviewed or selected applications are
                    available yet.
                  </span>
                )}
              </label>

              {formMode === "create" && (
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">
                    Status
                  </span>
                  <select
                    className={fieldClassName}
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                    required
                  >
                    {OFFER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {getStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                  {form.status === "SENT" && (
                    <span className="mt-1.5 block text-xs text-amber-700">
                      The candidate will be notified immediately when this
                      offer is created.
                    </span>
                  )}
                </label>
              )}

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Job title
                </span>
                <input
                  className={fieldClassName}
                  name="jobTitle"
                  value={form.jobTitle}
                  onChange={handleFormChange}
                  placeholder="Software Engineer"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Salary
                </span>
                <input
                  className={fieldClassName}
                  type="number"
                  min="1"
                  step="0.01"
                  name="salary"
                  value={form.salary}
                  onChange={handleFormChange}
                  placeholder="75000"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Currency
                </span>
                <input
                  className={fieldClassName}
                  name="currency"
                  value={form.currency}
                  onChange={handleFormChange}
                  placeholder="NPR"
                  maxLength={10}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Employment type
                </span>
                <select
                  className={fieldClassName}
                  name="employmentType"
                  value={form.employmentType}
                  onChange={handleFormChange}
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {getStatusLabel(type)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Joining date
                </span>
                <input
                  className={fieldClassName}
                  type="date"
                  name="joiningDate"
                  value={form.joiningDate}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Expiry date
                </span>
                <input
                  className={fieldClassName}
                  type="date"
                  name="expiryDate"
                  value={form.expiryDate}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Benefits
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="benefits"
                  value={form.benefits}
                  onChange={handleFormChange}
                  rows="2"
                  placeholder="Health insurance, annual leave, etc."
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Offer letter URL
                </span>
                <input
                  className={fieldClassName}
                  type="url"
                  name="offerLetterUrl"
                  value={form.offerLetterUrl}
                  onChange={handleFormChange}
                  placeholder="https://example.com/offer-letter.pdf"
                />
              </label>

              {(formMode === "revise" ||
                (formMode === "create" && form.status === "SENT")) && (
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">
                    Message to candidate
                  </span>
                  <input
                    className={fieldClassName}
                    name="message"
                    value={form.message}
                    onChange={handleFormChange}
                    placeholder="Optional note included in the email"
                  />
                </label>
              )}

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Internal notes
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="internalNotes"
                  value={form.internalNotes}
                  onChange={handleFormChange}
                  rows="3"
                  placeholder="Visible to HR only"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeForm}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={saving}
              >
                {saving
                  ? formMode === "create"
                    ? "Creating..."
                    : "Saving..."
                  : formMode === "create"
                    ? "Create Offer"
                    : formMode === "edit"
                      ? "Save changes"
                      : "Revise offer"}
              </button>
            </div>
          </form>
        </div>
      )}

      {detailsOffer && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Offer details"
        >
          <div className="w-full max-w-3xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Offer details
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {detailsOffer.application?.candidate?.name || "Candidate"} —{" "}
                  {detailsOffer.jobTitle ||
                    detailsOffer.application?.jobVacancy?.title ||
                    "N/A"}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={() => setDetailsOffer(null)}
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p>
                <span className="font-semibold text-slate-600">Status:</span>{" "}
                <StatusBadge status={detailsOffer.status} />
              </p>
              <p>
                <span className="font-semibold text-slate-600">Salary:</span>{" "}
                {formatAmount(detailsOffer.salary, detailsOffer.currency)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">
                  Employment type:
                </span>{" "}
                {getStatusLabel(detailsOffer.employmentType)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Sent:</span>{" "}
                {formatDateTime(detailsOffer.sentAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Joining:</span>{" "}
                {formatDate(detailsOffer.joiningDate)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Expires:</span>{" "}
                {formatDate(detailsOffer.expiryDate)}
              </p>
              <p className="sm:col-span-2">
                <span className="font-semibold text-slate-600">
                  Candidate email:
                </span>{" "}
                {detailsOffer.application?.candidate?.email || "N/A"}
              </p>
              {detailsOffer.benefits && (
                <p className="sm:col-span-2">
                  <span className="font-semibold text-slate-600">
                    Benefits:
                  </span>{" "}
                  {detailsOffer.benefits}
                </p>
              )}
              {detailsOffer.candidateResponse && (
                <p className="sm:col-span-2">
                  <span className="font-semibold text-slate-600">
                    Candidate response note:
                  </span>{" "}
                  {detailsOffer.candidateResponse}
                </p>
              )}
              {detailsOffer.offerLetterUrl && (
                <p className="sm:col-span-2">
                  <a
                    className="font-semibold text-indigo-600 underline hover:text-indigo-800"
                    href={detailsOffer.offerLetterUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    View offer document
                  </a>
                </p>
              )}
              {detailsOffer.internalNotes && (
                <div className="rounded-lg bg-amber-50 p-3 text-amber-900 sm:col-span-2">
                  <strong className="block text-xs uppercase tracking-wide">
                    Internal notes (HR only)
                  </strong>
                  <p className="mt-1 whitespace-pre-line">
                    {detailsOffer.internalNotes}
                  </p>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Status history
              </h4>
              <div className="mt-2 space-y-2">
                {(detailsOffer.statusEvents || []).map((event) => (
                  <div
                    className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600"
                    key={event.id}
                  >
                    <strong className="text-slate-800">
                      {getStatusLabel(event.fromStatus || "NEW")} →{" "}
                      {getStatusLabel(event.toStatus)}
                    </strong>
                    <span className="ml-2">
                      {formatDateTime(event.createdAt)} ·{" "}
                      {event.changedByRole}
                    </span>
                    {event.note && <p className="mt-1">{event.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HROffers;
