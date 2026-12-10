import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = process.cwd();
const hermesInstall = pkg => `hermes plugins install "https://github.com/memtomem/memtomem#packages/${pkg}" --ref `;
const mutateHermesRef = (file, pkg, replace) => async d => { const sha=JSON.parse(await readFile(path.join(d,'src/data/docs-contract.json'),'utf8')).sourceSnapshots.coreMain; const p=path.join(d,file); const before=await readFile(p,'utf8'); const after=before.replace(hermesInstall(pkg)+sha, replace(hermesInstall(pkg), sha)); assert.notEqual(after,before); await writeFile(p,after); };
const hermesRefMutations = [];
for (const [file, pkg] of [['src/content/docs/ko/guides/connect-ai-client.md','memtomem-hermes-plugin'],['src/content/docs/guides/connect-ai-client.md','memtomem-hermes-memory']]) {
  for (const [kind, replace] of [
    ['stale', (cmd) => cmd+'0'.repeat(40)],
    ['removed', (cmd) => cmd.replace(/ --ref $/, '')],
    ['shortened', (cmd, sha) => cmd+sha.slice(0, 12)],
    ['tag', (cmd) => cmd+'v0.6.8'],
  ]) hermesRefMutations.push([`${kind} Hermes ${pkg} commit pin`, mutateHermesRef(file, pkg, replace)]);
}
// Both install commands stay correct; only the every-ref rule can catch this.
const extraHermesRef = form => async d => { const p=path.join(d,'src/content/docs/guides/connect-ai-client.md'); const before=await readFile(p,'utf8'); const after=before.replace('`hermes mcp list` shows only', 'Reinstall with '+form+'. `hermes mcp list` shows only'); assert.notEqual(after,before); await writeFile(p,after); };
for (const [name, mutate, expected] of [
['missing mirror', async d => { await rm(path.join(d, 'src/content/docs/ko/ltm/overview.md')); }],
['unknown setting', async d => { const p=path.join(d,'src/content/docs/ltm/configuration.md'); await writeFile(p,(await readFile(p,'utf8'))+'\n| `MEMTOMEM_FAKE` | unknown | `false` |\n'); }],
['STM setting on the LTM page', async d => { const p=path.join(d,'src/content/docs/ko/ltm/configuration.md'); await writeFile(p,(await readFile(p,'utf8'))+'\n| `MEMTOMEM_STM_PROXY__CACHE__ENABLED` | moved | `true` |\n'); }, /stm environment rows on the ltm page: MEMTOMEM_STM_PROXY__CACHE__ENABLED/],
...hermesRefMutations,
...['`--ref 0000000000000000000000000000000000000000`', "--ref '0000000000000000000000000000000000000000'", '--ref "0000000000000000000000000000000000000000"', '--ref=0000000000000000000000000000000000000000', '(--ref 0000000000000000000000000000000000000000)'].map(form => [`extra stale Hermes ref ${form}`, extraHermesRef(form), /Hermes commit 0{40} is not the release commit/]),
...['src/content/docs/guides/connect-ai-client.md', 'src/content/docs/ko/guides/connect-ai-client.md'].map(file => [`longer Claude automation version in ${file}`, async d => { const p=path.join(d,file); const before=await readFile(p,'utf8'); const after=before.replaceAll('0.3.27', '0.3.270'); assert.notEqual(after, before); await writeFile(p, after); }, /Claude automation plugin version 0\.3\.27/]),
['stale Claude automation Core in the contract', async d => { const p=path.join(d,'src/data/docs-contract.json'); const c=JSON.parse(await readFile(p,'utf8')); c.claudeAutomationPlugin.bundledCore='0.7.4'; await writeFile(p, JSON.stringify(c, null, 2)); }, /Claude automation plugin is reviewed for Core 0\.7\.4/],
['missing Hermes coexistence rule', async d => { const p=path.join(d,'src/content/docs/guides/connect-ai-client.md'); await writeFile(p,(await readFile(p,'utf8')).replaceAll('mcp_servers.memtomem-local','mcp_servers.other')); }],
// Landing copy is JSON: the pin goes inside a string value so the file stays valid JSON.
...['src/content/landing/en.json', 'src/content/landing/ko.json'].map(file => [`stale pin in ${file}`, async d => { const p=path.join(d,file); const copy=JSON.parse(await readFile(p,'utf8')); copy.hero.sub+=' Run uv tool install memtomem==0.6.8.'; await writeFile(p, JSON.stringify(copy, null, '\t')); }, new RegExp(`${file}: stale pin memtomem==0\\.6\\.8`)]),
...['src/components/landing/InstallTabs.astro'].map(file => [`stale pin in ${file}`, async d => { const p=path.join(d,file); await writeFile(p,(await readFile(p,'utf8'))+'\n<!-- uv tool install memtomem==0.6.8 -->\n'); }, new RegExp(`${file}: stale pin memtomem==0\\.6\\.8`)]),
...['src/content/docs/guides/connect-ai-client.md', 'src/content/docs/ko/guides/connect-ai-client.md'].map(file => [`suffixed guide plugin command in ${file}`, async d => { const p=path.join(d,file); const before=await readFile(p,'utf8'); const after=before.replace('codex plugin add memtomem@memtomem\n', 'codex plugin add memtomem@memtomem-x\n'); assert.notEqual(after,before); await writeFile(p,after); }, new RegExp(`${file}: Codex CLI install block has no line equal to codex plugin add memtomem@memtomem`)]),
['guide install block with a longer tilde closing fence', async d => { const p=path.join(d,'src/content/docs/ko/guides/connect-ai-client.md'); const before=await readFile(p,'utf8'); const after=before.replace('```bash\ncodex plugin marketplace add memtomem/memtomem\ncodex plugin add memtomem@memtomem\n```', '~~~bash\ncodex plugin marketplace add memtomem/memtomem\ncodex plugin add memtomem@memtomem-x\n~~~~\n\n```bash\ncodex plugin add memtomem@memtomem\n```'); assert.notEqual(after,before); await writeFile(p,after); }, /ko\/guides\/connect-ai-client\.md: Codex CLI install block has no line equal to codex plugin add memtomem@memtomem/],
['guide install command fixed only in a later example', async d => { const p=path.join(d,'src/content/docs/guides/connect-ai-client.md'); const before=await readFile(p,'utf8'); const after=before.replace('codex plugin add memtomem@memtomem\n', 'codex plugin add memtomem@memtomem-x\n').replace('Restart Codex after changing the file.', 'Restart Codex after changing the file.\n\n```bash\ncodex plugin add memtomem@memtomem\n```'); assert.notEqual(after,before); await writeFile(p,after); }, /connect-ai-client\.md: Codex CLI install block has no line equal to codex plugin add memtomem@memtomem/],
...['uvx --from memtomem memtomem-server', 'uvx --python 3.12 --from memtomem[onnx] memtomem-server', "uvx --python 3.12 --isolated --from 'memtomem[all]' memtomem-server", "uvx --python 3.12 --from 'memtomem[onnx, web]' memtomem-server", "uvx --python 3.12 --from 'memtomem[all]==0.7.*' memtomem-server"].map(form => [`floating uvx launch ${form}`, async d => { const p=path.join(d,'src/content/docs/guides/connect-ai-client.md'); await writeFile(p,(await readFile(p,'utf8'))+'\n```bash\n'+form+'\n```\n'); }, /floating uvx memtomem registration remains/]),
...['src/content/docs/guides/connect-ai-client.md', 'src/content/docs/ko/guides/connect-ai-client.md'].map(file => [`floating OpenCode array in ${file}`, async d => { const p=path.join(d,file); const before=await readFile(p,'utf8'); const after=before.replace(/"memtomem\[all\]==[\d.]+", "memtomem-server"/, '"memtomem[all]", "memtomem-server"'); assert.notEqual(after,before); await writeFile(p,after); }, /floating uvx memtomem registration remains in an argument array/]),
['invalid JSON example', async d => { const p=path.join(d,'src/content/docs/ltm/overview.md'); await writeFile(p,(await readFile(p,'utf8'))+'\n```json\n{"broken": }\n```\n'); }],
]) test('full checker rejects '+name, async () => {
const dir=await mkdtemp(path.join(tmpdir(),'site-contract-'));
try { await cp(path.join(root,'src'),path.join(dir,'src'),{recursive:true}); await cp(path.join(root,'astro.config.mjs'),path.join(dir,'astro.config.mjs')); await mutate(dir); const result=spawnSync(process.execPath,[path.join(root,'scripts/check-doc-contract.mjs')],{cwd:dir,encoding:'utf8'}); assert.equal(result.status,1,result.stdout+result.stderr); assert.match(result.stderr,/Documentation contract failed/); if (expected) assert.match(result.stderr, expected); } finally { await rm(dir,{recursive:true,force:true}); }
});
for(const [name,href] of [['route','/absent/'],['fragment','#absent']]) test('built checker rejects missing '+name,async()=>{ const dir=await mkdtemp(path.join(tmpdir(),'site-links-')); try { await mkdir(path.join(dir,'dist')); await writeFile(path.join(dir,'dist/index.html'),'<html><a href="'+href+'">broken</a></html>'); const result=spawnSync(process.execPath,[path.join(root,'scripts/check-built-links.mjs')],{cwd:dir,encoding:'utf8'}); assert.equal(result.status,1); assert.match(result.stderr,new RegExp('missing '+name)); } finally { await rm(dir,{recursive:true,force:true}); } });
const builtCdn = async files => { const dir=await mkdtemp(path.join(tmpdir(),'site-cdn-')); try { for (const [file, body] of Object.entries(files)) { await mkdir(path.dirname(path.join(dir,'dist',file)),{recursive:true}); await writeFile(path.join(dir,'dist',file),body); } return spawnSync(process.execPath,[path.join(root,'scripts/check-built-cdn.mjs')],{cwd:dir,encoding:'utf8'}); } finally { await rm(dir,{recursive:true,force:true}); } };
for (const [name, file, body, host] of [
['script tag', 'index.html', '<html><script src="https://cdn.jsdelivr.net/npm/x@1/x.js"></script></html>', 'cdn.jsdelivr.net'],
['CSS import', '_astro/common.css', "@import url('https://fonts.googleapis.com/css2?family=Inter');", 'fonts.googleapis.com'],
['JS module import', '_astro/app.js', 'import("https://esm.sh/react@18")', 'esm.sh'],
['mirror subdomain', 'ko/index.html', '<link rel="stylesheet" href="https://fastly.jsdelivr.net/npm/y.css">', 'fastly.jsdelivr.net'],
['uppercase host', 'index.html', '<img src="HTTPS://UNPKG.COM/z.svg">', 'UNPKG.COM'],
['runtime JSON', 'config.json', '{"theme":"https://cdn.jsdelivr.net/x.css"}', 'cdn.jsdelivr.net'],
['XML stylesheet', 'feed.xml', '<?xml-stylesheet href="https://cdnjs.cloudflare.com/a.xsl"?>', 'cdnjs.cloudflare.com'],
['root-dot host', 'index.html', '<script src="https://unpkg.com./x.js"></script>', 'unpkg.com'],
['HTML after a NUL byte', 'index.html', '<!--\0--><script src="https://cdn.jsdelivr.net/x.js"></script>', 'cdn.jsdelivr.net'],
['CSS after a NUL byte', '_astro/a.css', "/*\0*/@import url('https://fonts.gstatic.com/a.css');", 'fonts.gstatic.com'],
['sitemap stylesheet', 'sitemap-0.xml', '<?xml-stylesheet href="https://cdnjs.cloudflare.com/a.xsl" type="text/xsl"?>', 'cdnjs.cloudflare.com'],
['plain-text mention', 'llms-full.txt', 'Avoid cdn.jsdelivr.net imports.', 'cdn.jsdelivr.net'],
]) test('built CDN checker rejects '+name, async () => { const result=await builtCdn({ [file]: body }); assert.equal(result.status,1,result.stdout+result.stderr); assert.ok(result.stderr.includes(file+':1: '+host), result.stderr); });
test('built CDN checker passes first-party output, lookalike hosts, and binaries', async () => { const result=await builtCdn({ 'index.html': '<html><link rel="canonical" href="https://memtomem.com/"><script src="/_astro/app.js"></script></html>', '_astro/app.js': 'const notCdn = "https://github.com/memtomem/memtomem"; const prefixed = "https://notunpkg.com/a.js"; const suffixed = "https://unpkg.community/a.js"; const dotted = "https://unpkg.com.example.org/a.js";', 'font.woff2': Buffer.from([0, 0xff, 0x00, 0x7f, 0x80]) }); assert.equal(result.status,0,result.stdout+result.stderr); assert.match(result.stdout,/External CDN check passed across 3 files/); });
