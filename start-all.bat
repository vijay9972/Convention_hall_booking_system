@echo off
setlocal EnableExtensions
pushd "%~dp0"

if not exist ".env" (
    echo Missing .env. Copy .env.example to .env and fill the required values.
    pause
    exit /b 1
)

for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do if not "%%~A"=="" set "%%~A=%%B"

if not defined DB_HOST goto :missing_config
if not defined DB_PORT goto :missing_config
if not defined DB_USERNAME goto :missing_config
if not defined DB_PASSWORD goto :missing_config
if not defined MYSQL_ROOT_PASSWORD goto :missing_config
if not defined RABBITMQ_USERNAME goto :missing_config
if not defined RABBITMQ_PASSWORD goto :missing_config
if not defined JWT_SECRET goto :missing_config

where mvn >nul 2>nul
if errorlevel 1 (
    echo Maven is not on PATH. Install Maven or add mvn to PATH, then retry.
    pause
    exit /b 1
)

set "RABBITMQ_HOST=localhost"
set "RABBITMQ_PORT=5672"

echo [1/6] Starting RabbitMQ event broker...
docker compose up -d rabbitmq
if errorlevel 1 (
    echo Failed to start RabbitMQ. Ensure Docker Desktop is running.
    pause
    exit /b 1
)
timeout /t 8 /nobreak >nul

echo [2/6] Starting Eureka Discovery Server (Port 8761)...
start "Discovery Server" cmd /k "mvn -pl discovery-server spring-boot:run"
timeout /t 15 /nobreak >nul

echo [3/6] Starting API Gateway (Port 8080)...
start "API Gateway" cmd /k "mvn -pl api-gateway spring-boot:run"

echo [4/6] Starting User Service (Port 8081)...
start "User Service" cmd /k "mvn -pl user-service spring-boot:run"

echo [5/6] Starting Hall Service (Port 8082)...
start "Hall Service" cmd /k "mvn -pl hall-service spring-boot:run"

echo [6/6] Starting Booking Service (Port 8083)...
start "Booking Service" cmd /k "mvn -pl booking-service spring-boot:run"

echo.
echo RabbitMQ and all five backend services are starting.
echo Start the frontend separately with: cd frontend ^&^& npm run dev
pause
popd
exit /b 0

:missing_config
echo .env is missing one or more required database, RabbitMQ, or JWT settings.
echo Copy .env.example to .env, fill the required values, and retry.
pause
popd
exit /b 1
