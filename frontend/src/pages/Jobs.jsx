import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
  Wallet,
  X
} from "lucide-react";

import ResumeUpload from "../components/ResumeUpload";
import { getStatusLabel } from "../constants/hr";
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

const isAcceptingApplications = (job) =>
  !job.status || job.status === "PUBLISHED";

const formatDeadline = (deadline) =>
  deadline ? new Date(deadline).toLocaleDateString() : "No deadline";

const PAGE_SIZE = 6;

const emptyFilters = {
  search: "",
  department: "",
  location: "",
  employmentType: ""
};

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
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);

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

  const departments = useMemo(
    () => [...new Set(jobs.map((job) => job.department?.name).filter(Boolean))].sort(),
    [jobs]
  );
  const locations = useMemo(
    () => [...new Set(jobs.map((job) => job.location).filter(Boolean))].sort(),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const term = filters.search.trim().toLowerCase();

    return jobs.filter((job) => {
      const searchable = [job.title, job.description, job.department?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!term || searchable.includes(term)) &&
        (!filters.department || job.department?.name === filters.department) &&
        (!filters.location || job.location === filters.location) &&
        (!filters.employmentType || job.employmentType === filters.employmentType)
      );
    });
  }, [jobs, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleJobs = filteredJobs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const hasActiveFilters = Object.values(filters).some(Boolean);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <p
          role="status"
          className="rounded-xl border border-[#E5EAE7] bg-white px-6 py-4 text-sm text-[#51675C] shadow-sm"
        >
          Loading jobs...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-[#D9534F] shadow-sm"
        >
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm sm:flex sm:items-center sm:justify-between sm:p-8">
          <span className="absolute right-0 top-0 h-28 w-28 rounded-full bg-[#E8F2EC] opacity-70 blur-2xl" aria-hidden="true" />
          <div className="relative space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#347653]">
              Careers
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#233A30] sm:text-3xl">
              Browse Jobs
            </h1>
            <p className="text-sm text-[#829087]">
              Explore open roles and apply with your saved resume.
            </p>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className="relative mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5EAE7] bg-white px-4 py-2.5 text-sm font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] sm:mt-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </button>
        </section>

        {applicationLoadError && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-[#D69B42]"
          >
            {applicationLoadError}
          </div>
        )}

        <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#233A30]">
            <SlidersHorizontal className="h-4 w-4 text-[#205C46]" aria-hidden="true" />
            Find your next role
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#51675C]">Search</span>
              <span className="relative block">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829087]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(event) => updateFilter("search", event.target.value)}
                  placeholder="Title, keyword, or department"
                  className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] py-2.5 pl-9 pr-3 text-sm text-[#233A30] placeholder:text-[#829087] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
                />
              </span>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#51675C]">Department</span>
              <select
                value={filters.department}
                onChange={(event) => updateFilter("department", event.target.value)}
                className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] px-3 py-2.5 text-sm text-[#233A30] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
              >
                <option value="">All departments</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#51675C]">Location</span>
              <select
                value={filters.location}
                onChange={(event) => updateFilter("location", event.target.value)}
                className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] px-3 py-2.5 text-sm text-[#233A30] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
              >
                <option value="">All locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#51675C]">Employment type</span>
              <select
                value={filters.employmentType}
                onChange={(event) => updateFilter("employmentType", event.target.value)}
                className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] px-3 py-2.5 text-sm text-[#233A30] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
              >
                <option value="">All types</option>
                {["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "TEMPORARY"].map((type) => (
                  <option key={type} value={type}>
                    {getStatusLabel(type)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#829087]">
              {filteredJobs.length} {filteredJobs.length === 1 ? "role" : "roles"} found
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            )}
          </div>
        </section>

        {filteredJobs.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-[#B9D2C4] bg-white p-6 shadow-sm sm:p-8">
            <BriefcaseBusiness className="mx-auto h-7 w-7 text-[#829087]" aria-hidden="true" />
            <p className="mt-3 text-center text-sm font-medium text-[#233A30]">
              {hasActiveFilters ? "No roles match your filters." : "No published jobs available."}
            </p>
            <p className="mt-1 text-center text-xs text-[#829087]">
              {hasActiveFilters ? "Try a different search or clear the filters." : "Check back soon for new opportunities."}
            </p>
          </section>
        ) : (
          <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleJobs.map((job) => {
              const hasApplied = appliedJobIds.has(job.id);
              const acceptingApplications = isAcceptingApplications(job);

              return (
                <article
                  key={job.id}
                  className="flex flex-col rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#B9D2C4] hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F2EC] text-[#205C46]">
                      <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#F5F7F8] px-2.5 py-1 text-[11px] font-semibold text-[#347653]">
                      {getStatusLabel(job.employmentType)}
                    </span>
                  </div>

                  <h2 className="mt-4 text-base font-semibold leading-6 text-[#233A30]">
                    {job.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#829087]">
                    {job.description}
                  </p>

                  <dl className="mt-4 grid gap-2 text-xs text-[#51675C]">
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Location</dt>
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#829087]" aria-hidden="true" />
                      <dd className="truncate">{job.location || "Location not specified"}</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Department</dt>
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#829087]" aria-hidden="true" />
                      <dd className="truncate">{job.department?.name || "Department not specified"}</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Salary</dt>
                      <Wallet className="h-3.5 w-3.5 shrink-0 text-[#829087]" aria-hidden="true" />
                      <dd className="truncate">{job.salaryRange || "Salary not specified"}</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">Deadline</dt>
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#829087]" aria-hidden="true" />
                      <dd className="truncate">Deadline: {formatDeadline(job.deadline)}</dd>
                    </div>
                  </dl>

                  <div className="mt-5 space-y-2 border-t border-[#E5EAE7] pt-4">
                    <button
                      type="button"
                      onClick={() => openApplyForm(job)}
                      disabled={hasApplied || !acceptingApplications}
                      className="inline-flex w-full items-center justify-center rounded-lg bg-[#205C46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173F31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#B9D2C4]"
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
                        className="flex items-center justify-center gap-1 text-center text-xs font-medium text-[#258653]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        You have already applied for this job.
                      </p>
                    )}

                    {!hasApplied && !acceptingApplications && (
                      <p className="text-center text-xs text-[#829087]">
                        This job is no longer accepting applications.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {filteredJobs.length > PAGE_SIZE && (
          <nav
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAE7] bg-white px-4 py-3 shadow-sm"
            aria-label="Job pagination"
          >
            <p className="text-xs text-[#829087]">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}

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
    </div>
  );
}

export default Job;
