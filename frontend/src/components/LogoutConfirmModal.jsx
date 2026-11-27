import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";

const ANIMATION_DURATION = 180;

function LogoutConfirmModal({ onCancel, onConfirm }) {
  const [closing, setClosing] = useState(false);
  const panelRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(timerRef.current);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  const finish = (action) => {
    if (closing) return;

    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      if (action === "confirm") {
        onConfirm();
      } else {
        onCancel();
      }
    }, ANIMATION_DURATION);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish("cancel");
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = panelRef.current?.querySelectorAll(
      "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    );

    if (!focusable?.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#173F31]/50 px-4 py-6 backdrop-blur-[2px] ${
        closing ? "logout-modal-overlay--closing" : "logout-modal-overlay--open"
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) finish("cancel");
      }}
    >
      <section
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-description"
        aria-busy={closing}
        onKeyDown={handleKeyDown}
        className={`relative w-full max-w-md rounded-2xl border border-hr-border bg-hr-surface p-6 shadow-[0_24px_60px_rgba(23,63,49,0.22)] sm:p-7 ${
          closing ? "logout-modal-panel--closing" : "logout-modal-panel--open"
        }`}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-surface-muted text-hr-primary">
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </span>

        <h2
          id="logout-modal-title"
          className="mt-5 text-xl font-semibold tracking-tight text-hr-text"
        >
          Confirm Logout
        </h2>
        <p
          id="logout-modal-description"
          className="mt-2 text-sm leading-6 text-hr-muted"
        >
          Are you sure you want to log out of your account?
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={closing}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-hr-border-strong bg-hr-surface px-4 py-2.5 text-sm font-semibold text-hr-text-soft transition hover:bg-hr-background focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            onClick={() => finish("cancel")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={closing}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-hr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-hr-primary-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            onClick={() => finish("confirm")}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Yes, Logout
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
}

export default LogoutConfirmModal;
