<<<<<<< HEAD
# 🎟️ EventHub – Event management & free ticket reservation

Containerized micro-services app: **React (Nginx) + Node.js/Express API + MongoDB**, local with Docker Compose, cloud with AWS ECS Fargate.

## Architecture
```
Browser -> frontend (unprivileged Nginx :8080) --/api--> backend (Express :5000) -> mongo (:27017, volume mongo-data)
networks: front (frontend, backend)   back (backend, mongo)  -> MongoDB is not reachable from the frontend
```

## Run locally (Windows PowerShell, from the EventHub folder)
```powershell
.\scripts\setup-env.ps1                 # generates .env with strong random secrets and prints the admin login
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```
If PowerShell blocks the script: `Set-ExecutionPolicy -Scope Process Bypass`.
- App: http://localhost:8080 — API health: http://localhost:5000/api/health
- Admin login = `admin@eventhub.com` + the password printed by the script (also in `.env`, which is git-ignored).
- First start creates **20 Tunisian demo events** and a demo organizer (`organizer@eventhub.tn`, password in `.env`). Disable with `SEED_EVENTS=false`.
- Organizers who register themselves are **pending** until an admin approves them (Admin dashboard).
- Stop: `docker compose down` (data kept) - reset everything: `docker compose down -v`

### Persistence test
1. Register and create an event. 2. `docker compose down` 3. `docker compose up -d` 4. The event is still there (named volume `mongo-data`).

### Development without Docker (optional)
```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mongo   # publishes Mongo on 127.0.0.1:27017
cd backend; Copy-Item .env.example .env   # edit MONGO_URI / JWT_SECRET / ADMIN_PASSWORD (values from the root .env)
npm install; npm run dev
cd ../frontend; npm install; npm run dev    # http://localhost:5173
```

## API reference (JSON; protected routes need `Authorization: Bearer <token>`)
| Method | Route | Role | Body |
|---|---|---|---|
| GET | /api/health | public | |
| POST | /api/auth/register | public | name, email, password (8+ chars, letter+digit), role (customer/organizer; organizer = pending approval) |
| POST | /api/auth/login | public | email, password |
| GET | /api/auth/me | any | |
| GET | /api/events?q=&category=&location= | public | |
| GET | /api/events/:id | public | |
| POST | /api/events | organizer, admin | title, location, date, capacity, description, category |
| PUT/DELETE | /api/events/:id | owner, admin | |
| GET | /api/events/organizer/mine | organizer, admin | |
| GET | /api/events/:id/attendees, /stats | owner, admin | |
| POST | /api/reservations | any logged in | eventId |
| GET | /api/reservations/mine | any logged in | (includes QR data URL) |
| DELETE | /api/reservations/:id | owner | |
| POST | /api/tickets/validate | staff, admin | ticketCode |
| GET | /api/users, /api/users/stats | admin | |
| PATCH | /api/users/:id/approve, /api/users/:id/role | admin | role |
| DELETE | /api/users/:id | admin | (seats are given back; organizer's events removed) |

## Test scenario (PowerShell)
```powershell
$h = @{ "Content-Type" = "application/json" }
$org = Invoke-RestMethod -Method Post http://localhost:5000/api/auth/register -Headers $h -Body '{"name":"Org","email":"org@test.com","password":"secret123","role":"organizer"}'
$oh = @{ Authorization = "Bearer $($org.token)"; "Content-Type" = "application/json" }
$ev = Invoke-RestMethod -Method Post http://localhost:5000/api/events -Headers $oh -Body '{"title":"Jazz Night","location":"Sousse","date":"2030-07-01T20:00:00Z","capacity":2}'
$cus = Invoke-RestMethod -Method Post http://localhost:5000/api/auth/register -Headers $h -Body '{"name":"Ali","email":"ali@test.com","password":"secret123"}'
$ch = @{ Authorization = "Bearer $($cus.token)"; "Content-Type" = "application/json" }
$t = Invoke-RestMethod -Method Post http://localhost:5000/api/reservations -Headers $ch -Body (@{eventId=$ev._id}|ConvertTo-Json)
# second identical request -> 409 "already have a ticket"; third user on a full event -> 409 "Event is full"
```
Staff test: log in as admin, then `POST /api/tickets/validate` with `{"ticketCode":"<code>"}` twice: 1st = valid, 2nd = 409 "already used". A customer calling it gets 403.

## Technical report checklist (grading grid)
- Dockerfiles: multi-stage, alpine, non-root (`USER node` / unprivileged Nginx), `.dockerignore`, HEALTHCHECK on both images -> add `docker images` size table.
- Compose: healthcheck + `depends_on: service_healthy`, `.env` variables, two networks.
- Orchestrator: ECS (see `aws/deployment-guide.md`): screenshots of cluster, services, ALB, scaling 2 -> 4 tasks.
- Volumes/network: `mongo-data` volume, `back` network isolation, persistence test.
- Reproducibility: commands above on a clean machine; include "Problems encountered".
- Demo: `up` -> register/reserve/QR -> validate twice -> scale -> kill a task -> restart & persistence.

## Design notes
- Overbooking prevented by an atomic conditional `$inc` on `reservedCount` (`$expr: reservedCount < capacity`).
- Duplicate reservations blocked by a unique partial index (user, event) while `holdsSeat = true`.
- Double entry prevented by an atomic `findOneAndUpdate` status `active -> used`.
- Security: helmet, rate limiting on auth, strong password rule, JWT secret check at startup, no secrets in the repo (`.env` generated), organizer approval, last-admin protection.
- Known limitations (to mention in the report): JWT kept in localStorage; no MongoDB transactions (standalone Mongo has no replica set), so multi-step operations are ordered but not atomic.
- `bcryptjs` (pure JS) is used instead of `bcrypt` to avoid native build issues on Alpine.
=======
# EVENT-HUB
Event management and ticket reservation platform containerized with Docker and deployed on AWS ECS/Fargate.
>>>>>>> bea4e5319ca448f0e2d24026f8d6efaf598f0faa
