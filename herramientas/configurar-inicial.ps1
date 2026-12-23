# Bienvenida de oweefly para Windows: deja elegido el diseño del navegador y el buscador.
# Escribe las preferencias del perfil ANTES de abrir el navegador, así Helium las respeta desde el primer arranque.
# Uso:  powershell -ExecutionPolicy Bypass -File configurar-inicial.ps1 -Perfil CARPETA [-Diseno clasico|compacto|vertical|dinamico]
#         [-Buscador duckduckgo|brave|startpage|ecosia|qwant|kagi|bing|google] [-Silencioso] [-Forzar]
# Sin opciones pregunta con una ventana. Si el perfil ya existe no toca nada, salvo con -Forzar (solo cambia diseño y buscador).
param(
  [Parameter(Mandatory = $true)][string]$Perfil,
  [string]$Diseno,
  [string]$Buscador,
  [switch]$Silencioso,
  [switch]$Forzar
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = 100MB
$json.RecursionLimit = 100
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
function Leer($archivo) { $json.DeserializeObject([System.IO.File]::ReadAllText($archivo, [System.Text.Encoding]::UTF8)) }
function Escribir($archivo, $objeto) {
  [System.IO.File]::WriteAllText($archivo, $json.Serialize($objeto), (New-Object System.Text.UTF8Encoding $false))
}

$disenos = @(
  @('clasico', 0, 'Clásico', 'pestañas arriba, direcciones debajo'),
  @('compacto', 1, 'Compacto', 'pestañas y direcciones en una fila'),
  @('vertical', 2, 'Vertical', 'pestañas en una columna lateral'),
  @('dinamico', 3, 'Dinámico', 'barra que se adapta al navegar'))
$buscadoresInfo = @(
  @('duckduckgo', 'privado, sin seguimiento'), @('brave', 'privado, con su propio índice'),
  @('startpage', 'resultados de Google sin que te rastreen'), @('ecosia', 'planta árboles con sus ganancias'),
  @('qwant', 'europeo y privado'), @('kagi', 'de pago, sin anuncios'), @('bing', 'el de Microsoft'), @('google', 'el más usado'))

$archivo = Join-Path $Perfil 'Default\Preferences'
$existe = Test-Path $archivo
if ($existe -and -not $Forzar) { exit 0 }
if ($existe -and $Forzar) {
  $ocupado = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*user-data-dir=*$([IO.Path]::GetFileName($Perfil.TrimEnd('\')))*" }
  if ($ocupado) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show('Cierra oweefly antes de cambiar el diseño o el buscador.', 'oweefly') | Out-Null
    exit 1
  }
}

# Ventana con dos listas de opciones
if (-not $Silencioso -and ((-not $Diseno) -or (-not $Buscador))) {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  $bus = Leer (Join-Path $aqui 'buscadores.json')
  $f = New-Object System.Windows.Forms.Form
  $f.Text = 'oweefly'; $f.StartPosition = 'CenterScreen'; $f.FormBorderStyle = 'FixedDialog'
  $f.MaximizeBox = $false; $f.MinimizeBox = $false; $f.ClientSize = New-Object System.Drawing.Size(520, 470); $f.TopMost = $true
  $f.Font = New-Object System.Drawing.Font('Segoe UI', 10)
  function Grupo($titulo, $y, $alto, $items, $defecto) {
    $g = New-Object System.Windows.Forms.GroupBox
    $g.Text = $titulo; $g.Location = New-Object System.Drawing.Point(15, $y); $g.Size = New-Object System.Drawing.Size(490, $alto)
    $yy = 26
    foreach ($it in $items) {
      $r = New-Object System.Windows.Forms.RadioButton
      $r.Text = $it[1]; $r.Tag = $it[0]; $r.AutoSize = $true; $r.Location = New-Object System.Drawing.Point(15, $yy)
      if ($it[0] -eq $defecto) { $r.Checked = $true }
      $g.Controls.Add($r); $yy += 26
    }
    $f.Controls.Add($g); return $g
  }
  $gD = $null; $gB = $null
  if (-not $Diseno) {
    $gD = Grupo '¿Cómo quieres ver tu navegador?' 12 150 ($disenos | ForEach-Object { , @($_[0], "$($_[2]) — $($_[3])") }) 'clasico'
  }
  if (-not $Buscador) {
    $gB = Grupo '¿Qué buscador quieres usar?' 172 250 ($buscadoresInfo | ForEach-Object { , @($_[0], "$($bus[$_[0]]['nombre']) — $($_[1])") }) 'duckduckgo'
  }
  $ok = New-Object System.Windows.Forms.Button
  $ok.Text = 'Aceptar'; $ok.DialogResult = 'OK'; $ok.Location = New-Object System.Drawing.Point(410, 430); $ok.Size = New-Object System.Drawing.Size(95, 30)
  $f.Controls.Add($ok); $f.AcceptButton = $ok
  $nota = New-Object System.Windows.Forms.Label
  $nota.Text = 'Se puede cambiar después en Ajustes.'; $nota.AutoSize = $true; $nota.Location = New-Object System.Drawing.Point(15, 437)
  $f.Controls.Add($nota)
  if ($f.ShowDialog() -ne 'OK') { exit 0 }
  if ($gD) { $Diseno = ($gD.Controls | Where-Object { $_.Checked } | Select-Object -First 1).Tag }
  if ($gB) { $Buscador = ($gB.Controls | Where-Object { $_.Checked } | Select-Object -First 1).Tag }
}

$prefs = Leer (Join-Path $aqui 'ajustes-base.json')
$nav = $prefs['helium']['browser']
if ($Diseno) {
  $valor = ($disenos | Where-Object { $_[0] -eq $Diseno } | Select-Object -First 1)[1]
  $nav['layout'] = $valor
  if ($valor -eq 2) { $nav['vertical_right_aligned'] = $true } else { $null = $nav.Remove('vertical_right_aligned') }
}
$b = $null
if ($Buscador) {
  $b = (Leer (Join-Path $aqui 'buscadores.json'))[$Buscador]
  if (-not $b) { Write-Error "Buscador desconocido: $Buscador"; exit 2 }
}

if ($existe) {
  $actual = Leer $archivo
  if ($Diseno) {
    if (-not $actual.ContainsKey('helium')) { $actual['helium'] = @{} }
    if (-not $actual['helium'].ContainsKey('browser')) { $actual['helium']['browser'] = @{} }
    $actual['helium']['browser']['layout'] = $nav['layout']
    if ($nav.ContainsKey('vertical_right_aligned')) { $actual['helium']['browser']['vertical_right_aligned'] = $true }
    else { $null = $actual['helium']['browser'].Remove('vertical_right_aligned') }
  }
  if ($b) {
    $actual['default_search_provider'] = @{ guid = $b['guid'] }
    $actual['default_search_provider_data'] = @{ template_url_data = $b['template_url_data'] }
  }
  Escribir $archivo $actual
  $estado = 'cambiado'
} else {
  if ($b) {
    $prefs['default_search_provider'] = @{ guid = $b['guid'] }
    $prefs['default_search_provider_data'] = @{ template_url_data = $b['template_url_data'] }
  }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $archivo) | Out-Null
  Escribir $archivo $prefs
  $estado = 'creado'
}
Write-Output "oweefly: $estado | diseño: $(if ($Diseno) { $Diseno } else { 'de fábrica' }) | buscador: $(if ($Buscador) { $Buscador } else { 'de fábrica' })"
