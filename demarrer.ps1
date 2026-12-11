# Demarre ou arrete SantePlus : Docker, RabbitMQ, les 7 services Java et le site.
# Usage : clic droit > Executer avec PowerShell, ou lancer Demarrer-SantePlus.cmd
#         .\demarrer.ps1 -Arreter   pour tout arreter

param([switch]$Arreter)

$Root       = Split-Path -Parent $MyInvocation.MyCommand.Path
$Jdk        = 'C:\Users\STI\.jdks\ms-17.0.20.1'
$DockerBin  = 'C:\Users\STI\AppData\Local\Programs\DockerDesktop\resources\bin'
$DockerExe  = Join-Path $DockerBin 'docker.exe'
$DockerApp  = 'C:\Users\STI\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe'
$LogDir     = Join-Path $Root 'journaux'
$FrontDir   = Join-Path $Root 'frontend'

if (Test-Path $DockerBin) { $env:PATH = "$DockerBin;$env:PATH" }
if (Test-Path $Jdk) { $env:JAVA_HOME = $Jdk; $env:PATH = "$Jdk\bin;$env:PATH" }
$Java = Join-Path $Jdk 'bin\java.exe'
if (-not (Test-Path $Java)) { $Java = 'java.exe' }
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$Services = @(
    @{ Nom = 'eureka-server';         Port = 8761 },
    @{ Nom = 'patients-service';      Port = 8081 },
    @{ Nom = 'praticiens-service';    Port = 8082 },
    @{ Nom = 'rendezvous-service';    Port = 8083 },
    @{ Nom = 'composite-service';     Port = 8085 },
    @{ Nom = 'notifications-service'; Port = 8084 },
    @{ Nom = 'api-gateway';           Port = 8080 }
)

function Etape($t)  { Write-Host ""; Write-Host "== $t" -ForegroundColor Cyan }
function Ok($t)     { Write-Host "   OK   $t" -ForegroundColor Green }
function Info($t)   { Write-Host "   ...  $t" }
function Warn($t)   { Write-Host "   !!   $t" -ForegroundColor Yellow }
function Erreur($t) { Write-Host "   XX   $t" -ForegroundColor Red }

function PortOuvert($port) {
    try {
        $c = New-Object Net.Sockets.TcpClient
        $r = $c.BeginConnect('127.0.0.1', $port, $null, $null)
        if (-not $r.AsyncWaitHandle.WaitOne(800)) { $c.Close(); return $false }
        $ouvert = $c.Connected
        $c.Close()
        return $ouvert
    } catch { return $false }
}

function Attendre($bloc, $secondes) {
    $fin = (Get-Date).AddSeconds($secondes)
    while ((Get-Date) -lt $fin) {
        if ((& $bloc) -eq $true) { return $true }
        Start-Sleep -Seconds 2
    }
    return $false
}

function Repond($url) {
    try {
        $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
        return ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400)
    } catch { return $false }
}

function ArreterPort($port) {
    $ecoute = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($x in $ecoute) {
        Stop-Process -Id $x.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}

# ---------------------------------------------------------------- arret
if ($Arreter) {
    Etape "Arret de SantePlus"
    foreach ($s in $Services) {
        if (PortOuvert $s.Port) {
            ArreterPort $s.Port
            Ok "$($s.Nom) arrete (port $($s.Port))"
        }
    }
    ArreterPort 4200
    Ok "site arrete (port 4200)"
    Write-Host ""
    Write-Host "Docker et RabbitMQ restent demarres." -ForegroundColor Gray
    exit 0
}

# ---------------------------------------------------------------- demarrage
Write-Host ""
Write-Host "  ####  SANTEPLUS  ####" -ForegroundColor Magenta
Write-Host "  dossier : $Root"
Write-Host "  journaux : $LogDir"

# 1. Docker
Etape "1/5  Docker"
if (-not (Test-Path '\\.\pipe\docker_engine')) {
    if (Test-Path $DockerApp) {
        Info "Docker Desktop est ferme, je l'ouvre (patientez, cela prend 1 a 3 minutes)"
        Start-Process $DockerApp
        $pret = Attendre { Test-Path '\\.\pipe\docker_engine' } 240
        if ($pret) { Ok "moteur Docker pret" } else { Erreur "Docker n'a pas demarre. Ouvrez Docker Desktop a la main puis relancez."; exit 1 }
    } else {
        Erreur "Docker Desktop est introuvable : $DockerApp"
        exit 1
    }
} else {
    Ok "Docker deja demarre"
}

# 2. RabbitMQ
Etape "2/5  RabbitMQ"
$enCours = & $DockerExe ps --filter 'name=santeplus-rabbitmq' --format '{{.Names}}' 2>$null
if ($enCours -match 'santeplus-rabbitmq') {
    Ok "conteneur deja en marche"
} else {
    Info "demarrage du conteneur santeplus-rabbitmq"
    & $DockerExe start santeplus-rabbitmq 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Erreur "le conteneur santeplus-rabbitmq est introuvable. Lancez une fois : docker compose up -d"; exit 1 }
}
$pret = Attendre { Repond 'http://127.0.0.1:15672/' } 120
if ($pret) { Ok "interface RabbitMQ prete : http://127.0.0.1:15672  (guest / guest)" } else { Warn "RabbitMQ ne repond pas encore sur le port 15672" }

