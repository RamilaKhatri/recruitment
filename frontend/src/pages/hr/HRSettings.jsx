import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  CircleHelp,
  ClipboardList,
  LogOut,
  Mail,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound
} from "lucide-react";

import { useAuth, logoutSession } from "../../utils/auth";
import {
  HRCard,
  HRCardHeader,
  HRPageHeader
} from "../../components/hr/HRUI";
import LogoutConfirmModal from "../../components/LogoutConfirmModal";

const linkClassName =
  "flex items-center justify-between gap-3 rounded-xl border border-hr-border bg-hr-surface px-4 py-3 text-sm font-medium text-hr-text-soft transition hover:border-hr-border-strong hover:bg-hr-background";

function HRSettings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const openLogoutModal = () => {
    setLogoutOpen(true);
  };

  const closeLogoutModal = () => {
    setLogoutOpen(false);
  };

  const handleLogout = async () => {
    setLogoutOpen(false);
    await logoutSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="space-y-6">
      <HRPageHeader
        eyebrow="HR Workspace"
        title="Settings"
        description="Review the account currently signed in to this HR workspace and open related workspace controls."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <HRCard>
          <HRCardHeader
            title="Account details"
            description="Information supplied by your authentication session."
            icon={UserRound}
          />
          <div className="divide-y divide-hr-border">
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-surface-muted text-hr-primary">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-hr-muted">Name</p>
                <p className="truncate text-sm font-semibold text-hr-text">
                  {user?.name || "Not available"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-surface-muted text-hr-primary">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-hr-muted">Email</p>
                <p className="truncate text-sm font-semibold text-hr-text">
                  {user?.email || "Not available"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-surface-muted text-hr-primary">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-hr-muted">Role</p>
                <p className="truncate text-sm font-semibold text-hr-text">
                  {user?.role || "HR_ADMIN"}
                </p>
              </div>
            </div>
          </div>
        </HRCard>

        <div className="space-y-6">
          <HRCard>
            <HRCardHeader
              title="Workspace controls"
              description="Open related HR features."
              icon={SettingsIcon}
            />
            <div className="space-y-2 p-4">
              <Link className={linkClassName} to="/hr/notifications">
                <span className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-hr-primary" aria-hidden="true" />
                  Notifications
                </span>
                <ArrowUpRight className="h-4 w-4 text-hr-muted" aria-hidden="true" />
              </Link>
              <Link className={linkClassName} to="/hr/help-support">
                <span className="flex items-center gap-2">
                  <CircleHelp className="h-4 w-4 text-hr-primary" aria-hidden="true" />
                  Help &amp; Support
                </span>
                <ArrowUpRight className="h-4 w-4 text-hr-muted" aria-hidden="true" />
              </Link>
              <Link className={linkClassName} to="/hr/reports">
                <span className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-hr-primary" aria-hidden="true" />
                  Reports &amp; Analytics
                </span>
                <ArrowUpRight className="h-4 w-4 text-hr-muted" aria-hidden="true" />
              </Link>
            </div>
          </HRCard>

          <HRCard>
            <HRCardHeader
              title="Session"
              description="End access to this HR workspace."
              icon={LogOut}
            />
            <div className="p-5">
              <button
                type="button"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-hr-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-95"
                onClick={openLogoutModal}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </HRCard>
        </div>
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

export default HRSettings;
