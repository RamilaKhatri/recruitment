import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ResumeUpload from "../components/ResumeUpload";
import { getToken } from "../utils/auth";
import api, { getErrorMessage } from "../utils/api";
import {
  getResumeFileName,
  getSavedResumeUrl
} from "../utils/resume";

const EXPERIENCE_LEVELS = [
  "Entry Level",
  "Junior (1-3 years)",
  "Mid-Level (3-5 years)",
  "Senior (5-10 years)",
  "Lead / Manager (10+ years)"
];

const buildResumeOptions = (applications) => {
  const urls = [
    getSavedResumeUrl(),
    ...(applications || []).map((application) => application.resumeUrl)
  ].filter(Boolean);

  return [...new Set(urls)].map((url) => ({
    url,
    name: getResumeFileName(url)
  }));
};

const isAcceptingApplications = (job) => {
  if (job.status && job.status !== "PUBLISHED") return false;
  if (!job.deadline) return true;

  return new Date(job.deadline).getTime() >= Date.now();
};

const formatDeadline = (deadline) =>
  deadline ? new Date(deadline).toLocaleDateString() : "No deadline";

function Job() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicationLoadError, setApplicationLoadError] = useState("");
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [resumeOptions, setResumeOptions] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [form, setForm] = useState({
    resumeUrl: "",
    coverLetter: "",
    experienceLevel: "",
    expectedSalary: ""
  });
  const [showUpload, setShowUpload] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationError, setApplicationError] = useState("");
  const [applicationSuccess, setApplicationSuccess] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      if (!getToken()) {
        setError("Please login first.");
        setLoading(false);
        return;
      }

      try {
        const vacanciesResponse = await api.get("/vacancies");
        setJobs(vacanciesResponse.data.vacancies || []);

        try {
          const applicationsResponse = await api.get("/applications/my");
          const applications = applicationsResponse.data.applications || [];

          setAppliedJobIds(
            new Set(
              applications
                .map(
                  (application) =>
                    application.jobVacancyId ||
                    application.jobVacancy?.id
                )
                .filter(Boolean)
            )
          );
          setResumeOptions(buildResumeOptions(applications));
        } catch (applicationError) {
          setApplicationLoadError(
            getErrorMessage(
              applicationError,
              "Unable to load your previous applications."
            )
          );
          setResumeOptions(buildResumeOptions([]));
        }
      } catch (err) {
        setError(getErrorMessage(err, "Unable to load jobs."));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const openApplyForm = (job) => {
    if (appliedJobIds.has(job.id) || !isAcceptingApplications(job)) return;

    setSelectedJob(job);
    setForm({
      resumeUrl: resumeOptions[0]?.url || "",
      coverLetter: "",
      experienceLevel: "",
      expectedSalary: ""
    });
    setShowUpload(resumeOptions.length === 0);
    setApplicationError("");
    setApplicationSuccess("");
  };

  const closeApplyForm = () => {
    if (submitting) return;

    setSelectedJob(null);
    setApplicationError("");
    setApplicationSuccess("");
  };

  const addResumeOption = (url) => {
    if (!url) return;

    setResumeOptions((current) =>
      current.some((item) => item.url === url)
        ? current
        : [{ url, name: getResumeFileName(url) }, ...current]
    );
  };

  const handleUploadComplete = (url) => {
    addResumeOption(url);
    setForm((current) => ({ ...current, resumeUrl: url }));
    setShowUpload(false);
    setApplicationError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedJob || submitting || appliedJobIds.has(selectedJob.id)) return;

    const coverLetter = form.coverLetter.trim();
    const experienceLevel = form.experienceLevel.trim();
    const expectedSalary =
      form.expectedSalary === "" ? null : Number(form.expectedSalary);

    if (!form.resumeUrl) {
      setApplicationError("Please select or upload a resume.");
      return;
    }

    if (!coverLetter) {
      setApplicationError("Please enter a cover letter.");
      return;
    }

    if (!experienceLevel) {
      setApplicationError("Please select an experience level.");
      return;
    }

    if (
      expectedSalary !== null &&
      (!Number.isFinite(expectedSalary) || expectedSalary < 0)
    ) {
      setApplicationError(
        "Expected salary must be a valid non-negative number."
      );
      return;
    }

    setSubmitting(true);
    setApplicationError("");
    setApplicationSuccess("");

    try {
      const response = await api.post("/applications", {
        jobVacancyId: selectedJob.id,
        resumeUrl: form.resumeUrl,
        coverLetter,
        experienceLevel,
        expectedSalary
      });

      setAppliedJobIds((current) => new Set(current).add(selectedJob.id));
      addResumeOption(form.resumeUrl);
      setApplicationSuccess(
        response.data.message || "Application submitted successfully."
      );
      setForm((current) => ({
        ...current,
        coverLetter: "",
        experienceLevel: "",
        expectedSalary: ""
      }));
    } catch (err) {
      setApplicationError(
        getErrorMessage(err, "Unable to submit your application.")
      );

      if (err.response?.status === 409) {
        setAppliedJobIds((current) => new Set(current).add(selectedJob.id));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedJobApplied = selectedJob
    ? appliedJobIds.has(selectedJob.id)
    : false;
  const selectedResumeName = getResumeFileName(form.resumeUrl);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p
          role="status"
          className="rounded-xl bg-white px-6 py-4 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200"
        >
          Loading jobs...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-6 py-4 text-sm text-red-700 shadow-sm ring-1 ring-red-200"
        >
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Careers
            </p>
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
              Browse Jobs
            </h1>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0"
          >
            Back to Dashboard
          </button>
        </section>

        {applicationLoadError && (
          <div
            role="alert"
            className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700 ring-1 ring-amber-200"
          >
            {applicationLoadError}
          </div>
        )}

        {jobs.length === 0 ? (
          <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <p className="text-sm text-slate-600">No published jobs available.</p>
          </section>
        ) : (
          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => {
              const hasApplied = appliedJobIds.has(job.id);
              const acceptingApplications = isAcceptingApplications(job);

              return (
                <article
                  key={job.id}
                  className="flex flex-col rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
                >
                  <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {job.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Job ID:{" "}
                      <span className="font-mono text-slate-600">
                        {job.id}
                      </span>
                    </p>
                    <p className="text-sm leading-6 text-slate-600">
                      {job.description}
                    </p>

                    <dl className="space-y-2 text-sm">
                      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                        <dt className="font-medium text-slate-500">Location:</dt>
                        <dd className="text-slate-700">{job.location}</dd>
                      </div>
                      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                        <dt className="font-medium text-slate-500">Salary:</dt>
                        <dd className="text-slate-700">
                          {job.salaryRange || "Not specified"}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                        <dt className="font-medium text-slate-500">Employment:</dt>
                        <dd>
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
                            {job.employmentType}
                          </span>
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                        <dt className="font-medium text-slate-500">Department:</dt>
                        <dd className="text-slate-700">
                          {job.department?.name || "N/A"}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                        <dt className="font-medium text-slate-500">Deadline:</dt>
                        <dd className="text-slate-700">
                          {formatDeadline(job.deadline)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 space-y-2">
                    <button
                      type="button"
                      onClick={() => openApplyForm(job)}
                      disabled={hasApplied || !acceptingApplications}
                      className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300"
                    >
                      {hasApplied
                        ? "Already Applied"
                        : acceptingApplications
                          ? "Apply Now"
                          : "Applications Closed"}
                    </button>

                    {hasApplied && (
                      <p
                        role="status"
                        className="text-center text-xs font-medium text-emerald-700"
                      >
                        You have already applied for this job.
                      </p>
                    )}

                    {!hasApplied && !acceptingApplications && (
                      <p className="text-center text-xs text-slate-500">
                        This job is no longer accepting applications.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-8"
          onMouseDown={closeApplyForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-form-title"
            onMouseDown={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl ring-1 ring-slate-200 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Apply Now
                </p>
                <h2
                  id="apply-form-title"
                  className="text-xl font-semibold text-slate-900"
                >
                  {selectedJob.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Job ID:{" "}
                  <span className="font-mono break-all text-slate-600">
                    {selectedJob.id}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={closeApplyForm}
                disabled={submitting}
                aria-label="Close application form"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Resume / CV
                </h3>

                {resumeOptions.length > 0 && !showUpload && (
                  <div className="space-y-3">
                    <label className="block space-y-1.5">
                      <span className="block text-sm font-medium text-slate-700">
                        Select an uploaded resume
                      </span>
                      <select
                        value={form.resumeUrl}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            resumeUrl: event.target.value
                          }))
                        }
                        disabled={submitting || selectedJobApplied}
                        className="block w-full rounded-lg border-0 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                      >
                        {resumeOptions.map((resume) => (
                          <option key={resume.url} value={resume.url}>
                            {resume.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={form.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                      >
                        View {selectedResumeName || "uploaded resume"}
                      </a>

                      <button
                        type="button"
                        onClick={() => setShowUpload(true)}
                        disabled={submitting || selectedJobApplied}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Upload a different resume
                      </button>
                    </div>
                  </div>
                )}

                {(resumeOptions.length === 0 || showUpload) && (
                  <div className="space-y-3">
                    <ResumeUpload
                      heading="Upload a Resume"
                      onUploadComplete={handleUploadComplete}
                    />

                    {resumeOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowUpload(false)}
                        disabled={submitting || selectedJobApplied}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Use an uploaded resume instead
                      </button>
                    )}
                  </div>
                )}
              </section>

              <div className="space-y-5">
                <label className="block space-y-1.5">
                  <span className="block text-sm font-medium text-slate-700">
                    Cover Letter <span className="text-red-500">*</span>
                  </span>
                  <textarea
                    rows={5}
                    value={form.coverLetter}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        coverLetter: event.target.value
                      }))
                    }
                    disabled={submitting || selectedJobApplied}
                    placeholder="Tell us why you are a good fit for this role."
                    className="block w-full rounded-lg border-0 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </label>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="block text-sm font-medium text-slate-700">
                      Experience Level <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={form.experienceLevel}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          experienceLevel: event.target.value
                        }))
                      }
                      disabled={submitting || selectedJobApplied}
                      className="block w-full rounded-lg border-0 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                    >
                      <option value="">Select experience level</option>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-sm font-medium text-slate-700">
                      Expected Salary
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={form.expectedSalary}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          expectedSalary: event.target.value
                        }))
                      }
                      disabled={submitting || selectedJobApplied}
                      placeholder="e.g. 75000"
                      className="block w-full rounded-lg border-0 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                    />
                  </label>
                </div>
              </div>

              {submitting && (
                <p
                  role="status"
                  className="rounded-lg bg-indigo-50 px-4 py-3 text-sm text-indigo-700 ring-1 ring-indigo-200"
                >
                  Submitting your application...
                </p>
              )}

              {applicationError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
                >
                  {applicationError}
                </p>
              )}

              {applicationSuccess && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200"
                >
                  <span>{applicationSuccess}</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/my-applications", {
                        state: { refreshedAt: Date.now() }
                      })
                    }
                    className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-300 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                  >
                    View My Applications
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeApplyForm}
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                {!selectedJobApplied && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300"
                  >
                    {submitting ? "Submitting..." : "Submit Application"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Job;
