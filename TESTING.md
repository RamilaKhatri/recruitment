# Testing Guide

This document describes the checks available for the Recruitment Management System. The repository currently has no automated test framework, so verification is a combination of static checks, API smoke checks, and manual scenario testing.

Do not run destructive tests against production data. Use an isolated development or staging environment with test accounts and test records.

## Current baseline

| Check | Configuration |
|---|---|
| Frontend lint | Configured: `npm run lint` |
| Frontend build | Configured: `npm run build` |
| Frontend unit/e2e tests | Not configured |
| Backend automated tests | Not configured; `npm test` prints `No tests configured yet` |
| Database connectivity check | `GET /api/health` |
| Migration validation | Manual review required; committed migrations appear to drift from the schema |

The frontend lint and build commands passed during development. A build warning about chunks larger than 500 kB may appear; it is not a build failure.

## Prerequisites

- Node.js and npm installed.
- Backend dependencies installed:

```bash
cd backend
npm install
```

- Frontend dependencies installed:

```bash
cd frontend
npm install
```

- A reachable PostgreSQL database for any test that touches data.
- A candidate test account.
- An HR administrator test account.
- Optional but required for integration checks: UploadThing token, Resend API key, and verified sender identity.
- A published, non-expired vacancy for application tests.
- A candidate application in an eligible state for interview and offer tests.
- An accepted offer for onboarding initiation tests.

Do not store test credentials in the repository or documentation.

## Automated and static checks

### Frontend

```bash
cd frontend
npm run lint
npm run build
```

Expected:

- `npm run lint` exits with no errors.
- `npm run build` creates `frontend/dist`.

Optional production preview:

```bash
npm run preview
```

### Backend

```bash
cd backend
npm run prisma:generate
npm test
npm run start
```

Expected:

- `npm run prisma:generate` generates the client into `backend/generated/prisma`.
- `npm test` prints `No tests configured yet`.
- `npm run start` starts the Express server on `PORT` or `5000`.

On Windows PowerShell, use `npm.cmd` if plain `npm` resolves incorrectly.

## API smoke checks

Replace placeholders with local values. Do not paste real secrets into shell history or shared documents.

### Liveness

```bash
curl http://localhost:5000/
```

Expected: JSON response with `success: true` and the API running message.

### Database health

```bash
curl http://localhost:5000/api/health
```

Expected: `database: "Connected"` and HTTP 200. A failure returns HTTP 500 with `database: "Disconnected"`.

### Current user

```bash
curl -H "Authorization: Bearer <access-token>" http://localhost:5000/api/auth/me
```

Expected: HTTP 200 and the current user without a password field.

### Public vacancies

```bash
curl http://localhost:5000/api/vacancies
```

Expected: only published vacancies with no past deadline.

### HR-protected endpoint

```bash
curl -H "Authorization: Bearer <hr-access-token>" http://localhost:5000/api/admin/applications
```

Expected with HR token: HTTP 200.  
Expected with candidate token or no token: HTTP 403 or 401 respectively.

## Manual test matrix

### 1. Authentication and session

| ID | Scenario | Steps | Expected result |
|---|---|---|---|
| AUTH-01 | Candidate registration | Register with valid details. | Account created; candidate redirect to login; confirmation email attempted. |
| AUTH-02 | HR self-registration blocked | Attempt to register with `HR_ADMIN` role. | Request rejected; account is not created as HR. |
| AUTH-03 | Invalid password rules | Try short/simple passwords and mismatched confirmation. | Validation errors displayed or returned. |
| AUTH-04 | Duplicate email | Register the same email twice. | Duplicate error; no second account. |
| AUTH-05 | Login | Log in with candidate and HR accounts. | Redirect to `/dashboard` and `/hr/dashboard` respectively. |
| AUTH-06 | Invalid credentials | Use an unknown email or wrong password. | Generic 401 message; no account information leaked. |
| AUTH-07 | Remember me | Log in with remember enabled, clear local token, reload. | Refresh flow restores a new access token. |
| AUTH-08 | Logout | Log out from layout or settings. | Refresh token revoked, local session cleared, redirect to `/login`. |
| AUTH-09 | Session restore | Reload while authenticated. | `/api/auth/me` restores user; no flash to login. |
| AUTH-10 | Forgot password | Submit a known email and an unknown email. | Both show the same generic success message; only known email receives a link. |
| AUTH-11 | Reset password | Use a valid reset link, then reuse it. | First reset succeeds; second is rejected and refresh sessions are revoked. |
| AUTH-12 | Expired reset token | Use an expired token. | Reset rejected with a clear error. |

