import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import GithubSlugger from 'github-slugger';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { parse as parseToml } from 'smol-toml';
import { validateUpstream, STALE_VERSIONS, staleVersionPattern } from './upstream-contract.mjs';

const root = process.cwd();
const docsRoot = path.join(root, 'src/content/docs');
const contract = JSON.parse(await readFile(path.join(root, 'src/data/docs-contract.json'), 'utf8'));
const errors = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  }));
  return nested.flat();
}

const allFiles = await walk(docsRoot);
const docs = allFiles.filter((file) => /\.mdx?$/.test(file));
const inLocale = (file, locale) => path.relative(docsRoot, file).startsWith(locale + path.sep);
const koreanDocs = docs.filter((file) => inLocale(file, 'ko'));
// Locales that keep the English fragment ids on translated headings.
const anchoredLocales = { 'zh-cn': 'Chinese', ja: 'Japanese' };
const anchoredDocs = Object.entries(anchoredLocales)
  .flatMap(([locale, language]) => docs.filter((file) => inLocale(file, locale)).map((file) => ({ file, locale, language })));
const englishDocs = docs.filter((file) => !['ko', ...Object.keys(anchoredLocales)].some((locale) => inLocale(file, locale)));
const sidebarFile = path.join(root, 'astro.config.mjs');
const siteNavFile = path.join(root, 'src/data/site-nav.mjs');
// Landing pages are assembled from pages, components, a layout, helpers and the
// copy JSON; every file of them is scanned for stale version pins.
const landingSourceDirs = ['src/pages', 'src/components', 'src/lib', 'src/content/landing'];
const landingSources = (await Promise.all(landingSourceDirs.map((dir) => walk(path.join(root, dir)))))
  .flat()
  .filter((file) => /\.(astro|ts|mjs|json)$/.test(file))
  .sort();
const siteSources = [
  ...docs,
  ...landingSources,
  sidebarFile,
  siteNavFile
];
const sourceText = new Map(await Promise.all(siteSources.map(async (file) => [file, await readFile(file, 'utf8')])));

function relative(file) {
  return path.relative(root, file);
}

function assertContains(file, needle, label = needle) {
  if (!sourceText.get(file)?.includes(needle)) errors.push(`${relative(file)}: missing ${label}`);
}

