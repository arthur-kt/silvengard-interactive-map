# Silvengard Atlas v25 - download OFFLINE-AT-RUNTIME CC0 models at install time.
# Run once from the Atlas installation folder with Windows PowerShell 5.1+.
[CmdletBinding()]
param([switch]$Force)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root = Join-Path $PSScriptRoot 'app\dist\assets\external'
$manifest = Join-Path $root 'manifest-v25.json'
New-Item -ItemType Directory -Force -Path $root | Out-Null
$cache = Join-Path $PSScriptRoot 'pacotes-3d-cc0'
New-Item -ItemType Directory -Force -Path $cache | Out-Null
$packs = @(
  @{key='kenney-fantasy-town'; file='kenney_fantasy-town-kit_2.0.zip'; label='Kenney Fantasy Town Kit v2.0'; type='buildings'; url='https://opengameart.org/sites/default/files/kenney_fantasy-town-kit_2.0.zip'; page='https://kenney.nl/assets/fantasy-town-kit'},
  @{key='kenney-castle'; file='kenney_castle-kit.zip'; label='Kenney Castle Kit'; type='fortifications'; url='https://opengameart.org/sites/default/files/kenney_castle-kit.zip'; page='https://kenney.nl/assets/castle-kit'},
  @{key='quaternius-nature'; file='stylized_nature_megakitstandard.zip'; label='Quaternius Stylized Nature MegaKit Standard'; type='trees'; url='https://opengameart.org/sites/default/files/stylized_nature_megakitstandard.zip'; page='https://quaternius.com/packs/stylizednaturemegakit.html'},
  @{key='quaternius-medieval-village'; file='medieval_village_pack_-_dec_2020.zip'; label='Quaternius Medieval Village Pack 2020 - edificios completos'; type='completeBuildings'; url='https://opengameart.org/sites/default/files/medieval_village_pack_-_dec_2020.zip'; page='https://quaternius.com/packs/medievalvillage.html'}
)
$trees = New-Object 'System.Collections.Generic.List[object]'
$buildings = New-Object 'System.Collections.Generic.List[object]'
$fortifications = New-Object 'System.Collections.Generic.List[object]'
$installedSources = New-Object 'System.Collections.Generic.List[object]'
$issues = New-Object 'System.Collections.Generic.List[string]'
Add-Type -AssemblyName System.IO.Compression.FileSystem
foreach ($pack in $packs) {
  Write-Host "`n--- $($pack.label) ---" -ForegroundColor Cyan
  $zip = Join-Path $cache $pack.file
  if (-not (Test-Path -LiteralPath $zip)) {
    try {
      Write-Host "Baixando do site oficial ou espelho CC0: $($pack.url)"
      Invoke-WebRequest -Uri $pack.url -UseBasicParsing -OutFile $zip -TimeoutSec 120
    } catch {
      $issues.Add("$($pack.label): falha no download: $($_.Exception.Message)")
      Write-Warning "Nao consegui baixar $($pack.label). Pode copiar manualmente o ZIP original para '$zip' e executar novamente."
      if (Test-Path -LiteralPath $zip) {Remove-Item -LiteralPath $zip -Force}
      continue
    }
  }
  try {
    $src = [IO.Compression.ZipFile]::OpenRead($zip)
    foreach ($entry in $src.Entries) {
      $name = $entry.FullName.Replace('\','/')
      if ($name.StartsWith('/') -or $name.StartsWith('../') -or $name.Contains('/../') -or $name.Contains(':')) {
        throw "Arquivo ZIP com caminho inseguro: $name"
      }
    }
    $src.Dispose()
    $dir = Join-Path $root $pack.key
    if ($Force -and (Test-Path $dir)) {Remove-Item -Recurse -Force $dir}
    if (-not (Test-Path $dir)) {
      New-Item -ItemType Directory -Force -Path $dir | Out-Null
      Expand-Archive -LiteralPath $zip -DestinationPath $dir -Force
    }
    $all = @(Get-ChildItem -LiteralPath $dir -Recurse -File | Where-Object {$_.Extension -ieq '.glb' -or $_.Extension -ieq '.gltf' -or ($pack.type -eq 'completeBuildings' -and $_.Extension -ieq '.obj')} | Sort-Object FullName)
    # Prefer native GLBs; when a pack only has glTF + .bin / textures, keep its full extracted directory.
    $glbs = @($all | Where-Object {$_.Extension -ieq '.glb'})
    $gltfs = @($all | Where-Object {$_.Extension -ieq '.gltf'})
    $objs = @($all | Where-Object {$_.Extension -ieq '.obj'})
    $files = if ($pack.type -eq 'completeBuildings' -and $objs.Count -gt 0) {$objs} elseif ($glbs.Count -gt 0) {$glbs} else {$gltfs}
    Write-Host "Modelos 3D encontrados: $($files.Count)"
    foreach ($f in $files) {
      $relative = $f.FullName.Substring($root.Length+1).Replace('\','/')
      $safe = $relative -match '^[a-zA-Z0-9_./ -]+$' -and (-not $relative.Contains('..'))
      if (-not $safe) {continue}
      $name = [IO.Path]::GetFileNameWithoutExtension($f.Name)
      $path = 'assets/external/' + $relative
      if ($pack.type -eq 'trees') {
        if ($name -match '(?i)(tree|pine|spruce|oak|birch|maple|willow|cherry|blossom|fir|poplar)' -and $trees.Count -lt 25) {
          $trees.Add(@{name=$name;path=$path;source=$pack.key;roles=@('tree')})
        }
      } elseif ($pack.type -eq 'completeBuildings') {
        # OBJ includes complete houses and functional buildings, NOT standalone roofs/walls.
        $roles = New-Object 'System.Collections.Generic.List[string]'
        if ($name -match '(?i)(house|cottage|dwelling|home|hut)') { @('residence','manor','shop') | ForEach-Object {$roles.Add($_)} }
        elseif ($name -match '(?i)(inn|hotel)') {@('inn','tavern') | ForEach-Object {$roles.Add($_)}}
        elseif ($name -match '(?i)(tavern|pub)') {$roles.Add('tavern')}
        elseif ($name -match '(?i)(blacksmith|smith|forge|sawmill|mill)') {$roles.Add('workshop')}
        elseif ($name -match '(?i)(barracks|guardhouse)') {$roles.Add('barracks')}
        elseif ($name -match '(?i)(stable)') {$roles.Add('stables')}
        elseif ($name -match '(?i)(market|shop|stall)') {$roles.Add('shop')}
        if ($roles.Count -gt 0 -and $buildings.Count -lt 24) {$buildings.Add(@{name=$name;path=$path;source=$pack.key;roles=@($roles.ToArray())})}
      } elseif ($pack.type -eq 'buildings') {
        $roles = New-Object 'System.Collections.Generic.List[string]'
        if ($name -match '(?i)(house|building|home|townhouse|residential|hut|cottage)') {
          @('residence','manor','shop','inn','tavern','workshop','warehouse') | ForEach-Object {$roles.Add($_)}
        } else {
          if ($name -match '(?i)(complete[-_ ]?shop|complete[-_ ]?store|full[-_ ]?market)') {$roles.Add('shop')}
          if ($name -match '(?i)(complete[-_ ]?inn|complete[-_ ]?hotel)') {$roles.Add('inn')}
          if ($name -match '(?i)(complete[-_ ]?tavern|complete[-_ ]?pub)') {$roles.Add('tavern')}
          if ($name -match '(?i)(complete[-_ ]?forge|complete[-_ ]?smith|full[-_ ]?workshop)') {$roles.Add('workshop')}
          if ($name -match '(?i)(complete[-_ ]?warehouse|full[-_ ]?barn)') {$roles.Add('warehouse')}
          if ($name -match '(?i)(complete[-_ ]?stable)') {$roles.Add('stables')}
          if ($name -match '(?i)(complete[-_ ]?temple|full[-_ ]?church|full[-_ ]?chapel)') {$roles.Add('temple')}
          if ($name -match '(?i)(complete[-_ ]?barrack)') {$roles.Add('barracks')}
        }
        if ($roles.Count -gt 0 -and $buildings.Count -lt 24) {
          $buildings.Add(@{name=$name;path=$path;source=$pack.key;roles=@($roles.ToArray())})
        }
      } else {
        if ($name -match '(?i)(tower|gate|wall|castle|battlement|bridge|fort|keep)' -and $fortifications.Count -lt 24) {
          $fortifications.Add(@{name=$name;path=$path;source=$pack.key;roles=@('fortification')})
        }
      }
    }
    $installedSources.Add(@{name=$pack.label;source=$pack.page;download=$pack.url;license='CC0-1.0';sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash;modelsFound=$files.Count})
  } catch {
    $issues.Add("$($pack.label): $($_.Exception.Message)")
    Write-Warning "Problema ao preparar $($pack.label): $($_.Exception.Message)"
  }
}
$ready = ($trees.Count -gt 0 -or $buildings.Count -gt 0)
$data = [ordered]@{
  version=25;installed=$ready;license='CC0-1.0';trees=@($trees.ToArray());buildings=@($buildings.ToArray());fortifications=@($fortifications.ToArray());sources=@($installedSources.ToArray());issues=@($issues.ToArray())
}
if (Test-Path $manifest) {Copy-Item $manifest ($manifest + '.bak') -Force}
$data | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $manifest -Encoding UTF8
Write-Host "`nInstalacao concluida. Arvores: $($trees.Count), edificios: $($buildings.Count), pecas de fortificacao: $($fortifications.Count)" -ForegroundColor Green
Write-Host "Modelos serao carregados apenas em 'Ver no local'. Depois da instalacao, o jogo funciona sem internet."
if (-not $ready) {Write-Warning "Nenhum modelo externo utilizavel. Verifique a conexao, ou coloque ZIPs originais na pasta pacotes-3d-cc0 e execute novamente.";exit 1}
