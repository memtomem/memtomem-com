// Checks the built landing pages against the docs contract: the plugin install
// panels, the STM trial section, the task routes the page links to, the release versions it shows, and
// the head and h1 it gets inside the Starlight frame.
// It reads the rendered HTML through a real parser, so a check is scoped to an
// element itself, whatever the attribute order or markup around it.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { fromHtml } from 'hast-util-from-html';

function elements(node, found = []) {
  if (node.type === 'element') found.push(node);
  for (const child of node.children ?? []) elements(child, found);
  return found;
}

function parentOf(root, target) {
  for (const el of elements(root)) {
    if ((el.children ?? []).includes(target)) return el;
  }
  return null;
}

const hasClass = (el, name) => (el.properties.className ?? []).includes(name);

function text(node) {
  if (node.type === 'text') return node.value;
  return (node.children ?? []).map(text).join('');
}

/** Where two line lists first differ, as text, or null when they are equal. */
function firstMismatch(found, expected) {
  const length = Math.max(found.length, expected.length);
  for (let index = 0; index < length; index += 1) {
    if (found[index] !== expected[index]) {
      return `line ${index + 1}: found ${JSON.stringify(found[index] ?? null)}, expected ${JSON.stringify(expected[index] ?? null)}`;
    }
  }
  return null;
}

function decode(href) {
  try {
    return decodeURI(href);
  } catch {
    return href;
  }
}

/**
 * @param {string} html rendered landing page
 * @param {'en' | 'ko' | 'zh-cn' | 'ja'} locale
 * @param {object} contract src/data/docs-contract.json
 * @param {object} copy src/content/landing/<locale>.json
 * @returns {string[]} errors
 */
export function checkLanding(html, locale, contract, copy) {
  const tree = fromHtml(html);
  const all = elements(tree);
  return [
    ...checkInstaller(all, locale, contract.guides.installerCommand),
    ...checkInstallPanels(tree, all, locale, contract.guides.landingPluginInstall),
    ...checkStmTrial(tree, all, locale, contract.guides.landingStmTrial, copy.install.copy),
    ...checkTaskRoutes(all, locale, contract.guides.landingTaskSlugs),
    ...checkVersions(all, locale, contract),
    ...checkHead(all, locale),
  ];
}

const home = { en: '/', ko: '/ko/', 'zh-cn': '/zh-cn/', ja: '/ja/' };
const langTag = { en: 'en', ko: 'ko', 'zh-cn': 'zh-CN', ja: 'ja' };

