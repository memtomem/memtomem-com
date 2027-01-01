import assert from 'node:assert/strict';

// Superseded upstream releases (Core, STM, Claude plugin, OpenCode plugin).
// Matched on a version boundary so a prefix like 0.1.2 does not flag
// historical notes about v0.1.23/v0.1.25, while a version that ends a
// sentence ("v0.6.4.") still matches. Single source of truth: the
// document contract checker imports this list too.
// The match ignores which package a version belongs to, so a version that
// any package in the contract currently ships must not be listed (0.3.11 was
// a Core release and later the OpenCode plugin); a test enforces this.
// 0.6.8 stays out: the docs truthfully date features to it ("0.6.8 or later").
// 0.6.12 stays out for the same reason: the upgrade checks in ltm/cli.md date
// the PKCS#8 write guard to it ("before 0.6.12"). stalePins() still rejects a
// leftover 0.6.12 install pin or release link.
// 0.7.5 and 0.7.7 stay out for the same package-agnostic historical-dating
// reasons ("since 0.7.5", "From before 0.7.5", "Since 0.7.7"); stalePins()
// rejects leftover 0.7.5/0.7.7 pins and tagged GitHub URLs.
// 0.7.8, 0.7.9 and 0.7.10 stay out too: the docs date features to all three
// ("since 0.7.9", "0.7.8 or later", "From before 0.7.10"), and a use case
// records a run on STM 0.7.10. stalePins() rejects leftover Core 0.7.10 and
// STM 0.7.10 pins and tagged GitHub URLs.
// 0.7.13 stays out: the docs date handoff `list` to it and record runs on it
// ("(0.7.13)", "From before 0.7.13", "ran on … memtomem 0.7.13"); stalePins()
// rejects leftover 0.7.13 pins and tagged GitHub URLs.
// 0.7.17 stays out: the docs date features to it ("Since 0.7.17", "From before
// 0.7.17"). 0.8.0 stays out: it is the current Core release, and the STM docs
// date features to STM 0.8.0. stalePins() rejects leftover Core 0.7.17 and STM
// 0.8.0 pins and tagged GitHub URLs.
// 0.8.5 stays out: the STM docs date features to it ("Since 0.8.5").
// stalePins() rejects leftover STM 0.8.5 pins and tagged GitHub URLs.
// 0.3.33 was a superseded OpenCode plugin release; it is out because the Claude
// Code automation plugin now ships that number.
export const STALE_VERSIONS = ['0.3.10', '0.3.12', '0.1.38', '0.1.39', '0.1.40', '0.1.41', '0.1.2', '0.3.3', '0.5.0', '0.4.0', '0.6.4', '0.5.2', '0.5.6', '0.3.6', '0.6.7', '0.5.9', '0.3.9', '0.6.1', '0.5.14', '0.3.11', '0.5.18', '0.3.15', '0.5.23', '0.3.20', '0.5.25', '0.3.22', '0.5.28', '0.3.25', '0.5.31', '0.3.19', '0.5.36', '0.3.23', '0.3.32', '0.5.37', '0.3.24', '0.5.44', '0.3.40', '0.3.27', '0.5.55', '0.3.31', '0.3.47'];

export function staleVersionPattern(version) {
  return new RegExp(`(?<![\\d.])${version.replace(/\./g, '\\.')}(?!\\d|\\.\\d)`);
}

// Install pins and release links must name the current version of their own
// package. STALE_VERSIONS cannot catch a leftover `memtomem==0.6.8`, because
// prose may truthfully date features to 0.6.8; a pin never may.
const VERSION = String.raw`(\d+\.\d+\.\d+(?:[-+.]?[0-9A-Za-z]+)*)`;
const REPO = String.raw`(memtomem-stm|memtomem)`;
const PIN_FORMS = [
  [new RegExp(String.raw`(?<![\w.-])${REPO}(?:\[[^\]\s]*\])?==${VERSION}`, 'gi'), 'repo'],
  [new RegExp(String.raw`github\.com/memtomem/${REPO}(?:\.git)?@v${VERSION}`, 'gi'), 'repo'],
  [new RegExp(String.raw`github\.com/memtomem/${REPO}/(?:blob|tree)/v${VERSION}`, 'gi'), 'repo'],
  [new RegExp(String.raw`raw\.githubusercontent\.com/memtomem/${REPO}/v${VERSION}`, 'gi'), 'repo'],
  // Only `mm upgrade` takes a numeric --version on this site, so every one is Core's.
  [new RegExp(String.raw`(?<![\w-])--version(?:=|[\s\\]+)["']?${VERSION}["']?`, 'g'), 'core'],
  [new RegExp(String.raw`(?<![\w.-])opencode-memtomem@${VERSION}`, 'gi'), 'opencode'],
];