function markdownSection(text, heading, level) {
  const lines = text.split('\n');
  const target = `${'#'.repeat(level)} ${heading}`;
  let start = -1;
  let openFence;

  for (const [index, line] of lines.entries()) {
    const fence = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (!openFence) {
        openFence = { marker: fence[1][0], length: fence[1].length };
      } else if (
        fence[1][0] === openFence.marker
        && fence[1].length >= openFence.length
        && fence[2].trim() === ''
      ) {
        openFence = undefined;
      }
      continue;
    }
    if (openFence) continue;

    if (start < 0) {
      if (line === target) start = index + 1;
      continue;
    }

    const nextHeading = line.match(/^(#{1,6})\s/);
    if (nextHeading && nextHeading[1].length <= level) {
      return lines.slice(start, index).join('\n');
    }
  }

  return start < 0 ? null : lines.slice(start).join('\n');
}

function assertSectionContains(file, section, needle, label = needle) {
  if (!section?.includes(needle)) errors.push(`${relative(file)}: section missing ${label}`);
}

for (const file of englishDocs) {
  const rel = path.relative(docsRoot, file);
  const koFile = path.join(docsRoot, 'ko', rel);
  if (!sourceText.has(koFile)) errors.push(`${relative(file)}: missing Korean mirror ${relative(koFile)}`);
  for (const [locale, language] of Object.entries(anchoredLocales)) {
    const mirror = path.join(docsRoot, locale, rel);
    if (!sourceText.has(mirror)) errors.push(`${relative(file)}: missing ${language} mirror ${relative(mirror)}`);
  }
}

for (const file of koreanDocs) {
  const rel = path.relative(path.join(docsRoot, 'ko'), file);
  const enFile = path.join(docsRoot, rel);
  if (!sourceText.has(enFile)) errors.push(`${relative(file)}: missing English mirror ${relative(enFile)}`);
}

// A Simplified Chinese or Japanese page follows its English page: the same links, headings and code
// blocks. It keeps the English fragment ids (explicit anchors where the heading is
// translated), so one fragment works in every locale.
const linkTargets = (text, locale) => markdownLinks(fromMarkdown(text))
  .map((url) => locale && url.startsWith(`/${locale}/`) ? url.slice(locale.length + 1) : url).sort();
const outline = (text) => fromMarkdown(text).children
  .filter((node) => node.type === 'heading' || node.type === 'code')
  .map((node) => node.type === 'heading' ? `h${node.depth}` : `code:${node.lang ?? ''}`);
// The ids Starlight gives a page's headings, plus its explicit anchors.
const headingIds = (text) => {
  const slugger = new GithubSlugger();
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
  return fromMarkdown(body).children.filter((node) => node.type === 'heading').map((node) => slugger.slug(mdastText(node)));
};
const anchorIds = (text) => [...text.matchAll(/<a id="([^"]+)"><\/a>/g)].map((match) => match[1]);
// For each heading, its own id and the anchors between it and the block before it.
const headingFragments = (text) => {
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
  const ids = headingIds(text);
  const found = [];
  let anchors = [];
  for (const node of fromMarkdown(body).children) {
    if (node.type === 'heading') {
      found.push([ids[found.length], ...anchors]);
      anchors = [];
      continue;
    }
    const source = body.slice(node.position.start.offset, node.position.end.offset);
    anchors = /^(?:<a id="[^"]+"><\/a>\s*)+$/.test(source) ? [...anchors, ...anchorIds(source)] : [];
  }
  return found;
};
for (const locale of Object.keys(anchoredLocales)) {
  const { prerequisiteRoute } = contract.guides.landingPluginInstall;
  if (prerequisiteRoute[locale] !== `/${locale}${prerequisiteRoute.en}`) {
    errors.push(`docs-contract.json: guides.landingPluginInstall.prerequisiteRoute.${locale} must be the English route under /${locale}`);
  }
}
// Bold that CommonMark does not close stays in the page as literal asterisks. It happens when
// the closing ** follows punctuation and touches the next word, as in `**标签：**正文`.
// The source is compared too, because an escaped \*\* is meant to stay literal.
const literalBold = (node, source) => (node.type === 'text' && node.value.includes('**') && source.slice(node.position.start.offset, node.position.end.offset).includes('**')
  ? [node.value]
  : (node.children ?? []).flatMap((child) => literalBold(child, source)));
for (const { file } of anchoredDocs) {
  for (const text of literalBold(fromMarkdown(sourceText.get(file)), sourceText.get(file))) errors.push(`${relative(file)}: bold is not closed: ${text.slice(0, 60)}`);
}
for (const { file, locale, language } of anchoredDocs) {
  const enFile = path.join(docsRoot, path.relative(path.join(docsRoot, locale), file));
  const text = sourceText.get(file);
  const english = sourceText.get(enFile);
  if (english === undefined) {
    errors.push(`${relative(file)}: missing English source ${relative(enFile)}`);
    continue;
  }
  for (const url of markdownLinks(fromMarkdown(text))) {
    if (url.startsWith('/') && !url.startsWith(`/${locale}/`)) errors.push(`${relative(file)}: link leaves the ${language} locale: ${url}`);
  }
  if (JSON.stringify(linkTargets(text, locale)) !== JSON.stringify(linkTargets(english))) errors.push(`${relative(file)}: link targets differ from the English page`);
  if (JSON.stringify(outline(text)) !== JSON.stringify(outline(english))) errors.push(`${relative(file)}: headings or code blocks differ from the English page`);
  // Each heading answers to the fragment of the English heading in the same position.
  const fragments = headingFragments(text);
  for (const [index, id] of headingIds(english).entries()) {
    if (fragments[index] && !fragments[index].includes(id)) errors.push(`${relative(file)}: heading ${index + 1} does not have the English fragment id ${id}`);
  }
  // A repeated id resolves to its first place, and an anchor inside a paragraph has no
  // heading to compare with, so ids are unique and explicit anchors keep the English order.
  const ids = [...headingIds(text), ...anchorIds(text)];
  for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index))) errors.push(`${relative(file)}: fragment id ${id} is used more than once`);
  const expected = anchorIds(english);
  const kept = anchorIds(text).filter((id) => expected.includes(id));
  if (kept.join() !== expected.join()) errors.push(`${relative(file)}: explicit anchors differ from the English page: ${kept.join(',')}; expected ${expected.join(',')}`);
}

