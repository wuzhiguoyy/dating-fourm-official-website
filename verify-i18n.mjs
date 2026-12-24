import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servicePageData } from './service-pages.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const errors = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) errors.push(message);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const config = readJson(path.join(root, 'i18n', 'locales.json'));
const defaultLocale = config.locales.find((locale) => locale.code === config.defaultLocale);
const defaultUrl = new URL(defaultLocale.path.replace(/^\//, ''), config.siteUrl).href;
check(config.defaultLocale === 'en' && defaultLocale.path === '/', 'English must be the default locale at /');
const messages = new Map(config.locales.map((locale) => [
  locale.code,
  readJson(path.join(root, 'i18n', 'messages', `${locale.code}.json`))
]));

for (const locale of config.locales) {
  const copy = messages.get(locale.code);
  const file = path.join(root, locale.path.replace(/^\//, ''), 'index.html');
  check(fs.existsSync(file), `${locale.code}: missing ${path.relative(root, file)}`);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const url = new URL(locale.path.replace(/^\//, ''), config.siteUrl).href;
  const where = `${locale.code}:`;

  check(!/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/.test(html), `${where} unresolved template token`);
  check(!html.includes('__SITE_URL__'), `${where} unresolved SITE_URL placeholder`);
  check(html.includes(`<html lang="${locale.code}" dir="${locale.dir}">`), `${where} html lang/dir is wrong`);
  check(html.includes(`<link rel="canonical" href="${url}">`), `${where} canonical is not self-referencing`);
  check(html.includes(`<title>${escapeHtml(copy.meta.title)}</title>`), `${where} title does not match the message source`);
  check(html.includes(`<meta name="description" content="${escapeHtml(copy.meta.description)}">`), `${where} description does not match the message source`);
  check(html.includes(`<meta property="og:url" content="${url}">`), `${where} og:url is wrong`);
  check(html.includes(`<meta property="og:locale" content="${locale.ogLocale}">`), `${where} og:locale is wrong`);
  check((html.match(/<h1[\s>]/g) || []).length === 1, `${where} expected exactly one h1`);
  const elementIds = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  check(new Set(elementIds).size === elementIds.length, `${where} contains duplicate element ids`);

  const alternateLinks = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
  check(alternateLinks.length === config.locales.length + 1, `${where} expected ${config.locales.length + 1} hreflang links`);
  for (const target of config.locales) {
    const targetUrl = new URL(target.path.replace(/^\//, ''), config.siteUrl).href;
    check(alternateLinks.some((match) => match[1] === target.hreflang && match[2] === targetUrl), `${where} missing hreflang ${target.hreflang}`);
  }
  check(alternateLinks.some((match) => match[1] === 'x-default' && match[2] === defaultUrl), `${where} x-default is wrong`);

  const alternateOg = [...html.matchAll(/<meta property="og:locale:alternate" content="([^"]+)">/g)].map((match) => match[1]);
  check(alternateOg.length === config.locales.length - 1, `${where} expected ${config.locales.length - 1} og:locale:alternate entries`);
  check(!alternateOg.includes(locale.ogLocale), `${where} og:locale:alternate includes the current locale`);

  check(html.includes(`/styles.css?v=${config.assetVersion}"`), `${where} styles.css asset version is stale`);
  check(html.includes(`/main.js?v=${config.assetVersion}"`), `${where} main.js asset version is stale`);

  const navMatch = html.match(/<nav class="site-nav" aria-label="[^"]*">([\s\S]*?)<\/nav>/);
  check(Boolean(navMatch), `${where} missing main navigation`);
  if (navMatch) {
    check(navMatch[1].includes('href="#faq"'), `${where} main navigation is missing the FAQ link`);
    check(navMatch[1].includes('data-language-menu'), `${where} language picker is not inside main navigation`);
    check(navMatch[1].indexOf('href="#faq"') < navMatch[1].indexOf('data-language-menu'), `${where} language picker should come after the FAQ nav link`);
  }

  const routeLinks = [...html.matchAll(/<a class="route-switch" data-route-switch="(mainland|global)" href="([^"]+)" hidden aria-label="([^"]*)"><span class="route-switch-full">([^<]+)<\/span><span class="route-switch-short">([^<]+)<\/span>/g)];
  check(routeLinks.length === 2, `${where} missing regional route switch links`);
  for (const [name, field] of [['mainland', 'mainland'], ['global', 'global']]) {
    const link = routeLinks.find((item) => item[1] === name);
    check(Boolean(link), `${where} missing ${name} route switch link`);
    if (!link) continue;
    const shortField = field + 'Short';
    check(link[2] === (name === 'mainland' ? 'https://cf.soulmdo.com/' : 'https://soulmdo.com/'), `${where} ${name} route switch href is wrong`);
    check(link[3] === escapeHtml(copy.routeSwitch[field]), `${where} ${name} route switch aria-label is wrong`);
    check(link[4] === escapeHtml(copy.routeSwitch[field]), `${where} ${name} route switch label is wrong`);
    check(link[5] === escapeHtml(copy.routeSwitch[shortField]), `${where} ${name} route switch short label is wrong`);
  }

  const pickerMatch = html.match(/<details class="language-menu" data-language-menu>([\s\S]*?)<\/details>/);
  check(Boolean(pickerMatch), `${where} missing custom language menu`);
  if (pickerMatch) {
    const trigger = pickerMatch[1].match(/<summary class="language-trigger" aria-label="([^"]*)">([\s\S]*?)<\/summary>/);
    check(Boolean(trigger), `${where} missing language trigger`);
    if (trigger) {
      check(trigger[1] === escapeHtml(`${copy.a11y.language}: ${locale.nativeName}`), `${where} language trigger aria-label is wrong`);
      check(trigger[2].includes(`<span class="language-current">${escapeHtml(locale.nativeName)}</span>`), `${where} language trigger label is wrong`);
    }
    const options = [...pickerMatch[1].matchAll(/<a class="language-option" href="([^"]+)" hreflang="([^"]+)" lang="([^"]+)" data-language-link( aria-current="true")?><span>([^<]+)<\/span><span class="language-code" aria-hidden="true">([^<]+)<\/span><\/a>/g)];
    check(options.length === config.locales.length, `${where} language dropdown should have ${config.locales.length} options`);
    const selected = options.filter((option) => option[4]);
    check(selected.length === 1, `${where} language dropdown should have exactly one current option`);
    check(selected.length === 1 && selected[0][3] === locale.code, `${where} current language option is wrong`);
    for (const target of config.locales) {
      const option = options.find((item) => item[3] === target.code);
      check(Boolean(option), `${where} language dropdown is missing ${target.code}`);
      if (!option) continue;
      check(option[1] === target.path, `${where} language link for ${target.code} is wrong`);
      check(option[2] === target.hreflang, `${where} language hreflang for ${target.code} is wrong`);
      check(option[3] === target.code, `${where} language link lang for ${target.code} is wrong`);
      check(Boolean(option[4]) === (target.code === locale.code), `${where} aria-current is wrong for ${target.code}`);
      check(option[5] === target.nativeName, `${where} language native name for ${target.code} is wrong`);
      check(option[6] === target.shortLabel, `${where} language code for ${target.code} is wrong`);
    }
  }

  const anchorHrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]).filter(Boolean);
  for (const anchor of new Set(anchorHrefs)) {
    check(new RegExp(`id="${anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html), `${where} missing anchor target #${anchor}`);
  }

  // The language dropdown intentionally lists every language in its native script.
  const htmlWithoutLanguageMenu = pickerMatch ? html.replace(pickerMatch[0], '') : html;
  if (locale.code !== 'ja' && locale.code !== 'zh-CN' && locale.code !== 'zh-TW') {
    check(!/[\u3400-\u9fff]/u.test(htmlWithoutLanguageMenu), `${where} found leftover CJK characters in the generated page`);
  }
  if (locale.code !== 'zh-CN' && locale.code !== 'zh-TW') {
    for (const phrase of ['开始聊天', '常见问题', '安静的边界', '听见同频', '慢慢靠近']) {
      check(!html.includes(phrase), `${where} found leftover Chinese source phrase: ${phrase}`);
    }
  }

  const runtimeMatch = html.match(/<script id="siteI18n" type="application\/json">([\s\S]*?)<\/script>/);
  check(Boolean(runtimeMatch), `${where} missing embedded runtime messages`);
  if (runtimeMatch) {
    let runtime;
    try { runtime = JSON.parse(runtimeMatch[1]); } catch (_) { runtime = null; }
    check(Boolean(runtime), `${where} runtime messages are not valid JSON`);
    if (runtime) check(JSON.stringify(runtime) === JSON.stringify(copy.runtime), `${where} runtime messages do not match the locale JSON`);
  }

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  check(Boolean(ldMatch), `${where} missing JSON-LD`);
  if (ldMatch) {
    let ld;
    try { ld = JSON.parse(ldMatch[1]); } catch (_) { ld = null; }
    check(Boolean(ld), `${where} JSON-LD is not valid JSON`);
    if (ld) {
      const graph = ld['@graph'] || [];
      const website = graph.find((node) => node['@type'] === 'WebSite');
      const webpage = graph.find((node) => node['@type'] === 'WebPage');
      const faq = graph.find((node) => node['@type'] === 'FAQPage');
      const organization = graph.find((node) => node['@type'] === 'Organization');
      check(Boolean(organization), `${where} JSON-LD missing Organization`);
      check(website && website.inLanguage === locale.code && website.url === url, `${where} JSON-LD WebSite is not localized`);
      check(webpage && webpage.inLanguage === locale.code && webpage.url === url && webpage.name === copy.meta.title, `${where} JSON-LD WebPage is not localized`);
      check(faq && faq.inLanguage === locale.code && Array.isArray(faq.mainEntity) && faq.mainEntity.length === copy.faq.items.length, `${where} JSON-LD FAQPage is not localized`);
      if (faq && Array.isArray(faq.mainEntity)) {
        faq.mainEntity.forEach((question, index) => {
          check(question.name === copy.faq.items[index].q, `${where} JSON-LD FAQ question ${index + 1} does not match visible copy`);
          check(question.acceptedAnswer && question.acceptedAnswer.text === copy.faq.items[index].a, `${where} JSON-LD FAQ answer ${index + 1} does not match visible copy`);
        });
      }
      const offers = organization && organization.hasOfferCatalog && organization.hasOfferCatalog.itemListElement;
      check(Array.isArray(offers) && offers.length === 4, `${where} JSON-LD service catalog should contain four services`);
      if (Array.isArray(offers)) {
        offers.forEach((offer, index) => {
          check(offer.item && offer.item.name === copy.services.items[index].title, `${where} JSON-LD service ${index + 1} does not match visible copy`);
        });
      }
    }
  }

  check(!html.includes('id="services"'), `${where} homepage still exposes the software-services section`);
  check(!html.includes('class="service-card '), `${where} homepage still exposes service cards`);
  check(html.includes('href="/services/"'), `${where} missing the footer link to the software-services hub`);
  servicePageData.pages.forEach((page) => {
    check(!html.includes(`href="/services/${page.slug}/"`), `${where} homepage still links to ${page.slug}`);
  });

  const manifestFile = path.join(root, locale.path.replace(/^\//, ''), 'site.webmanifest');
  check(fs.existsSync(manifestFile), `${where} missing manifest`);
  if (fs.existsSync(manifestFile)) {
    const manifest = readJson(manifestFile);
    check(manifest.lang === locale.code, `${where} manifest lang is wrong`);
    check(manifest.dir === locale.dir, `${where} manifest dir is wrong`);
    check(manifest.start_url === locale.path, `${where} manifest start_url is wrong`);
    check(manifest.description === copy.manifest.description, `${where} manifest description does not match the message source`);
  }
}

for (const page of servicePageData.pages) {
  const url = new URL(`services/${page.slug}/`, config.siteUrl).href;
  const file = path.join(root, 'services', page.slug, 'index.html');
  const where = `service ${page.slug}:`;
  check(fs.existsSync(file), `${where} missing page`);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  check(html.includes('<html lang="en">'), `${where} html lang is not en`);
  check(html.includes(`<link rel="canonical" href="${url}">`), `${where} canonical is wrong`);
  check(html.includes(`<title>${escapeHtml(page.metaTitle)}</title>`), `${where} title is wrong`);
  check(html.includes(`<meta name="description" content="${escapeHtml(page.metaDescription)}">`), `${where} description is wrong`);
  check((html.match(/<h1[\s>]/g) || []).length === 1, `${where} expected exactly one h1`);
  check(html.includes(`<h1>${escapeHtml(page.headline)}</h1>`), `${where} headline is missing`);
  const htmlWithoutLanguageLink = html.replace(/<a href="\/zh\/"[^>]*>中文<\/a>/g, '');
  check(!/[\u3400-\u9fff]/u.test(htmlWithoutLanguageLink), `${where} contains Chinese characters outside the language link`);
  check(!/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/.test(html), `${where} unresolved template token`);
  check(html.includes('data-route-switch="mainland"') && html.includes('data-route-switch="global"'), `${where} missing regional route switch links`);
  check(html.includes('/site-config.js?v=') && html.includes('/main.js?v='), `${where} missing regional routing script`);
  check(!html.includes('href="/#services"'), `${where} still links to the removed homepage services section`);
  check(html.includes('href="/services/"'), `${where} missing hub link`);
  const otherServices = servicePageData.pages.filter((item) => item.slug !== page.slug);
  for (const other of otherServices) {
    check(html.includes(`href="/services/${other.slug}/"`), `${where} missing link to ${other.slug}`);
  }
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  check(Boolean(ldMatch), `${where} missing JSON-LD`);
  if (ldMatch) {
    let ld;
    try { ld = JSON.parse(ldMatch[1]); } catch (_) { ld = null; }
    check(Boolean(ld), `${where} JSON-LD is invalid`);
    if (ld) {
      const graph = ld['@graph'] || [];
      const service = graph.find((node) => node['@type'] === 'Service');
      const faq = graph.find((node) => node['@type'] === 'FAQPage');
      const crumbs = graph.find((node) => node['@type'] === 'BreadcrumbList');
      check(service && service.url === url && service.name === page.shortTitle, `${where} Service schema is not localized to this page`);
      check(faq && faq.mainEntity.length === page.faqs.length, `${where} FAQ schema count is wrong`);
      check(crumbs && crumbs.itemListElement.length === 3, `${where} breadcrumb schema is wrong`);
      if (faq) {
        faq.mainEntity.forEach((question, index) => {
          check(question.name === page.faqs[index].q && question.acceptedAnswer.text === page.faqs[index].a, `${where} FAQ ${index + 1} does not match visible copy`);
        });
      }
    }
  }
}

const hubFile = path.join(root, 'services', 'index.html');
const hubUrl = new URL('services/', config.siteUrl).href;
check(fs.existsSync(hubFile), 'service hub: missing page');
if (fs.existsSync(hubFile)) {
  const html = fs.readFileSync(hubFile, 'utf8');
  check(html.includes(`<title>${escapeHtml(servicePageData.hub.title)}</title>`), 'service hub: title is wrong');
  check(html.includes(`<link rel="canonical" href="${hubUrl}">`), 'service hub: canonical is wrong');
  check((html.match(/<h1[\s>]/g) || []).length === 1, 'service hub: expected exactly one h1');
  for (const page of servicePageData.pages) {
    check(html.includes(`href="/services/${page.slug}/"`), `service hub: missing link to ${page.slug}`);
  }
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (ldMatch) {
    let ld; try { ld = JSON.parse(ldMatch[1]); } catch (_) { ld = null; }
    const graph = ld && ld['@graph'] || [];
    check(Boolean(ld && graph.some((node) => node['@type'] === 'CollectionPage')), 'service hub: missing CollectionPage schema');
    const list = graph.find((node) => node['@type'] === 'ItemList');
    check(list && list.numberOfItems === servicePageData.pages.length, 'service hub: ItemList is wrong');
  }
}

const legacyFile = path.join(root, 'en', 'index.html');
check(fs.existsSync(legacyFile), 'legacy /en/: missing redirect page');
if (fs.existsSync(legacyFile)) {
  const legacy = fs.readFileSync(legacyFile, 'utf8');
  check(legacy.includes('<meta name="robots" content="noindex,follow">'), 'legacy /en/: should be noindex');
  check(legacy.includes('<link rel="canonical" href="https://soulmdo.com/">'), 'legacy /en/: canonical should point to /');
  check(legacy.includes('http-equiv="refresh"'), 'legacy /en/: missing meta refresh');
}

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const urlBlocks = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
check(urlBlocks.length === config.locales.length + 1 + servicePageData.pages.length + config.sitemapSubdomains.length, `sitemap: expected ${config.locales.length + 1 + servicePageData.pages.length + config.sitemapSubdomains.length} URL entries`);
for (const locale of config.locales) {
  const loc = new URL(locale.path.replace(/^\//, ''), config.siteUrl).href;
  const block = urlBlocks.find((entry) => entry.includes(`<loc>${loc}</loc>`));
  check(Boolean(block), `sitemap: missing ${loc}`);
  if (!block) continue;
  const links = [...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)];
  check(links.length === config.locales.length + 1, `sitemap: ${locale.code} has ${links.length} hreflang links, expected ${config.locales.length + 1}`);
  for (const target of config.locales) {
    const targetUrl = new URL(target.path.replace(/^\//, ''), config.siteUrl).href;
    check(links.some((link) => link[1] === target.hreflang && link[2] === targetUrl), `sitemap: ${locale.code} missing hreflang ${target.hreflang}`);
  }
  check(links.some((link) => link[1] === 'x-default' && link[2] === defaultUrl), `sitemap: ${locale.code} x-default is wrong`);
}
for (const loc of [hubUrl, ...servicePageData.pages.map((page) => new URL(`services/${page.slug}/`, config.siteUrl).href)]) {
  const block = urlBlocks.find((entry) => entry.includes(`<loc>${loc}</loc>`));
  check(Boolean(block), `sitemap: missing ${loc}`);
  if (!block) continue;
  check(block.includes(`<xhtml:link rel="alternate" hreflang="en" href="${loc}" />`), `sitemap: ${loc} missing English alternate`);
  check(block.includes(`<xhtml:link rel="alternate" hreflang="x-default" href="${loc}" />`), `sitemap: ${loc} missing x-default`);
}
for (const entry of config.sitemapSubdomains) {
  const block = urlBlocks.find((item) => item.includes(`<loc>${entry.loc}</loc>`));
  check(Boolean(block), `sitemap: missing subdomain ${entry.loc}`);
  if (!block) continue;
  check(block.includes(`<lastmod>${config.lastmod}</lastmod>`), `sitemap: ${entry.loc} lastmod is wrong`);
  check(block.includes(`<priority>${entry.priority}</priority>`), `sitemap: ${entry.loc} priority is wrong`);
}
check(urlBlocks.every((block) => !/https:\/\/cf(?:-pc|-h5)?\.soulmdo\.com\//.test(block)), 'sitemap: noindex cf hosts must not be included');

if (errors.length) {
  console.error(`i18n verification failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`i18n verification passed: ${checks} checks across ${config.locales.length} locales, sitemap, manifests, runtime messages and JSON-LD.`);
