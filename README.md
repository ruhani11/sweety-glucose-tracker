# Sweety — Blood Glucose Tracker

A full-stack blood glucose tracking application that allows patients to securely record, manage and review their daily glucose measurements. Doctors can view read-only reports for their assigned patients.

Developed as a full-stack engineering assignment for Kenpath.

**Developed by Ruhani Bhatia**

## Features

### Patient features

- Secure account registration and login.
- Add, view, edit and delete glucose readings.
- Four predefined reading slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Maximum four readings per day.
- Integer glucose value validation between 40 and 600 mg/dL.
- Duplicate time-slot and future-date prevention.
- Paginated reading history with date filtering.
- Daily, month-to-date and previous calendar month reports.
- Highest, lowest, average and total readings.
- Monthly glucose trend visualization.

### Doctor features

- Role-based authentication and authorization.
- Assigned patient selection.
- Read-only access to assigned patient reports.
- Unauthorized patient access prevention.
- Separate doctor dashboard.

### Additional features

- Redis report caching.
- Automatic cache invalidation when readings change.
- BullMQ scheduled daily reminder jobs.
- Docker Compose for the complete application.
- Backend integration tests and frontend component tests.
- Idempotent demo data seeding.
- Responsive user interface.

## Application Screenshots

### Login Page

![Login page](docs/screenshots/login.png)

### Patient Dashboard

![Patient dashboard with daily glucose summary](docs/screenshots/dashboard.png)

### Glucose Reading History

![Paginated glucose reading history](docs/screenshots/readings.png)

### Monthly Glucose Reports

![Month-to-date report and glucose trend chart](docs/screenshots/reports.png)

### Doctor Dashboard

![Doctor dashboard and read-only patient reports](docs/screenshots/doctor-dashboard.png)

### Docker Services

![Five running Docker Compose services](docs/screenshots/docker-services.png)

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Routing | React Router |
| Visualization | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| Caching | Redis, ioredis |
| Background jobs | BullMQ |
| Backend testing | Jest, Supertest |
| Frontend testing | Vitest, React Testing Library |
| Containerization | Docker, Docker Compose |
| Web server | Nginx |

## Application Architecture

```mermaid
flowchart TD
    U[Patient / Doctor] --> F[React Frontend]
    F --> N[Nginx]
    N --> B[Express REST API]
    B --> P[(PostgreSQL)]
    B --> R[(Redis)]
    R --> W[BullMQ Reminder Worker]
    W --> P
```

## Project Structure