export function stalePins(text, contract, sdkVersion) {
  const current = { memtomem: sdkVersion ?? contract.core.version, 'memtomem-stm': contract.stm.version, core: contract.core.version, opencode: contract.opencode.version };
  const found = [];
  for (const [pattern, kind] of PIN_FORMS) {
    for (const match of text.matchAll(pattern)) {
      const [pin, repo, version] = kind === 'repo' ? match : [match[0], kind, match[1]];
      if (version.toLowerCase() !== current[repo.toLowerCase()]) found.push(pin);
    }
  }
  return found;
}

// Sentences that state the current Core release. Dated prose elsewhere may name
// an older one (0.7.13 is kept out of STALE_VERSIONS for that), so these lines are
// checked by position instead. The capture is the whole version token.
const LABEL_VERSION = '([0-9][0-9A-Za-z._+-]*)';
export const CURRENT_CORE_LABELS = [
  ['ltm/cli.md', 'CLI reference target', new RegExp('^> [^\\n]*?memtomem v' + LABEL_VERSION, 'm')],
  ['ltm/cli.md', 'installed binary', new RegExp('installed ' + LABEL_VERSION + ' binary')],
  ['ltm/cli.md', '-y note', new RegExp('In v' + LABEL_VERSION + ', `-y` is accepted')],
  ['ltm/overview.md', 'latest release', /\*\*Latest release\*\* \| `([^`]*)`/],
  ['ltm/configuration.md', 'configuration surface', new RegExp('`memtomem` ' + LABEL_VERSION + ' configuration surface')],
  ['ltm/mcp-tools.md', 'registry release', new RegExp('The v' + LABEL_VERSION + ' registry has')],
  ['ko/ltm/cli.md', 'CLI reference target', new RegExp('^> [^\\n]*?memtomem v' + LABEL_VERSION, 'm')],
  ['ko/ltm/cli.md', '-y note', new RegExp('`-y`는 v' + LABEL_VERSION + '에서')],
  ['ko/ltm/overview.md', 'latest release', /\*\*최신 릴리스\*\* \| `([^`]*)`/],
  ['ko/ltm/mcp-tools.md', 'registry release', new RegExp('^v' + LABEL_VERSION + '은 현재 도구', 'm')],
  ['ko/ltm/configuration.md', 'configuration surface', new RegExp('`memtomem` ' + LABEL_VERSION + '이 지원하는')],
  ['zh-cn/ltm/cli.md', 'CLI reference target', new RegExp('^> [^\\n]*?memtomem v' + LABEL_VERSION, 'm')],
  ['zh-cn/ltm/cli.md', 'installed binary', new RegExp('已安装的 ' + LABEL_VERSION + ' 程序')],
  ['zh-cn/ltm/cli.md', '-y note', new RegExp('在 v' + LABEL_VERSION + ' 中，`-y`')],
  ['zh-cn/ltm/overview.md', 'latest release', /\*\*最新版本\*\* \| `([^`]*)`/],
  ['zh-cn/ltm/configuration.md', 'configuration surface', new RegExp('覆盖 `memtomem` ' + LABEL_VERSION + ' 的全部配置项')],
  ['zh-cn/ltm/mcp-tools.md', 'registry release', new RegExp('^v' + LABEL_VERSION + ' 的注册表', 'm')],
  ['ja/ltm/cli.md', 'CLI reference target', new RegExp('^> [^\\n]*?memtomem v' + LABEL_VERSION, 'm')],
  ['ja/ltm/cli.md', 'installed binary', new RegExp('インストール済みの ' + LABEL_VERSION + ' が受け付ける')],
  ['ja/ltm/cli.md', '-y note', new RegExp('^v' + LABEL_VERSION + ' では、`-y`', 'm')],
  ['ja/ltm/overview.md', 'latest release', /\*\*最新リリース\*\* \| `([^`]*)`/],
  ['ja/ltm/configuration.md', 'configuration surface', new RegExp('`memtomem` ' + LABEL_VERSION + ' のすべての設定項目')],
  ['ja/ltm/mcp-tools.md', 'registry release', new RegExp('^v' + LABEL_VERSION + ' のレジストリ', 'm')],
];

