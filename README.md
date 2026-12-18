# Convention Hall Booking System (Microservices Architecture)

An enterprise-grade, event management and convention hall reservation system built with **Java 17**, **Spring Boot 3.x**, **Spring Cloud (2023.x)**, **Docker**, and **React (Vite + Tailwind CSS)**.

The system uses the **database-per-service pattern**, an **API Gateway**, **Netflix Eureka** service discovery, **OpenFeign** synchronous calls, **RabbitMQ** asynchronous events, and **Resilience4j** circuit breakers.

---

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Frontend Client"]
        ReactApp["React 18 + Vite (Port 3000 / 5173)\nTailwind CSS, Axios, Lucide"]
    end

    subgraph Infrastructure ["Cloud Infrastructure & Gateway"]
        Eureka["Netflix Eureka Discovery Server\n(Port 8761)"]
        Gateway["Spring Cloud API Gateway (Port 8080)\nGlobal JWT Filter, CORS, Route Locator"]
        RabbitMQ["RabbitMQ\n(Port 5672)\nbooking.events exchange"]
    end

    subgraph Microservices ["Microservices Tier (Isolated Services)"]
        UserService["User Service (Port 8081)\nAuth, BCrypt, JWT Signing, Profiles"]
        HallService["Hall Service (Port 8082)\nCatalog, Dynamic Filters, Capacity"]
        BookingService["Booking Service (Port 8083)\nOverlap Detection, Reservation Engine"]
    end

    subgraph Databases ["Database-Per-Service Tier (MySQL container)"]
        UserDB[("user_db\n(Tables: users)")]
        HallDB[("hall_db\n(Tables: halls)")]
        BookingDB[("booking_db\n(Tables: bookings)")]
    end

    %% Client Interactions
    ReactApp -->|"All API Calls via http://localhost:8080/api"| Gateway

    %% Discovery Registrations
    Gateway -.->|"Discover routes"| Eureka
    UserService -.->|"Register & Heartbeat"| Eureka
    HallService -.->|"Register & Heartbeat"| Eureka
    BookingService -.->|"Register & Heartbeat"| Eureka

    %% Gateway Routing
    Gateway -->|"/api/auth/**, /api/users/**"| UserService
    Gateway -->|"/api/halls/**"| HallService
    Gateway -->|"/api/bookings/**"| BookingService

    %% Inter-service Feign Calls
    BookingService -->|"OpenFeign + Resilience4j CB\n(Validate Hall, Capacity, Rate)"| HallService
    BookingService -->|"OpenFeign + Resilience4j CB\n(Validate User Profile)"| UserService
    BookingService -->|"After-commit BookingCreatedEvent"| RabbitMQ
    RabbitMQ -->|"booking.created.queue"| UserService

    %% Database Connections
    UserService -->|"JDBC / JPA"| UserDB
    HallService -->|"JDBC / JPA"| HallDB
    BookingService -->|"JDBC / JPA"| BookingDB