### 2. Route protection

| ID | Scenario | Steps | Expected result |
|---|---|---|---|
| GUARD-01 | Candidate on HR route | Visit `/hr/dashboard` as candidate. | Redirect to role home or login. |
| GUARD-02 | HR on candidate route | Visit `/dashboard` as HR. | Redirect to role home or login. |
| GUARD-03 | Anonymous protected route | Visit `/my-applications` with no token. | Redirect to `/login`. |
| GUARD-04 | Deep link refresh | Refresh `/hr/applications/:id` as HR. | Page loads with SPA fallback and HR guard. |
| GUARD-05 | Unknown route | Visit an unknown path. | Redirect handled by the root route. |
| GUARD-06 | API role enforcement | Call HR API with candidate token. | HTTP 403. |

### 3. Candidate workflows

| ID | Scenario | Steps | Expected result |
|---|---|---|---|
| CAND-01 | Dashboard data | Log in as candidate with mixed records. | Applications, interviews, offers, notifications, and onboarding load; partial failures show a warning. |
| CAND-02 | Job filters | Search by keyword, department, location, and employment type. | Results match published, non-expired vacancies. |
| CAND-03 | Resume upload | Upload a valid PDF; then try a non-PDF and a file over 4 MB. | PDF succeeds; invalid file rejected. |
| CAND-04 | Apply | Submit application with required fields. | Application created; confirmation email attempted; duplicate apply blocked. |
| CAND-05 | Withdraw | Withdraw a `SUBMITTED`, `UNDER_REVIEW`, or `SHORTLISTED` application. | Status becomes `WITHDRAWN`; candidate and HR notifications created. |
| CAND-06 | Withdraw invalid state | Try to withdraw a rejected or selected application. | Request rejected. |
| CAND-07 | Interviews | View all/upcoming/completed/cancelled filters. | Only own interviews appear. |
| CAND-08 | Offers | View own offers and open the `?offer=` deep link. | Draft offers hidden; correct offer detail opens. |
| CAND-09 | Accept offer | Accept a sent, unexpired offer. | Offer status becomes `ACCEPTED`; application becomes `SELECTED`; emails and notifications sent. |
| CAND-10 | Reject offer | Reject with a reason. | Offer status becomes `REJECTED`; application becomes `REJECTED`. |
| CAND-11 | Offer expiry | Open an expired sent offer. | Offer is marked `EXPIRED`; response actions unavailable. |
| CAND-12 | Onboarding documents | Upload photo and non-photo documents with correct/incorrect types. | Type rules enforced; metadata submitted; HR notified. |
| CAND-13 | Notifications | Filter, paginate, mark one/all read, delete. | State updates immediately and unread count refreshes. |
| CAND-14 | Profile absence | Look for profile editing. | No dedicated profile-management page is present. |

### 4. HR workflows

| ID | Scenario | Steps | Expected result |
|---|---|---|---|
| HR-01 | Dashboard | Log in as HR with records present. | Application, vacancy, interview, and notification data load. |
| HR-02 | Department create/rename | Create and rename a department. | Values saved; duplicate name rejected. |
| HR-03 | Department delete | Delete an unused department, then one with jobs. | Unused deletes; used department returns conflict with job count. |
| HR-04 | Vacancy create | Create vacancy with complete valid data. | Vacancy created as draft or selected status. |
| HR-05 | Vacancy validation | Try invalid employment type, past deadline, or missing department. | Request rejected with validation error. |
| HR-06 | Vacancy status | Publish, close, and reopen a vacancy. | Public listing only includes published, non-expired jobs. |
| HR-07 | Application filters | Filter by status, vacancy, and search query. | Correct applications listed. |
| HR-08 | Application detail | Open an application. | Candidate, vacancy, department, notes, and related records display. |
| HR-09 | Status change | Move an application through allowed statuses. | Status updates; candidate notification created. |
| HR-10 | Internal note | Add a note. | Note appears with author and timestamp; candidate cannot see HR-only route. |
| HR-11 | Interview schedule | Schedule online and in-person interviews. | Meeting URL or location required appropriately; invitations attempted. |
| HR-12 | Interview validation | Schedule with past times, end before start, or conflicting schedule. | Request rejected or conflict returned. |
| HR-13 | Interview lifecycle | Reschedule, cancel, and complete. | Status transitions correctly; schedules and emails update. |
| HR-14 | Complete result | Complete with passed/failed/no decision. | Application status maps to selected/rejected/interview. |
| HR-15 | Offer create | Create draft offer with valid salary, currency, dates, and type. | Offer created; hidden from candidate while draft. |
| HR-16 | Offer actions | Send, resend, revise, and withdraw offers. | Status, counts, events, emails, and notifications update correctly. |
| HR-17 | Invalid offer actions | Edit a sent offer or send an expired offer. | Action rejected with conflict. |
| HR-18 | Onboarding eligibility | Review accepted and awaiting-acceptance candidates. | Correct eligibility lists appear. |
| HR-19 | Onboarding initiate | Initiate onboarding from an accepted offer. | Employee, onboarding, four default documents, and three default tasks created. |
| HR-20 | Document review | Verify and reject documents. | Rejection requires remarks; stage advances when requirements are satisfied. |
| HR-21 | Tasks | Add and update tasks. | Status and completion timestamp update; candidate notified. |
| HR-22 | Complete onboarding | Try completion with missing requirements, then after all are satisfied. | Incomplete attempt returns conflict; complete activates employee. |
| HR-23 | Reports | Apply valid and invalid date ranges. | Analytics load for valid ranges; invalid ranges show errors. |
| HR-24 | Notifications | Filter, mark read/all read, and open linked entities. | State and deep links work. |
| HR-25 | Settings/help | Open settings and help pages. | Session details, workspace links, guides, and FAQs render. |

