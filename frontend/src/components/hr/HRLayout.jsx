import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  X
} from "lucide-react";

import api from "../../utils/api";
import { logoutSession, useAuth } from "../../utils/auth";
import LogoutConfirmModal from "../LogoutConfirmModal";

const navGroups = [
  {
    label: "Workspace",
    items: [
      {
        to: "/hr/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        end: true
      },
      {
        to: "/hr/applications",
        label: "Manage Applications",
        icon: ClipboardList,
        end: false
      },
      {
        to: "/hr/vacancies",
        label: "Manage Vacancies",
        icon: Briefcase,
        end: false
      },
      {
        to: "/hr/departments",
        label: "Departments",
        icon: Building2,
        end: false
      },
      {
        to: "/hr/interviews",
        label: "Interview Management",
        icon: CalendarDays,
        end: false
      },
      {
        to: "/hr/offers",
        label: "Offer Management",
        icon: FileText,
        end: false
      },
      {
        to: "/hr/onboarding",
        label: "Employee Onboarding",
        icon: UserCheck,
        end: false
      },
      {
        to: "/hr/reports",
        label: "Reports & Analytics",
        icon: BarChart3,
        end: true
      }
    ]
  },
  {
    label: "Account",
    items: [
      {
        to: "/hr/notifications",
        label: "Notifications",
        icon: Bell,
        end: true
      },
      { to: "/hr/settings", label: "Settings", icon: Settings, end: true },
      {
        to: "/hr/help-support",
        label: "Help & Support",
        icon: CircleHelp,
        end: true
      }
    ]
  }
];

const allNavItems = navGroups.flatMap((group) => group.items);

function HRLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchValue, setSearchValue] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const { user } = useAuth();

  const activeItem = allNavItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  );
  const pageTitle = activeItem?.label || "HR Portal";
  const initials =
    (user?.name || "HR")
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "HR";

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

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const openLogoutModal = () => {
    setLogoutOpen(true);
  };

  const closeLogoutModal = () => {
    setLogoutOpen(false);
  };

  const handleLogout = async () => {
    setLogoutOpen(false);
    setProfileOpen(false);
    setSidebarOpen(false);
    await logoutSession();
    navigate("/login", { replace: true });
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const term = searchValue.trim();
    navigate(
      term ? `/hr/applications?q=${encodeURIComponent(term)}` : "/hr/applications"
    );
    setSidebarOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="hr-workspace min-h-screen bg-hr-background text-hr-text">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[86vw] flex-col border-r border-hr-border bg-hr-surface transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="HR navigation"
      >
        <div className="flex items-center justify-between border-b border-hr-border px-5 py-5">
          <Link
            className="flex min-w-0 items-center gap-3"
            to="/hr/dashboard"
            onClick={() => setSidebarOpen(false)}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-hr-primary text-sm font-bold tracking-wide text-white shadow-sm">
              RMS
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm font-semibold text-hr-text">
                Recruitment
              </strong>
              <small className="block truncate text-xs text-hr-muted">
                HR Admin Portal
              </small>
            </span>
          </Link>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-hr-muted transition hover:bg-hr-background hover:text-hr-text lg:hidden"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-6">
          {navGroups.map((group) => (
            <div className="space-y-1" key={group.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-hr-muted">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        isActive
                          ? "bg-hr-surface-muted font-semibold text-hr-primary"
                          : "font-medium text-hr-muted-strong hover:bg-hr-background hover:text-hr-text"
                      }`
                    }
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}

          <div className="space-y-1">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-hr-muted">
              Session
            </p>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-hr-danger transition hover:bg-rose-50"
              onClick={openLogoutModal}
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </nav>

        <div className="border-t border-hr-border px-5 py-4">
          <div className="flex items-center gap-2 text-xs text-hr-muted">
            <ShieldCheck className="h-4 w-4 text-hr-success" aria-hidden="true" />
            <span>Secure HR workspace</span>
          </div>
          <p className="mt-1 text-[11px] text-hr-muted">Recruitment Management System</p>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-hr-text/40 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="min-h-screen lg:pl-[280px]">
        <header className="sticky top-0 z-30 border-b border-hr-border bg-hr-surface/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hr-border text-hr-muted transition hover:bg-hr-background hover:text-hr-text focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary lg:hidden"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="hidden items-center gap-1.5 text-xs text-hr-muted md:flex">
                <span>Workspace</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-medium text-hr-text">{pageTitle}</span>
              </div>
              <h1 className="truncate text-base font-semibold text-hr-text sm:text-lg md:hidden">
                {pageTitle}
              </h1>
              <p className="hidden text-[11px] text-hr-muted md:block">
                Manage hiring activity across your workspace.
              </p>
            </div>

            <form
              className="relative hidden w-full max-w-xs xl:block"
              onSubmit={handleSearch}
              role="search"
            >
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hr-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search applications"
                aria-label="Search applications"
                className="w-full rounded-xl border border-hr-border bg-hr-background py-2.5 pl-9 pr-3 text-sm text-hr-text outline-none transition placeholder:text-hr-muted focus:border-hr-secondary focus:bg-hr-surface focus:ring-2 focus:ring-hr-surface-muted"
              />
            </form>

            <NavLink
              to="/hr/notifications"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              className={({ isActive }) =>
                `relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                  isActive
                    ? "border-hr-border-strong bg-hr-surface-muted text-hr-primary"
                    : "border-hr-border text-hr-muted hover:bg-hr-background hover:text-hr-text"
                }`
              }
              onClick={() => {
                setSidebarOpen(false);
                setProfileOpen(false);
              }}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-hr-danger px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </NavLink>

            <div className="relative shrink-0" ref={profileRef}>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-hr-border bg-hr-surface px-2 py-1.5 text-left transition hover:bg-hr-background focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((current) => !current)}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-hr-surface-muted text-xs font-semibold text-hr-primary">
                  {initials}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <strong className="block max-w-[10rem] truncate text-xs font-semibold text-hr-text">
                    {user?.name || "HR Administrator"}
                  </strong>
                  <span className="block max-w-[10rem] truncate text-[11px] text-hr-muted">
                    {user?.role || "HR_ADMIN"}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-hr-muted transition ${profileOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-hr-border bg-hr-surface shadow-xl"
                  role="menu"
                >
                  <div className="border-b border-hr-border px-4 py-3">
                    <p className="truncate text-sm font-semibold text-hr-text">
                      {user?.name || "HR Administrator"}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-hr-muted">
                      {user?.email || "No email on file"}
                    </p>
                  </div>
                  <div className="p-2">
                    <Link
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-hr-muted-strong transition hover:bg-hr-background hover:text-hr-text"
                      to="/hr/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                      Account settings
                    </Link>
                    <Link
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-hr-muted-strong transition hover:bg-hr-background hover:text-hr-text"
                      to="/hr/help-support"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                    >
                      <CircleHelp className="h-4 w-4" aria-hidden="true" />
                      Help &amp; Support
                    </Link>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-hr-danger transition hover:bg-rose-50"
                      role="menuitem"
                      onClick={openLogoutModal}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {logoutOpen && (
        <LogoutConfirmModal
          onCancel={closeLogoutModal}
          onConfirm={handleLogout}
        />
      )}
    </div>
  );
}

export default HRLayout;