// Every document is in exactly one product tab's sidebar, read from the nav
// structure itself (imported from the checked tree, which tests point at a copy).
const { topicSlugs } = await import(pathToFileURL(siteNavFile).href);
const navSlugs = topicSlugs();
const docSlugs = new Set(englishDocs.map((file) => path.relative(docsRoot, file).replace(/\.mdx?$/, '').split(path.sep).join('/')));
for (const slug of docSlugs) {
  const tabs = navSlugs.filter((entry) => entry.slug === slug).map((entry) => entry.topic);
  if (tabs.length !== 1) errors.push(`src/data/site-nav.mjs: ${slug} must be in exactly one tab's sidebar; found ${tabs.join(', ') || 'none'}`);
}
for (const { slug, topic } of navSlugs) {
  if (!docSlugs.has(slug)) errors.push(`src/data/site-nav.mjs: ${topic} sidebar links to ${slug}, which has no document`);
}
// A tab opens a document of its own sidebar, so it cannot send readers to another product.
const { topics: navTopics } = await import(pathToFileURL(siteNavFile).href);
const topicIds = navTopics.map((topic) => topic.id);
for (const id of new Set(topicIds.filter((id, index) => topicIds.indexOf(id) !== index))) {
  errors.push(`src/data/site-nav.mjs: tab id ${id} is used more than once`);
}
for (const topic of navTopics) {
  const own = navSlugs.filter((entry) => entry.topic === topic.id).map((entry) => `/${entry.slug}/`);
  if (!own.includes(topic.link)) errors.push(`src/data/site-nav.mjs: ${topic.id} tab links to ${topic.link}, which is not in its own sidebar`);
}

