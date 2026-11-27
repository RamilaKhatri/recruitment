import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  UploadCloud
} from "lucide-react";

import { getToken } from "../utils/auth";
import { getResumeFileName, getSavedResumeUrl, saveResumeUrl } from "../utils/resume";
import { useUploadThing } from "../utils/uploadthing";

const MAX_RESUME_SIZE = 4 * 1024 * 1024;

function validatePdf(file) {
  if (!file) return "Please select a PDF resume.";

  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) return "Only PDF resumes are accepted.";

  if (file.size > MAX_RESUME_SIZE) return "Resume files must be 4MB or smaller.";

  return "";
}

function ResumeUpload({ onUploadComplete, heading = "Upload Your Resume" }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState(getSavedResumeUrl);
  const [message, setMessage] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const token = getToken();

  const { startUpload, isUploading } = useUploadThing("resumeUploader", {
    headers: {
      Authorization: `Bearer ${token}`
    },
    onClientUploadComplete: (result) => {
      const url = result?.[0]?.ufsUrl || result?.[0]?.url;

      if (url) {
        setResumeUrl(url);
        saveResumeUrl(url);
        setFile(null);
        setMessage({ type: "success", text: "Resume uploaded successfully!" });
        window.dispatchEvent(new Event("resume-changed"));

        if (onUploadComplete) {
          onUploadComplete(url);
        }
      }
    },
    onUploadError: (error) => {
      setMessage({ type: "error", text: error.message || "Resume upload failed." });
    }
  });

  const selectFile = (candidate) => {
    const validationError = validatePdf(candidate);

    if (validationError) {
      setFile(null);
      setMessage({ type: "error", text: validationError });
      return;
    }

    setFile(candidate);
    setMessage(null);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  const handleUpload = async () => {
    if (!token) {
      setMessage({ type: "error", text: "Please log in first." });
      return;
    }

    const validationError = validatePdf(file);

    if (validationError) {
      setMessage({ type: "error", text: validationError });
      return;
    }

    try {
      setMessage(null);
      await startUpload([file]);
    } catch (error) {
      setMessage({
        type: "error",
        text: error?.message || "Unable to upload resume."
      });
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#233A30]">{heading}</h2>
          <p className="mt-1 text-xs text-[#829087]">
            PDF only, up to 4MB. Use a clear file name so employers know it is yours.
          </p>
        </div>
      </div>

      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-7 text-center transition ${
          isDragging
            ? "border-[#205C46] bg-[#E8F2EC]"
            : "border-[#B9D2C4] bg-[#F5F7F8] hover:border-[#347653] hover:bg-[#E8F2EC]"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          aria-label="Resume PDF"
          onChange={(event) => selectFile(event.target.files?.[0] || null)}
        />
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#205C46] shadow-sm">
          <UploadCloud className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-semibold text-[#233A30]">
          Drag and drop your resume here
        </p>
        <p className="mt-1 text-xs text-[#829087]">or choose a file from your device</p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#205C46] bg-white px-4 py-2 text-sm font-semibold text-[#205C46] transition hover:bg-[#E8F2EC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653]"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {resumeUrl ? "Replace File" : "Choose File"}
        </button>
        {file && (
          <p className="mt-3 max-w-full truncate text-xs font-medium text-[#347653]">
            Selected: {file.name}
          </p>
        )}
      </div>

      {isUploading && (
        <div className="h-1.5 overflow-hidden rounded-full bg-[#E8F2EC]" aria-label="Uploading resume">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-[#205C46]" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#205C46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173F31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#B9D2C4]"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Uploading...
            </>
          ) : (
            <>
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              Upload Resume
            </>
          )}
        </button>
      </div>

      {message && (
        <p
          role={message.type === "success" ? "status" : "alert"}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ${
            message.type === "success"
              ? "bg-emerald-50 text-[#258653] ring-emerald-200"
              : "bg-red-50 text-[#D9534F] ring-red-200"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {message.text}
        </p>
      )}

      {resumeUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAE7] bg-white p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F2EC] text-[#205C46]">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#829087]">Current resume</p>
              <p className="truncate text-sm font-semibold text-[#233A30]">
                {getResumeFileName(resumeUrl)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              View
            </a>
            <a
              href={resumeUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

export default ResumeUpload;
