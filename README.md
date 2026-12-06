# CMD Embedded PowerShell

Syntax highlighting for single-file `.cmd` / `.bat` scripts that carry their own PowerShell code.

Everything above a line that is exactly `#PS_BEGIN` stays Batch. Everything from the next line to the end of the file is highlighted with VS Code's built-in PowerShell grammar.

```bat
@echo off
powershell -nop -ep bypass -c "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $m='#PS'+'_BEGIN'; & ([scriptblock]::Create($t.Substring($t.IndexOf($m)+$m.Length)))"
exit /b

#PS_BEGIN
$name = 'world'
Write-Host "Hello, $name"
```

The cmd part reads its own file, cuts it at the marker and runs the rest as a PowerShell script block. The marker string is split (`'#PS'+'_BEGIN'`) so `IndexOf` does not match the loader line itself.

## How it works

- An injection grammar into `source.batchfile` (priority `L:`) starts at `^#PS_BEGIN\s*$` and never ends, so the region runs to EOF.
- Tokens inside get `meta.embedded.block.powershell source.powershell`, so themes color them as PowerShell.
- No dependencies: it reuses the PowerShell grammar that ships with VS Code.

## Limits

- Highlighting only. No PowerShell IntelliSense, diagnostics or formatting; the file's language mode stays `Batch`.
- The marker must start at column 0 with nothing else on the line (trailing spaces are fine).
- One region per file: the PowerShell part always runs to the end of the file.

## Checking the scopes

`check-scopes.js` (in the repository, not the package) tokenizes a file with VS Code's own bundled `vscode-textmate` and asserts that lines before the marker are Batch and lines after it are PowerShell:

```bat
set "ELECTRON_RUN_AS_NODE=1" && "C:\Program Files\Microsoft VS Code\Code.exe" check-scopes.js sample.cmd
```

## License

MIT
