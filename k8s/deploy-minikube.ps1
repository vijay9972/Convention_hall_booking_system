param(
    [string]$DockerDataPath,
    [switch]$SkipImageBuild
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $projectRoot '.env'
$userPathEntries = [Environment]::GetEnvironmentVariable('Path', 'User') -split ';'
foreach ($pathEntry in $userPathEntries) {
    if (-not $pathEntry) { continue }
    $hasDocker = Test-Path (Join-Path $pathEntry 'docker.exe')
    $hasMinikube = Test-Path (Join-Path $pathEntry 'minikube.exe')
    $hasKubectl = Test-Path (Join-Path $pathEntry 'kubectl.exe')
    if (($hasDocker -or $hasMinikube -or $hasKubectl) -and (($env:PATH -split ';') -notcontains $pathEntry)) {
        $env:PATH = "$pathEntry;$env:PATH"
    }
}
$configuredMinikubeHome = [Environment]::GetEnvironmentVariable('MINIKUBE_HOME', 'User')
if ([string]::IsNullOrWhiteSpace($configuredMinikubeHome)) {
    $workspaceArea = Split-Path -Parent (Split-Path -Parent $projectRoot)
    $configuredMinikubeHome = Join-Path $workspaceArea 'MinikubeData'
}
$env:MINIKUBE_HOME = $configuredMinikubeHome

foreach ($tool in @('minikube', 'kubectl', 'docker')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "$tool is required. Install Minikube and Docker Desktop, then retry."
    }
}

if (-not (Test-Path -LiteralPath $envFile)) {
    throw 'Missing .env. Copy .env.example to .env and fill in the local values first.'
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $envFile) {
    if ($line -match '^\s*([^#=\s]+)\s*=(.*)$') {
        $name = $Matches[1].Trim()
        $value = $Matches[2].Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $settings[$name] = $value
    }
}

foreach ($key in @('MYSQL_ROOT_PASSWORD', 'RABBITMQ_USERNAME', 'RABBITMQ_PASSWORD', 'JWT_SECRET')) {
    if ([string]::IsNullOrWhiteSpace($settings[$key])) {
        throw "Missing $key in .env. Set it before deploying to Minikube."
    }
}

$defaultDockerVhdx = Join-Path $env:LOCALAPPDATA 'Docker\wsl\disk\docker_data.vhdx'
if ($DockerDataPath) {
    if (-not (Test-Path -LiteralPath $DockerDataPath -PathType Container)) {
        throw "Docker data folder not found: $DockerDataPath"
    }
    $dockerVhdx = Get-ChildItem -LiteralPath $DockerDataPath -Filter '*.vhdx' -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $dockerVhdx) {
        throw "No Docker disk image was found under $DockerDataPath. Move Docker Desktop's disk image there in Settings before deploying."
    }
    $dockerDataRoot = [IO.Path]::GetPathRoot($dockerVhdx.FullName)
} elseif (Test-Path -LiteralPath $defaultDockerVhdx) {
    $dockerDataRoot = [IO.Path]::GetPathRoot($defaultDockerVhdx)
} else {
    $dockerDataRoot = [IO.Path]::GetPathRoot($env:LOCALAPPDATA)
}
$dockerDataDrive = $dockerDataRoot.TrimEnd('\')
$drive = [System.IO.DriveInfo]::new($dockerDataRoot)
$freeDiskGb = [math]::Round($drive.AvailableFreeSpace / 1GB, 1)
if ($drive.AvailableFreeSpace -lt 20GB) {
    throw "Only $freeDiskGb GB is free on $dockerDataDrive. Free at least 20 GB on Docker Desktop's storage drive before deploying; this check prevents another disk-full failure."
}

Write-Host 'Starting Minikube with the Docker driver...'
minikube start --driver=docker --cpus=4 --memory=4096
if ($LASTEXITCODE -ne 0) { throw 'Minikube could not start.' }
minikube update-context -p minikube
if ($LASTEXITCODE -ne 0) { throw 'Minikube started, but the kubectl context could not be updated.' }

Write-Host 'Building service images inside Minikube...'
$images = @(
    @{ Name = 'convention/discovery-server:local'; Dockerfile = 'discovery-server/Dockerfile'; Context = '.'; Args = @() },
    @{ Name = 'convention/api-gateway:local'; Dockerfile = 'api-gateway/Dockerfile'; Context = '.'; Args = @() },
    @{ Name = 'convention/user-service:local'; Dockerfile = 'user-service/Dockerfile'; Context = '.'; Args = @() },
    @{ Name = 'convention/hall-service:local'; Dockerfile = 'hall-service/Dockerfile'; Context = '.'; Args = @() },
    @{ Name = 'convention/booking-service:local'; Dockerfile = 'booking-service/Dockerfile'; Context = '.'; Args = @() },
    @{ Name = 'convention/frontend:local'; Dockerfile = 'frontend/Dockerfile'; Context = 'frontend'; Args = @() }
)

if ($SkipImageBuild) {
    foreach ($image in $images) {
        & docker image inspect $image.Name | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Cached Docker image $($image.Name) is missing. Restore registry access and rerun without -SkipImageBuild."
        }
    }
    Write-Host 'Using the cached application images; skipping Docker builds.'
}