const combined = [...sourceText.values()].join('\n');
for (const stale of STALE_VERSIONS) {
  if (staleVersionPattern(stale).test(combined)) {
    errors.push(`stale upstream version remains: ${stale}`);
  }
}
for (const staleClaim of ['nothing runs twice', '아무것도 두 번 실행되지']) {
  if (combined.toLowerCase().includes(staleClaim)) {
    errors.push(`unconditional MCP coexistence claim remains: ${staleClaim}`);
  }
}
if (/\bmm server\b/.test(combined)) errors.push('removed CLI command remains: mm server');
if (/^\| `MEMTOMEM_CONTEXT_GATEWAY__USER_TIER_ENABLED`/m.test(combined)) {
  errors.push('removed Context Gateway environment variable remains in a table');
}
// A uvx launch whose requirement is memtomem with no exact `==` pin, with or
// without `--python <v>` / `--isolated` before `--from`, quoted or not.
if (/uvx(?:\s+--python\s+\S+|\s+--isolated)*\s+--from\s+["']?memtomem(?:\[[^\]]*\])?(?!\[|-|\w|\s*==\s*\d+(?:\.\d+)*(?![\d.*\w]))/.test(combined)) {
  errors.push('floating uvx memtomem registration remains; use memtomem-server or an exact pin');
}
// The same rule for a JSON or TOML argument array: "--from", "memtomem[...]"
// without an exact pin.
if (/"--from"\s*,\s*"memtomem(?:\[[^\]"]*\])?(?!\[|-|\w|\s*==\s*\d+(?:\.\d+)*")/.test(combined)) {
  errors.push('floating uvx memtomem registration remains in an argument array; use an exact pin');
}
if (contract.claudePlugin.bundledCore !== contract.core.version) {
  errors.push(`Claude plugin bundles Core ${contract.claudePlugin.bundledCore}; expected ${contract.core.version}`);
}
if (!contract.claudePlugin.requirement.endsWith(`==${contract.claudePlugin.bundledCore}`)) {
  errors.push(`Claude plugin requirement ${contract.claudePlugin.requirement} is not pinned to Core ${contract.claudePlugin.bundledCore}`);
}
if (contract.claudeAutomationPlugin.bundledCore !== contract.core.version) {
  errors.push(`Claude automation plugin is reviewed for Core ${contract.claudeAutomationPlugin.bundledCore}; expected ${contract.core.version}`);
}
if (contract.opencode.bundledCore !== contract.core.version) {
  errors.push(`OpenCode plugin bundles Core ${contract.opencode.bundledCore}; expected ${contract.core.version}`);
}

function tableEnvironment(text, kind) {
  const pattern = kind === 'stm'
    ? /^\| `(MEMTOMEM_STM[A-Z0-9_]*)`/gm
    : /^\| `(MEMTOMEM_(?!STM)[A-Z0-9_]*)`/gm;
  return [...new Set([...text.matchAll(pattern)].map((match) => match[1]))].sort();
}

function digest(values) {
  return createHash('sha256').update(values.join('\n')).digest('hex');
}

for (const kind of ['core', 'stm']) {
  const product = kind === 'core' ? 'ltm' : 'stm';
  const enConfig = path.join(docsRoot, `${product}/configuration.md`);
  const koConfig = path.join(docsRoot, `ko/${product}/configuration.md`);
  const zhConfig = path.join(docsRoot, `zh-cn/${product}/configuration.md`);
  const jaConfig = path.join(docsRoot, `ja/${product}/configuration.md`);
  const otherKind = kind === 'core' ? 'stm' : 'core';
  for (const file of [enConfig, koConfig, zhConfig, jaConfig]) {
    const foreign = tableEnvironment(sourceText.get(file) ?? '', otherKind);
    if (foreign.length) errors.push(`${relative(file)}: ${otherKind} environment rows on the ${product} page: ${foreign.join(',')}`);
  }
  const enValues = tableEnvironment(sourceText.get(enConfig) ?? '', kind);
  const expected = contract.configuration[`${kind}Environment`];
  for (const [locale, config] of [['ko', koConfig], ['zh', zhConfig], ['ja', jaConfig]]) {
    const values = tableEnvironment(sourceText.get(config) ?? '', kind);
    if (JSON.stringify(enValues) === JSON.stringify(values)) continue;
    const enOnly = enValues.filter((value) => !values.includes(value));
    const localeOnly = values.filter((value) => !enValues.includes(value));
    errors.push(`${kind} environment EN/${locale.toUpperCase()} mismatch; en-only=${enOnly.join(',')}; ${locale}-only=${localeOnly.join(',')}`);
  }
  if (enValues.length !== expected.count) {
    errors.push(`${kind} environment count ${enValues.length}; expected ${expected.count}`);
  }
  const actualHash = digest(enValues);
  if (actualHash !== expected.sha256) {
    errors.push(`${kind} environment hash ${actualHash}; expected ${expected.sha256}`);
  }
}

const quickstartPairs = [
  path.join(docsRoot, 'guides/quickstart.mdx'),
  path.join(docsRoot, 'ko/guides/quickstart.mdx'),
  path.join(docsRoot, 'zh-cn/guides/quickstart.mdx'),
  path.join(docsRoot, 'ja/guides/quickstart.mdx')
];
for (const file of quickstartPairs) {
  const text = sourceText.get(file);
  let position = -1;
  for (const command of contract.guides.quickstartSequence) {
    position = text.indexOf(command, position + 1);
    if (position < 0) {
      errors.push(`${relative(file)}: first-success sequence missing or out of order at ${command}`);
      break;
    }
  }
}

// Readers pipe this command to a shell. Its form is checked here as well as in
// the contract, so an edit that changes the contract and every page together
// still fails: the release tag, and no change to agent settings.
const installerCommand = `curl -fsSL https://raw.githubusercontent.com/memtomem/memtomem/v${contract.core.version}/install.sh | sh -s -- --no-agents`;
if (contract.guides.installerCommand !== installerCommand) {
  errors.push(`docs-contract.json: guides.installerCommand is ${contract.guides.installerCommand}; expected ${installerCommand}`);
}
const manualSetup = ["uv tool install --python 3.12 'memtomem[all]'", 'mm init --preset minimal --non-interactive --mcp skip'];
for (const prefix of ['', 'ko/', 'zh-cn/', 'ja/']) {
  for (const [slug, commands] of [
    ['guides/quickstart.mdx', [installerCommand, ...manualSetup]],
    ['guides/installation.mdx', [installerCommand]]
  ]) {
    const file = path.join(docsRoot, prefix + slug);
    const lines = new Set(codeLines(fromMarkdown(sourceText.get(file) ?? '')));
    for (const command of commands) {
      if (!lines.has(command)) errors.push(`${relative(file)}: no code line equal to ${command}`);
    }
    // A correct line elsewhere on the page does not excuse a wrong one.
    for (const line of lines) {
      if (line.includes('install.sh') && line !== installerCommand) errors.push(`${relative(file)}: another installer command: ${line}`);
    }
  }
}

function pairedGuideFiles(slug) {
  return [
    path.join(docsRoot, `${slug}.md`),
    path.join(docsRoot, 'ko', `${slug}.md`),
    path.join(docsRoot, 'zh-cn', `${slug}.md`),
    path.join(docsRoot, 'ja', `${slug}.md`)
  ];
}

const localeOf = (file) => ['ko', ...Object.keys(anchoredLocales)].find((locale) => inLocale(file, locale)) ?? 'en';

for (const slug of contract.guides.pairedTaskSlugs) {
  for (const file of pairedGuideFiles(slug)) {
    if (!sourceText.has(file)) errors.push(`missing task guide: ${relative(file)}`);
  }
}

for (const file of pairedGuideFiles('guides/connect-ai-client')) {
  for (const required of contract.guides.clientGuide.requiredCommands) {
    assertContains(file, required, `client-guide command ${required}`);
  }
  for (const client of contract.guides.clientGuide.clients) {
    assertContains(file, client, `client-guide coverage ${client}`);
  }

  const locale = localeOf(file);
  const text = sourceText.get(file);
  const claudeSection = markdownSection(text, contract.guides.clientGuide.coexistence.claude.heading, 2);
  assertSectionContains(file, claudeSection, contract.claudePlugin.version, `Claude plugin version ${contract.claudePlugin.version}`);
  // The automation plugin runs its hooks only on the exact Core release it was
  // reviewed with, so its version and the matching `mm upgrade` move together.
  for (const [needle, label] of [
    ['/plugin install memtomem-automation@memtomem', 'Claude automation plugin install'],
    [`mm upgrade --version ${contract.claudeAutomationPlugin.bundledCore}\n`, 'Claude automation mm upgrade'],
  ]) {
    assertSectionContains(file, claudeSection, needle, label);
  }
  const automationVersion = contract.claudeAutomationPlugin.version;
  if (!new RegExp(`(?<![\\d.])${automationVersion.replace(/\./g, '\\.')}(?!\\d|\\.\\d)`).test(claudeSection ?? '')) {
    errors.push(`${relative(file)}: section missing Claude automation plugin version ${automationVersion}`);
  }
  assertSectionContains(
    file,
    claudeSection,
    `uvx --python 3.12 --from ${contract.claudePlugin.requirement} memtomem-server`,
    'Claude exact plugin signature'
  );
  assertSectionContains(
    file,
    claudeSection,
    `claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- uvx --python 3.12 --from "${contract.claudePlugin.requirement}" memtomem-server`,
    'Claude quoted manual registration'
  );
  const opencodeSection = markdownSection(text, contract.guides.clientGuide.coexistence.opencode.heading, 2);
  assertSectionContains(
    file,
    opencodeSection,
    `opencode-memtomem@${contract.opencode.version}`,
    `OpenCode plugin version ${contract.opencode.version}`
  );

  // The Cursor plugin installs from a clone of the release tag. The documented
  // clone and copy lines are checked whole, derived from the reviewed Core
  // version, so a bump cannot leave the install command on the old tag.
  const cursorSection = markdownSection(text, contract.guides.clientGuide.coexistence.cursor.heading, 2);
  const cursorTag = `v${contract.core.version}`;
  for (const command of [
    `git clone --branch ${cursorTag} --depth 1 https://github.com/memtomem/memtomem.git memtomem-${cursorTag} &&\n`,
    `cp -R memtomem-${cursorTag}/packages/memtomem-cursor-plugin ~/.cursor/plugins/local/memtomem\n`,
  ]) {
    assertSectionContains(file, cursorSection, command, `Cursor plugin install ${command.trim()}`);
  }

  // The Hermes plugin and memory provider are pinned to the reviewed Core
  // release: a commit SHA for each Git install and the exact server
  // requirement the plugin launches. Each install command is checked whole,
  // so one correct pin cannot cover for the other, and any other full commit
  // SHA in the section, however it is quoted, must be the same commit.
  const hermesSection = markdownSection(text, contract.guides.clientGuide.coexistence.hermes.heading, 2);
  for (const [pkg, suffix] of [['memtomem-hermes-plugin', ' --enable'], ['memtomem-hermes-memory', '']]) {
    assertSectionContains(
      file,
      hermesSection,
      `hermes plugins install "https://github.com/memtomem/memtomem#packages/${pkg}" --ref ${contract.sourceSnapshots.coreMain}${suffix}\n`,
      `Hermes ${pkg} release commit pin`
    );
  }
  for (const [sha] of (hermesSection ?? '').matchAll(/(?<![0-9a-f])[0-9a-f]{40}(?![0-9a-f])/gi)) {
    if (sha !== contract.sourceSnapshots.coreMain) {
      errors.push(`${relative(file)}: Hermes commit ${sha} is not the release commit ${contract.sourceSnapshots.coreMain}`);
    }
  }
  assertSectionContains(
    file,
    hermesSection,
    `uvx --python 3.12 --from 'memtomem[onnx]==${contract.core.version}' memtomem-server`,
    'Hermes plugin server requirement'
  );

  for (const spec of Object.values(contract.guides.clientGuide.coexistence)) {
    const section = markdownSection(text, spec.heading, 2);
    if (!section) {
      errors.push(`${relative(file)}: missing client section ${spec.heading}`);
      continue;
    }
    for (const token of spec.requiredTokens) {
      assertSectionContains(file, section, token, `${spec.heading} coexistence token ${token}`);
    }
    for (const token of contract.guides.clientGuide.coexistenceOutcomeTokens[locale]) {
      assertSectionContains(file, section, token, `${spec.heading} coexistence outcome ${token}`);
    }
  }
}

for (const file of pairedGuideFiles('guides/troubleshooting')) {
  const locale = localeOf(file);
  const heading = contract.guides.troubleshootingCoexistence.headings[locale];
  const section = markdownSection(sourceText.get(file), heading, 3);
  if (!section) {
    errors.push(`${relative(file)}: missing troubleshooting section ${heading}`);
    continue;
  }
  for (const token of contract.guides.troubleshootingCoexistence.requiredTokens) {
    assertSectionContains(file, section, token, `troubleshooting coexistence token ${token}`);
  }
  assertSectionContains(
    file,
    section,
    `uvx --python 3.12 --from ${contract.claudePlugin.requirement} memtomem-server`,
    'troubleshooting Claude exact plugin signature'
  );
}

for (const file of pairedGuideFiles('ltm/index-and-import')) {
  for (const command of contract.guides.indexGuideCommands) {
    assertContains(file, command, `index-guide command ${command}`);
  }
}

for (const file of pairedGuideFiles('stm/first-proxy')) {
  for (const command of contract.guides.stmGuideCommands) {
    assertContains(file, command, `STM-guide command ${command}`);
  }
}

const modeHeadings = { en: '## Tool-Mode Differences', ko: '## 도구 모드에 따른 차이', 'zh-cn': '## 工具模式的差异', ja: '## ツールモードによる違い' };
for (const file of pairedGuideFiles('ltm/multi-agent')) {
  const text = sourceText.get(file);
  for (const action of contract.guides.coreMultiAgentActions) {
    assertContains(file, action, `Core multi-agent action ${action}`);
  }
  const modeBoundary = text.indexOf(modeHeadings[localeOf(file)]);
  const defaultWorkflow = modeBoundary < 0 ? text : text.slice(0, modeBoundary);
  for (const directTool of ['mem_session_start(', 'mem_agent_search(', 'mem_agent_share(', 'mem_session_end(']) {
    if (defaultWorkflow.includes(directTool)) {
      errors.push(`${relative(file)}: default Core workflow exposes hidden direct tool ${directTool}`);
    }
  }
}

function internalRoutes(text) {
  return [...new Set([...text.matchAll(/\]\((\/(?:ko\/)?[^)\s#?]+)(?:#[^)]*)?\)/g)]
    .map((match) => match[1].replace(/^\/ko\//, '/').replace(/\/$/, '')))].sort();
}

for (const slug of [...contract.guides.pairedTaskSlugs, 'guides/quickstart']) {
  const extension = slug === 'guides/quickstart' ? 'mdx' : 'md';
  const enFile = path.join(docsRoot, `${slug}.${extension}`);
  const koFile = path.join(docsRoot, 'ko', `${slug}.${extension}`);
  const enRoutes = internalRoutes(sourceText.get(enFile));
  const koRoutes = internalRoutes(sourceText.get(koFile));
  if (JSON.stringify(enRoutes) !== JSON.stringify(koRoutes)) {
    errors.push(`${slug}: EN/KO internal route targets drifted; en=${enRoutes.join(',')}; ko=${koRoutes.join(',')}`);
  }
}

// The landing hero's plugin install commands (checked on the built page by
// check-built-landing.mjs) must also be lines of the first code block in the
// same client's section of the client guide, so the hero and the guide's
// primary install step cannot drift apart.
function firstCodeBlockInSection(markdown, heading) {
  let inSection = false;
  for (const node of fromMarkdown(markdown).children) {
    if (node.type === 'heading' && node.depth <= 2) {
      if (inSection) return null;
      inSection = node.depth === 2 && mdastText(node) === heading;
    } else if (inSection && node.type === 'code') {
      return node.value;
    }
  }
  return null;
}

function mdastText(node) {
  if ('value' in node) return node.value;
  return (node.children ?? []).map(mdastText).join('');
}

for (const file of pairedGuideFiles('guides/connect-ai-client')) {
  const text = sourceText.get(file) ?? '';
  for (const client of contract.guides.landingPluginInstall.clients) {
    const block = firstCodeBlockInSection(text, client.heading);
    const lines = new Set((block ?? '').split('\n').map((line) => line.trim()));
    for (const command of Object.values(client.commands)) {
      if (!lines.has(command)) {
        errors.push(`${relative(file)}: ${client.heading} install block has no line equal to ${command}`);
      }
    }
  }
}

// The landing's STM trial shows `mms try` and one sample of its output. That
// sample must be the `text` block of the reference's `mms try` section (an H3,
// up to the next heading of depth 3 or less), and the beginner guide must
// install STM, run the command, and link its own locale's reference section.
function codeBlocksInH3Section(markdown, heading) {
  const blocks = [];
  let inSection = false;
  for (const node of fromMarkdown(markdown).children) {
    if (node.type === 'heading' && node.depth <= 3) {
      if (inSection) break;
      inSection = node.depth === 3 && mdastText(node) === heading;
    } else if (inSection && node.type === 'code') {
      blocks.push(node);
    }
  }
  return blocks;
}

function markdownLinks(node, found = []) {
  if (node.type === 'link') found.push(node.url);
  for (const child of node.children ?? []) markdownLinks(child, found);
  return found;
}

function codeLines(node, found = []) {
  if (node.type === 'code') found.push(...node.value.split('\n').map((line) => line.trim()));
  for (const child of node.children ?? []) codeLines(child, found);
  return found;
}

const stmTrial = contract.guides.landingStmTrial;
for (const [locale, prefix] of [['en', ''], ['ko', 'ko/'], ['zh-cn', 'zh-cn/'], ['ja', 'ja/']]) {
  const reference = path.join(docsRoot, `${prefix}stm/cli.md`);
  const samples = codeBlocksInH3Section(sourceText.get(reference) ?? '', stmTrial.command)
    .filter((node) => node.lang === 'text')
    .map((node) => node.value);
  if (samples.length !== 1) {
    errors.push(`${relative(reference)}: the ${stmTrial.command} section needs one text block; found ${samples.length}`);
  } else {
    const found = samples[0].split('\n');
    const line = Math.max(found.length, stmTrial.output.length);
    const index = [...Array(line).keys()].find((i) => found[i] !== stmTrial.output[i]);
    if (index !== undefined) {
      errors.push(`${relative(reference)}: the ${stmTrial.command} text block differs from guides.landingStmTrial.output at line ${index + 1}: found ${JSON.stringify(found[index] ?? null)}, expected ${JSON.stringify(stmTrial.output[index] ?? null)}`);
    }
  }

  const guideRoute = `/${prefix}stm/first-proxy/`;
  if (stmTrial.guideRoute[locale] !== guideRoute) {
    errors.push(`docs-contract.json: guides.landingStmTrial.guideRoute.${locale} is ${stmTrial.guideRoute[locale]}; expected ${guideRoute}`);
  }
  const guide = path.join(docsRoot, `${prefix}stm/first-proxy.md`);
  const tree = fromMarkdown(sourceText.get(guide) ?? '');
  const lines = new Set(codeLines(tree));
  for (const command of [stmTrial.installCommand, stmTrial.command]) {
    if (!lines.has(command)) errors.push(`${relative(guide)}: no code line equal to ${command}`);
  }
  const referenceLink = `/${prefix}stm/cli/#mms-try`;
  if (!markdownLinks(tree).includes(referenceLink)) {
    errors.push(`${relative(guide)}: missing link to ${referenceLink}`);
  }
}

for (const file of pairedGuideFiles('stm/cli')) {
  for (const command of contract.stmTopLevelCommands) {
    assertContains(file, `mms ${command}`, `mms ${command} coverage`);
  }
  for (const command of contract.stmRequiredSubcommands) {
    assertContains(file, `mms ${command}`, `mms ${command} coverage`);
  }
  for (const option of contract.stmCliOptionTokens) {
    assertContains(file, option, `STM CLI option ${option}`);
  }
}

for (const file of pairedGuideFiles('ltm/cli')) {
  const match = sourceText.get(file).match(/## (?:Complete Command Index|전체 명령 인덱스|完整命令索引|全コマンドの一覧)\n([\s\S]*?)(?=\n## )/);
  if (!match) {
    errors.push(`${relative(file)}: complete Core command index not found`);
    continue;
  }
  const index = match[1];
  for (const command of contract.coreTopLevelCommands) {
    if (!index.includes(`\`${command}\``)) errors.push(`${relative(file)}: Core command index missing ${command}`);
  }
  for (const [group, subcommands] of Object.entries(contract.coreCommandGroups)) {
    const row = `| \`${group}\` | ${subcommands.map((command) => `\`${command}\``).join(', ')} |`;
    if (!index.includes(row)) errors.push(`${relative(file)}: Core command-group row drifted: ${group}`);
  }
}

for (const file of pairedGuideFiles('ltm/mcp-tools')) {
  for (const token of ['content', 'source', 'source_ref', 'idempotency_key']) {
    assertContains(file, token, `proposal argument ${token}`);
  }
}

function dataFences(text) {
  const blocks = [];
  let openFence;

  for (const [index, line] of text.split('\n').entries()) {
    if (!openFence) {
      const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (!opening) continue;
      openFence = {
        marker: opening[1][0],
        length: opening[1].length,
        language: opening[2].trim().split(/\s+/, 1)[0].toLowerCase(),
        line: index + 1,
        body: []
      };
      continue;
    }

    const closing = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
    if (closing && closing[1][0] === openFence.marker && closing[1].length >= openFence.length) {
      if (openFence.language === 'json' || openFence.language === 'toml') blocks.push(openFence);
      openFence = undefined;
      continue;
    }

    openFence.body.push(line);
  }

  return { blocks, unterminated: openFence };
}

for (const file of docs) {
  const text = sourceText.get(file);
  const { blocks, unterminated } = dataFences(text);
  for (const { language, body: bodyLines, line } of blocks) {
    const body = bodyLines.join('\n');
    if (/(?:<[^>]+>|\{\.\.\.\}|^\s*\.\.\.\s*$)/m.test(body)) continue;
    try {
      if (language === 'json') JSON.parse(body);
      else parseToml(body);
    } catch (error) {
      errors.push(`${relative(file)}:${line}: invalid ${language} fence: ${error.message}`);
    }
  }
  if (unterminated && (unterminated.language === 'json' || unterminated.language === 'toml')) {
    errors.push(`${relative(file)}:${unterminated.line}: unterminated ${unterminated.language} fence`);
  }
}

const snapshot = JSON.parse(await readFile(path.join(root, 'src/data/upstream-snapshot.json'), 'utf8'));
const sdkVersions = JSON.parse(await readFile(path.join(root, 'src/data/sdk-versions.json'), 'utf8'));
for (const [product, version] of Object.entries(sdkVersions)) {
  for (const prefix of ['', 'ko/', 'zh-cn/', 'ja/']) {
    const page = path.join(docsRoot, prefix + 'developers/' + product + '.md');
    assertContains(page, product + (product === 'memtomem' ? '[langgraph]' : '') + '==' + version);
    assertContains(path.join(docsRoot, prefix + 'developers.md'), product + ' · ' + version);
  }
  if (!navTopics.find(t => t.id === 'developers')?.items.some(i => i.label === product + ' · ' + version))
    errors.push('Missing SDK navigation version for ' + product);
}
errors.push(...validateUpstream(snapshot, contract, Object.fromEntries(
  [...sourceText].map(([file, text]) => [relative(file), text])
), sdkVersions));

if (errors.length) {
  console.error(`Documentation contract failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Documentation contract passed: ${englishDocs.length} pages in English, Korean, Chinese and Japanese, `
  + `${contract.configuration.coreEnvironment.count} Core env vars, `
  + `${contract.configuration.stmEnvironment.count} STM env vars.`
);
