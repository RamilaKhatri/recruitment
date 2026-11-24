const variantStyles = {
  loading: {
    container: "bg-white ring-slate-200",
    title: "text-slate-900",
    message: "text-slate-500"
  },
  error: {
    container: "bg-rose-50/60 ring-rose-200",
    title: "text-rose-900",
    message: "text-rose-700"
  },
  empty: {
    container: "bg-white ring-slate-200",
    title: "text-slate-900",
    message: "text-slate-500"
  }
};

function StateMessage({ variant = "empty", title, message, action }) {
  const styles = variantStyles[variant] || variantStyles.empty;

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center shadow-sm ring-1 ${styles.container}`}
      role={variant === "error" ? "alert" : "status"}
    >
      {variant === "loading" && (
        <span
          className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600"
          aria-hidden="true"
        />
      )}
      {variant === "error" && (
        <span
          className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-lg font-bold text-rose-700"
          aria-hidden="true"
        >
          !
        </span>
      )}
      {title && (
        <h3 className={`text-base font-semibold ${styles.title}`}>{title}</h3>
      )}
      {message && (
        <p className={`mt-2 max-w-md text-sm ${styles.message}`}>{message}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default StateMessage;
