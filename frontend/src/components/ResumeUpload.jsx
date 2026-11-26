import { useState } from "react";
import { getToken } from "../utils/auth";
import { getSavedResumeUrl, saveResumeUrl } from "../utils/resume";
import { useUploadThing } from "../utils/uploadthing";

function ResumeUpload({ onUploadComplete, heading = "Upload Your Resume" }) {
  const [file, setFile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState(getSavedResumeUrl);
  const [message, setMessage] = useState("");

  const token = getToken();

  const { startUpload, isUploading } = useUploadThing(
    "resumeUploader",
    {
      headers: {
        Authorization: `Bearer ${token}`
      },
      onClientUploadComplete: (result) => {
        const url = result?.[0]?.ufsUrl || result?.[0]?.url;

        if (url) {
          setResumeUrl(url);
          saveResumeUrl(url);
          setMessage("Resume uploaded successfully!");

          if (onUploadComplete) {
            onUploadComplete(url);
          }
        }
      },
      onUploadError: (error) => {
        console.error("Upload error:", error);
        setMessage(error.message || "Resume upload failed.");
      }
    }
  );

  const handleUpload = async () => {
    if (!token) {
      setMessage("Please log in first.");
      return;
    }

    if (!file) {
      setMessage("Please select a PDF resume.");
      return;
    }

    try {
      setMessage("");
      await startUpload([file]);
    } catch (error) {
      console.error(error);
      setMessage("Unable to upload resume.");
    }
  };

  const isSuccessMessage = message === "Resume uploaded successfully!";

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">{heading}</h2>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1 space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">
            Resume (PDF)
          </span>
          <input
            aria-label="Resume PDF"
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)}
            className="block w-full cursor-pointer rounded-lg border-0 bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100"
          />
        </label>

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {isUploading ? "Uploading..." : "Upload Resume"}
        </button>
      </div>

      {message && (
        <p
          role={isSuccessMessage ? "status" : "alert"}
          className={`rounded-lg px-3 py-2 text-sm ring-1 ${
            isSuccessMessage
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : "bg-red-50 text-red-700 ring-red-200"
          }`}
        >
          {message}
        </p>
      )}

      {resumeUrl && (
        <p>
          <a
            href={resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            View Uploaded Resume
          </a>
        </p>
      )}
    </section>
  );
}

export default ResumeUpload;