```text
sweety-glucose-tracker/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── queues/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── workers/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── Dockerfile
│   └── nginx.conf
├── docs/
│   └── screenshots/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Quick Start — Docker Compose

### Prerequisites

- Git
- Docker Desktop or Docker Engine
- Docker Compose

### 1. Clone the repository

```bash
git clone <repository-url>
cd sweety-glucose-tracker
```

### 2. Configure environment variables

Copy the root `.env.example` file to `.env`.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Set a database password and a securely generated JWT secret in the root `.env` file. Do not commit this file.

Use a URL-safe database password because the connection string is constructed from these credentials.

### 3. Start the application

```bash
docker compose up -d --build
```

Docker Compose starts five services:

| Service | Address |
|---|---|
| Frontend | http://localhost:3001 |
| Backend API | http://localhost:5000 |
| PostgreSQL | localhost:5433 |
| Redis | localhost:6380 |
| BullMQ worker | Background service |

The database schema is initialized automatically when the backend starts. PostgreSQL and Redis use persistent named volumes. If the frontend port is occupied, adjust its host port mapping in `docker-compose.yml` and use the updated URL.

### 4. Seed demo data

```bash
docker compose exec backend npm run seed
```

The seed script creates demo accounts, glucose readings for the current and previous months, and a doctor-patient assignment.

The script is idempotent and does not overwrite existing readings. Running it again on the same date does not create duplicate accounts, assignments or readings.

### 5. Open the application

Visit:

http://localhost:3001

### 6. Verify running services

```bash
docker compose ps
```

API health check:

http://localhost:3001/api/health

### 7. Stop the application

```bash
docker compose down
```

Persistent database and Redis volumes are retained. Avoid using `docker compose down -v` unless you intentionally want to delete stored data.

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Patient | demo@example.com | DemoPass@123 |
| Doctor | doctor@example.com | DoctorPass@123 |
| Unassigned patient | unassigned-patient@example.com | PatientPass@123 |

These are fictional development accounts intended for local demonstration and evaluation.

On a fresh seeded installation, the demo patient is assigned to the demo doctor. The unassigned patient's reports are inaccessible to that doctor.

## Local Development Setup

Node.js 24 and npm are required for local development.

### 1. Start PostgreSQL and Redis

Configure the root `.env` file first. If the full Dockerized application is running, stop its application containers before starting local development servers:

```bash
docker compose stop frontend backend worker
```

```bash
docker compose up -d db redis
```

### 2. Configure the backend

```bash
cd backend
npm ci
```

Copy `backend/.env.example` to `backend/.env`.

Configure the backend environment variables:

```env
PORT=5000
DATABASE_URL=postgresql://sweety:<password>@127.0.0.1:5433/sweety_db
JWT_SECRET=<secure_random_secret>
APP_TIME_ZONE=Asia/Kolkata
TEST_DATABASE_URL=postgresql://sweety:<password>@127.0.0.1:5433/sweety_test_db
REDIS_URL=redis://127.0.0.1:6380
REPORT_CACHE_TTL=300
REMINDER_CRON="0 21 * * *"
```

Replace the placeholders with your own credentials.

Initialize the database:

```bash
npm run db:init
```

Seed demo data:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

### 3. Start the frontend

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173.

### 4. Start the reminder worker

In another terminal:

```bash
cd backend
npm run worker
```

Do not run local development servers alongside Dockerized services that use the same ports.

## REST API Reference

All protected endpoints require a valid JWT bearer token.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application health check |
| POST | `/api/auth/register` | Register a patient |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Retrieve authenticated user profile |

### Glucose Readings

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/readings` | Create a reading |
| GET | `/api/readings` | List and paginate readings |
| PUT | `/api/readings/:id` | Update a reading |
| DELETE | `/api/readings/:id` | Delete a reading |

Optional query parameters for reading history:

- `date`
- `page`
- `limit`

Example reading payload:

```json
{
  "reading_date": "2026-11-29",
  "time_slot": "morning_fasting",
  "glucose_value": 110
}
```

### Patient Reports

| Method | Endpoint |
|---|---|
| GET | `/api/reports/daily` |
| GET | `/api/reports/month-to-date` |
| GET | `/api/reports/monthly` |

Reports support an optional `date` query parameter in `YYYY-MM-DD` format. If omitted, the current application date is used.

### Doctor APIs

| Method | Endpoint |
|---|---|
| GET | `/api/doctor/patients` |
| GET | `/api/doctor/patients/:patientId/reports/daily` |
| GET | `/api/doctor/patients/:patientId/reports/month-to-date` |
| GET | `/api/doctor/patients/:patientId/reports/monthly` |

Doctor endpoints are protected by both role-based authorization and patient-assignment verification.

## Doctor Account and Patient Assignment

Public registration always creates a patient account.

Doctor accounts and patient assignments are managed through an administrative setup script.

Example using PowerShell from the backend directory:

```powershell
$env:DOCTOR_SETUP_PASSWORD="<doctor_password>"

npm run doctor:setup -- doctor@example.com patient@example.com

Remove-Item Env:DOCTOR_SETUP_PASSWORD
```

The patient must already be registered.

Assigning another patient to an existing doctor retains the existing doctor account and password.

Doctors cannot independently assign themselves arbitrary patients or modify patient readings.

## Database Design

### Users

Stores user identity, email, bcrypt password hash, role, account creation timestamp and report cache version.

### Readings

Stores the user ID, reading date, predefined time slot, glucose value and timestamps.

A database-level unique constraint prevents multiple readings for the same user, date and time slot.

### Doctor Patients

Stores authorized doctor-patient relationships.

## Redis Report Caching

