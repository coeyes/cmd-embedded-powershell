@echo off
@REM Sample polyglot: the PowerShell part below the marker line is read from this same file.
setlocal
powershell -nop -ep bypass -c "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $m='#PS'+'_BEGIN'; & ([scriptblock]::Create($t.Substring($t.IndexOf($m)+$m.Length)))"
exit /b

#PS_BEGIN
$ErrorActionPreference = 'Stop'
$name = 'world'   # a comment
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Get-Greeting { param([string]$Who) "Hello, $Who" }
Write-Host (Get-Greeting $name)