export function validateUpstream(snapshot, contract, sources, sdkVersions = {}) {
  const errors = [];
  const same = (actual, expected, label) => {
    try { assert.deepEqual(actual, expected); } catch { errors.push(label); }
  };
  for (const kind of ['core', 'stm']) {
    same(snapshot[kind].commit, contract.sourceSnapshots[kind + 'Main'], kind + ' source pin mismatch');
    for (const locale of ['', 'ko/', 'zh-cn/', 'ja/']) {
      const config = sources[`src/content/docs/${locale}${kind === 'core' ? 'ltm' : 'stm'}/configuration.md`] || '';
      const rows = [...config.matchAll(/^\| `(MEMTOMEM_[A-Z0-9_]+)` \| (.*) \| `(.*)` \|$/gm)];
      for (const [key, value] of Object.entries(snapshot[kind].environment)) {
        const matches = rows.filter(row => row[1] === key);
        if (matches.length !== 1) { errors.push(locale + key + ': missing or duplicate default'); continue; }
        try { same(JSON.parse(matches[0][3]), value, locale + key + ': default mismatch'); }
        catch { errors.push(locale + key + ': default must be JSON'); }
      }
      const cli = sources[`src/content/docs/${locale}${kind === 'core' ? 'ltm' : 'stm'}/cli.md`] || '';
      for (const [command, options] of Object.entries(snapshot[kind].options)) {
        const name = (kind === 'core' ? 'mm' : 'mms') + (command ? ' ' + command : '');
        const row = '| `' + name + '` | ' + (options.length ? options.map(o => '`' + o + '`').join(', ') : '—') + ' |';
        if (!cli.includes(row)) errors.push(locale + name + ': option index mismatch');
      }
    }
  }
  for (const [path, label, pattern] of CURRENT_CORE_LABELS) {
    const file = `src/content/docs/${path}`;
    const found = pattern.exec(sources[file] || '')?.[1]?.replace(/\.+$/, '');
    if (found !== contract.core.version) errors.push(`${file}: ${label} names ${found ? 'v' + found : 'no release'}, not v${contract.core.version}`);
  }
  same(contract.core.toolNames, snapshot.core.tools, 'Core tool membership mismatch');
  same(contract.core.tools.fullCurrent, snapshot.core.tools.length, 'Core tool count mismatch');
  same(contract.core.tools.actions, snapshot.core.registeredFunctions.length, 'Core action count mismatch');
  for (const locale of ['', 'ko/', 'zh-cn/', 'ja/']) {
    const tools = sources[`src/content/docs/${locale}ltm/mcp-tools.md`] || '';
    const catalog = tools.split('<!-- upstream-tool-names:start -->')[1]?.split('<!-- upstream-tool-names:end -->')[0] || '';
    same([...catalog.matchAll(/^- `([^\`]+)`$/gm)].map(m => m[1]), snapshot.core.tools, locale + 'public tool catalog mismatch');
  }
  for (const [file, text] of Object.entries(sources)) {
    if (/(?:github\.com\/memtomem\/memtomem-docs|\/private\/tmp\/|docs\/(?:audits|rfcs)\/)/i.test(text)) errors.push(file + ': private reference');
    if (STALE_VERSIONS.some((version) => staleVersionPattern(version).test(text))) {
      errors.push(file + ': stale release');
    }
    // Python integrations can ship ahead of the CLI/plugin documentation.
    const sdk = /^src\/content\/docs\/(?:(?:ko|zh-cn|ja)\/)?developers\/memtomem(?:\.md|\/)/.test(file);
    for (const pin of stalePins(text, contract, sdk ? sdkVersions.memtomem : undefined)) errors.push(file + ': stale pin ' + pin);
  }
  return errors;
}
