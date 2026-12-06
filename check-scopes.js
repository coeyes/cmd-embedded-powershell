// Headless scope check using VS Code's own bundled vscode-textmate.
// Run: set "ELECTRON_RUN_AS_NODE=1" &&"C:\Program Files\Microsoft VS Code\Code.exe" check-scopes.js <file.cmd>
// @ts-check
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');

const codeExe = path.dirname(process.execPath);
const appDir = fs.readdirSync(codeExe)
  .map((d) => path.join(codeExe, d, 'resources', 'app'))
  .find((p) => fs.existsSync(path.join(p, 'node_modules.asar')));
if (!appDir) throw new Error('VS Code resources/app not found next to ' + process.execPath);

const tm = require(path.join(appDir, 'node_modules.asar', 'vscode-textmate'));
const onig = require(path.join(appDir, 'node_modules.asar', 'vscode-oniguruma'));

/** @type {Record<string, string>} */
const grammars = {
  'source.batchfile': path.join(appDir, 'extensions/bat/syntaxes/batchfile.tmLanguage.json'),
  'source.powershell': path.join(appDir, 'extensions/powershell/syntaxes/powershell.tmLanguage.json'),
  'source.batchfile.embedded-powershell': path.join(__dirname, 'syntaxes/cmd-embedded-ps.tmLanguage.json'),
};

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('usage: check-scopes.js <file.cmd>');
  const wasm = fs.readFileSync(path.join(appDir, 'node_modules.asar.unpacked/vscode-oniguruma/release/onig.wasm'));
  await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
  const registry = new tm.Registry({
    onigLib: Promise.resolve({ createOnigScanner: (p) => new onig.OnigScanner(p), createOnigString: (s) => new onig.OnigString(s) }),
    loadGrammar: async (scope) => grammars[scope]
      ? tm.parseRawGrammar(fs.readFileSync(grammars[scope], 'utf8'), grammars[scope])
      : null,
    getInjections: (scope) => (scope === 'source.batchfile' ? ['source.batchfile.embedded-powershell'] : undefined),
  });
  const grammar = await registry.loadGrammar('source.batchfile');
  if (!grammar) throw new Error('batch grammar failed to load');

  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const marker = lines.findIndex((l) => /^#PS_BEGIN\s*$/.test(l));
  assert.ok(marker >= 0, 'no #PS_BEGIN line');

  let stack = tm.INITIAL;
  lines.forEach((line, i) => {
    const r = grammar.tokenizeLine(line, stack);
    stack = r.ruleStack;
    const inPs = r.tokens.every((t) => t.scopes.includes('meta.embedded.block.powershell'));
    if (i < marker) assert.ok(r.tokens.every((t) => !t.scopes.includes('meta.embedded.block.powershell')), `line ${i + 1} leaked into PS`);
    if (i > marker) assert.ok(inPs, `line ${i + 1} not PowerShell`);
    if (Math.abs(i - marker) <= 3 || i === lines.length - 1) {
      console.log(`${String(i + 1).padStart(3)} | ${line}`);
      for (const t of r.tokens) {
        const text = line.slice(t.startIndex, t.endIndex);
        if (text.trim()) console.log(`      ${JSON.stringify(text)} -> ${t.scopes.join(' ')}`);
      }
    }
  });
  console.log(`OK: lines 1-${marker} batch, line ${marker + 1} marker, lines ${marker + 2}-${lines.length} PowerShell`);
}

main().catch((e) => { console.error(e); process.exit(1); });
