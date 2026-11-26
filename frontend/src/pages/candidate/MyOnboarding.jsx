import { useCallback, useEffect, useState } from "react";

import api, { getErrorMessage } from "../../utils/api";
import { getToken } from "../../utils/auth";
import { useUploadThing } from "../../utils/uploadthing";
import {
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const MAX_DOCUMENT_SIZE = 4 * 1024 * 1024;
const PDF_TYPES = ["application/pdf"];
const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const isPhotoDocument = (name) =>
  /passport|photo|photograph/i.test(name || "");

const documentAccept = (name) =>
  isPhotoDocument(name)
    ? ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
    : ".pdf,application/pdf";

const documentTypeMessage = (name) =>
  isPhotoDocument(name)
    ? "JPG, JPEG, PNG or WEBP up to 4 MB"
    : "PDF up to 4 MB";

function OnboardingDocumentUploader({
  documentId,
  documentName,
  status,
  hasDocument,
  onSubmitted
}) {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const token = getToken();
  const photo = isPhotoDocument(documentName);
  const blocked = status === "VERIFIED" || (status === "SUBMITTED" && hasDocument);

  const { startUpload, isUploading } = useUploadThing(
    "onboardingDocumentUploader",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Onboarding-Document-Id": documentId
      },
      onClientUploadComplete: async (result) => {
        const uploaded = result?.[0];

        if (!uploaded?.fileKey) {
          setMessage("Upload finished but no file key was returned.");
          return;
        }

        const url = uploaded.fileUrl || uploaded.ufsUrl || uploaded.url;

        if (!url) {
          setMessage("Upload finished but no file URL was returned.");
          return;
        }

        try {
          const response = await api.post("/onboarding/documents", {
            documentId,
            fileKey: uploaded.fileKey,
            url,
            fileName: uploaded.fileName || file?.name,
            mimeType: uploaded.mimeType || file?.type,
            size: uploaded.size || file?.size
          });

          setFile(null);
          setMessage(response.data.message || "Document submitted successfully.");
          onSubmitted(response.data.document);
        } catch (error) {
          setMessage(getErrorMessage(error, "Unable to submit document."));
        }
      },
      onUploadError: (error) => {
        setMessage(error.message || "Document upload failed.");
      }
    }
  );

  const handleUpload = async () => {
    if (!file || !token) return;

    const allowedTypes = photo ? IMAGE_TYPES : PDF_TYPES;
    const allowedExtension = photo
      ? /\.(jpe?g|png|webp)$/i
      : /\.pdf$/i;

    if (!allowedExtension.test(file.name) || !allowedTypes.includes(file.type)) {
      setMessage(`Please choose ${documentTypeMessage(documentName)}.`);
      return;
    }

    if (file.size > MAX_DOCUMENT_SIZE) {
      setMessage("Document files must be 4MB or smaller.");
      return;
    }

    setMessage("");

    try {
      await startUpload([file]);
    } catch (error) {
      setMessage(error.message || "Unable to upload document.");
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
      <input
        type="file"
        accept={documentAccept(documentName)}
        aria-label={`Upload file for ${documentName}`}
        className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700"
        onChange={(event) => setFile(event.target.files?.[0] || null)}
        disabled={blocked || isUploading}
      />
      <button
        type="button"
        className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
        onClick={handleUpload}
        disabled={!file || blocked || isUploading}
      >
        {isUploading
          ? "Uploading..."
          : photo
            ? "Upload Photo"
            : "Upload PDF"}
      </button>
      {message && <p className="text-xs text-slate-600">{message}</p>}
      {blocked && status === "SUBMITTED" && hasDocument && (
        <p className="text-xs text-slate-500">
          Submitted documents are locked while HR reviews them.
        </p>
      )}
    </div>
  );
}

