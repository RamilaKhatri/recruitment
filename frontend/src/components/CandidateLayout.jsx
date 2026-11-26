import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useNavigate
} from "react-router-dom";

import api from "../utils/api";
import { logoutSession, useAuth } from "../utils/auth";

const navItems = [
  { to: "/dashboard", label: "Dashboard", end: true },
  { to: "/jobs", label: "Jobs", end: true },
  { to: "/my-applications", label: "My Applications", end: true },
  { to: "/my-interviews", label: "My Interviews", end: true },
  { to: "/my-offers", label: "My Offers", end: true },
  { to: "/my-onboarding", label: "My Onboarding", end: true }
];

function CandidateLayout({ children }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadUnreadCount = async () => {
      try {
        const response = await api.get("/notifications/unread-count");

        if (active) {
          setUnreadCount(response.data.unreadCount || 0);
        }
      } catch {
        if (active) setUnreadCount(0);
      }
    };

    loadUnreadCount();
    const interval = window.setInterval(loadUnreadCount, 60000);
    window.addEventListener("notifications-changed", loadUnreadCount);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("notifications-changed", loadUnreadCount);
    };
  }, []);

  const handleLogout = async () => {
    await logoutSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            className="flex shrink-0 items-center gap-3 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-xs font-bold tracking-wide text-white shadow-sm">
              RMS
            </span>
            <span className="hidden min-w-0 sm:block">
              <strong className="block truncate text-sm font-semibold text-slate-900">
                Candidate Portal
              </strong>
              <small className="block truncate text-xs text-slate-500">
                Recruitment Management
              </small>
            </span>
          </Link>

          <nav
            className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto px-1 pb-1 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label="Candidate navigation"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <NavLink
              to="/notifications"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              className={({ isActive }) =>
                `relative flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                  isActive
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 md:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 ring-2 ring-white">
                {(user?.name || "C")
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="hidden min-w-0 lg:block">
                <strong className="block max-w-[10rem] truncate text-sm font-semibold text-slate-900">
                  {user?.name || "Candidate"}
                </strong>
                <span className="block max-w-[10rem] truncate text-xs text-slate-500">
                  {user?.email || "CANDIDATE"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span className="hidden sm:inline">Logout</span>
              <span className="sm:hidden">Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

export default CandidateLayout;
