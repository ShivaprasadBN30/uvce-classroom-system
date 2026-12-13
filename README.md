# UVCE Smart Classroom Availability System

A MERN application for viewing current classroom availability at University Visvesvaraya College of Engineering (UVCE). It records when a teacher or class representative (CR) occupies a room and when that occupancy ends. The system reports live availability; it does not reserve rooms for future use.

## Problem and objectives

Students and staff need a simple way to find a classroom that is free now. Manual checks can waste time and make it difficult to know who is using a room. This project provides a public read-only availability view and authenticated tools for staff to maintain current occupancy, with history retained after release.

## Features by role

- **Students and visitors:** Browse active classrooms, see whether each is free or occupied, and view the current subject, branch, occupant, and times. No student account is required, and public access is read-only.
- **Teachers:** Sign in, occupy an available classroom with a subject, branch, and expected end time, and release their own active occupancy.
- **Class representatives (CRs):** Use the same occupancy workflow as teachers. A CR can have only one active classroom occupancy at a time.
- **Admins:** Manage classrooms and teacher/CR accounts. Admins can release any occupied classroom; the release records which authenticated user performed it.

Occupancy records are kept as history after release. A release marks the record inactive and stores its end time and the releasing user's ID. A unique partial index prevents two active occupancies for one classroom and limits each CR to one active occupancy.

## Technology stack

- **Client:** React, Vite, React Router, Axios, and Lucide icons
- **Server:** Node.js, Express, Mongoose, and MongoDB
- **Security:** bcrypt password hashing, JWT authentication, role checks, Helmet, and CORS configuration

## Architecture and folder structure

```text
client/
  public/                 Static browser assets
  src/
    App.jsx                Pages and classroom/admin UI
    AuthContext.jsx        Login state and session restore
    api.js                 API client and error handling
    assets/                Client assets
    App.css, index.css     Application styles
  index.html
  vite.config.js
  package.json
  package-lock.json

server/
  scripts/seedAdmin.js     Secure first-admin setup
  src/
    config/                Environment and MongoDB connection
    middleware/            Authentication, role checks, errors
    models/                User, Classroom, and Occupancy schemas
    routes/                Health, auth, classroom, occupancy, and admin APIs
    app.js                 Express app and route mounting
    server.js              Database/index initialization and HTTP startup
    .env.example           Environment template
  package.json
  package-lock.json
```

`node_modules/` and the generated `client/dist/` folder are local/generated directories and should not be committed.

## Windows installation and setup

### Prerequisites

- Git
- Node.js with npm
- A running MongoDB instance, either local or hosted

Clone the repository and install each app's dependencies from PowerShell:

```powershell
git clone <repository-url>
Set-Location .\uvce-classroom-system
npm.cmd --prefix server install
npm.cmd --prefix client install
```

Replace `<repository-url>` with the GitHub URL after the project is published. No deployment or demo URL is configured by this repository.

### Environment configuration

Copy the server template to the runtime environment file:

```powershell
Copy-Item .\server\src\.env.example .\server\.env
```

Edit `server/.env` locally and set the MongoDB URI, a long random `JWT_SECRET`, and the first admin's `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. The seed script requires all three admin values and a password of at least eight characters. Keep `server/.env` private; it is ignored by Git. The checked-in template contains placeholders only.

Set `CLIENT_URL` to the address used by the Vite client if it differs from the local development address. `PORT` controls the Express server port. Do not put credentials in source files, screenshots, or commits.

### MongoDB

For local development, start the MongoDB service before starting the server. The server configuration defaults to a local MongoDB database named `uvce_smart_classroom`; the environment template also contains a local connection example. To use a hosted database, set `MONGODB_URI` privately in `server/.env` and ensure the database is reachable from the development machine. Do not commit a URI containing credentials.

### Create the first admin

After configuring the database and admin environment variables in `server/.env`, run:

```powershell
npm.cmd --prefix server run seed:admin
```

The script creates an admin only when no admin exists. It passes the password through the User model's hashing hook and closes the database connection when it finishes.

### Start the backend and frontend

Run the backend in one PowerShell window:

```powershell
npm.cmd --prefix server run dev
```

Run the frontend in a second window:

```powershell
npm.cmd --prefix client run dev
```

Open the local URL printed by Vite. The client uses the API at `http://localhost:5000/api/v1` by default. The frontend production build is available with `npm.cmd --prefix client run build`.

## API overview

