# COMP 3123 – Assignment 2: Full Stack MERN Employee Manager

> **Student:** Rabin Kunnananickal Binu · **Student ID:** 101516420 · **Course:** COMP 3123 Full Stack Development I
>
> **Repository:** https://github.com/rabinkbinu/101516420_comp3123_assignment2_reactjs

A secure, full stack employee management application. Users sign up, log in, and manage **their own** employees (create, view, update, delete, search, upload a profile picture). The secured Assignment 1 REST API was updated with a search endpoint, profile picture upload and CORS, and a React frontend consumes it through Axios. The whole system runs with one command using Docker Compose.

---

## Table of contents

1. [Technologies](#1-technologies)
2. [Architecture](#2-architecture)
3. [Project structure](#3-project-structure)
4. [Installation and running](#4-installation-and-running)
5. [Configuration (environment variables)](#5-configuration-environment-variables)
6. [API documentation](#6-api-documentation)
7. [Authentication and authorization](#7-authentication-and-authorization)
8. [Security](#8-security)
9. [Frontend](#9-frontend)
10. [Logging and health check](#10-logging-and-health-check)
11. [Docker Compose](#11-docker-compose)
12. [Testing](#12-testing)
13. [Sample test credentials](#13-sample-test-credentials)
14. [Known limitations](#14-known-limitations)
15. [AI usage](#15-ai-usage)

---

## 1. Technologies

| Layer | Technologies |
|---|---|
| Backend | Node.js 20, Express 4, MongoDB 7 + Mongoose 8, jsonwebtoken (JWT), bcryptjs, Helmet, express-rate-limit, express-validator, Multer (uploads), cors, winston (file logging), dotenv |
| Frontend | React 18 (Vite), react-router-dom 6, Axios, **TanStack Query** (server state), Material UI 6 |
| DevOps | Docker, Docker Compose (mongo, mongo-express, backend, frontend), nginx (serves the React build) |
| Testing | Postman collection, Node test runner + supertest (backend integration tests) |

Database name: **`comp3123_assignment2`**.

> **Vite instead of create-react-app:** CRA is deprecated, so the frontend uses Vite (allowed by the assignment). Environment variables therefore start with `VITE_` instead of `REACT_APP_`, `npm run dev` starts the dev server, and `npm run build` creates the production bundle in `dist/`.

## 2. Architecture

```mermaid
flowchart LR
    B["Browser<br/>React app (http://localhost:3000)"]
    F["frontend container<br/>nginx serving the React build"]
    API["backend container<br/>Express API :5000"]
    DB[("mongo container<br/>MongoDB :27017<br/>(not exposed to host)")]
    ME["mongo-express :8081<br/>(DB viewer, localhost only)"]
    V1[["volume: mongo-data"]]
    V2[["volume: uploads-data"]]

    B -- "1. loads HTML/JS/CSS" --> F
    B -- "2. REST calls with Axios<br/>Authorization: Bearer JWT<br/>(CORS: only http://localhost:3000)" --> API
    B -- "3. <img src=/uploads/...>" --> API
    API -- "Mongoose (service name 'mongo')" --> DB
    ME --> DB
    DB --- V1
    API --- V2
```

How the pieces talk to each other:

1. The browser downloads the React app from the **frontend** container (nginx).
2. React calls the **backend** directly at `VITE_API_BASE_URL` (default `http://localhost:5000/api/v1`) with Axios. Because the page (`:3000`) and API (`:5000`) are different origins, the browser enforces **CORS**; the backend only allows the origin in `CORS_ORIGIN`.
3. Profile pictures are served by the backend at `/uploads/<random-name>.<ext>` and shown with `<img>` tags.
4. **Only the backend connects to MongoDB**, using the Compose service name `mongo`. The frontend never talks to the database, and the database port is not published to the host.

## 3. Project structure

```
101516420_comp3123_assignment2_reactjs/
├── docker-compose.yml          # 4 services: mongo, mongo-express, backend, frontend
├── .env.example                # template for the root .env used by Docker Compose
├── .gitignore
├── README.md
├── postman/
│   └── COMP3123_Assignment2.postman_collection.json
├── docs/screenshots/           # put submission screenshots here
├── backend/
│   ├── Dockerfile
│   ├── .env.example            # template for running the backend without Docker
│   ├── server.js               # starts the HTTP server (connects to MongoDB first)
│   ├── app.js                  # Express app: Helmet, CORS, logging, routes, errors
│   ├── config/                 # env.js (validated env vars), db.js (Mongo connection)
│   ├── routes/                 # userRoutes.js, employeeRoutes.js
│   ├── controllers/            # userController.js, employeeController.js
│   ├── models/                 # User.js, Employee.js
│   ├── middleware/             # auth, rate limiters, upload, validate, errorHandler, requestLogger
│   ├── validators/             # express-validator rules for users and employees
│   ├── utils/                  # logger, AppError, helpers (escapeRegex), fileStorage
│   ├── tests/api.test.js       # integration tests (needs a MongoDB)
│   ├── uploads/                # stored pictures (git-ignored, .gitkeep only)
│   └── logs/                   # app.log, error.log (git-ignored, .gitkeep only)
└── frontend/
    ├── Dockerfile              # multi-stage: Vite build -> nginx
    ├── nginx.conf              # SPA fallback so deep links like /employees/123 work
    ├── .env.example
    ├── index.html
    ├── public/                 # favicon, placeholder-avatar.svg
    └── src/
        ├── main.jsx            # providers: MUI theme, TanStack Query, Router, Toasts, Auth
        ├── App.jsx             # route table
        ├── api/                # client.js (Axios instance + interceptors), auth.js, employees.js
        ├── context/            # AuthContext.jsx (session), ToastContext.jsx
        ├── hooks/              # useEmployees.js (TanStack Query), useDebounce, useCountdown
        ├── components/         # NavBar, Layout, ProtectedRoute, PublicOnlyRoute, EmployeeForm, ...
        ├── pages/              # Login, Signup, EmployeeList, AddEmployee, EmployeeDetails, EditEmployee, NotFound
        └── utils/              # validation.js, errors.js, format.js, session.js
```

## 4. Installation and running

### Prerequisites

- **Docker Desktop** (or Docker Engine + Compose v2) for the Docker option
- **Node.js 20+** and a MongoDB instance for the non-Docker option
- **Postman** for API tests

### 4.1 Clone the repository

```bash
git clone https://github.com/rabinkbinu/101516420_comp3123_assignment2_reactjs.git
cd 101516420_comp3123_assignment2_reactjs
```

### 4.2 Configure environment variables

```bash
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` and set **your own** values for `MONGO_ROOT_PASSWORD`, `ME_BASICAUTH_PASSWORD` and `JWT_SECRET`. Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4.3 Run with Docker Compose (recommended)

```bash
docker compose up --build
```

| Service | URL | Notes |
|---|---|---|
| React app | http://localhost:3000 | Start here |
| Backend API | http://localhost:5000/api/v1 | Base URL for Postman |
| Health check | http://localhost:5000/health | Used by the Docker health check |
| mongo-express | http://localhost:8081 | Login with `ME_BASICAUTH_USERNAME` / `ME_BASICAUTH_PASSWORD` |

Useful commands:

```bash
docker compose ps                       # backend should show "(healthy)"
docker compose logs -f backend          # live logs
docker compose down                     # stop (data and pictures are kept in volumes)
docker compose down -v                  # stop AND delete the database + pictures volumes
```

> If you change `MONGO_ROOT_USERNAME` / `MONGO_ROOT_PASSWORD` after the first run, run `docker compose down -v` once, because MongoDB only creates the root user when its data volume is empty.

### 4.4 Run locally without Docker

Requires a MongoDB running on `localhost:27017` (or set `MONGODB_URI` to a MongoDB Atlas URL).

```bash
# Terminal 1 - backend
cd backend
cp .env.example .env        # then edit JWT_SECRET (and MONGODB_URI if needed)
npm install
npm run dev                 # http://localhost:5000

# Terminal 2 - frontend
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:3000
```

### 4.5 Open the application

Go to **http://localhost:3000**, create an account on **Sign up**, log in and add employees.

### 4.6 Run the API tests

- **Postman:** import `postman/COMP3123_Assignment2.postman_collection.json` and run the folders in order (details in [Testing](#12-testing)).
- **Automated backend tests** (optional, needs a reachable MongoDB, uses a separate `_test` database that is dropped afterwards):
  ```bash
  cd backend
  MONGODB_URI_TEST=mongodb://localhost:27017/comp3123_assignment2_test npm test
  ```

### 4.7 Running on a cloud VM (optional)

The same Compose file works on a Linux VM (Azure, AWS, GCP). Set the public address in `.env` before building, because the browser must be able to reach the API:

```env
CORS_ORIGIN=http://<vm-public-ip>:3000
VITE_API_BASE_URL=http://<vm-public-ip>:5000/api/v1
```

Open inbound ports 3000 and 5000 in the VM's network security group. mongo-express stays bound to the VM's localhost; reach it with an SSH tunnel: `ssh -L 8081:localhost:8081 user@<vm-public-ip>`.

## 5. Configuration (environment variables)

No secret is hard-coded in the source, the Dockerfiles or `docker-compose.yml`. Real values live in `.env` files that are git-ignored; only `.env.example` templates are committed.

### Root `.env` (used by Docker Compose)

| Variable | Example | Purpose |
|---|---|---|
| `MONGO_ROOT_USERNAME` | `comp3123admin` | MongoDB root user (letters/numbers only) |
| `MONGO_ROOT_PASSWORD` | _(secret)_ | MongoDB root password (letters/numbers only) |
| `ME_BASICAUTH_USERNAME` | `marker` | mongo-express login |
| `ME_BASICAUTH_PASSWORD` | _(secret)_ | mongo-express password |
| `JWT_SECRET` | _(secret, ≥ 32 chars)_ | Signs and verifies JWTs |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime (`2m` is handy to demo expiry) |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin(s), comma-separated, no `*` |
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | API URL baked into the React build |
| `AUTH_RATE_LIMIT_MAX` | `10` | Max login/signup requests per IP per window |
| `AUTH_RATE_LIMIT_WINDOW_MINUTES` | `15` | Window for the auth limiter |
| `API_RATE_LIMIT_MAX` | `300` | Max requests per IP per window for all `/api` routes |
| `TRUST_PROXY` | `false` | Set to `1` behind one reverse proxy/load balancer |

Compose builds `MONGODB_URI` for the backend as `mongodb://<user>:<password>@mongo:27017/comp3123_assignment2?authSource=admin`.

### `backend/.env` (only when running without Docker)

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Environment name |
| `PORT` | `5000` | API port |
| `MONGODB_URI` | — (required) | MongoDB connection string |
| `JWT_SECRET` | — (required, ≥ 32 chars) | JWT signing secret |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed origin(s) |
| `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MINUTES` | `10` / `15` | Auth limiter |
| `API_RATE_LIMIT_MAX` / `API_RATE_LIMIT_WINDOW_MINUTES` | `300` / `15` | General API limiter |
| `TRUST_PROXY` | `false` | Express `trust proxy` setting |
| `UPLOAD_DIR` | `uploads` | Folder for profile pictures |
| `MAX_UPLOAD_SIZE_MB` | `2` | Max picture size |
| `LOG_DIR` / `LOG_LEVEL` | `logs` / `info` | Log folder and level |
| `BCRYPT_SALT_ROUNDS` | `12` | bcrypt cost factor |

The backend refuses to start if `MONGODB_URI` or `JWT_SECRET` is missing, if `JWT_SECRET` is shorter than 32 characters, or if `CORS_ORIGIN` contains `*`.

### `frontend/.env` (only when running without Docker)

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | API base URL used by the shared Axios instance |

Everything in the frontend environment is visible in the browser bundle, so it contains **no secrets**.

## 6. API documentation

Base paths: `/api/v1/user` and `/api/v1/emp`. All `/api/v1/emp/*` routes require `Authorization: Bearer <jwt>`.

| # | Method | Endpoint | Success | Purpose |
|---|---|---|---|---|
| 1 | POST | `/api/v1/user/signup` | **201** | Register a new user |
| 2 | POST | `/api/v1/user/login` | **200** | Log in with username **or** email + password; returns a JWT |
| 3 | GET | `/api/v1/emp/employees` | **200** | List the authenticated user's employees |
| 4 | POST | `/api/v1/emp/employees` | **201** | Create an employee (JSON or multipart with `profile_picture`) |
| 5 | GET | `/api/v1/emp/employees/{eid}` | **200** | Get one of the user's employees |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | **200** | Update an employee (JSON or multipart with `profile_picture`) |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | **204** | Delete an employee (and its picture file) |
| 8 | GET | `/api/v1/emp/employees/search` | **200** | **NEW** Search by `department` and/or `position` |
| – | GET | `/health` | 200 / 503 | Health check |
| – | GET | `/uploads/<file>` | 200 | Serves stored profile pictures |

### Response format

Success responses return the resource (lists and search return a plain JSON **array**). Every error has the same shape:

```json
{
  "status": false,
  "message": "Validation failed. Please check the highlighted fields.",
  "code": "VALIDATION_ERROR",
  "errors": [ { "field": "email", "message": "Please enter a valid email address." } ]
}
```

| Status | When |
|---|---|
| 200 | Successful read, update, login |
| 201 | User or employee created |
| 204 | Employee deleted (empty body) |
| 400 | Validation error, malformed JSON, invalid id, invalid file type, file too large |
| 401 | Missing, invalid or expired token; wrong login credentials |
| 403 | The employee exists but belongs to another user |
| 404 | Employee or route not found |
| 409 | Username/email already registered; duplicate employee email for the same user |
| 429 | Rate limit exceeded (includes `retry_after_seconds`) |
| 500 | Unexpected server error (generic message only, details go to the log) |

### Users

**POST /api/v1/user/signup**

```json
{ "username": "user_a", "email": "usera@example.com", "password": "Passw0rd!A" }
```

Rules: username 3–30 letters/numbers/underscores (stored lowercase); valid email; password 8–64 characters with uppercase, lowercase, number and special character.
Response **201**: `{ "status": true, "message": "User created successfully.", "user_id": "...", "user": { "id", "username", "email", "created_at" } }` (no password, no hash).

**POST /api/v1/user/login**

```json
{ "username": "user_a", "password": "Passw0rd!A" }
```
or
```json
{ "email": "usera@example.com", "password": "Passw0rd!A" }
```

Response **200**:

```json
{
  "status": true,
  "message": "Login successful.",
  "token": "<jwt>",
  "token_type": "Bearer",
  "expires_at": "2026-12-06T18:00:00.000Z",
  "user": { "id": "...", "username": "user_a", "email": "usera@example.com", "created_at": "..." }
}
```

### Employees

Employee fields: `first_name`, `last_name`, `email`, `position`, `department`, `salary` (positive number), `date_of_joining` (`YYYY-MM-DD`), `profile_picture` (path or `null`), plus `employee_id`, `_id`, `created_at`, `updated_at`. The owner (`user`) is stored in MongoDB but never accepted from or returned to the client.

**POST /api/v1/emp/employees** accepts `application/json` **or** `multipart/form-data`:

```bash
curl -X POST http://localhost:5000/api/v1/emp/employees \
  -H "Authorization: Bearer $TOKEN" \
  -F first_name=Jane -F last_name=Doe -F email=jane.doe@example.com \
  -F position="Senior Developer" -F department=Engineering \
  -F salary=95000 -F date_of_joining=2023-08-01 \
  -F profile_picture=@jane.png
```

Response **201**:

```json
{
  "status": true,
  "message": "Employee created successfully.",
  "employee_id": "6753a1...",
  "employee": {
    "_id": "6753a1...", "employee_id": "6753a1...",
    "first_name": "Jane", "last_name": "Doe", "email": "jane.doe@example.com",
    "position": "Senior Developer", "department": "Engineering",
    "salary": 95000, "date_of_joining": "2023-08-01T00:00:00.000Z",
    "profile_picture": "/uploads/0b6f2c1e-3d1a-4a39-9a51-8c6f7f0e2d11.png",
    "created_at": "...", "updated_at": "..."
  }
}
```

**PUT /api/v1/emp/employees/{eid}**: send any subset of the fields (JSON or multipart). Include a new `profile_picture` file to replace the picture (the old file is deleted), or `remove_picture=true` to remove it. Response **200**: `{ "status": true, "message": "Employee updated successfully.", "employee": { ... } }`.

**DELETE /api/v1/emp/employees?eid={eid}**: response **204** with an empty body. The stored picture file is deleted too.

### Search API (new)

```
GET /api/v1/emp/employees/search?department=Engineering&position=Developer
```

- Accepts `department`, `position`, or both (at least one is required; each is a single string of at most 100 characters; unknown parameters are rejected with **400**).
- Matching is **case-insensitive and partial** (`engin` matches `Engineering`).
- User text is passed through `escapeRegex()` before it is used in a MongoDB `$regex`, so characters like `.*` are matched literally (no regex injection or ReDoS).
- The query always includes `user: <id from JWT>`, so results **never include other users' employees**.
- Returns `200` with `[]` when nothing matches.
- The route is registered **before** `/employees/:eid`, so `search` is never treated as an employee id.

### Profile picture upload

| Rule | Implementation |
|---|---|
| Field name | `profile_picture` (multipart/form-data), on POST and PUT |
| Allowed types | JPEG, PNG, WebP. Checked twice: the declared MIME type (Multer `fileFilter`) **and** the file's real content (magic bytes), so a renamed script or executable is rejected with **400** `INVALID_FILE_TYPE` |
| Max size | 2 MB (`MAX_UPLOAD_SIZE_MB`); larger files are rejected with **400** `FILE_TOO_LARGE` |
| File names | Random UUID + extension of the **detected** type (e.g. `0b6f…11.png`). The original name is never used, which prevents path traversal and overwriting |
| Storage | Files are saved on disk in `backend/uploads` (a Docker volume) and served with `express.static` at `/uploads`. Only the path is stored in MongoDB, never the image bytes |
| Ownership | Files are held in memory until validation **and** the ownership check pass; nothing is written for another user's employee (**403**) |
| Cleanup | The old file is deleted when a picture is replaced or removed, and when the employee is deleted |
| Serving | `X-Content-Type-Options: nosniff`, no directory listing, dotfiles denied, `Cross-Origin-Resource-Policy: cross-origin` so the React app on port 3000 can display the images |

## 7. Authentication and authorization

**Signup:** input is validated, then the password is hashed with **bcrypt** (cost 12) in a Mongoose `pre('save')` hook. The hash is never returned (`select: false` + `toJSON` transform).

**Login:** the user is found by username or email and `bcrypt.compare` checks the password. Wrong credentials always return the same 401 message, and a dummy hash comparison runs when the user doesn't exist so response times don't reveal which usernames exist. On success the server signs a JWT (`HS256`, payload `{ sub: userId, username }`, expiry `JWT_EXPIRES_IN`).

**Using the token:** the frontend saves the token in `localStorage` and an Axios **request interceptor** adds `Authorization: Bearer <jwt>` to every request. On the server, `middleware/auth.js` verifies the signature and expiry (only `HS256` is accepted), checks that the user still exists, and sets `req.user.id` **from the token**.

**Ownership (server-side, never trusting the client):**
- List and search queries always filter by `{ user: req.user.id }`.
- Get, update and delete first load the employee by id: if it doesn't exist the API returns **404**; if `employee.user !== req.user.id` it returns **403** and logs an authorization failure. Update and delete writes are also scoped with `{ _id, user }` (defence in depth).
- A `user` field sent in the request body is ignored; controllers only copy whitelisted fields.
- Changing the id in the URL (`/employees/<someone else's id>`) or the `eid` query string therefore cannot reach another user's data.

> Design choice: returning **403** for another user's employee makes authorization failures visible for the two-user demo and in the logs. The trade-off is that it confirms the id exists; returning 404 instead would hide that.

## 8. Security

| Area | What is done |
|---|---|
| Password hashing | bcrypt, cost 12; plain passwords are never stored or logged |
| JWT | HS256, secret from `JWT_SECRET` (≥ 32 chars enforced), expiry, signature verified on every protected request |
| Helmet | Security headers on all responses (`X-Content-Type-Options`, `X-Frame-Options`, HSTS, strict CSP for this JSON API, `Cross-Origin-Resource-Policy: same-origin` for API responses). `/uploads` overrides only the cross-origin resource policy to `cross-origin` so the browser can display images on the React origin |
| Rate limiting | `POST /user/login` and `/user/signup`: 10 requests per 15 min per IP. All `/api` routes: 300 per 15 min. Over the limit: **429** JSON with `retry_after_seconds` and standard `RateLimit` headers |
| Input validation | express-validator on every body, param and query (types, lengths, formats, positive salary, valid dates, valid ObjectIds); invalid input returns **400** with per-field errors. Body size is limited to 100 KB |
| CORS | `cors` package with an allow-list from `CORS_ORIGIN` (no wildcard, startup fails if `*` is used); methods `GET, POST, PUT, DELETE, OPTIONS`; headers `Content-Type, Authorization` |
| File uploads | Type, real-content and size checks; random names; memory-first so nothing is written for rejected or unauthorized requests; no raw image bytes in MongoDB |
| Errors | Centralized JSON error handler; no stack traces, secrets or internal messages are sent to clients |
| Secrets | Only in git-ignored `.env` files; `.env.example` templates are committed |
| Database exposure | MongoDB has no published port and uses a root username/password; mongo-express is bound to `127.0.0.1` and protected by basic auth |
| Containers | Backend runs as the unprivileged `node` user |

**Why CORS is needed:** the React app (`http://localhost:3000`) and the API (`http://localhost:5000`) are different origins. Browsers block JavaScript from reading cross-origin responses unless the server explicitly allows that origin. The backend allows only `CORS_ORIGIN`, so a page on another site cannot call the API from a user's browser. CORS is a browser rule, so Postman and curl (no `Origin` header) are unaffected; they still need a valid JWT.

**JWT in localStorage, the trade-off:** `localStorage` keeps the session across refreshes and is simple to use with an `Authorization` header (no CSRF risk because the browser never sends it automatically). The downside is that any JavaScript running on the page, for example through an XSS bug, could read the token. This app reduces that risk: React escapes output by default, no `dangerouslySetInnerHTML` is used, tokens are short-lived (`JWT_EXPIRES_IN`), never logged, and cleared on logout or on any 401. The stronger alternative is an **httpOnly, Secure, SameSite** cookie set by the backend. JavaScript can't read it (good against XSS), but it then needs CSRF protection and `credentials: true` CORS.

## 9. Frontend

### Routes (`react-router-dom`)

| Route | Screen | Access |
|---|---|---|
| `/login` | Login (username **or** email + password) | Public (logged-in users go to `/employees`) |
| `/signup` | Signup | Public (logged-in users go to `/employees`) |
| `/employees` | Employee list table + search | Protected |
| `/employees/add` | Add employee (with picture upload + preview) | Protected |
| `/employees/:id` | Employee details (with picture) | Protected |
| `/employees/:id/edit` | Update employee (pre-filled, replace/remove picture) | Protected |
| `*` | Not Found page | Public |

`ProtectedRoute` redirects unauthenticated users to `/login` (with "Please log in to continue."). `PublicOnlyRoute` sends logged-in users away from `/login` and `/signup`.

### Main components

- **`api/client.js`**: the single Axios instance (`baseURL` from `VITE_API_BASE_URL`), with a request interceptor that adds the Bearer token and a response interceptor that reports 401s to the auth context.
- **`context/AuthContext.jsx`**: session state (Context API + `localStorage`), `login()`, `logout()`. It ends the session on any 401, logs out automatically when the token's `exp` time passes, and logs out other tabs when one tab logs out.
- **`hooks/useEmployees.js`**: **TanStack Query** hooks for list/search/detail queries and create/update/delete mutations, with cache invalidation after changes.
- **`components/EmployeeForm.jsx`**: controlled add/update form with client validation, image type/size checks, preview (`URL.createObjectURL`) and `FormData` submission.
- **`pages/EmployeeListPage.jsx`**: table with thumbnail, name, position, department, date joined, salary and View / Update / Delete actions; search inputs debounced by 400 ms calling the **backend** search API; "Clear search" button; loading, empty ("No employees yet"), no-results and error states; delete confirmation dialog.
- **`components/EmployeeAvatar.jsx`**: shows the stored picture or `/placeholder-avatar.svg` when there is none (or it fails to load).
- **`context/ToastContext.jsx`**: success/error toasts.

### Session management

- After login: `localStorage.setItem('token', ...)` (plus a small `user` object), so the session **survives a refresh**. An expired token found on start-up is discarded.
- Every protected request: `Authorization: Bearer <jwt>` via the request interceptor.
- **401** (missing/invalid/expired token): the session is cleared, cached data is removed and the user is sent to `/login` with "Your session has expired. Please log in again."
- **Logout:** clears the token, user and the TanStack Query cache, then `navigate('/login', { replace: true })`. Pressing the browser **Back** button lands on a protected route, which redirects to `/login` again because there is no session.
- The token is never printed to the console.

### Error handling in the UI

`utils/errors.js` turns every failed request into a friendly message. Raw error objects and stack traces are never displayed.

| Case | What the user sees |
|---|---|
| Invalid credentials (401 on login) | "Invalid username/email or password." |
| User already exists (409) | Message + the username/email field is highlighted |
| Validation errors (400) | Message + per-field errors next to inputs |
| Expired/invalid session (401) | Redirect to login with a session-expired notice |
| Another user's employee (403) / not found (404) | "You do not have access to this employee" / "Employee not found" with a Back button |
| Too many requests (429) | "Too many login attempts. Please wait N minutes…" and the button is disabled with a countdown |
| Network failure / server down | "Cannot reach the server. Check your internet connection…" with Retry |
| Wrong file type / file too large | Rejected on the client before upload, and backend rejections are shown under the picture |

### UX

Material UI with a custom theme; responsive layout (on phones the table collapses columns and moves position/department under the name); the navigation bar changes when logged in (Employees, Add Employee, username, Logout) vs logged out (Login, Sign up); labelled inputs, inline error messages, a "Skip to main content" link and full keyboard navigation; toasts for success and failure; submit buttons are disabled while requests are in progress; dates (e.g. *August 1, 2023*) and salaries (e.g. *$95,000*) are formatted for Canada.

## 10. Logging and health check

**Where:** `backend/logs/app.log` (all levels) and `backend/logs/error.log` (errors only), JSON lines, rotated at 5 MB. In Docker the folder is mounted to `./backend/logs` on the host, and the same lines also appear in `docker compose logs backend`.

**What is logged:** server start-up (port, environment, allowed origins), MongoDB connection, every request (timestamp, method, path, status, duration, IP, user id), signups, successful and failed logins, token rejections, validation failures (field names only), authorization failures (cross-user access), upload rejections, rate-limit hits, created/updated/deleted employees, searches and unexpected errors (stack traces go to the logs only, never to API responses).

**What is never logged:** passwords, JWTs, the JWT secret, `Authorization` headers, request bodies or the MongoDB connection string. A redaction step also masks any field whose name looks like `password`, `token`, `secret`, `authorization` or `cookie`.

Example log line:

```json
{"level":"warn","message":"Authorization failure: cross-user employee access blocked","userId":"6753a0f1c2...","employeeId":"6753a1b7d9...","method":"GET","timestamp":"2026-12-06T16:40:12.345Z"}
```

**Health check:** `GET http://localhost:5000/health`

```json
{
  "status": "ok",
  "service": "comp3123-assignment2-backend",
  "database": "connected",
  "uptime_seconds": 42,
  "timestamp": "2026-12-06T16:40:00.000Z"
}
```

It returns **200** when MongoDB is connected and **503** (`"status": "degraded"`) when it isn't. Docker uses it as the backend `healthcheck`, and the frontend container only starts after the backend is healthy.

## 11. Docker Compose

| Service | Image / build | Ports | Notes |
|---|---|---|---|
| `mongo` | `mongo:7.0` | none published | Named volume `mongo-data`; root user from `.env`; `mongosh ping` health check |
| `mongo-express` | `mongo-express:latest` | `127.0.0.1:8081` | DB viewer with basic auth; starts after mongo is healthy |
| `backend` | `./backend/Dockerfile` (node:20-alpine, non-root) | `5000` | Reads `MONGODB_URI`, `JWT_SECRET`, `PORT`, `CORS_ORIGIN` from the environment; connects to `mongo:27017`; volume `uploads-data` for pictures; `./backend/logs` bind mount; `/health` health check |
| `frontend` | `./frontend/Dockerfile` (multi-stage Vite build → nginx) | `3000 → 80` | `VITE_API_BASE_URL` passed as a build arg; starts after the backend is healthy |

- **One command:** `docker compose up --build`.
- **Secrets:** `docker-compose.yml` only contains `${VARIABLE}` references; values come from the git-ignored root `.env`. Compose stops with a clear error if a required secret is missing.
- **Persistence:** database data (`mongo-data`) and uploaded pictures (`uploads-data`) are named volumes, so they survive `docker compose down` and rebuilds.
- **MongoDB is not exposed to the host.** Only the backend and mongo-express can reach it on the internal Compose network. Use mongo-express for the required database screenshots.

## 12. Testing

### Postman

Import `postman/COMP3123_Assignment2.postman_collection.json`. Collection variables (`baseUrl`, `apiUrl`, `tokenA`, `tokenB`, `empA`, `empAPic`, `picPath`, `empB`) are filled in automatically by test scripts. Run the folders in order:

1. **Health**
2. **Auth**: signup A and B (201), duplicate (409), invalid (400), login A by username and B by email (200, tokens saved), wrong password (401)
3. **Employees (User A)**: create JSON (201), create **with picture** (201), validation (400), duplicate (409), list, get, view picture, update JSON, **replace picture**, **wrong file type (400)**, **file > 2 MB (400)**, invalid id (400), not found (404), no token / invalid token (401), malformed JSON (400)
4. **Search (NEW)**: department, position, both, case-insensitive partial, no match `[]`, regex characters, missing/unknown params (400)
5. **Two-user security**: B sees only B's data, B's search has none of A's employees, B cannot get/update/replace picture/delete A's employee (403), A cannot get B's (403)
6. **Delete**: missing `eid` (400), delete (204), then 404 for the employee and its picture
7. **Rate limiting**: run with the Collection Runner (12 iterations) to see 401 → **429**

Requests that upload a file need a file selected in the Body tab (Postman cannot embed files in a collection).

### Two-user scenario through the UI

1. Sign up **User A** and **User B** (see credentials below).
2. Log in as A, add two employees (one with a picture). Note the URL of one, e.g. `/employees/<A-id>`.
3. Log out, log in as B, add an employee in the same department.
4. As B: the list shows only B's employee; searching the shared department shows only B's employee; opening `/employees/<A-id>` shows "You do not have access to this employee"; `/employees/<A-id>/edit` shows the same.
5. Repeat the other way round (A opens B's URL).
6. Also show: visiting `/employees` while logged out redirects to login; set `JWT_EXPIRES_IN=2m` (or edit the token in DevTools → Application → Local Storage) to show expired/invalid token handling; enter a wrong password more than 10 times to show the 429 message; upload a good image, a `.pdf` and an image over 2 MB.

### Backend integration tests

`backend/tests/api.test.js` covers health, signup/login, hashing, token errors, CRUD, picture upload/replacement/deletion, type/size/spoofed-content rejection, search (scoping, case, partial, regex safety, validation), the two-user rules, CORS and rate limiting. See [4.6](#46-run-the-api-tests).

### Screenshots

All evidence is in [`docs/screenshots/`](docs/screenshots/).

| # | Screenshot | What it shows |
|---|---|---|
| 01 | [01_docker_compose_ps.png](docs/screenshots/01_docker_compose_ps.png) | All four containers up; backend, frontend and mongo healthy; MongoDB has no host port |
| 02 | [02_health.png](docs/screenshots/02_health.png) | `GET /health` → `status: ok`, `database: connected` |
| 03 | [03_protected_redirect.png](docs/screenshots/03_protected_redirect.png) | Visiting `/employees` while logged out redirects to `/login` |
| 04 | [04_signup_validation.png](docs/screenshots/04_signup_validation.png) | Client-side signup validation errors |
| 05 | [05_signup_success.png](docs/screenshots/05_signup_success.png) | Successful signup redirects to login with the username pre-filled |
| 06 | [06_signup_duplicate.png](docs/screenshots/06_signup_duplicate.png) | User already exists (409) |
| 07 | [07_login_invalid.png](docs/screenshots/07_login_invalid.png) | Invalid credentials (401) |
| 08 | [08_empty_list.png](docs/screenshots/08_empty_list.png) | Successful login: empty state, welcome toast, logged-in navigation bar |
| 09 | [09_upload_wrong_type.png](docs/screenshots/09_upload_wrong_type.png) | Wrong file type (PDF) rejected |
| 10 | [10_upload_too_large.png](docs/screenshots/10_upload_too_large.png) | Image larger than 2 MB rejected |
| 11 | [11_picture_preview.png](docs/screenshots/11_picture_preview.png) | Preview of the selected picture before upload |
| 12 | [12_employee_list.png](docs/screenshots/12_employee_list.png) | Employee table with picture thumbnail and placeholder |
| 13 | [13_employee_details.png](docs/screenshots/13_employee_details.png) | Employee details screen with stored picture |
| 14 | [14_search_department.png](docs/screenshots/14_search_department.png) | Backend search by department (partial, case-insensitive) |
| 15 | [15_search_position.png](docs/screenshots/15_search_position.png) | Backend search by position |
| 16 | [16_search_no_results.png](docs/screenshots/16_search_no_results.png) | Search with no matches |
| 17 | [17_update_form.png](docs/screenshots/17_update_form.png) | Update form pre-filled, with replace/remove picture options |
| 18 | [18_delete_confirm.png](docs/screenshots/18_delete_confirm.png) | Delete confirmation dialog |
| 19 | [19_after_delete.png](docs/screenshots/19_after_delete.png) | Employee deleted with success toast |
| 20 | [20_logout_back_button.png](docs/screenshots/20_logout_back_button.png) | After logout, the Back button cannot reopen a protected page |
| 21 | [21_userB_list.png](docs/screenshots/21_userB_list.png) | User B sees only User B's employees |
| 22 | [22_userB_search.png](docs/screenshots/22_userB_search.png) | User B's search does not return User A's employees |
| 23 | [23_userB_opens_A_employee.png](docs/screenshots/23_userB_opens_A_employee.png) | User B opening User A's employee URL is blocked (403) |
| 24 | [24_userA_opens_B_employee.png](docs/screenshots/24_userA_opens_B_employee.png) | User A opening User B's employee URL is blocked (403) |
| 25 | [25_invalid_token.png](docs/screenshots/25_invalid_token.png) | Tampered token → 401 → session cleared and redirected to login |
| 26 | [26_rate_limit_429.png](docs/screenshots/26_rate_limit_429.png) | 429 Too Many Requests shown in the UI with a countdown |
| 27 | [27_logs.png](docs/screenshots/27_logs.png) | `backend/logs/app.log`: 401, 403 and 429 events, no passwords or tokens |
| 28 | [28_mongo_users.png](docs/screenshots/28_mongo_users.png) | mongo-express: `users` collection with bcrypt-hashed passwords |
| 29 | [29_mongo_employees.png](docs/screenshots/29_mongo_employees.png) | mongo-express: `employees` with `user` ownership field and `profile_picture` path |
| 30 | [30_postman_runner.png](docs/screenshots/30_postman_runner.png) | Postman collection run: 61/61 tests passed |
| 31 | [31_postman_429.png](docs/screenshots/31_postman_429.png) | Postman rate-limit run: 401 until the limit, then 429 |

## 13. Sample test credentials

Non-sensitive accounts for marking. Create them through the Sign up page (or the Postman "Auth" folder):

| User | Username | Email | Password |
|---|---|---|---|
| User A | `user_a` | `usera@example.com` | `Passw0rd!A` |
| User B | `user_b` | `userb@example.com` | `Passw0rd!B` |

## 14. Known limitations

- Pictures are stored on the backend's disk (a Docker volume). On a cloud host with an ephemeral disk they would be lost on redeploy; cloud storage (e.g. Cloudinary or S3) would be the next step.
- JWTs are stored in `localStorage` (see the trade-off in [Security](#8-security)). There is no refresh token, so users log in again when the token expires.
- Rate limits are kept in memory, so they reset when the backend restarts and are per container (a shared store such as Redis would be needed for several instances).
- There is no pagination; the list returns all of a user's employees.
- No password reset or account deletion.
- The automated tests in `backend/tests/` need a MongoDB reachable from the host. Because the Compose MongoDB is intentionally not exposed, testing for this submission was done through the React UI and the Postman collection (61/61 passing).