function MyOnboarding() {
  const [onboarding, setOnboarding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get("/onboarding/me");
      setOnboarding(response.data.onboarding || null);
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load your onboarding."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const handleDocumentSubmitted = (document) => {
    setNotice(`${document.name || "Document"} submitted successfully.`);
    loadData();
  };

  const handleViewDocument = async (document) => {
    try {
      const response = await api.get(
        `/onboarding/documents/${document.id}/url`
      );
      window.open(response.data.url, "_blank", "noopener,noreferrer");
    } catch (requestError) {
      setNotice(getErrorMessage(requestError, "Unable to open document."));
    }
  };

  if (loading) {
    return (
      <StateMessage
        variant="loading"
        title="Loading onboarding"
        message="Fetching your onboarding checklist."
      />
    );
  }

  if (error) {
    return (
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
    );
  }

  if (!onboarding) {
    return (
      <StateMessage
        title="No onboarding yet"
        message="When HR starts your onboarding after an accepted offer, your checklist will appear here."
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className={`${cardClassName} p-5 sm:p-6`}>
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Candidate portal
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
            My Onboarding
          </h1>
          <StatusBadge status={onboarding.status} />
          <StatusBadge status={onboarding.employee?.employmentStatus} />
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Employee code {onboarding.employee?.employeeCode} ·{" "}
          {onboarding.employee?.jobTitle || "Position not specified"}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Joining date
            </span>
            <span className="text-sm text-slate-800">
              {formatDate(onboarding.employee?.joiningDate)}
            </span>
          </p>
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Department
            </span>
            <span className="text-sm text-slate-800">
              {onboarding.employee?.department?.name || "N/A"}
            </span>
          </p>
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Started
            </span>
            <span className="text-sm text-slate-800">
              {formatDateTime(onboarding.startedAt)}
            </span>
          </p>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span className="font-semibold">Progress</span>
            <span>{onboarding.progress?.percent || 0}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${onboarding.progress?.percent || 0}%` }}
            />
          </div>
        </div>
      </section>

      {notice && (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          {notice}
        </div>
      )}

      <section className={`${cardClassName} p-5 sm:p-6`}>
        <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload PDFs or passport photos (JPG, JPEG, PNG, WEBP) up to 4 MB. HR
          reviews each submission.
        </p>

        <div className="mt-4 space-y-3">
          {(onboarding.documents || []).map((document) => (
            <div
              className="rounded-lg border border-slate-200 p-4"
              key={document.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{document.name}</p>
                    <StatusBadge status={document.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {document.fileName || "No file submitted"}
                    {document.submittedAt
                      ? ` · Submitted ${formatDateTime(document.submittedAt)}`
                      : ""}
                  </p>
                  {document.remarks && (
                    <p className="mt-2 text-sm text-rose-700">
                      HR note: {document.remarks}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className={smallButtonClassName}
                  onClick={() => handleViewDocument(document)}
                  disabled={!document.hasDocument}
                >
                  {document.hasDocument ? "View document" : "No document uploaded"}
                </button>
              </div>
              <OnboardingDocumentUploader
                documentId={document.id}
                documentName={document.name}
                status={document.status}
                hasDocument={document.hasDocument}
                onSubmitted={handleDocumentSubmitted}
              />
            </div>
          ))}
        </div>
      </section>

      <section className={`${cardClassName} p-5 sm:p-6`}>
        <h2 className="text-lg font-semibold text-slate-900">Tasks</h2>
        <p className="mt-1 text-sm text-slate-500">
          Complete the checklist before your joining date.
        </p>

        <div className="mt-4 space-y-3">
          {(onboarding.tasks || []).map((task) => (
            <div
              className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              key={task.id}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{task.title}</p>
                  <StatusBadge status={task.status} />
                </div>
                {task.description && (
                  <p className="mt-1 text-sm text-slate-600">{task.description}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  Due {formatDate(task.dueDate)}
                  {task.completedAt
                    ? ` · Completed ${formatDateTime(task.completedAt)}`
                    : ""}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {getStatusLabel(task.status)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default MyOnboarding;
