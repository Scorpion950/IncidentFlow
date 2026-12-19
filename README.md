# IncidentFlow

IncidentFlow helps a support team answer three questions about a software problem. Who reported it? Who is working on it? How long do they have to fix it?

A payment can succeed while the receipt page keeps loading. A developer can file that report under **Payment Gateway** and flag **Database** as the suspected cause. An administrator can then see the available database specialists and their open workloads. The reporter follows progress on the same ticket while the assigned developer keeps investigation notes private.

![Admin dashboard showing active incidents, SLA compliance and trends](docs/screenshots/dashboard.png)

[Ticket queue](docs/screenshots/tickets.png) · [Incident details](docs/screenshots/incident.png) · [Team directory](docs/screenshots/team.png)

Screenshots show the running application with fictional accounts and sample incidents in an isolated database.

## How a report moves through the team

| Role | What they can do |
| --- | --- |
| User | Report a problem, edit their own open unassigned report, follow its status and post public replies. |
| Developer | Report incidents with technical context. Investigate and resolve assigned tickets. Keep personal reports separate from assigned work. |
| Administrator | Report incidents, choose a priority and assignee, review resolutions, close or reopen tickets, and manage team accounts. |

1. **Report.** A title, description and affected module describe the problem. Developers also choose a suspected issue category. The form suggests similar active tickets the reporter has permission to see.
2. **Assign.** An administrator can assign a developer during creation or later. Recommendations rank active developers by matching specialization, then by fewest active assignments. The administrator makes the final choice.
3. **Investigate.** An assigned developer or administrator starts work. Public replies are visible to people with ticket access. Only the current assignee and administrators can read or add internal notes.
4. **Resolve and review.** Resolution requires a root cause and resolution notes. An administrator can close the incident or reopen a resolved or closed incident with a reason. Reopening keeps the original deadline and previous resolution history.

The dashboard links to filtered ticket lists. It shows 7 or 30 UTC calendar days of trends, recent reports and tickets that need attention. Administrators also see workload by developer.

### Resolution targets

| Priority | Critical | High | Medium | Low |
| --- | --- | --- | --- | --- |
| Time from creation | 2 hours | 8 hours | 24 hours | 48 hours |

An active incident becomes **At Risk** after 75% of its time has elapsed and **Breached** at the deadline. Resolution exactly at the deadline counts as **Met**. Changing priority recalculates the deadline from creation. The dashboard measures total time from creation to resolution separately from time spent investigating.

## Run locally

Use Node.js 24 and npm. You need a MongoDB deployment that supports transactions, such as an Atlas cluster or an initialized local replica set. A standalone MongoDB process can pass the health check and still reject ticket writes.

### 1. Install dependencies

~~~sh
git clone https://github.com/Scorpion950/IncidentFlow.git
cd IncidentFlow
npm --prefix server ci
npm --prefix client ci
~~~

The root package runs the two services. Each service has its own lockfile.

### 2. Configure the API

On a fresh clone, copy the template with PowerShell. Keep any existing local configuration.

~~~powershell
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
~~~

On macOS or Linux, use `cp -n server/.env.example server/.env`. Generate a private signing secret locally with the following command.

~~~sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

Edit `server/.env` and fill both blank values.

~~~dotenv
PORT=5000
MONGODB_URI=
CLIENT_URL=http://localhost:5173
NODE_ENV=development
JWT_SECRET=
JWT_EXPIRES_IN=1d
~~~

- **Required:** `MONGODB_URI`, `CLIENT_URL`, and `JWT_SECRET` (at least 32 characters). Keep all secrets in the ignored `server/.env` file.
- **Optional:** `PORT` (defaults to `5000`), `NODE_ENV` (defaults to `development`), and `JWT_EXPIRES_IN` (defaults to `1d`; numeric values such as `3600` are seconds for both the JWT and the cookie).
- Set `MONGODB_URI` to a database you control. For Atlas, use the database user credentials, encode reserved characters in the password, include the database name in the URI and permit your current IP. For an existing local replica set called `rs0`, an example is `mongodb://127.0.0.1:27017/incidentflow?replicaSet=rs0`.
- The frontend defaults to `http://localhost:5000/api`. To change the API address, copy `client/.env.example` to `client/.env` and edit the optional `VITE_API_URL`. Use the same hostname for the client and API. Client variables are public.

### 3. Create the first administrator and start the app

Run the first command once per new database. It prompts for name, email and a masked password. It stops if an administrator already exists.