Frequently requested reports are cached in Redis.

Caching behavior can be inspected using the `X-Cache` response header:

- `MISS`: Report calculated from PostgreSQL.
- `HIT`: Report retrieved from Redis.
- `BYPASS`: Redis caching unavailable or disabled.

Cache keys include the report owner's ID, report type, date and report version.

A PostgreSQL trigger increments the report version whenever a reading is created, updated or deleted. This prevents outdated cached reports from being reused.

The default cache TTL is 300 seconds.

## BullMQ Reminder Worker

The background worker checks patients who have recorded fewer than four readings for a given day.

Default schedule: 9:00 PM, Asia/Kolkata timezone.

To inspect worker logs:

```bash
docker compose logs -f worker
```

To manually enqueue a reminder job:

```bash
docker compose exec backend npm run reminders:now -- 2026-11-29
```

Replace the example date with a valid current or past date.

Reminders are logged by the background worker. External email or SMS delivery is not implemented.

## Testing

### Backend Tests

- Authentication and password validation.
- Reading CRUD operations.
- Glucose input validation and boundary cases.
- Duplicate time-slot prevention.
- Maximum daily reading restriction.
- User-specific data isolation.
- Pagination.
- Report calculations and date boundaries.
- Doctor role authorization, assigned-patient reports and read-only restrictions.
- Prevention of public doctor registration and unauthorized access.

Create a separate test database if it does not already exist:

```bash
docker compose exec db psql -U sweety -d postgres -c "CREATE DATABASE sweety_test_db;"
```

Run the database creation command only if `sweety_test_db` does not already exist. Configure `TEST_DATABASE_URL` in `backend/.env` with the same database credentials as the application, using the test database name.

Run locally from the backend directory (not inside the production container, which excludes test dependencies):

```bash
npm ci
npm test
```

Backend tests use a separate database to protect application data.

### Frontend Tests

Reading form tests cover:

- Required fields.
- Glucose value validation.
- Future date prevention.
- Form submission.
- Existing reading editing.
- Backend validation error display.
- Cancellation behavior.

Run locally from the frontend directory:

```bash
npm ci
npm test
```

Production build verification:

```bash
npm run build
```

**Final verification:** 46/46 automated tests passed — 35 backend tests and 11 frontend tests. Production build completed successfully.

### Manual Integration Verification

- Patient and doctor authentication.
- Assigned and unassigned patient access.
- Doctor read-only restrictions.
- Redis cache hits, misses and invalidation.
- BullMQ reminder execution.
- Dockerized service connectivity.
- Seed script idempotency.

## Security

- Passwords are hashed using bcrypt.
- JWT-based authentication.
- Server-side role-based authorization.
- Parameterized PostgreSQL queries.
- Patient-specific data isolation.
- Doctor-patient assignment validation.
- Helmet HTTP security middleware.
- Server-side input validation.
- Environment-based configuration.
- Actual environment files are excluded from Git.

## Assumptions and Design Decisions

- Glucose measurements are recorded in mg/dL.
- The default application timezone is Asia/Kolkata.
- A patient can record one measurement per predefined time slot per day.
- Month-to-date reports include the first day of the reference month through the selected date.
- Previous month reports cover the complete calendar month preceding the selected date.
- Average values are calculated from available recorded measurements.
- Missing readings are not treated as zero.
- Doctor access is restricted to explicitly assigned patients.
- Reminder jobs simulate notification delivery through worker logs.
- Sample data is fictional and is intended for demonstration only.

## Future Enhancements

- Custom date-range and weekly reports.
- PDF and CSV report exports.
- Email and SMS reminder delivery.
- Administrative interface for doctor-patient assignments.
- Additional end-to-end automated tests.
- Frontend bundle optimization and code splitting.
- Production-grade monitoring and deployment configuration.

## Disclaimer

Sweety is a glucose recording and reporting tool. It does not provide medical diagnosis, treatment recommendations or individualized medical advice.

## Author

**Ruhani Bhatia**

B.E. Electronics and Computer Engineering  
Thapar Institute of Engineering and Technology
