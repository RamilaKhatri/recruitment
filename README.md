# Recruitment Management System (RMS)

A role-based full-stack recruitment platform for managing job vacancies, candidate applications, interviews, offers, notifications, employee onboarding, and HR reporting.

## Table of contents

- [Project status](#project-status)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Database](#database)
- [Authentication and authorization](#authentication-and-authorization)
- [Frontend routes](#frontend-routes)
- [API reference](#api-reference)
- [Uploads, email, and notifications](#uploads-email-and-notifications)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Documentation](#documentation)
- [License](#license)

## Project status

| Area | Status |
|---|---|
| Candidate portal | Implemented |
| HR portal | Implemented |
| REST API | Implemented |
| PostgreSQL/Prisma data model | Implemented |
| Automated tests | Not configured |
| Container/deployment manifests | Not committed |
| Production deployment values | Not committed; use placeholders |
| Migration history | Needs review before a fresh production apply |

This repository contains a working application implementation, but operators must supply infrastructure, secrets, and deployment configuration. Do not assume the committed migration chain can be applied cleanly to an empty database; see [Database](#database).

## Features

### Candidates

- Register with candidate-only self-service signup.
- Log in with optional "remember me" sessions.
- Restore sessions with an access token or refresh token.
- Request and complete password resets by email.
- Browse published, non-expired vacancies with search and filters.
- Upload a PDF resume through UploadThing.
- Submit applications with resume, cover letter, experience level, and expected salary.
- Track application status and withdraw eligible applications.
- View scheduled, completed, and cancelled interviews.
- View offers and accept or reject them with an optional reason.
- Track onboarding documents and tasks.
- Receive and manage in-app notifications with deep links.

### HR administrators

- Manage departments with usage-aware deletion.
- Create, edit, publish, close, and draft vacancies.
- Review applications with status updates and internal notes.
- Schedule, reschedule, cancel, and complete interviews.
- Create, edit, send, resend, revise, and withdraw offers.
- Initiate employee onboarding from accepted offers.
- Verify onboarding documents and manage onboarding tasks.
- Complete onboarding and activate the employee record.
- View dashboard metrics and date-filtered analytics reports.
- Receive role-scoped in-app notifications.

### Platform

- JWT access tokens with role claims.
- Rotating opaque refresh tokens stored as SHA-256 hashes.
- `CANDIDATE` and `HR_ADMIN` role enforcement in frontend and API.
- Comma-separated CORS allowlist driven by `FRONTEND_URL`.
- Resend email delivery with escaped HTML values.
- UploadThing resume and onboarding-document uploads.
- Five-minute signed URLs for stored onboarding documents.
- Idempotent notification events through a unique `eventKey`.
- Offer expiry sweeps and offer status event history.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Axios, UploadThing React helpers, Lucide icons, Tailwind CSS 4, Vite 8 |
| Backend | Node.js, Express 5, Prisma 7, PostgreSQL, `pg`, JWT, bcryptjs, Resend, UploadThing |
| Database | PostgreSQL |
| Validation | Inline controller/service validation; no dedicated schema-validation library |
| Linting | ESLint 10 |
| Runtime runner | `tsx` |

## Architecture

```text
Browser
  |
  | React Router pages + Axios client
  | localStorage: token, user, candidateResumeUrl
  |
  v
Frontend SPA (Vite)
  |  VITE_API_BASE_URL
  |  Bearer token interceptor
  |  refresh-on-401 handler
  v
Express REST API
  |  CORS + express.json()
  |  protect/authorize middleware
  |  controllers + services
  |  Prisma client
  v
PostgreSQL
```

External integrations:

- Resend for transactional email.
- UploadThing for resume and onboarding-document storage.
- Managed PostgreSQL provider for persistence.

## Repository structure

```text
recruitment-management-system/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.js
│   ├── package.json
│   ├── prisma7.config.ts
│   └── resetHRPassword.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── pages/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
├── DEPLOYMENT.md
├── README.md
└── TESTING.md
```

## Prerequisites

- Node.js and npm compatible with the dependency versions in both `package.json` files.
- A PostgreSQL database reachable from the backend.
- An UploadThing token for resume and document uploads.
- A Resend API key and verified sender domain/identity for email.
- A frontend origin value for backend CORS and email links.
- Separate development and production secrets.

## Local setup

### 1. Install backend dependencies

```bash
cd backend
npm install
```

`npm install` runs `postinstall`, which generates the Prisma client into `backend/generated/prisma`.

### 2. Create the backend environment file

Create `backend/.env` with placeholders similar to:

```dotenv
DATABASE_URL="postgresql://<user>:<password>@<host>:5432/<database>?schema=public"
PORT=5000
JWT_SECRET="<long-random-secret>"
JWT_EXPIRES_IN="1d"
JWT_REMEMBER_EXPIRES_IN="30d"
PASSWORD_RESET_EXPIRES_IN="<reset-token-lifetime>"
UPLOADTHING_TOKEN="<uploadthing-token>"
RESEND_API_KEY="<resend-api-key>"
EMAIL_FROM="<verified-sender-identity>"
FRONTEND_URL="http://localhost:5173"
```

`RESEND_TEST_EMAIL` may be used in development to redirect all emails to one test inbox. Unset it in production. See [Environment variables](#environment-variables).

### 3. Prepare the database

```bash
cd backend
npm run prisma:generate
```

Before applying migrations, review the [migration warning](#migration-history). There is no seed script, and HR accounts are not created through public registration. An HR account must already exist or be provisioned outside the public signup flow.

### 4. Start the backend

```bash
cd backend
npm run dev
```

The default local API base URL is `http://localhost:5000`. Check:

- `GET /` for API liveness.
- `GET /api/health` for database connectivity.

### 5. Install and configure the frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```dotenv
VITE_API_BASE_URL="http://localhost:5000"
```

Then start the SPA:

```bash
npm run dev
```

The default local frontend URL is `http://localhost:5173`.

### 6. Verify frontend checks

```bash
cd frontend
npm run lint
npm run build
```

On Windows PowerShell, if npm shim resolution fails, use `npm.cmd` in place of `npm`.

## Environment variables

Environment files are ignored by Git. Never commit real values.

### Backend

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection URL used by Prisma and the application. |
| `JWT_SECRET` | Yes | Secret used to sign and verify access tokens. |
| `JWT_EXPIRES_IN` | No | Access-token lifetime; defaults to `1d`. |
| `JWT_REMEMBER_EXPIRES_IN` | No | Remember-me refresh token lifetime; defaults to `30d`. |
| `PASSWORD_RESET_EXPIRES_IN` | No | Password-reset token lifetime. |
| `UPLOADTHING_TOKEN` | Yes for uploads | UploadThing SDK credential. |
| `RESEND_API_KEY` | Yes for email | Resend API credential. |
| `EMAIL_FROM` | No | Sender identity; has an application fallback. |
| `RESEND_TEST_EMAIL` | No | Redirects all outgoing email to one address; do not set in production. |
| `FRONTEND_URL` | No | Comma-separated CORS allowlist and canonical origin used in email links. |
| `PORT` | No | Express listen port; defaults to `5000`. |
| `NODE_ENV` | No | Controls whether the refresh cookie is marked `secure`. |
| `HR_RESET_EMAIL` | No | Used only by the manual `resetHRPassword.js` script. |
| `HR_RESET_PASSWORD` | Only for that script | New password used by `resetHRPassword.js`. |

`VITE_API_BASE_URL` appearing in a backend environment file is not used by the backend. Vite reads it from frontend environment files at build time.

### Frontend

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes for deployment | Backend API base URL baked into the production bundle. Defaults to `http://localhost:5000` locally. |

Changing `VITE_API_BASE_URL` requires rebuilding the frontend.

## Database

### Data model

`backend/prisma/schema.prisma` defines 15 models and 11 enums. Every model uses a UUID string primary key.

| Model | Purpose |
|---|---|
| `User` | Candidate and HR accounts. |
| `Department` | Organizational departments. |
| `JobVacancy` | Job postings with status, type, location, deadline, and creator. |
| `Application` | Candidate applications; unique per candidate and vacancy. |
| `HRNote` | Internal notes attached to applications. |
| `Interview` | Interview scheduling, location/meeting details, feedback, and result. |
| `Offer` | Offer terms, lifecycle timestamps, counts, and candidate response. |
| `OfferStatusEvent` | Audit history of offer status transitions. |
| `Notification` | User notifications with idempotency keys and entity links. |
| `Employee` | Employee record created after offer acceptance. |
| `Onboarding` | Onboarding record for an employee. |
| `OnboardingDocument` | Required onboarding documents and verification state. |
| `OnboardingTask` | Onboarding task list and completion state. |
| `RefreshToken` | Hashed, revocable remember-me sessions. |
| `PasswordResetToken` | Hashed, single-use password reset tokens. |

Enums: `UserRole`, `JobStatus`, `EmploymentType`, `ApplicationStatus`, `InterviewType`, `InterviewStatus`, `OfferStatus`, `EmploymentStatus`, `OnboardingStatus`, `DocumentStatus`, and `TaskStatus`.

### Prisma configuration

- Schema: `backend/prisma/schema.prisma`
- Config: `backend/prisma7.config.ts`
- Provider: `postgresql`
- Generated client output: `backend/generated/prisma`
- Migration directory: `backend/prisma/migrations`

The generated client directory is ignored by Git and regenerated by `npm install`, `npm run build`, or `npm run prisma:generate`.

### Migration history

| Migration | Purpose |
|---|---|
| `20261121170126_init` | Initial tables, enums, indexes, and foreign keys. |
| `20261125120000_offer_management_spec` | Offer status and column changes. |
| `20261125160000_add_notification_center` | Notification table, indexes, and relationships. |
| `20261125170000_add_employee_onboarding` | Employee onboarding tables and enums. |
| `20261126040000_add_auth_session_tables` | Refresh and password reset token tables. |

**Migration warning:** the committed SQL migrations create fewer tables than the current schema. In particular, no committed creation migration defines `Interview`, `Offer`, or `OfferStatusEvent`, and the offer-management migration alters objects that are not created by the initial migration. A sequential migration from an empty database may fail. Resolve the drift with reviewed migration SQL before relying on `npm run migrate:deploy` in a new environment.

## Authentication and authorization

### Roles

| Role | Access |
|---|---|
| `CANDIDATE` | Candidate portal and candidate-scoped APIs. |
| `HR_ADMIN` | HR portal and HR-scoped APIs. |

Public registration always creates `CANDIDATE` accounts and rejects requested HR roles.

### Token behavior

- Access token: JWT containing `{ id, role }`, sent as `Authorization: Bearer <token>`.
- Access token storage: `localStorage` key `token`.
- User storage: `localStorage` key `user`.
- Refresh cookie: `rms_refresh_token`, httpOnly, `SameSite=Lax`, scoped to `/api/auth`, and `secure` when `NODE_ENV=production`.
- Refresh tokens are stored as SHA-256 hashes and rotated on use.
- Password reset tokens are hashed, single-use, and expire according to `PASSWORD_RESET_EXPIRES_IN`.
- Password rules: at least 8 characters with lowercase, uppercase, a number, and a special character.

The Axios client retries a failed request once after a deduplicated refresh attempt. Persistent 401 responses clear the local session.

## Frontend routes

### Public and authentication

| Route | Purpose |
|---|---|
| `/login` | Sign in. |
| `/register` | Candidate registration. |
| `/forgot-password` | Request a reset link. |
| `/reset-password` | Set a new password from a token. |

Authenticated users are redirected away from auth pages to their role home.

### Candidate

| Route | Purpose |
|---|---|
| `/dashboard` | Candidate overview. |
| `/jobs` | Browse jobs and apply. |
| `/my-applications` | Track and withdraw applications. |
| `/my-interviews` | Track interviews. |
| `/my-offers` | Review, accept, or reject offers. |
| `/candidate/offers` | Alias of `/my-offers`. |
| `/my-onboarding` | Upload onboarding documents and view progress. |
| `/notifications` | Notification inbox. |

Candidate pages require a token and a non-HR role.

### HR

| Route | Purpose |
|---|---|
| `/hr` | Redirects to `/hr/dashboard`. |
| `/hr/dashboard` | HR overview. |
| `/hr/applications` | Application list and search. |
| `/hr/applications/:id` | Application detail, status changes, and notes. |
| `/hr/vacancies` | Vacancy management. |
| `/hr/vacancies/new` | Create vacancy. |
| `/hr/vacancies/:id/edit` | Edit vacancy. |
| `/hr/departments` | Department management. |
| `/hr/interviews` | Interview scheduling and results. |
| `/hr/offers` | Offer management. |
| `/hr/onboarding` | Onboarding list and initiation. |
| `/hr/onboarding/:id` | Onboarding detail. |
| `/hr/reports` | Analytics reports. |
| `/hr/notifications` | HR notification inbox. |
| `/hr/settings` | Session information and workspace links. |
| `/hr/help-support` | In-app guidance and FAQs. |

HR pages require a token and `HR_ADMIN` role.

## API reference

All request and response bodies are JSON. Most successful responses include `success: true`; controller errors use `{ "success": false, "message": "..." }`.

Access legend:

- **Public**: no authentication required.
- **Cookie**: requires the refresh cookie.
- **Candidate**: Bearer access token with `CANDIDATE` role.
- **HR**: Bearer access token with `HR_ADMIN` role.
- **Any**: Bearer access token with either role.

### System and uploads

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/` | Public | API liveness message. |
| `GET` | `/api/health` | Public | Database connectivity check. |
| UploadThing | `/api/uploadthing/*` | Role-scoped uploader middleware | Generated upload endpoints for resumes and onboarding documents. |

### Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a candidate. |
| `POST` | `/api/auth/login` | Public | Issue an access token and optional refresh cookie. |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue a new access token. |
| `POST` | `/api/auth/logout` | Public | Revoke refresh token and clear cookie. |
| `POST` | `/api/auth/forgot-password` | Public | Email a password reset link. |
| `POST` | `/api/auth/reset-password` | Public | Reset a password with a valid token. |
| `GET` | `/api/auth/me` | Any | Get the current user. |

### Departments and vacancies

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/departments` | Public | List departments. |
| `POST` | `/api/departments` | HR | Create department. |
| `PUT` | `/api/departments/:id` | HR | Rename department. |
| `DELETE` | `/api/departments/:id` | HR | Delete department when unused. |
| `GET` | `/api/vacancies` | Public | List published, non-expired vacancies. |
| `GET` | `/api/vacancies/:id` | Public | Get one published, non-expired vacancy. |
| `GET` | `/api/admin/vacancies` | HR | List all vacancies. |
| `POST` | `/api/admin/vacancies` | HR | Create vacancy. |
| `PUT` | `/api/admin/vacancies/:id` | HR | Update vacancy. |
| `PATCH` | `/api/admin/vacancies/:id/status` | HR | Change vacancy status. |

Public vacancy filters include `search`, `department`, `location`, and `employmentType`.

### Applications

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/applications` | Candidate | Submit an application. |
| `GET` | `/api/applications/my` | Candidate | List own applications. |
| `PATCH` | `/api/applications/:id/withdraw` | Candidate | Withdraw an eligible application. |
| `GET` | `/api/admin/applications` | HR | List applications with optional status filter. |
| `GET` | `/api/admin/applications/:id` | HR | Get application detail. |
| `PATCH` | `/api/admin/applications/:id/status` | HR | Update application status. |
| `POST` | `/api/admin/applications/:id/notes` | HR | Add an internal note. |

`/api/hr/applications/*` appears as a commented-out mount and is not an active API.

### Interviews

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/interviews/interviewers` | HR | List HR users available as interviewers. |
| `GET` | `/api/admin/interviews` | HR | List interviews with filters. |
| `GET` | `/api/admin/interviews/:id` | HR | Get interview detail. |
| `POST` | `/api/admin/interviews` | HR | Schedule an interview. |
| `PUT` | `/api/admin/interviews/:id` | HR | Update or reschedule an interview. |
| `PATCH` | `/api/admin/interviews/:id/cancel` | HR | Cancel an interview. |
| `PATCH` | `/api/admin/interviews/:id/complete` | HR | Complete an interview and update the application. |
| `GET` | `/api/candidate/interviews` | Candidate | List own interviews with filters. |

Aliases: `GET /api/admin/interviewers` and `GET /api/interviews/my`.

### Offers

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/offers` | HR | List offers with status statistics. |
| `GET` | `/api/admin/offers/:id` | HR | Get offer detail. |
| `POST` | `/api/admin/offers` | HR | Create an offer. |
| `PUT` | `/api/admin/offers/:id` | HR | Edit a draft offer. |
| `PATCH` | `/api/admin/offers/:id/send` | HR | Send a draft offer. |
| `PATCH` | `/api/admin/offers/:id/resend` | HR | Resend or remind a sent offer. |
| `PATCH` | `/api/admin/offers/:id/revise` | HR | Revise a sent offer. |
| `PATCH` | `/api/admin/offers/:id/withdraw` | HR | Withdraw an offer. |
| `GET` | `/api/offers/my` | Candidate | List own offers. |
| `GET` | `/api/offers/:id` | Candidate | Get own offer detail. |
| `PATCH` | `/api/offers/:id/respond` | Candidate | Accept or reject an offer. |
| `PATCH` | `/api/offers/:id/accept` | Candidate | Accept an offer. |
| `PATCH` | `/api/offers/:id/reject` | Candidate | Reject an offer. |

Candidate offer routes are also mounted under `/api/candidate/offers/*`. Draft offers are hidden from candidates, and due `SENT` offers are marked `EXPIRED` during offer reads and actions.

### Notifications

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/notifications` | Candidate | List notifications with pagination and filters. |
| `GET` | `/api/notifications/unread-count` | Candidate | Get unread count. |
| `PATCH` | `/api/notifications/read-all` | Candidate | Mark all own notifications read. |
| `PATCH` | `/api/notifications/:id/read` | Candidate | Mark one notification read. |
| `DELETE` | `/api/notifications/:id` | Candidate | Delete one notification. |

The same operations are available to HR under `/api/hr/notifications/*` with HR role enforcement.

### Analytics

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/analytics/overview` | HR | Dashboard overview for an optional date range. |
| `GET` | `/api/admin/analytics/applications` | HR | Application analytics. |
| `GET` | `/api/admin/analytics/vacancies` | HR | Vacancy analytics. |
| `GET` | `/api/admin/analytics/interviews` | HR | Interview analytics. |
| `GET` | `/api/admin/analytics/offers` | HR | Offer analytics. |

Date range query parameters are `from` and `to`.

### Onboarding

HR operations:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/admin/onboarding/eligible-candidates` | List candidates eligible for onboarding. |
| `GET` | `/api/admin/onboarding/documents/:documentId/url` | Get stored or signed document URL. |
| `PATCH` | `/api/admin/onboarding/documents/:documentId/verify` | Verify or reject a document. |
| `PATCH` | `/api/admin/onboarding/tasks/:taskId` | Update a task. |
| `GET` | `/api/admin/onboarding` | List onboarding records. |
| `POST` | `/api/admin/onboarding/initiate` | Initiate onboarding. |
| `GET` | `/api/admin/onboarding/:id` | Get onboarding detail. |
| `PATCH` | `/api/admin/onboarding/:id/status` | Update onboarding status. |
| `PATCH` | `/api/admin/onboarding/:id/joining-date` | Update joining date. |
| `POST` | `/api/admin/onboarding/:id/tasks` | Add an onboarding task. |
| `POST` | `/api/admin/onboarding/:id/complete` | Complete onboarding. |

All HR onboarding routes are also mounted under `/api/hr/onboarding/*`.

Candidate operations:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/onboarding/me` | Get own onboarding. |
| `GET` | `/api/onboarding/my` | Alias of `/me`. |
| `GET` | `/api/onboarding/documents/:documentId/url` | Get own document URL. |
| `POST` | `/api/onboarding/documents` | Submit uploaded document metadata. |

All candidate onboarding routes are also mounted under `/api/candidate/onboarding/*`.

## Uploads, email, and notifications

### Uploads

- Resume uploader: PDF only, 4 MB maximum, one file, candidate JWT required.
- Onboarding document uploader: PDF or image, 4 MB maximum, one file, candidate JWT and `x-onboarding-document-id` header required.
- Photo documents accept JPEG/JPG/PNG/WEBP; other documents accept PDF only.
- The frontend stores uploaded resume URLs in `localStorage` under `candidateResumeUrl`.
- Onboarding documents can be returned as five-minute signed URLs when no stored URL is present.

### Email

Resend sends registration confirmations, password resets, application confirmations, interview invitations/updates/cancellations/results, offer events, and onboarding events. If `RESEND_TEST_EMAIL` is set, every recipient is replaced with that address. Email failures are logged and do not reliably fail the originating workflow; several endpoints expose `emailSent` and `emailError`.

### Notifications

Notifications are user-scoped and idempotent by `eventKey`. HR event notifications are fanned out to all `HR_ADMIN` users. The frontend polls unread counts every 60 seconds and refreshes them after notification-changing actions.

## Testing

There is no configured automated test framework. See [TESTING.md](TESTING.md) for setup, the manual test matrix, known blockers, and a report template.

Frontend checks:

```bash
cd frontend
npm run lint
npm run build
```

Backend placeholder:

```bash
cd backend
npm test
```

This prints `No tests configured yet`.

## Deployment

No Vercel, Render, Docker, Procfile, CI, or reverse-proxy manifest is committed. See [DEPLOYMENT.md](DEPLOYMENT.md) for platform-agnostic deployment steps, environment configuration, health checks, CORS setup, and rollback guidance.

Do not use the placeholder API URL in `frontend/.env.production` as a live endpoint.

## Known limitations

- No automated frontend or backend tests are configured.
- No repository-level `LICENSE` file is present.
- No seed script or public HR registration flow is included.
- No dedicated candidate profile-management page is implemented.
- The HR help page contains guidance and FAQs but no stored support contact.
- No global Express 404 or error-handling middleware is registered; controllers return their own errors.
- Committed migrations appear to drift from the current Prisma schema.
- Production URLs and service names are not committed.
- Private UploadThing ACLs require an appropriate paid plan; private-file requirements must be reviewed before production.
- Email deliverability depends on a verified Resend key and sender identity.
- The first configured frontend origin is used for links embedded in emails, so production should set a single canonical value first.

## Documentation

- [README.md](README.md) — project overview and implementation reference.
- [DEPLOYMENT.md](DEPLOYMENT.md) — deployment and operational setup.
- [TESTING.md](TESTING.md) — validation, smoke tests, and known blockers.

## License

No repository-level license file is present. The backend package metadata declares `ISC`; confirm licensing before public release.
