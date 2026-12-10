// Checks the built landing pages against the docs contract: the plugin install
// panels, the task routes the page links to, and the release versions it shows.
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

function decode(href) {
  try {
    return decodeURI(href);
  } catch {
    return href;
  }
}

/**
 * @param {string} html rendered landing page
 * @param {'en' | 'ko'} locale
 * @param {object} contract src/data/docs-contract.json
 * @returns {string[]} errors
 */
export function checkLanding(html, locale, contract) {
  const tree = fromHtml(html);
  const all = elements(tree);
  return [
    ...checkInstallPanels(tree, all, locale, contract.guides.landingPluginInstall),
    ...checkTaskRoutes(all, locale, contract.guides.landingTaskSlugs),
    ...checkVersions(all, locale, contract),
  ];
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
    const route = `${locale === 'en' ? '' : '/ko'}/${slug}/`;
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
  for (const [locale, file] of [['en', 'dist/index.html'], ['ko', 'dist/ko/index.html']]) {
    errors.push(...checkLanding(await readFile(path.join(root, file), 'utf8'), locale, contract));
  }
  if (errors.length) {
    console.error(`Built landing check failed (${errors.length}):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exit(1);
  }
  console.log('Built landing check passed: install panels, task routes and versions match the contract.');
}