~~~sh
npm --prefix server run create-admin
npm run dev
~~~

Open [the application](http://localhost:5173) or [API health](http://localhost:5000/api/health). The API starts listening after it connects to MongoDB. A healthy response contains `"database":"connected"`.

- **Developer account** — Sign in as the administrator. Open **Team → Add developer**, enter the developer's name and email, choose a specialization, enter and confirm the password, then choose **Create developer**. The server sets the role automatically. The developer can sign in immediately.
- **User account** — Choose **Get started** while signed out. Public registration always creates a regular user.

For separate terminals, run `npm --prefix server start` and `npm --prefix client run dev`. This also works when the local OS cannot watch a directory. The server requires a restart after configuration changes.

## Architecture

The application uses JavaScript on both sides. React, React Router and Tailwind CSS render the interface. Vite runs the development server and bundles the client. Recharts draws the dashboard charts.

| Location | Responsibility |
| --- | --- |
| [Client pages](client/src/pages) and [components](client/src/components) | Role-specific screens, forms, navigation and charts |
| [API client](client/src/services/apiClient.js) and [session context](client/src/context/AuthContext.jsx) | Credentialed requests, session restoration and error handling |
| [Express routes](server/src/routes) and [middleware](server/src/middleware) | Authentication, authorization, origin checks and request handling |
| [Services](server/src/services) and [utilities](server/src/utils) | Access rules, incident transitions, recommendations, deadline calculations and dashboard aggregations |
| [Mongoose models](server/src/models) | MongoDB users, tickets, comments and activities |

The API hashes passwords with bcrypt and sets an HTTP-only cookie containing a signed JWT. Each protected request checks the current database account. Deactivation invalidates old sessions, including after reactivation.

The server saves a ticket or comment and its activity history in a single MongoDB transaction. Each ticket update includes the last seen `version`, including zero. A stale edit returns HTTP 409 so the client can fetch the latest version and preserve the draft.

### Main API routes

All paths below start with `/api`. The browser sends the session cookie automatically.

| Requests | Purpose |
| --- | --- |
| `GET /health` | API and database status |
| `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` | Account registration and sessions |
| `GET /auth/me`, `PATCH /auth/me` | Read the session or update the display name |
| `GET /dashboard?range=7` | Role-specific metrics and trends, also supports 30 days |
| `GET /tickets`, `POST /tickets`, `GET /tickets/similar` | Filter, report or find similar incidents |
| `GET /tickets/:id`, `PATCH /tickets/:id` | View or edit permitted fields |
| `GET /tickets/:id/recommendations` | Ranked assignment options for administrators |
| `PATCH /tickets/:id/assignment`, `/priority`, `/category`, `/status` | Assignment, triage and lifecycle changes under the same ticket path |
| `GET /tickets/:id/comments`, `POST /tickets/:id/comments`, `GET /tickets/:id/activities` | Discussion and chronological history |
| `GET /users`, `POST /users`, `GET /users/:id`, `PATCH /users/:id` | Administrator directory, developer creation and account management |

## Verification

Run these commands at the repository root after installing dependencies.

~~~sh
npm test
npm run lint
npm run build
~~~

[The API tests](server/test/incidentFlow.test.js) use Node's test runner, real HTTP requests and a temporary single-node MongoDB replica set. They use a separate database and temporary signing secret. The first run downloads a MongoDB binary if needed. On a machine with a compatible local installation, `MONGOMS_SYSTEM_BINARY` can point to the absolute path of the `mongod` executable.

The tests cover account permissions, session invalidation, assignment on creation, stale edits, transaction rollback, note visibility after reassignment, recommendation order, deadline boundaries and reopening. The rollback case deliberately fails the history write and checks that no ticket remains. Lint and build check the React client.

## Troubleshooting and limitations

- **Sign-in cannot reach the API.** Check the API terminal and health URL. Check the database connection and the configured browser origin. Vite expects port 5173 to be available.
- **A developer cannot be deactivated.** Reassign their active incidents first. This prevents work from being left with an inactive account.
- **Similar incident suggestions** use keyword overlap and a same-module bonus. The search examines up to 50 authorized active candidates and returns at most five matches. Different wording can hide a related report.
- **Trend history** counts currently resolved or closed tickets by their latest resolution time. Reopening removes an incident from the resolved trend until the next resolution. Its activity history remains available.
- **Timing** uses continuous hours, including weekends. The UI refreshes on navigation, focus and manual refresh. It does not push real-time changes to other browsers.
