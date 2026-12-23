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
    $gD = Grupo '¿Cómo quieres ver tu navegador?' 12 150 ($disenos | ForEach-Object { , @($_[0], "$($_[2]) - $($_[3])") }) 'clasico'
  }
  if (-not $Buscador) {
    $gB = Grupo '¿Qué buscador quieres usar?' 172 250 ($buscadoresInfo | ForEach-Object { , @($_[0], "$($bus[$_[0]]['nombre']) - $($_[1])") }) 'duckduckgo'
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


# En Windows Helium protege el buscador con una firma que no se puede escribir a mano (descarta lo que no la trae).
# Por eso el buscador se elige abriendo el propio navegador, oculto, y usando su página de ajustes: así lo guarda él, firmado.
function Elegir-Buscador($perfil, $nombre) {
  $chrome = Join-Path (Split-Path -Parent $aqui) 'chrome.exe'
  if (-not (Test-Path $chrome)) { return $false }
  $puerto = Get-Random -Minimum 20000 -Maximum 40000
  $p = Start-Process -FilePath $chrome -PassThru -WindowStyle Hidden -ArgumentList @('--headless=new', '--disable-gpu', '--no-first-run', '--lang=en-US',
    "--user-data-dir=$perfil", "--remote-debugging-port=$puerto", 'about:blank')
  try {
    $info = $null
    for ($i = 0; $i -lt 80 -and -not $info; $i++) { Start-Sleep -Milliseconds 500; try { $info = Invoke-RestMethod "http://127.0.0.1:$puerto/json/version" } catch {} }
    if (-not $info) { return $false }
    $t = Invoke-RestMethod -Method Put -Uri ("http://127.0.0.1:$puerto/json/new?" + [uri]::EscapeDataString('chrome://settings/search'))
    Start-Sleep -Seconds 4
    $js = "(async()=>{function* t(n){yield n;if(n.shadowRoot)for(const c of n.shadowRoot.children)yield* t(c);for(const c of n.children||[])yield* t(c)};" +
      "const f=q=>{for(const e of t(document.body))if(q(e))return e;return null};const x=e=>(e.innerText||e.textContent||'').trim();const esp=ms=>new Promise(r=>setTimeout(r,ms));" +
      "const espera=async q=>{let e=null;for(let i=0;i<40&&!e;i++){e=f(q);if(!e)await esp(500)}return e};" +
      "const b=await espera(e=>e.tagName==='CR-BUTTON'&&x(e)==='Change');if(!b)return 'ERR sin Change';b.click();" +
      "const op=await espera(e=>e.tagName==='CR-RADIO-BUTTON'&&x(e)===" + ($nombre | ConvertTo-Json -Compress) + ");if(!op)return 'ERR sin opcion';op.click();await esp(500);" +
      "const ok=await espera(e=>e.tagName==='CR-BUTTON'&&x(e)==='Set as default');if(!ok)return 'ERR sin boton';ok.click();await esp(2000);return 'ok';})()"
    $ws = New-Object System.Net.WebSockets.ClientWebSocket
    $null = $ws.ConnectAsync([uri]$t.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait(15000)
    $msg = @{ id = 1; method = 'Runtime.evaluate'; params = @{ expression = $js; returnByValue = $true; awaitPromise = $true } } | ConvertTo-Json -Depth 5 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
    $null = $ws.SendAsync((New-Object 'System.ArraySegment[byte]' -ArgumentList (, $bytes)), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait(15000)
    $buf = New-Object byte[] 65536
    $res = ''
    do {
      $r = $ws.ReceiveAsync((New-Object 'System.ArraySegment[byte]' -ArgumentList (, $buf)), [Threading.CancellationToken]::None).Result
      $res += [Text.Encoding]::UTF8.GetString($buf, 0, $r.Count)
    } until ($r.EndOfMessage)
    $ws.Dispose()
    Start-Sleep -Seconds 2
    if ($res -notmatch '"value":"ok"') { Write-Host "oweefly: intento fallido al elegir el buscador ($res)"; return $false }
    return $true
  } finally {
    & taskkill /PID $p.Id /T /F 2>&1 | Out-Null
    Start-Sleep -Seconds 2
  }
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
  Escribir $archivo $actual
  $estado = 'cambiado'
} else {
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $archivo) | Out-Null
  Escribir $archivo $prefs
  $estado = 'creado'
}
# El buscador: DuckDuckGo ya es el de fábrica, no hace falta tocar nada en un perfil nuevo
if ($b -and -not ($Buscador -eq 'duckduckgo' -and $estado -eq 'creado')) {
  $listo = $false
  for ($intento = 1; $intento -le 3 -and -not $listo; $intento++) {
    $listo = [bool](Elegir-Buscador $Perfil $b['nombre'] | Select-Object -Last 1)
  }
  if (-not $listo) { Write-Host 'oweefly: el buscador se queda el de fábrica (podrás cambiarlo en Ajustes).' }
}
Write-Host "oweefly: $estado | diseño: $(if ($Diseno) { $Diseno } else { 'de fábrica' }) | buscador: $(if ($Buscador) { $Buscador } else { 'de fábrica' })"
