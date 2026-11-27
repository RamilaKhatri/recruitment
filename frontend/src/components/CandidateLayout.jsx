import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileCheck2,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X
} from "lucide-react";

import api from "../utils/api";
import { logoutSession, useAuth } from "../utils/auth";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/jobs", label: "Browse Jobs", icon: BriefcaseBusiness },
  { to: "/my-applications", label: "My Applications", icon: ClipboardList },
  { to: "/my-interviews", label: "My Interviews", icon: CalendarDays },
  { to: "/my-offers", label: "My Offers", icon: FileCheck2 },
  { to: "/my-onboarding", label: "My Onboarding", icon: IdCard }
];

function CandidateLayout({ children }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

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

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logoutSession();
    navigate("/login", { replace: true });
  };

  const initials = (user?.name || "C")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="candidate-workspace flex min-h-screen flex-col bg-[#F5F7F8] text-[#233A30]">
      <header className="sticky top-0 z-40 border-b border-[#E5EAE7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            className="flex shrink-0 items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#205C46] text-xs font-bold tracking-wide text-white shadow-sm">
              RMS
            </span>
            <span className="hidden min-w-0 sm:block">
              <strong className="block truncate text-sm font-semibold text-[#233A30]">
                RMS – Recruitment Management System
              </strong>
              <small className="block truncate text-xs text-[#829087]">
                Candidate Portal
              </small>
            </span>
          </Link>

          <nav
            className="ml-4 hidden items-center gap-1 xl:flex"
            aria-label="Candidate navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] ${
                      isActive
                        ? "bg-[#E8F2EC] text-[#205C46] ring-1 ring-[#D8E9DE]"
                        : "text-[#51675C] hover:bg-[#F5F7F8] hover:text-[#233A30]"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <NavLink
              to="/notifications"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              className={({ isActive }) =>
                `relative flex h-10 w-10 items-center justify-center rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] ${
                  isActive
                    ? "border-[#B9D2C4] bg-[#E8F2EC] text-[#205C46]"
                    : "border-[#E5EAE7] text-[#51675C] hover:bg-[#F5F7F8] hover:text-[#205C46]"
                }`
              }
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-[#D9534F] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>

            <div className="relative hidden sm:block" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-lg border border-[#E5EAE7] bg-white px-2 py-1.5 text-left transition hover:bg-[#F5F7F8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F2EC] text-xs font-semibold text-[#205C46]">
                  {initials}
                </span>
                <span className="hidden min-w-0 lg:block">
                  <strong className="block max-w-[10rem] truncate text-sm font-semibold text-[#233A30]">
                    {user?.name || "Candidate"}
                  </strong>
                  <span className="block max-w-[10rem] truncate text-xs text-[#829087]">
                    {user?.email || "CANDIDATE"}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#829087] transition-transform ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E5EAE7] bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-[#E5EAE7] px-3 py-2">
                    <p className="truncate text-sm font-semibold text-[#233A30]">
                      {user?.name || "Candidate"}
                    </p>
                    <p className="truncate text-xs text-[#829087]">
                      {user?.email || "CANDIDATE"}
                    </p>
                  </div>
                  <NavLink
                    to="/my-onboarding"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46]"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    My Profile & Onboarding
                  </NavLink>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#D9534F] transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAE7] text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] xl:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            className="border-t border-[#E5EAE7] bg-white px-4 py-3 xl:hidden"
            aria-label="Mobile candidate navigation"
          >
            <div className="mx-auto grid w-full max-w-7xl gap-1 sm:grid-cols-2">
              {navItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#E8F2EC] text-[#205C46]"
                          : "text-[#51675C] hover:bg-[#F5F7F8] hover:text-[#205C46]"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
            <div className="mx-auto mt-3 flex w-full max-w-7xl items-center justify-between gap-3 border-t border-[#E5EAE7] pt-3 sm:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F2EC] text-xs font-semibold text-[#205C46]">
                  {initials}
                </span>
                <span className="min-w-0">
                  <strong className="block truncate text-sm text-[#233A30]">
                    {user?.name || "Candidate"}
                  </strong>
                  <span className="block truncate text-xs text-[#829087]">
                    {user?.email || "CANDIDATE"}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#E5EAE7] px-3 py-2 text-sm font-semibold text-[#51675C] transition hover:bg-red-50 hover:text-[#D9534F]"
              >
                Logout
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[#E5EAE7] bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#205C46] text-[10px] font-bold tracking-wide text-white">
                RMS
              </span>
              <strong className="text-sm font-semibold text-[#233A30]">
                RMS Recruitment Management System
              </strong>
            </div>
            <p className="mt-2 text-xs text-[#829087]">
              © {new Date().getFullYear()} RMS. All rights reserved.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Footer navigation">
            <Link
              to="/dashboard"
              className="text-xs font-medium text-[#51675C] transition hover:text-[#205C46]"
            >
              Dashboard
            </Link>
            <Link
              to="/jobs"
              className="text-xs font-medium text-[#51675C] transition hover:text-[#205C46]"
            >
              Browse Jobs
            </Link>
            <Link
              to="/my-applications"
              className="text-xs font-medium text-[#51675C] transition hover:text-[#205C46]"
            >
              My Applications
            </Link>
            <Link
              to="/notifications"
              className="text-xs font-medium text-[#51675C] transition hover:text-[#205C46]"
            >
              Notifications
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default CandidateLayout;
