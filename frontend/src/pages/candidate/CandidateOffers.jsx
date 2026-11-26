import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  formatAmount,
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const dangerButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

function CandidateOffers() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("all");
  const [detailsOffer, setDetailsOffer] = useState(null);
  const [actionId, setActionId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [searchParams] = useSearchParams();

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get("/offers/my");
      const offerList = response.data.offers || [];
      const offerId = searchParams.get("offer");
      const linkedOffer = offerId
        ? offerList.find((offer) => offer.id === offerId)
        : null;

      setOffers(offerList);
      if (linkedOffer) setDetailsOffer(linkedOffer);
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load your offers.")
      );
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const counts = useMemo(
    () => ({
      all: offers.length,
      pending: offers.filter((offer) => offer.status === "SENT").length,
      accepted: offers.filter((offer) => offer.status === "ACCEPTED").length,
      closed: offers.filter((offer) =>
        ["REJECTED", "WITHDRAWN", "EXPIRED"].includes(offer.status)
      ).length
    }),
    [offers]
  );

  const filteredOffers = useMemo(
    () =>
      offers.filter((offer) => {
        if (filter === "pending") return offer.status === "SENT";
        if (filter === "accepted") return offer.status === "ACCEPTED";
        if (filter === "closed") {
          return ["REJECTED", "WITHDRAWN", "EXPIRED"].includes(offer.status);
        }
        return true;
      }),
    [filter, offers]
  );

  const clearMessages = () => {
    setNotice("");
    setEmailNotice("");
    setActionError("");
  };

  const handleResponse = async (offer, action) => {
    const verb = action === "accept" ? "accept" : "reject";

    if (!window.confirm(`Do you want to ${verb} this offer?`)) return;

    clearMessages();
    setActionId(offer.id);

    try {
      const response = await api.patch(`/offers/${offer.id}/respond`, {
        response: action.toUpperCase(),
        reason:
          action === "reject" && rejectionReason.trim()
            ? rejectionReason.trim()
            : null
      });

      setNotice(
        response.data.emailSent
          ? response.data.message || `Offer ${verb}ed.`
          : `${response.data.message || `Offer ${verb}ed.`} Email notification was not sent.`
      );
      setEmailNotice(
        response.data.emailSent
          ? ""
          : response.data.emailError || "The email notification was not sent."
      );
      setRejectionReason("");
      setDetailsOffer(null);
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, `Unable to ${verb} this offer.`)
      );
    } finally {
      setActionId("");
    }
  };

  const renderOffer = (offer) => (
    <div className={`${cardClassName} p-5`} key={offer.id}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-900">
              {offer.jobTitle || offer.job?.title || "Offer"}
            </h3>
            <StatusBadge status={offer.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {offer.job?.department?.name ||
            typeof offer.job?.department === "string"
              ? `${offer.job.department?.name || offer.job.department} · `
              : ""}
            {offer.job?.location || "Location not specified"}
          </p>
        </div>
        <button
          type="button"
          className={secondaryButtonClassName}
          onClick={() => setDetailsOffer(offer)}
        >
          View Details
        </button>
      </div>

      <div className="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
        <p>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Salary
          </span>
          {formatAmount(offer.salary, offer.currency)}
        </p>
        <p>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Employment type
          </span>
          {getStatusLabel(offer.employmentType)}
        </p>
        <p>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Joining date
          </span>
          {formatDate(offer.joiningDate)}
        </p>
        <p>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Valid until
          </span>
          {formatDate(offer.expiryDate)}
        </p>
      </div>

      {offer.benefits && (
        <p className="mt-3 text-sm text-slate-700">
          <span className="font-semibold text-slate-600">Benefits:</span>{" "}
          {offer.benefits}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        {offer.offerLetterUrl && (
          <a
            className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            href={offer.offerLetterUrl}
            rel="noreferrer"
            target="_blank"
          >
            View Offer Document
          </a>
        )}
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={() => handleResponse(offer, "accept")}
          disabled={offer.status !== "SENT" || Boolean(actionId)}
        >
          {actionId === offer.id ? "Working..." : "Accept Offer"}
        </button>
        <button
          type="button"
          className={dangerButtonClassName}
          onClick={() => handleResponse(offer, "reject")}
          disabled={offer.status !== "SENT" || Boolean(actionId)}
        >
          Reject Offer
        </button>
        {offer.respondedAt && (
          <span className="text-xs text-slate-500">
            Responded {formatDateTime(offer.respondedAt)}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Candidate portal
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
            My Offers
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Review your offers, open the offer letter and respond before the
            expiry date.
          </p>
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
          <section className="grid gap-4 sm:grid-cols-3">
            <div className={`${cardClassName} p-5`}>
              <p className="text-sm font-medium text-slate-500">Awaiting response</p>
              <p className="mt-2 text-2xl font-bold text-amber-700">
                {counts.pending}
              </p>
            </div>
            <div className={`${cardClassName} p-5`}>
              <p className="text-sm font-medium text-slate-500">Accepted</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {counts.accepted}
              </p>
            </div>
            <div className={`${cardClassName} p-5`}>
              <p className="text-sm font-medium text-slate-500">Closed</p>
              <p className="mt-2 text-2xl font-bold text-slate-700">
                {counts.closed}
              </p>
            </div>
          </section>
        )}

        {!loading && !error && (
          <div className="flex flex-wrap gap-2">
            {[
              ["all", "All"],
              ["pending", "Awaiting response"],
              ["accepted", "Accepted"],
              ["closed", "Closed"]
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
                {label} ({counts[value]})
              </button>
            ))}
          </div>
        )}

        {loading && (
          <StateMessage
            variant="loading"
            title="Loading offers"
            message="Fetching the offers available to you."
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

        {!loading && !error && filteredOffers.length === 0 && (
          <StateMessage
            title="No offers to display"
            message="You do not have an offer in this category yet."
          />
        )}

        {!loading && !error && filteredOffers.length > 0 && (
          <section className="space-y-4">
            {filteredOffers.map(renderOffer)}
          </section>
        )}
      </div>

      {detailsOffer && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Offer details"
        >
          <div className="w-full max-w-2xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {detailsOffer.jobTitle || detailsOffer.job?.title || "Offer"} details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Current status: {getStatusLabel(detailsOffer.status)}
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

            <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <p>
                <span className="font-semibold text-slate-600">Company:</span>{" "}
                {detailsOffer.job?.department?.name ||
                  (typeof detailsOffer.job?.department === "string"
                    ? detailsOffer.job.department
                    : "N/A")}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Location:</span>{" "}
                {detailsOffer.job?.location || "N/A"}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Salary:</span>{" "}
                {formatAmount(detailsOffer.salary, detailsOffer.currency)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Type:</span>{" "}
                {getStatusLabel(detailsOffer.employmentType)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Joining:</span>{" "}
                {formatDate(detailsOffer.joiningDate)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Expires:</span>{" "}
                {formatDate(detailsOffer.expiryDate)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">Sent:</span>{" "}
                {formatDateTime(detailsOffer.sentAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-600">
                  Responded:
                </span>{" "}
                {formatDateTime(detailsOffer.respondedAt)}
              </p>
            </div>

            {detailsOffer.benefits && (
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-600">Benefits:</span>{" "}
                {detailsOffer.benefits}
              </p>
            )}

            {detailsOffer.candidateResponse && (
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-600">
                  Your response note:
                </span>{" "}
                {detailsOffer.candidateResponse}
              </p>
            )}

            {detailsOffer.status === "SENT" && (
              <label className="block space-y-1.5">
                <span className="block text-sm font-medium text-slate-700">
                  Reason for rejection (optional)
                </span>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Add context for the HR team if you decline."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </label>
            )}

            {detailsOffer.offerLetterUrl && (
              <a
                className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                href={detailsOffer.offerLetterUrl}
                rel="noreferrer"
                target="_blank"
              >
                View or Download Offer Document
              </a>
            )}

            <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">
              <button
                type="button"
                className={primaryButtonClassName}
                onClick={() => handleResponse(detailsOffer, "accept")}
                disabled={detailsOffer.status !== "SENT" || Boolean(actionId)}
              >
                Accept Offer
              </button>
              <button
                type="button"
                className={dangerButtonClassName}
                onClick={() => handleResponse(detailsOffer, "reject")}
                disabled={detailsOffer.status !== "SENT" || Boolean(actionId)}
              >
                Reject Offer
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default CandidateOffers;
