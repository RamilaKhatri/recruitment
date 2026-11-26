import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";

import api from "../../utils/api";
import { logoutSession, useAuth } from "../../utils/auth";

const navItems = [
  { to: "/hr/dashboard", label: "Dashboard", end: true },
  { to: "/hr/applications", label: "Manage Applications", end: false },
  { to: "/hr/vacancies", label: "Manage Vacancies", end: false },
  { to: "/hr/interviews", label: "Interviews", end: false },
  { to: "/hr/offers", label: "Offers", end: false },
  { to: "/hr/onboarding", label: "Onboarding", end: false },
  { to: "/hr/notifications", label: "Notifications", end: true },
  { to: "/hr/reports", label: "Reports & Analytics", end: true },
  { to: "/hr/departments", label: "Departments", end: false }
];

function HRLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const activeItem = navItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  );

  const pageTitle = activeItem?.label || "HR Portal";

  useEffect(() => {
    let cancelled = false;

    const loadUnreadCount = async () => {
      try {
        const response = await api.get("/hr/notifications/unread-count");

        if (!cancelled) setUnreadCount(response.data.unreadCount || 0);
      } catch {
        if (!cancelled) setUnreadCount(0);
      }
    };

    queueMicrotask(() => {
      loadUnreadCount();
    });

    const timer = setInterval(loadUnreadCount, 60000);
    window.addEventListener("hr-notifications-changed", loadUnreadCount);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("hr-notifications-changed", loadUnreadCount);
    };
  }, []);

  const handleLogout = async () => {
    if (!window.confirm("Are you sure you want to log out?")) return;

    await logoutSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="HR navigation"
      >
        <Link
          className="flex items-center gap-3 border-b border-slate-200 px-6 py-5"
          to="/hr/dashboard"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold tracking-wide text-white shadow-sm">
            RMS
          </span>
          <span className="min-w-0">
            <strong className="block truncate text-sm font-semibold text-slate-900">
              Recruitment
            </strong>
            <small className="block truncate text-xs text-slate-500">
              HR Admin Portal
            </small>
          </span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-6">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
              onClick={() => setSidebarOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}

          <p className="px-3 pt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Account
          </p>
          <button
            type="button"
            className="mt-1 flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
            onClick={handleLogout}
          >
            Logout
          </button>
        </nav>

        <div className="border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
          Secure HR workspace
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">
              {pageTitle}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              Recruitment Management System
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 border-l border-slate-200 pl-3 sm:pl-4">
            <NavLink
              to="/hr/notifications"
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

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 ring-2 ring-white">
              {(user?.name || "HR")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="hidden min-w-0 sm:block">
              <strong className="block max-w-[12rem] truncate text-sm font-semibold text-slate-900">
                {user?.name || "HR Administrator"}
              </strong>
              <span className="block max-w-[12rem] truncate text-xs text-slate-500">
                {user?.email || "HR_ADMIN"}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default HRLayout;
