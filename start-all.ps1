$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$envFile = Join-Path $projectRoot '.env'

if (-not (Test-Path -LiteralPath $envFile)) {
    throw 'Missing .env. Copy .env.example to .env and fill the required values.'
}

foreach ($line in Get-Content -LiteralPath $envFile) {
    if ($line -match '^\s*([^#=\s]+)\s*=(.*)$') {
        $name = $Matches[1].Trim()
        $value = $Matches[2].Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        Set-Item -Path "Env:$name" -Value $value
    }
}

$requiredVariables = @(
    'DB_HOST', 'DB_PORT', 'DB_USERNAME', 'DB_PASSWORD',
    'MYSQL_ROOT_PASSWORD', 'RABBITMQ_USERNAME', 'RABBITMQ_PASSWORD', 'JWT_SECRET'
)
$missingVariables = @($requiredVariables | Where-Object { -not (Get-Item -Path "Env:$_" -ErrorAction SilentlyContinue).Value })
if ($missingVariables.Count -gt 0) {
    throw "Missing required settings in .env: $($missingVariables -join ', ')"
}

if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
    throw 'Maven is not on PATH. Install Maven or add mvn to PATH, then retry.'
}

$env:RABBITMQ_HOST = 'localhost'
$env:RABBITMQ_PORT = '5672'

Write-Host 'Starting RabbitMQ event broker...'
docker compose up -d rabbitmq
if ($LASTEXITCODE -ne 0) {
    throw 'Failed to start RabbitMQ. Ensure Docker Desktop is running.'
}
Start-Sleep -Seconds 8

Write-Host 'Starting Eureka Discovery Server (Port 8761)...'
Start-Process -FilePath 'powershell' -WorkingDirectory $projectRoot -ArgumentList '-NoExit', '-Command', 'mvn -pl discovery-server spring-boot:run'
Start-Sleep -Seconds 15

$services = @(
    @{ Name = 'API Gateway'; Module = 'api-gateway' },
    @{ Name = 'User Service'; Module = 'user-service' },
    @{ Name = 'Hall Service'; Module = 'hall-service' },
    @{ Name = 'Booking Service'; Module = 'booking-service' }
)
foreach ($service in $services) {
    Write-Host "Starting $($service.Name)..."
    Start-Process -FilePath 'powershell' -WorkingDirectory $projectRoot -ArgumentList '-NoExit', '-Command', "mvn -pl $($service.Module) spring-boot:run"
}

Write-Host 'RabbitMQ and all five backend services are starting.'
Write-Host 'Start the frontend separately with: cd frontend; npm run dev'