### 5. Integration checks

| ID | Scenario | Steps | Expected result |
|---|---|---|---|
| INT-01 | CORS | Load frontend from an allowed origin and call the API. | No browser CORS error; credentials allowed. |
| INT-02 | Disallowed origin | Call API from an unconfigured origin. | Browser blocks the response. |
| INT-03 | Email capture | Set `RESEND_TEST_EMAIL` in a test environment and trigger emails. | All messages go to the test inbox. |
| INT-04 | Production email redirection | Confirm `RESEND_TEST_EMAIL` is unset in production. | Emails go to real recipients. |
| INT-05 | UploadThing authorization | Call uploader without candidate token. | Upload rejected. |
| INT-06 | Signed document URL | Request an onboarding document URL. | Stored URL or five-minute signed URL returned. |
| INT-07 | Notification idempotency | Trigger the same event twice with same key. | One notification created. |
| INT-08 | Offer expiry sweep | Trigger offer list after expiry. | Due sent offers become expired and status events are recorded. |

## Expected authorization responses

| Situation | Expected HTTP status |
|---|---|
| Missing bearer token on protected route | 401 |
| Invalid or expired bearer token | 401 |
| Valid token with wrong role | 403 |
| Duplicate email or duplicate application | 409 |
| Validation failure | 400 |
| Missing record | 404 |
| Database unavailable on health check | 500 |

## Known blockers and environment limitations

- No automated test suite exists; backend `npm test` is a placeholder.
- Live database tests were blocked in the development environment by PostgreSQL connection timeouts and Prisma `ETIMEDOUT` / `P1001` errors. Treat database-backed results as unverified until a reachable database is used.
- Committed migrations appear to drift from `schema.prisma`; a fresh migrate may fail before API tests can begin.
- UploadThing private ACLs are unavailable on free plans. If private files are required, upgrade the plan and test visibility after configuration changes.
- Email delivery was not fully verified end-to-end. Resend setup and sender verification must be confirmed in the target environment.
- A live HR account must be provisioned manually; no seed script or public HR registration exists.
- `RESEND_TEST_EMAIL` must not be set in production or all email will be redirected.

## Definition of done

A release candidate is test-ready when:

- Frontend lint and build pass.
- Prisma client generation succeeds.
- Reviewed migrations apply to a clean database.
- `/` and `/api/health` pass.
- Candidate and HR login, guards, and logout pass.
- Core candidate and HR workflows pass the manual matrix.
- Uploads and email integrations pass in the target environment.
- No real secrets or test credentials appear in logs, commits, or documentation.
- Deployment CORS and SPA fallback behavior pass.

## Test report template

```text
Date:
Environment:
Frontend build/commit:
Backend build/commit:
Database environment:
Tester:

Automated checks:
- frontend lint: PASS / FAIL
- frontend build: PASS / FAIL
- prisma generate: PASS / FAIL
- backend test placeholder: N/A

Smoke checks:
- GET /: PASS / FAIL
- GET /api/health: PASS / FAIL
- candidate login: PASS / FAIL
- HR login: PASS / FAIL
- role guards: PASS / FAIL

Manual matrix results:
- Authentication:
- Candidate workflows:
- HR workflows:
- Integrations:

Known issues:
1.
2.

Evidence:
- screenshots/logs/links:
```