# 3. Compilation (seulement si un jar manque)
Etape "3/5  Compilation"
$manquants = @()
foreach ($s in $Services) {
    if (-not (Test-Path (Join-Path $Root "$($s.Nom)\target\$($s.Nom)-1.0.0.jar"))) { $manquants += $s.Nom }
}
if ($manquants.Count -eq 0) {
    Ok "les $($Services.Count) jars existent deja"
} else {
    Warn "jars manquants : $($manquants -join ', ')"
    $mvn = (Get-Command mvn -ErrorAction SilentlyContinue)
    if (-not $mvn) { Erreur "Maven (mvn) est introuvable. Compilez une fois a la main : mvn -DskipTests package"; exit 1 }
    Info "compilation en cours (2 a 4 minutes), journal : journaux\build.log"
    Start-Process -FilePath $mvn.Source -ArgumentList '-B', '-DskipTests', 'package' -WorkingDirectory $Root -NoNewWindow -Wait `
        -RedirectStandardOutput (Join-Path $LogDir 'build.log') -RedirectStandardError (Join-Path $LogDir 'build-erreurs.log')
    $encore = @()
    foreach ($s in $Services) {
        if (-not (Test-Path (Join-Path $Root "$($s.Nom)\target\$($s.Nom)-1.0.0.jar"))) { $encore += $s.Nom }
    }
    if ($encore.Count -gt 0) { Erreur "compilation echouee, voir journaux\build-erreurs.log"; exit 1 }
    Ok "compilation terminee"
}

# 4. Services Java
Etape "4/5  Les 7 services Java"
foreach ($s in $Services) {
    $jar = Join-Path $Root "$($s.Nom)\target\$($s.Nom)-1.0.0.jar"
    if (PortOuvert $s.Port) {
        Warn "$($s.Nom) tourne deja (port $($s.Port))"
        continue
    }
    # le dossier de travail doit etre $Root : les bases H2 sont dans .\data
    Start-Process -FilePath $Java -ArgumentList '-jar', $jar -WorkingDirectory $Root -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $LogDir "$($s.Nom).log") `
        -RedirectStandardError  (Join-Path $LogDir "$($s.Nom)-erreurs.log")
    Info "$($s.Nom) lance (port $($s.Port))"
    if ($s.Nom -eq 'eureka-server') {
        if (Attendre { Repond 'http://127.0.0.1:8761/' } 90) { Ok "Eureka en ligne" } else { Warn "Eureka ne repond pas encore" }
    }
}

Info "attente des services..."
$tousPrets = $true
foreach ($s in $Services) {
    if (Attendre { PortOuvert $s.Port } 120) {
        Ok "$($s.Nom) repond sur $($s.Port)"
    } else {
        Erreur "$($s.Nom) ne repond pas, voir journaux\$($s.Nom).log"
        $tousPrets = $false
    }
}
if (-not $tousPrets) { Warn "un service au moins a echoue ; le site peut rester incomplet" }

# 4b. Attendre que la passerelle serve vraiment les donnees.
# Un port ouvert ne veut pas dire qu'Eureka a fini d'enregistrer les services :
# sans cette attente, la page s'ouvre avec l'erreur 503.
Etape "4b/5  Verification de la passerelle"
$apiPrete = Attendre { Repond 'http://localhost:8080/api/patients' } 180
if ($apiPrete) {
    Ok "la passerelle repond deja les donnees"
} else {
    Warn "la passerelle ne repond pas encore ; sur le site, cliquez sur Reessayer"
}

# 5. Site Angular
Etape "5/5  Site web"
if (PortOuvert 4200) {
    Ok "site deja lance"
} else {
    $frontLog = Join-Path $LogDir 'frontend.log'
    $env:NODE_OPTIONS = '--max-old-space-size=512'
    if (-not (Test-Path (Join-Path $FrontDir 'node_modules'))) {
        Info "installation des modules du site (1 a 3 minutes)"
        Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "npm install > `"$frontLog`" 2>&1" -WorkingDirectory $FrontDir -NoNewWindow -Wait
    }
    Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "npx ng serve --proxy-config proxy.conf.json > `"$frontLog`" 2>&1" -WorkingDirectory $FrontDir -WindowStyle Hidden
    if (Attendre { Repond 'http://localhost:4200/' } 180) { Ok "site en ligne : http://localhost:4200" } else { Erreur "le site ne repond pas, voir journaux\frontend.log" }
}

# Resume
Write-Host ""
Write-Host "  ------------------- ADRESSES -------------------" -ForegroundColor Magenta
Write-Host "   Site            http://localhost:4200"
Write-Host "   Passerelle      http://localhost:8080/api/..."
Write-Host "   Eureka          http://localhost:8761"
Write-Host "   RabbitMQ        http://127.0.0.1:15672   (guest / guest)"
Write-Host "   Journaux        $LogDir"
Write-Host "  ------------------------------------------------" -ForegroundColor Magenta
Write-Host ""
Write-Host "  Notifications en direct, dans un autre terminal :" -ForegroundColor Gray
Write-Host "    Get-Content -Wait -Tail 20 `"$LogDir\notifications-service.log`"" -ForegroundColor Gray
Write-Host ""
Write-Host "  Pour tout arreter : Arreter-SantePlus.cmd" -ForegroundColor Gray

if ($tousPrets -and $apiPrete) { Start-Process 'http://localhost:4200' }