All API paths use the `/api/v1` prefix.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health response |
| GET | `/classrooms` | Public | Active rooms with current occupancy details |
| GET | `/classrooms/:id/history` | Public | Occupancy history for a classroom |
| POST | `/auth/login` | Public | Sign in and receive a JWT |
| GET | `/auth/me` | Authenticated | Return the current account |
| POST | `/occupancies` | Teacher or CR | Mark an available classroom occupied |
| PATCH | `/occupancies/:id/release` | Teacher/CR owner or Admin | Release an active occupancy and retain its history |
| POST | `/admin/classrooms` | Admin | Add a classroom |
| PATCH | `/admin/classrooms/:id` | Admin | Update or deactivate a classroom |
| GET | `/admin/users` | Admin | List teacher and CR accounts |
| POST | `/admin/users` | Admin | Create a teacher or CR account |
| PATCH | `/admin/users/:id` | Admin | Update or deactivate a staff account |

## Authentication and authorization

Passwords are hashed by the User model with bcryptjs; the plaintext password is not stored. A successful login returns a JWT that expires after eight hours. Protected requests send the token as a Bearer token. Middleware verifies the token and reloads the active user before applying role checks.

The supported account roles are `admin`, `teacher`, and `cr`. Students use the public read-only routes and cannot occupy or release classrooms. The backend enforces permissions independently of the client UI.

## Occupancy and release workflow

1. A teacher or CR selects a currently free classroom and submits a subject, branch/class, and future expected end time.
2. The server creates an active occupancy tied to the authenticated user's ID and role. The room appears as occupied in the classroom list.
3. The original teacher or CR can release their occupancy. An admin can release any active occupancy after confirming in the UI.
4. The server updates the existing record with `active: false`, `endedAt`, and `endedBy`; it does not delete the record. The client refreshes availability after a successful release.

The expected end time is informational; an occupancy is not automatically released when that time passes. The system models current use, not advance bookings.

## Testing performed

Manual functional testing was performed by the project owner for login, admin classroom and staff operations, teacher/CR activities, and classroom occupancy and release.

The first-admin seed was run successfully by the project owner and reported `Admin seed completed.`

No automated unit or integration test suite is configured.

- **Frontend production build:** A previous run from the project owner's normal Windows CMD succeeded. A later Code0 sandbox attempt received `EPERM` while Vite tried to write a temporary config file, before application compilation began. This was a sandbox write restriction, not an application build failure. Please rerun `npm.cmd --prefix client run build` locally before recording the current final build result.
- **Backend syntax checks:** `node --check` across the JavaScript files in `server/src/` and `server/scripts/` passed for all 15 files.

## Known limitations

- No automated unit or end-to-end tests are currently configured.
- The public classroom list loads on page visit and can be refreshed manually; it does not automatically refresh every 10 seconds. The project does not use WebSockets or background polling.
- Expected end times do not trigger automatic release.
- This repository does not include a deployment configuration, live demo, or published API URL.
- Initial admin setup requires a database connection and private environment values.

## Application Screenshots

### Student Dashboard

![Student dashboard showing current classroom availability](docs/screenshots/student-dashboard.png)

_Students can browse which classrooms are available or occupied without signing in._

### Admin Dashboard

![Admin dashboard for managing classrooms and staff accounts](docs/screenshots/admin-dashboard.png)

_Admins manage classroom information and teacher and CR accounts._

### Teacher Dashboard

![Teacher dashboard for updating classroom occupancy](docs/screenshots/teacher-dashboard.png)

_Teachers can review classroom availability and manage their own active occupancy._

### Classroom Occupancy

![Classroom occupancy details](docs/screenshots/classroom-occupancy.png)

_Teachers and CRs provide the subject, branch, and expected end time when marking a classroom occupied._

## Code0 development experience

Code0 was used as a coding assistant inside the repository. It helped trace existing models, route guards, environment configuration, and client API calls before changes were proposed. I reviewed the diffs and preserved pre-existing working-tree changes rather than treating them as part of each feature.

1. **First-admin seed:** Code0 traced the User password hook and database connection, then helped shape an environment-driven seed that checks for an existing admin and closes MongoDB afterward. I independently checked that it uses the model hook and ran `node --check scripts/seedAdmin.js`; the check passed. The project owner reports running the seed against MongoDB successfully; it reported `Admin seed completed.`
2. **MongoDB connection diagnostics:** Code0 followed the shared connection function used by both the server and seed script and helped add safe diagnostic categories without logging the URI or raw error. I ran `node --check src/config/db.js`; it passed. I did not simulate live DNS, authentication, or network failures.
3. **Classroom cards and admin release:** Code0 traced the occupancy response and release authorization path, then helped update the cards and allow admins to release while keeping teacher/CR releases owner-scoped and preserving history. I ran `node --check server/src/routes/occupancy.routes.js`; it passed. The frontend build result is reported below and does not substitute for an end-to-end database test.
4. **Public-submission review:** Code0 checked environment-file tracking, ignore rules, asset references, and the package manifests. I independently confirmed the listed assets had no references in client source or HTML and that the local environment file is ignored. This review led to removing unused SVG assets, excluding Code0 metadata from Git, documenting setup, and preserving the local environment file outside the commit.