// The landing renders in the Starlight frame: one title without the docs suffix,
// one canonical and one link per hreflang, and one h1 that the skip link targets.
function checkHead(all, locale) {
  const errors = [];
  const head = all.find((el) => el.tagName === 'head');
  const inHead = head ? elements(head) : [];
  const pageUrl = `https://memtomem.com${home[locale]}`;
  const titles = all.filter((el) => el.tagName === 'title').map(text);
  if (titles.length !== inHead.filter((el) => el.tagName === 'title').length) errors.push(`${locale}: <title> outside <head>`);
  if (titles.length !== 1 || !titles[0] || titles[0].includes(' | ')) {
    errors.push(`${locale}: expected one <title> without a " | " suffix; found ${JSON.stringify(titles)}`);
  }
  const links = (rel, hreflang) => inHead.filter((el) => el.tagName === 'link'
    && (el.properties.rel ?? []).includes(rel)
    && (hreflang === undefined || el.properties.hrefLang === hreflang))
    .map((el) => String(el.properties.href));
  const expectOne = (label, found, href) => {
    if (found.length !== 1 || found[0] !== href) errors.push(`${locale}: expected one ${label} to ${href}; found ${found.join(', ') || 'none'}`);
  };
  expectOne('canonical', links('canonical'), pageUrl);
  for (const id of Object.keys(home)) expectOne(`hreflang ${langTag[id]}`, links('alternate', langTag[id]), `https://memtomem.com${home[id]}`);
  expectOne('hreflang x-default', links('alternate', 'x-default'), 'https://memtomem.com/');
  const skips = all.filter((el) => el.tagName === 'a' && (el.properties.className ?? []).includes('sl-skip-link')).map((el) => String(el.properties.href));
  if (skips.length !== 1 || skips[0] !== '#_top') errors.push(`${locale}: expected one skip link to #_top; found ${skips.join(', ') || 'none'}`);
  const footerLinks = all.filter((el) => el.tagName === 'footer').flatMap((footer) => elements(footer)).filter((el) => el.tagName === 'a');
  for (const other of Object.keys(home).filter((id) => id !== locale)) {
    const langLinks = footerLinks.filter((el) => el.properties.hrefLang === langTag[other]).map((el) => String(el.properties.href));
    if (langLinks.length !== 1 || langLinks[0] !== home[other]) errors.push(`${locale}: footer needs one plain link to ${home[other]} (hreflang ${langTag[other]}); found ${langLinks.join(', ') || 'none'}`);
  }
  const headings = all.filter((el) => el.tagName === 'h1');
  if (headings.length !== 1 || headings[0].properties.id !== '_top') {
    errors.push(`${locale}: expected one h1#_top; found ${headings.map((el) => `h1#${el.properties.id ?? ''}`).join(', ') || 'none'}`);
  }
  // The skip link lands on the first #_top, so the h1 must hold the only one.
  const tops = all.filter((el) => el.properties?.id === '_top');
  if (tops.length !== 1 || tops[0].tagName !== 'h1') errors.push(`${locale}: expected #_top only on the h1; found ${tops.map((el) => el.tagName).join(', ') || 'none'}`);
  return errors;
}

// Every task route must be linked from the landing body or its footer; header
// links do not count, so a nav link cannot stand in for a missing card.
function checkTaskRoutes(all, locale, slugs) {
  const errors = [];
  const regions = all.filter((el) => el.tagName === 'main' || el.tagName === 'footer');
  const hrefs = new Set(regions.flatMap((region) => elements(region))
    .filter((el) => el.tagName === 'a' && el.properties.href !== undefined)
    .map((el) => decode(String(el.properties.href))));
  for (const slug of slugs) {
    const route = `${home[locale]}${slug}/`;
    if (!hrefs.has(route)) errors.push(`${locale}: no landing body or footer link to ${route}`);
  }
  return errors;
}

// The footer line names both released versions, and the structured data names
// the Core release, all taken from the contract. The line is compared whole: it
// is fixed text, so any other label, separator or stray version is a change.
function checkVersions(all, locale, contract) {
  const errors = [];
  const expected = `DAPADA Inc. — Apache 2.0 · memtomem v${contract.core.version} · memtomem-stm v${contract.stm.version}`;
  const footers = all.filter((el) => el.tagName === 'footer');
  const lines = footers.flatMap((footer) => elements(footer).filter((el) => hasClass(el, 'footer-bottom'))).map(text);
  if (footers.length !== 1 || lines.length !== 1 || lines[0] !== expected) {
    errors.push(`${locale}: footer must read "${expected}"; found ${footers.length} footer(s), lines ${JSON.stringify(lines)}`);
  }
  const apps = all
    .filter((el) => el.tagName === 'script' && el.properties.type === 'application/ld+json')
    .flatMap((el) => {
      try {
        const data = JSON.parse(text(el));
        return (data['@graph'] ?? [data]).filter((node) => node['@type'] === 'SoftwareApplication');
      } catch {
        return [];
      }
    });
  if (apps.length !== 1 || apps[0].softwareVersion !== contract.core.version) {
    errors.push(`${locale}: JSON-LD needs one SoftwareApplication with softwareVersion ${contract.core.version}; found ${apps.map((app) => app.softwareVersion).join(', ') || 'none'}`);
  }
  return errors;
}

// The STM trial section sits between the feature grid and the architecture
// section and shows the contract's command, prerequisite and sample output, a
// copy button wired to that command (hidden until copy-button.ts shows it, with
// the locale's copy labels), and one link, to the STM guide.
function checkStmTrial(tree, all, locale, trial, labels) {
  const errors = [];
  const sections = all.filter((el) => el.properties.id === 'try-stm');
  if (sections.length !== 1) return [`${locale}: expected one element with id try-stm, found ${sections.length}`];
  if (sections[0].tagName !== 'section') return [`${locale}: #try-stm is a <${sections[0].tagName}>; expected a <section>`];
  const section = sections[0];
  // Siblings in the landing body, so a section nested inside another one fails.
  const parent = parentOf(tree, section);
  const siblings = parent && hasClass(parent, 'landing') ? parent.children.filter((el) => el.type === 'element') : [];
  const at = (test) => siblings.findIndex(test);
  const features = at((el) => elements(el).some((child) => hasClass(child, 'feature-grid')));
  const trialAt = siblings.indexOf(section);
  const architecture = at((el) => el.properties.id === 'architecture');
  if (features < 0 || architecture < 0 || !(features < trialAt && trialAt < architecture)) {
    errors.push(`${locale}: #try-stm must be a child of .landing after the feature section and before #architecture`);
  }
  const inside = elements(section);

  const onPage = all.filter((el) => el.properties.id === trial.commandId);
  const commands = inside.filter((el) => el.tagName === 'code' && el.properties.id === trial.commandId);
  if (onPage.length !== 1 || commands.length !== 1) {
    errors.push(`${locale}: expected one <code id="${trial.commandId}"> in #try-stm, found ${commands.length} (page ${onPage.length})`);
  } else if (text(commands[0]) !== trial.command) {
    errors.push(`${locale}: #${trial.commandId} is "${text(commands[0])}"; expected "${trial.command}"`);
  }

  // copy-button.ts wires every [data-copy] element, with or without the class.
  const buttons = inside.filter((el) => hasClass(el, 'copy-btn') || el.properties.dataCopy !== undefined);
  if (buttons.length !== 1) {
    errors.push(`${locale}: expected one copy button in #try-stm, found ${buttons.length}`);
  } else {
    const [button] = buttons;
    if (button.tagName !== 'button' || button.properties.type !== 'button' || button.properties.hidden !== true) {
      errors.push(`${locale}: the #try-stm copy button must be a hidden <button type="button">`);
    }
    if (button.properties.dataCopy !== trial.commandId) {
      errors.push(`${locale}: the #try-stm copy button copies #${button.properties.dataCopy}; expected #${trial.commandId}`);
    }
    const found = [text(button), button.properties.dataLabel, button.properties.dataDone, button.properties.dataFail];
    const expected = [labels.label, labels.label, labels.done, labels.fail];
    if (found.some((value, index) => value !== expected[index])) {
      errors.push(`${locale}: the #try-stm copy button text and labels are ${JSON.stringify(found)}; expected ${JSON.stringify(expected)}`);
    }
  }

  const installs = inside.filter((el) => el.tagName === 'code' && text(el) === trial.installCommand);
  if (installs.length !== 1) {
    errors.push(`${locale}: #try-stm needs one <code> equal to ${trial.installCommand}; found ${installs.length}`);
  }

  const outputs = inside.filter((el) => el.tagName === 'pre');
  if (outputs.length !== 1) {
    errors.push(`${locale}: #try-stm needs one <pre>; found ${outputs.length}`);
  } else {
    const mismatch = firstMismatch(text(outputs[0]).split('\n'), trial.output);
    if (mismatch) errors.push(`${locale}: #try-stm <pre> differs from guides.landingStmTrial.output at ${mismatch}`);
    // CLI output is English on every landing.
    if (outputs[0].properties.lang !== 'en') errors.push(`${locale}: #try-stm <pre> needs lang="en"; found ${outputs[0].properties.lang ?? 'none'}`);
  }

  const links = inside
    .filter((el) => el.tagName === 'a' && el.properties.href !== undefined)
    .map((el) => decode(String(el.properties.href)));
  if (links.length !== 1 || links[0] !== trial.guideRoute[locale]) {
    errors.push(`${locale}: #try-stm needs exactly one link, to ${trial.guideRoute[locale]}; found ${links.join(', ') || 'none'}`);
  }
  return errors;
}

// The CLI panel shows the installer, and its one copy button copies it.
function checkInstaller(all, locale, command) {
  const errors = [];
  const onPage = all.filter((el) => el.properties.id === 'install-cmd');
  const panel = all.find((el) => el.properties.id === 'install-panel-cli');
  const inPanel = panel ? elements(panel) : [];
  const codes = inPanel.filter((el) => el.tagName === 'code' && el.properties.id === 'install-cmd');
  if (onPage.length !== 1 || codes.length !== 1) {
    errors.push(`${locale}: expected one <code id="install-cmd"> in #install-panel-cli, found ${codes.length} (page ${onPage.length})`);
  } else if (text(codes[0]) !== command) {
    errors.push(`${locale}: #install-cmd is "${text(codes[0])}"; expected "${command}"`);
  }
  const buttons = inPanel.filter((el) => el.properties.dataCopy !== undefined);
  const targets = buttons.map((el) => el.properties.dataCopy);
  if (buttons.some((el) => el.tagName !== 'button' || el.properties.disabled)) {
    errors.push(`${locale}: the #install-panel-cli copy control must be an enabled <button>`);
  }
  if (targets.length !== 1 || targets[0] !== 'install-cmd') {
    errors.push(`${locale}: #install-panel-cli needs one copy button, for #install-cmd; found ${targets.join(', ') || 'none'}`);
  }
  return errors;
}

function checkInstallPanels(tree, all, locale, install) {
  const errors = [];
  const route = install.prerequisiteRoute[locale];

  for (const client of install.clients) {
    const panels = all.filter((el) => el.properties.id === client.panelId && hasClass(el, 'install-panel'));
    if (panels.length !== 1) {
      errors.push(`${locale}: expected one install panel #${client.panelId}, found ${panels.length}`);
      continue;
    }
    // install-tabs.ts makes a tab only for a labelled direct child of [data-install-tabs].
    const parent = parentOf(tree, panels[0]);
    if (!parent || !('dataInstallTabs' in parent.properties) || !panels[0].properties.dataTabLabel) {
      errors.push(`${locale}: #${client.panelId} must be a direct child of [data-install-tabs] with a data-tab-label`);
    }
    const inPanel = elements(panels[0]);

    for (const [id, command] of Object.entries(client.commands)) {
      const onPage = all.filter((el) => el.properties.id === id);
      const inside = inPanel.filter((el) => el.tagName === 'code' && el.properties.id === id);
      if (onPage.length !== 1 || inside.length !== 1) {
        errors.push(`${locale}: expected one <code id="${id}"> in #${client.panelId}, found ${inside.length} (page ${onPage.length})`);
      } else if (text(inside[0]) !== command) {
        errors.push(`${locale}: #${id} is "${text(inside[0])}"; expected "${command}"`);
      }
    }

    // Every form of the tier command in the panel must be exact, and the step
    // line must carry it even when the note below repeats it.
    const isTier = (el) => el.tagName === 'code' && /^\s*mm\s+mem\s+init\b/.test(text(el));
    const tierForms = inPanel.filter(isTier).map(text);
    const steps = inPanel.filter((el) => hasClass(el, 'install-steps'));
    const stepHasTier = steps.some((el) => elements(el).some((c) => isTier(c) && text(c) === install.tierCommand));
    if (!stepHasTier || tierForms.some((form) => form !== install.tierCommand)) {
      errors.push(`${locale}: #${client.panelId} must show ${install.tierCommand} in its steps; found ${tierForms.join(' | ') || 'none'}`);
    }

    const links = inPanel
      .filter((el) => el.tagName === 'a' && el.properties.href !== undefined)
      .map((el) => decode(String(el.properties.href)));
    if (links.length !== 1 || links[0] !== route) {
      errors.push(`${locale}: #${client.panelId} needs exactly one link, to ${route}; found ${links.join(', ') || 'none'}`);
    }
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.cwd();
  const contract = JSON.parse(await readFile(path.join(root, 'src/data/docs-contract.json'), 'utf8'));
  const errors = [];
  for (const [locale, file] of [['en', 'dist/index.html'], ['ko', 'dist/ko/index.html'], ['zh-cn', 'dist/zh-cn/index.html'], ['ja', 'dist/ja/index.html']]) {
    const copy = JSON.parse(await readFile(path.join(root, `src/content/landing/${locale}.json`), 'utf8'));
    errors.push(...checkLanding(await readFile(path.join(root, file), 'utf8'), locale, contract, copy));
  }
  if (errors.length) {
    console.error(`Built landing check failed (${errors.length}):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }
  console.log('Built landing check passed: install panels, STM trial, task routes, versions and head match the contract.');
}