```

---

## Components & Port Allocation

| Component | Port | Technology | Database / Store | Description |
|---|---|---|---|---|
| **discovery-server** | `8761` | Spring Cloud Netflix Eureka Server | In-memory registry | Service discovery and registration hub |
| **rabbitmq** | `5672` / `15672` | RabbitMQ 3 Management | Durable `booking.events` exchange and `booking.created.queue` | Carries booking-created events from booking-service to user-service |
| **api-gateway** | `8080` | Spring Cloud Gateway (Reactive) | — | Single public gateway, JWT verification, CORS, header injection |
| **user-service** | `8081` | Spring Boot 3, Spring Security | `user_db` (MySQL) | Authentication, JWT token generation, user profiles |
| **hall-service** | `8082` | Spring Boot 3, Spring Data JPA | `hall_db` (MySQL) | Convention hall catalog, search filters, admin CRUD |
| **booking-service**| `8083` | Spring Boot 3, OpenFeign, Resilience4j | `booking_db` (MySQL) | Conflict-free reservation engine, date availability, status approval |
| **frontend** | `3000` (Docker) / `5173` (Vite) | React 18, Tailwind CSS, Axios | Browser LocalStorage | Modern, responsive web application for customers and admins |
| **mysql** | `3306` (cluster internal) | MySQL 8 container | `user_db`, `hall_db`, `booking_db` | Separate relational databases per microservice, persisted on a PVC |

---

## Key Architectural & Business Highlights

1. **Database-Per-Service Pattern**:
   - `user-service` connects strictly to `user_db`.
   - `hall-service` connects strictly to `hall_db`.
   - `booking-service` connects strictly to `booking_db`.
   - Zero shared schemas or foreign keys across databases. `Booking` stores only IDs (`userId`, `hallId`).
2. **API Gateway & Centralized JWT Verification**:
   - Public paths: `/api/auth/register`, `/api/auth/login`, and `GET /api/halls/**`.
   - Secured paths require a valid `Bearer <token>` in the `Authorization` header.
   - The Gateway validates the JWT signature and injects downstream headers: `X-User-Id`, `X-User-Role`, and `X-User-Email`.
3. **Resilience4j Circuit Breakers**:
   - `BookingService` calls `HallServiceClient` and `UserServiceClient` via Spring Cloud OpenFeign.
   - When downstream services experience transient failures, circuit breakers trigger graceful fallbacks or meaningful `ServiceUnavailableException` responses.
4. **Asynchronous RabbitMQ Events**:
   - After a booking transaction commits, booking-service publishes `BookingCreatedEvent` to the durable `booking.events` exchange.
   - user-service consumes the event from `booking.created.queue` on RabbitMQ.
5. **Strict Booking Validation & Overlap Prevention**:
   - **No Double Booking**: Overlapping time slots on the same hall and date are mathematically detected and rejected (`newStart < existingEnd && newEnd > existingStart`) excluding cancelled/rejected records.
   - **Capacity Guard**: Guest count cannot exceed maximum hall capacity.
   - **Chronological Rule**: End time must follow start time (minimum duration: 1 hour).
   - **Past Date Rejection**: Event dates or start times in the past are automatically rejected.
   - **Price Calculation**: Dynamically computed as `hours x pricePerHour`.

---

## Seed Accounts & Default Data

The platform seeds six convention venues on startup. It does not ship with default user passwords. Optional bootstrap users are created only when their password variables are set in the ignored `.env` file.

### 1. Optional Bootstrap Users
| Role | Email | Password configuration | Pre-configured Privileges |
|---|---|---|---|
| **ADMIN** | `admin@demo.com` | Set `DEMO_ADMIN_PASSWORD` in `.env` before first startup | Full CRUD on halls, view all bookings, approve/reject bookings, view user list |
| **CUSTOMER** | `customer@demo.com` | Set `DEMO_CUSTOMER_PASSWORD` in `.env` before first startup | Browse halls, check availability, book reservations, view & cancel own bookings |

If the password variables are blank, no bootstrap users are created; register a customer through the app. Existing accounts in an existing database are not automatically reset by changing `.env`.

### 2. Seeded Convention Halls
- **Grand Imperial Ballroom**: Downtown Metro (Capacity: 1200, $350.00/hr)
- **Emerald Royal Pavilion**: Uptown Lakeside (Capacity: 800, $260.00/hr)
- **Sapphire Business & Expo Auditorium**: Tech Corridor (Capacity: 500, $180.00/hr)
- **Crystal Palace Banquet**: Westside Boulevard (Capacity: 350, $120.00/hr)
- **Lotus Heritage Convention Center**: Cultural Quarter (Capacity: 650, $210.00/hr)
- **Summit Skyline Rooftop Hall**: Financial District Tower (Capacity: 250, $290.00/hr)

---

## Deploy to Minikube (Lab Deployment Rubric)

This project includes Kubernetes manifests and a Windows PowerShell deployment script in `k8s/`. The script builds the six application images with Docker, loads them into Minikube, creates Kubernetes Secrets from local values in `.env`, and deploys MySQL, RabbitMQ, Eureka, all three services, the API Gateway, and the frontend. Each service connects to its own `user_db`, `hall_db`, or `booking_db` database on the in-cluster MySQL container. MySQL data persists on a Kubernetes PVC. Minikube profile and cache files are stored under `D:\MINE_CORE\MinikubeData` on this workstation.

### Prerequisites
- Docker Desktop running.
- Minikube and `kubectl` installed and available on `PATH`.
- At least 4 GB of memory available to the Minikube cluster and 20 GB of free space on Docker Desktop's storage drive.
- A private `.env` copied from `.env.example`, with `MYSQL_ROOT_PASSWORD`, `RABBITMQ_USERNAME`, `RABBITMQ_PASSWORD`, and `JWT_SECRET` filled in. `INTERNAL_API_KEY` is optional; if blank, the deployment script uses `JWT_SECRET`. Set the demo passwords if you want seeded demo accounts.

Minikube runs MySQL inside the cluster; each service uses its own database (`user_db`, `hall_db`, or `booking_db`). Database, RabbitMQ, JWT, and internal service credentials are created as Kubernetes Secrets and are not stored in the manifests. The MySQL PVC preserves data when the cluster stops.

To keep Docker images and containers on D:, open Docker Desktop **Settings → Resources → Advanced**, change **Disk image location** to `D:\MINE_CORE\DockerData`, and apply the change. Docker Desktop moves the existing disk image; do not move its VHDX manually. After the VHDX appears in that folder, deploy with `.\k8s\deploy-minikube.ps1 -DockerDataPath D:\MINE_CORE\DockerData`. The script verifies the Docker image is really on D: before proceeding. Docker Desktop documents this settings-based move in its [WSL backend guide](https://docs.docker.com/desktop/features/wsl).

### Deploy
From the project root in PowerShell:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Fill the required values in .env, then run:
.\k8s\deploy-minikube.ps1 -DockerDataPath D:\MINE_CORE\DockerData
kubectl get pods,services,pvc -n convention
minikube service frontend -n convention --url
```

Open the URL printed by `minikube service`. The frontend uses its Nginx proxy to send `/api` requests to the in-cluster API Gateway.

### Show the rubric evidence

- **Deployment and databases:** `kubectl get pods,services,pvc -n convention` shows the running components. Connect to MySQL with `kubectl exec -it deployment/mysql -n convention -- mysql -uroot -p`, then run `SHOW DATABASES;` to show the three service databases.
- **Gateway security:** In another terminal, run `kubectl port-forward service/api-gateway 8080:8080 -n convention`, then `curl.exe -i http://localhost:8080/api/bookings`. Without a bearer token, the gateway should return `401 Unauthorized`.
- **Synchronous and asynchronous communication:** Create a booking in the frontend. Booking creation calls hall-service and user-service synchronously; after commit, booking-service publishes a RabbitMQ event consumed by user-service. Show the flow with `kubectl logs deployment/booking-service -n convention` and `kubectl logs deployment/user-service -n convention`.

### Demonstrate the service outage rubric
In a second PowerShell window, scale down the hall service:

```powershell
kubectl scale deployment hall-service --replicas=0 -n convention
kubectl get pods -n convention
```

Refresh the frontend or use the gateway to log in; `user-service` and the other pods remain available while `hall-service` is down. A booking request that needs hall data demonstrates the circuit-breaker fallback. Restore the hall service afterward:

```powershell
kubectl scale deployment hall-service --replicas=1 -n convention
kubectl rollout status deployment/hall-service -n convention
```

To stop Minikube while preserving its data, run `minikube stop`. Deleting the `convention` namespace also deletes the demo database PVC and its data.

## Quickstart: Run with Docker Compose

Ensure Docker and Docker Compose are installed and running.

```bash
# 1. Clone or navigate to the project directory
cd D:\MINE_CORE\Projects\MICRO_SRC

# 2. Create a private environment file and fill its required values.
#    Never commit .env; .env.example contains placeholders only.
copy .env.example .env

# 3. Build and start all containers in detached mode
docker compose up --build -d

# 4. Verify that all 8 containers are healthy and running
docker compose ps
```

### Access Points:
- **Frontend Application**: [http://localhost:3000](http://localhost:3000)
- **API Gateway**: [http://localhost:8080](http://localhost:8080)
- **Eureka Service Registry**: [http://localhost:8761](http://localhost:8761)
- **RabbitMQ Management**: [http://localhost:15672](http://localhost:15672) (use `RABBITMQ_USERNAME` and `RABBITMQ_PASSWORD` from your local `.env`)
- **Swagger / OpenAPI UIs**:
  - User Service: [http://localhost:8081/swagger-ui.html](http://localhost:8081/swagger-ui.html)
  - Hall Service: [http://localhost:8082/swagger-ui.html](http://localhost:8082/swagger-ui.html)
  - Booking Service: [http://localhost:8083/swagger-ui.html](http://localhost:8083/swagger-ui.html)

To stop the containers:
```bash
docker compose down
```

---

## Running Local Services with RabbitMQ

### Prerequisites
- Java 17+ installed
- Maven 3.8+ (or Maven wrapper)
- Node.js 18+ and npm
- Docker Desktop running (the local launcher starts RabbitMQ in Docker)
- Local MySQL instance running on port `3306`, configured with credentials from `.env`
- A private `.env` file copied from `.env.example` with database, RabbitMQ, and JWT values filled in

### Step 1: Initialize MySQL Databases
Execute the commands in `init-db.sql` on your MySQL instance:
```sql
CREATE DATABASE IF NOT EXISTS user_db;
CREATE DATABASE IF NOT EXISTS hall_db;
CREATE DATABASE IF NOT EXISTS booking_db;
```

### Step 2: Build All Microservices
```bash
mvn clean package -DskipTests
```

### Step 3: Start RabbitMQ
```bash
docker compose up -d rabbitmq
```
The broker listens on `localhost:5672`; its management UI is at `http://localhost:15672`.

### Step 4: Start Backend Services (in separate terminals)
```bash
# 1. Eureka Server
cd discovery-server
java -jar target/discovery-server-1.0.0.jar

# 2. API Gateway
cd api-gateway
java -jar target/api-gateway-1.0.0.jar

# 3. User Service
cd user-service
java -jar target/user-service-1.0.0.jar

# 4. Hall Service
cd hall-service
java -jar target/hall-service-1.0.0.jar

# 5. Booking Service
cd booking-service
java -jar target/booking-service-1.0.0.jar
```

### Step 5: Start Frontend
```bash
cd frontend
npm install
npm run dev
```
The frontend will start at [http://localhost:5173](http://localhost:5173).

---

## API Endpoint Reference

All endpoints below are accessible through the API Gateway at `http://localhost:8080/api`.

### 1. Authentication & Users (`user-service`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new customer account |
| `POST` | `/api/auth/login` | Public | Authenticate and obtain JWT token |
| `GET` | `/api/users/me` | Authenticated | Fetch authenticated user's profile |
| `GET` | `/api/users/{id}` | Authenticated | Fetch user by ID |
| `PUT` | `/api/users/{id}` | Self / Admin | Update profile name or phone |
| `GET` | `/api/users` | Admin Only | List all registered users |

### 2. Convention Halls (`hall-service`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/halls` | Public | List halls with query filters (`search`, `location`, `minCapacity`, `maxPrice`) |
| `GET` | `/api/halls/{id}` | Public | Retrieve hall details by ID |
| `POST` | `/api/halls` | Admin Only | Create a new convention hall venue |
| `PUT` | `/api/halls/{id}` | Admin Only | Update existing venue details |
| `DELETE` | `/api/halls/{id}` | Admin Only | Delete a venue from the catalog |

### 3. Bookings & Availability (`booking-service`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/bookings/availability` | Public | Query booked time slots for a `hallId` and `date` |
| `POST` | `/api/bookings` | Authenticated | Create a new hall reservation |
| `GET` | `/api/bookings/my` | Authenticated | List all bookings created by authenticated user |
| `GET` | `/api/bookings/{id}` | Self / Admin | Get specific reservation details |
| `PUT` | `/api/bookings/{id}/cancel` | Self / Admin | Cancel a pending or confirmed booking |
| `GET` | `/api/bookings` | Admin Only | View all reservations in the system |
| `PUT` | `/api/bookings/{id}/status` | Admin Only | Approve (`CONFIRMED`) or Reject (`REJECTED`) a booking |

---

## Sample cURL Requests

### 1. Login as Admin
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"admin@demo.com\", \"password\": \"$ADMIN_PASSWORD\"}"
```

### 2. Search Halls by Location and Capacity
```bash
curl -X GET "http://localhost:8080/api/halls?location=Downtown&minCapacity=500" \
  -H "Accept: application/json"
```

### 3. Check Hall Availability on a Date
```bash
curl -X GET "http://localhost:8080/api/bookings/availability?hallId=1&date=2026-12-25" \
  -H "Accept: application/json"
```

### 4. Create a Reservation (Requires Customer Token)
```bash
curl -X POST http://localhost:8080/api/bookings \
  -H "Authorization: Bearer <CUSTOMER_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "hallId": 1,
    "eventName": "Tech Horizon Conference 2026",
    "eventType": "Corporate Summit",
    "eventDate": "2026-12-25",
    "startTime": "09:00:00",
    "endTime": "17:00:00",
    "guestCount": 600
  }'
```

### 5. Admin Approve a Booking
```bash
curl -X PUT http://localhost:8080/api/bookings/1/status \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status": "CONFIRMED"}'
```

---

## Running Unit & Integration Tests

The project includes unit tests for the booking overlap verification logic and MockMvc controller tests for each microservice using an in-memory H2 database profile.

To run tests across all modules:
```bash
mvn test
```

### Booking Overlap Test Cases Covered (`BookingOverlapLogicTest.java`):
- [x] Overlap detected when new slot is completely enclosed inside an existing reservation.
- [x] Overlap detected when new slot overlaps the beginning of an existing reservation.
- [x] Overlap detected when new slot overlaps the end of an existing reservation.
- [x] Overlap detected when new slot completely surrounds an existing reservation.
- [x] No overlap when new slot ends exactly when an existing reservation starts (adjacent boundary).
- [x] No overlap when new slot starts exactly when an existing reservation ends (adjacent boundary).
- [x] Cancelled and Rejected bookings are excluded from causing scheduling conflicts.

---

## Project Structure Overview

```
MICRO_SRC/
├── pom.xml                               # Parent multi-module Maven configuration
├── docker-compose.yml                    # Multi-container orchestration (8 containers)
├── init-db.sql                           # MySQL database creation script
├── postman_collection.json               # Full Postman API test suite
├── README.md                             # Comprehensive documentation
├── discovery-server/                     # Eureka Discovery Server (Port 8761)
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/convention/discovery/
├── api-gateway/                          # Spring Cloud API Gateway (Port 8080)
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/convention/gateway/
├── user-service/                         # User & Authentication Service (Port 8081)
│   ├── pom.xml
│   ├── Dockerfile
│   ├── src/main/java/com/convention/user/
│   └── src/test/java/com/convention/user/
├── hall-service/                         # Convention Hall Catalog Service (Port 8082)
│   ├── pom.xml
│   ├── Dockerfile
│   ├── src/main/java/com/convention/hall/
│   └── src/test/java/com/convention/hall/
├── booking-service/                      # Booking & Scheduling Service (Port 8083)
│   ├── pom.xml
│   ├── Dockerfile
│   ├── src/main/java/com/convention/booking/
│   └── src/test/java/com/convention/booking/
└── frontend/                             # React 18 Single Page Application
    ├── package.json
    ├── vite.config.js
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api/axios.js                  # Axios instance with Gateway baseURL & JWT interceptor
        ├── context/AuthContext.jsx       # Authentication & user state
        ├── context/ToastContext.jsx      # Global toast alerts
        ├── components/Navbar.jsx         # Navigation bar with role badges
        ├── components/Footer.jsx         # Footer
        ├── components/ProtectedRoute.jsx # Route guard (Customer vs Admin)
        └── pages/
            ├── HomePage.jsx              # Venue catalog with search & filters
            ├── HallDetailsPage.jsx       # Details, availability checker & booking form
            ├── LoginPage.jsx             # Sign in with quick-fill demo buttons
            ├── RegisterPage.jsx          # User registration
            ├── MyBookingsPage.jsx        # Reservation list & cancellation
            └── AdminDashboardPage.jsx    # Venue CRUD, booking approvals & user list
```
