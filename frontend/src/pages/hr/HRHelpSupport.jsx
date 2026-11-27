import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  FileText,
  UserCheck
} from "lucide-react";

import {
  HRCard,
  HRCardHeader,
  HRPageHeader
} from "../../components/hr/HRUI";

const guides = [
  {
    title: "Manage applications",
    description: "Review candidate submissions, filter by status, and open a full application record.",
    to: "/hr/applications",
    icon: ClipboardList
  },
  {
    title: "Schedule interviews",
    description: "Create interviews for shortlisted candidates and record outcomes after completion.",
    to: "/hr/interviews",
    icon: CalendarDays
  },
  {
    title: "Track offers",
    description: "Follow offer status from draft through acceptance, rejection, or expiry.",
    to: "/hr/offers",
    icon: FileText
  },
  {
    title: "Complete onboarding",
    description: "Review onboarding records and monitor document and task progress.",
    to: "/hr/onboarding",
    icon: UserCheck
  }
];

const linkClassName =
  "flex items-center justify-between gap-3 rounded-xl border border-hr-border bg-hr-background px-4 py-3 text-sm font-medium text-hr-text-soft transition hover:border-hr-border-strong hover:bg-hr-surface";

function HRHelpSupport() {
  return (
    <div className="space-y-6">
      <HRPageHeader
        eyebrow="HR Workspace"
        title="Help & Support"
        description="Find the right workspace area for common HR tasks and account questions."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.6fr)]">
        <div className="space-y-6">
          <HRCard>
            <HRCardHeader
              title="Workspace guides"
              description="Short paths to the HR tools you use most."
              icon={CircleHelp}
            />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {guides.map((guide) => {
                const Icon = guide.icon;

                return (
                  <Link
                    className="group rounded-2xl border border-hr-border bg-hr-surface p-4 transition hover:border-hr-border-strong hover:bg-hr-background"
                    key={guide.to}
                    to={guide.to}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-surface-muted text-hr-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <strong className="mt-3 block text-sm font-semibold text-hr-text">
                      {guide.title}
                    </strong>
                    <p className="mt-1 text-xs leading-relaxed text-hr-muted">
                      {guide.description}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-hr-primary">
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </HRCard>

          <HRCard>
            <HRCardHeader
              title="Common questions"
              description="Answers based on the current HR workflow."
              icon={CircleHelp}
            />
            <div className="divide-y divide-hr-border">
              <details className="px-5 py-4">
                <summary className="cursor-pointer text-sm font-semibold text-hr-text">
                  Where do new candidate applications appear?
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-hr-muted">
                  Open Manage Applications. Each submission includes the candidate, vacancy, status, submitted date, and resume link when provided.
                </p>
              </details>
              <details className="px-5 py-4">
                <summary className="cursor-pointer text-sm font-semibold text-hr-text">
                  How do I know when something needs attention?
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-hr-muted">
                  Use the notification bell in the top bar or open the Notification Center. Unread counts update when HR events are created.
                </p>
              </details>
              <details className="px-5 py-4">
                <summary className="cursor-pointer text-sm font-semibold text-hr-text">
                  Where can I review hiring metrics?
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-hr-muted">
                  The dashboard shows current recruitment activity, while Reports &amp; Analytics supports date filtering and detailed breakdowns.
                </p>
              </details>
            </div>
          </HRCard>
        </div>

        <div className="space-y-6">
          <HRCard>
            <HRCardHeader
              title="Quick links"
              description="Open related workspace areas."
              icon={ArrowUpRight}
            />
            <div className="space-y-2 p-4">
              <Link className={linkClassName} to="/hr/notifications">
                <span className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-hr-primary" aria-hidden="true" />
                  Notification Center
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
              <Link className={linkClassName} to="/hr/settings">
                <span className="flex items-center gap-2">
                  <CircleHelp className="h-4 w-4 text-hr-primary" aria-hidden="true" />
                  Account settings
                </span>
                <ArrowUpRight className="h-4 w-4 text-hr-muted" aria-hidden="true" />
              </Link>
            </div>
          </HRCard>

          <HRCard>
            <div className="p-5">
              <p className="text-sm font-semibold text-hr-text">Need account access?</p>
              <p className="mt-2 text-sm leading-relaxed text-hr-muted">
                Contact your system administrator for account, role, or access issues. No support contact details are stored in this workspace.
              </p>
            </div>
          </HRCard>
        </div>
      </div>
    </div>
  );
}

export default HRHelpSupport;
