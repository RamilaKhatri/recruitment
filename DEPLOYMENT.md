# Deployment Guide

This guide describes how to deploy the Recruitment Management System using the configuration that exists in the repository. It is platform-agnostic, with notes for common hosts such as Vercel for the frontend and Render for the backend.

No deployment manifests are committed. There is no `Dockerfile`, `Procfile`, `vercel.json`, `render.yaml`, CI workflow, or reverse-proxy configuration in the repository. Deployment URLs, service names, and credentials must be supplied by the operator.

## Deployment topology

```text
Users
  |
  v
Frontend SPA (static build)
  |  VITE_API_BASE_URL=<public-backend-origin>
  |
  | HTTPS + CORS credentials
  v
Backend API (Node/Express)
  |  DATABASE_URL, JWT_SECRET, UPLOADTHING_TOKEN, RESEND_API_KEY, ...
  |
  v
PostgreSQL
```

External services:

- PostgreSQL database provider.
- UploadThing for resume and onboarding-document files.
- Resend for transactional email.

## Pre-deployment checklist

- [ ] Resolve the Prisma migration drift described in [Database preparation](#database-preparation).
- [ ] Provision a production PostgreSQL database and backup policy.
- [ ] Generate strong, unique values for all secrets.
- [ ] Verify the Resend sender identity or domain.
- [ ] Confirm the UploadThing plan supports the intended file visibility.
- [ ] Decide the canonical frontend origin for CORS and email links.
- [ ] Confirm backend and frontend are served over HTTPS.
- [ ] Ensure the refresh-cookie policy works across the chosen origins; see [Known deployment constraints](#known-deployment-constraints).
- [ ] Prepare rollback steps and database backups.

## Backend configuration

### Runtime settings

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Install command | `npm install` |
| Optional build command | `npm run build` |
| Start command | `npm run start` |
| Default local port | `5000` |
| Health check | `/api/health` |
| Liveness check | `/` |

`npm install` runs `postinstall`, which executes `prisma generate --config prisma7.config.ts`. Running `npm run build` performs the same generation step explicitly.

### Required runtime environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Production PostgreSQL connection URL. |
| `JWT_SECRET` | Yes | Long random secret; rotating it invalidates existing access tokens. |
| `UPLOADTHING_TOKEN` | Yes for uploads | Required for `resumeUploader` and `onboardingDocumentUploader`. |
| `RESEND_API_KEY` | Yes for email | Required for registration, reset, application, interview, offer, and onboarding emails. |

### Optional runtime environment variables

| Variable | Notes |
|---|---|
| `PORT` | Platform-provided port; application defaults to `5000`. |
| `JWT_EXPIRES_IN` | Access-token lifetime; defaults to `1d`. |
| `JWT_REMEMBER_EXPIRES_IN` | Refresh-token lifetime; defaults to `30d`. |
| `PASSWORD_RESET_EXPIRES_IN` | Password-reset token lifetime. |
| `EMAIL_FROM` | Sender identity; has an application fallback. |
| `RESEND_TEST_EMAIL` | Must be unset in production; redirects every email to one address. |
| `FRONTEND_URL` | Comma-separated CORS allowlist; first value is used in email links. |
| `NODE_ENV` | Set to `production` to mark the refresh cookie `secure`. |

Example shape only; replace all placeholders:

```dotenv
DATABASE_URL="postgresql://<user>:<password>@<host>:5432/<database>?schema=public"
PORT="5000"
JWT_SECRET="<long-random-secret>"
JWT_EXPIRES_IN="1d"
JWT_REMEMBER_EXPIRES_IN="30d"
PASSWORD_RESET_EXPIRES_IN="<reset-token-lifetime>"
UPLOADTHING_TOKEN="<uploadthing-token>"
RESEND_API_KEY="<resend-api-key>"
EMAIL_FROM="<verified-sender-identity>"
FRONTEND_URL="<canonical-frontend-origin>"
NODE_ENV="production"
```

Do not set `HR_RESET_EMAIL` or `HR_RESET_PASSWORD` in the running application. They are only used by the manual `backend/resetHRPassword.js` script.

## Frontend configuration

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Required build-time variable | `VITE_API_BASE_URL` |

Example shape only:

```dotenv
VITE_API_BASE_URL="<public-backend-origin>"
```

Important:

- `VITE_API_BASE_URL` is embedded in the browser bundle. It must be the public backend origin, not a secret.
- The value is read at build time. Changing it requires a rebuild and redeploy.
- The placeholder URL in `frontend/.env.production` is not a live endpoint and must be replaced.
- If the hosting platform does not automatically provide SPA history fallback, rewrite unknown paths to `/index.html` so React Router routes such as `/hr/dashboard` work on refresh.

## Database preparation

The Prisma configuration is:

- Schema: `backend/prisma/schema.prisma`
- Config: `backend/prisma7.config.ts`
- Migration directory: `backend/prisma/migrations`
- Generated client output: `backend/generated/prisma`

Commands:

```bash
cd backend
npm run prisma:generate
npm run migrate:deploy
```

`npm run migrate:deploy` requires `DATABASE_URL`.

### Migration drift warning

The committed migration history does not fully match the current schema:

- The schema declares 15 models; committed migrations create 12 tables.
- No committed creation migration defines `Interview`, `Offer`, or `OfferStatusEvent`.
- `InterviewType`, `InterviewStatus`, and `OfferStatus` are not created in the committed chain.
- `20261125120000_offer_management_spec` alters `Offer`, `OfferStatusEvent`, and an existing index before those objects appear in committed creation SQL.

A clean sequential apply to an empty database may fail. Before production deployment, generate and review a corrected baseline migration or align the migration history with a known-good schema state. Do not rely on an unattended migration step until this is resolved.

There is no seed script and no public HR registration. Provision the first `HR_ADMIN` account outside the public signup flow before expecting HR workflows to work.

## Backend deployment steps

1. Provision PostgreSQL and record the connection string as a secret.
2. Resolve migration drift and apply the reviewed migration history.
3. Create the backend service with root directory `backend`.
4. Configure all backend environment variables listed above.
5. Set the start command to `npm run start`.
6. Deploy the backend.
7. Verify `GET /` returns the API liveness message.
8. Verify `GET /api/health` reports database connectivity.
9. Confirm CORS headers for the deployed frontend origin.
10. Confirm application logs do not expose secrets or reset tokens.

## Frontend deployment steps

1. Create the frontend project with root directory `frontend`.
2. Set `VITE_API_BASE_URL` to the deployed backend origin at build time.
3. Set the build command to `npm run build`.
4. Set the output directory to `dist`.
5. Configure SPA fallback to `index.html` if the host does not do it automatically.
6. Deploy the frontend.
7. Load `/login` directly and refresh an authenticated deep link such as `/hr/dashboard`.
8. Confirm login, candidate registration, and password reset flows reach the correct backend.

## CORS and email links

The backend allows these origins:

- Every comma-separated value in `FRONTEND_URL`.
- `http://localhost:5173`.
- `http://127.0.0.1:5173`.

Values are trimmed and trailing slashes are removed. CORS uses `credentials: true` and allows `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS`.

The first configured frontend origin is also used to build links in emails, including password reset, offer, and onboarding links. In production, set `FRONTEND_URL` to the canonical frontend origin first, followed by any additional preview origins.

## Post-deployment verification

| Check | Expected result |
|---|---|
| `GET /` | JSON liveness response with `success: true`. |
| `GET /api/health` | `database: "Connected"`. |
| `/login` loads | Auth page renders without console errors. |
| Candidate login | Redirects to `/dashboard`. |
| HR login | Redirects to `/hr/dashboard`. |
| Role guard | Candidate cannot load `/hr/*`; HR cannot load candidate pages. |
| `GET /api/auth/me` with token | Returns current user without password. |
| Vacancy list | Published, non-expired vacancies render. |
| Resume upload | PDF uploads through UploadThing and is stored on the application. |
| Email flow | Password reset email arrives from the configured sender. |
| Browser network | Requests use `VITE_API_BASE_URL` and include the bearer token. |
| Refresh flow | Remember-me session can obtain a new access token. |

See [TESTING.md](TESTING.md) for the full manual test matrix.

## Operational notes

- Keep production and preview secrets separate.
- Do not commit `.env` files; they are ignored by Git.
- Do not place secrets in `VITE_*` variables; Vite exposes them to the browser.
- Rotate `JWT_SECRET` only with an understanding that existing access tokens will become invalid.
- Keep `RESEND_TEST_EMAIL` unset in production to avoid redirecting all customer email.
- Monitor UploadThing usage and file size limits.
- Offer expiry is evaluated during offer reads and actions, not by a scheduled background job.
- Notifications are created opportunistically; notification failures are logged and do not fail the main workflow.
- Back up the database before any migration or destructive deployment step.

## Known deployment constraints

- No committed deployment manifest means build settings must be configured manually in the hosting platform.
- The refresh cookie uses `SameSite=Lax`. If the frontend and backend are on different registrable domains, cross-site XHR may not send that cookie. Use a compatible origin strategy or update the cookie policy before relying on remember-me in production.
- `secure` cookies require HTTPS. Set `NODE_ENV=production` only when the backend is served over HTTPS.
- Private UploadThing files require an appropriate paid plan; review file visibility before production.
- Email delivery requires a verified Resend key and sender identity.
- A live HR account must be provisioned before HR deployment checks can pass.

## Rollback

1. Redeploy the previous application revision.
2. Restore frontend environment/build settings if `VITE_API_BASE_URL` changed.
3. Restore backend environment settings if secrets changed.
4. If a migration was applied, restore the database from the pre-deployment backup. Migrations are not automatically reversed by an application rollback.
5. Re-run `/`, `/api/health`, login, and role-guard checks.
