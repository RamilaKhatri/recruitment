function ResumeLink({ url, label = "View resume" }) {
  if (!url) {
    return <span className="text-sm text-slate-400">No resume uploaded</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <a
        className="rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {label}
      </a>
      <a
        className="rounded text-sm font-medium text-slate-500 transition hover:text-indigo-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        download
      >
        Download
      </a>
    </div>
  );
}

export default ResumeLink;