foreach ($image in $images) {
    if (-not $SkipImageBuild) {
        $dockerfile = Join-Path $projectRoot $image.Dockerfile
        $context = Join-Path $projectRoot $image.Context
        $buildArguments = @('build', '--tag', $image.Name, '--file', $dockerfile) + $image.Args + @($context)
        & docker @buildArguments
        if ($LASTEXITCODE -ne 0) { throw "Docker image build failed for $($image.Name)." }
    }
    & minikube image load $image.Name
    if ($LASTEXITCODE -ne 0) { throw "Could not load $($image.Name) into Minikube." }
}

docker image inspect mysql:8.0 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Downloading the MySQL 8 image required by the in-cluster database...'
    docker pull mysql:8.0
    if ($LASTEXITCODE -ne 0) { throw 'Could not download mysql:8.0. Check Docker Hub connectivity and retry.' }
}
minikube image load mysql:8.0
if ($LASTEXITCODE -ne 0) { throw 'Could not load the MySQL image into Minikube.' }

kubectl apply -f (Join-Path $PSScriptRoot 'namespace.yaml')
if ($LASTEXITCODE -ne 0) { throw 'Could not create the convention namespace.' }

$internalApiKey = $settings['INTERNAL_API_KEY']
if ([string]::IsNullOrWhiteSpace($internalApiKey)) { $internalApiKey = $settings['JWT_SECRET'] }
$secretValues = [ordered]@{
    'db-host' = 'mysql'
    'db-port' = '3306'
    'db-ssl' = 'false'
    'db-username' = 'root'
    'db-password' = [string]$settings['MYSQL_ROOT_PASSWORD']
    'mysql-root-password' = [string]$settings['MYSQL_ROOT_PASSWORD']
    'rabbitmq-username' = [string]$settings['RABBITMQ_USERNAME']
    'rabbitmq-password' = [string]$settings['RABBITMQ_PASSWORD']
    'jwt-secret' = [string]$settings['JWT_SECRET']
    'internal-api-key' = [string]$internalApiKey
}
if (-not [string]::IsNullOrWhiteSpace($settings['DEMO_ADMIN_PASSWORD'])) {
    $secretValues['demo-admin-password'] = [string]$settings['DEMO_ADMIN_PASSWORD']
}
if (-not [string]::IsNullOrWhiteSpace($settings['DEMO_CUSTOMER_PASSWORD'])) {
    $secretValues['demo-customer-password'] = [string]$settings['DEMO_CUSTOMER_PASSWORD']
}
$secretData = foreach ($entry in $secretValues.GetEnumerator()) {
    $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($entry.Value))
    "  $($entry.Key): $encoded"
}
$secretManifest = @"
apiVersion: v1
kind: Secret
metadata:
  name: convention-secrets
  namespace: convention
type: Opaque
data:
$($secretData -join "`n")
"@
$secretManifest | kubectl apply -f -
if ($LASTEXITCODE -ne 0) { throw 'Could not create the Kubernetes Secret.' }

if (kubectl get statefulset mysql -n convention --ignore-not-found -o name) {
    Write-Host 'Stopping the old cluster-local MySQL StatefulSet; its persistent volume is preserved...'
    kubectl scale statefulset/mysql -n convention --replicas=0
    if ($LASTEXITCODE -ne 0) { throw 'Could not stop the old cluster-local MySQL workload.' }
}

kubectl apply -k $PSScriptRoot
if ($LASTEXITCODE -ne 0) { throw 'Kubernetes manifests could not be applied.' }

foreach ($deployment in @('mysql', 'rabbitmq', 'discovery-server', 'user-service', 'hall-service', 'booking-service', 'api-gateway', 'frontend')) {
    Write-Host "Waiting for $deployment..."
    kubectl rollout status "deployment/$deployment" -n convention --timeout=240s
    if ($LASTEXITCODE -ne 0) { throw "Timed out waiting for $deployment." }
}

Write-Host ''
Write-Host 'Minikube deployment is ready.'
Write-Host 'Open the frontend with: minikube service frontend -n convention --url'
Write-Host 'See service health with: kubectl get pods,services -n convention'
