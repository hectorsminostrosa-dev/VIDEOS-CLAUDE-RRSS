# Genera PingSur.exe con el compilador que ya trae Windows (no instala nada).
$ErrorActionPreference = 'Stop'
$fw = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
$src = Join-Path $PSScriptRoot 'src'
& "$fw\csc.exe" /nologo /target:winexe /optimize+ /codepage:65001 `
  "/out:$PSScriptRoot\PingSur.exe" "/resource:$src\ventana.xaml,ventana.xaml" "/resource:$src\bienvenida.xaml,bienvenida.xaml" "/resource:$src\warp.png,warp.png" `
  "/lib:$fw,$fw\WPF" /r:PresentationCore.dll /r:PresentationFramework.dll /r:WindowsBase.dll `
  /r:System.Xaml.dll /r:System.Web.Extensions.dll /r:Microsoft.CSharp.dll /r:System.Core.dll `
  "$src\PingSur.cs" "$src\Warp.cs"
if ($LASTEXITCODE -ne 0) { throw 'La compilacion fallo' }
Get-Item "$PSScriptRoot\PingSur.exe" | Select-Object FullName, Length
