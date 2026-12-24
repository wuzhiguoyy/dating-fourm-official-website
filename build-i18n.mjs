import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildServicePages, servicePageData, serviceUrl } from './service-pages.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(root, 'i18n', 'locales.json');
const templatePath = path.join(root, 'i18n', 'template.html');
const messagesDir = path.join(root, 'i18n', 'messages');
const checkOnly = process.argv.includes('--check');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const template = fs.readFileSync(templatePath, 'utf8');
const rawTokens = new Set([
  'hreflangLinks', 'ogLocaleAlternates', 'languagePicker', 'runtimeJson', 'jsonLd'
]);

function fail(message) {
  throw new Error(message);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function pageUrl(locale) {
  return new URL(locale.path.replace(/^\//, ''), config.siteUrl).href;
}

function manifestHref(locale) {
  return locale.path === '/' ? '/site.webmanifest' : locale.path + 'site.webmanifest';
}

function getPath(object, keyPath) {
  return keyPath.split('.').reduce((value, key) => (value == null ? undefined : value[key]), object);
}

function checkShape(source, translated, keyPath = '', errors = []) {
  if (Array.isArray(source)) {
    if (!Array.isArray(translated)) {
      errors.push(`${keyPath}: expected an array`);
      return errors;
    }
    if (source.length !== translated.length) {
      errors.push(`${keyPath}: expected ${source.length} items, got ${translated.length}`);
    }
    for (let index = 0; index < Math.min(source.length, translated.length); index += 1) {
      checkShape(source[index], translated[index], `${keyPath}.${index}`, errors);
    }
    return errors;
  }
  if (source && typeof source === 'object') {
    if (!translated || typeof translated !== 'object' || Array.isArray(translated)) {
      errors.push(`${keyPath || '(root)'}: expected an object`);
      return errors;
    }
    const sourceKeys = Object.keys(source).sort();
    const translatedKeys = Object.keys(translated).sort();
    const missing = sourceKeys.filter((key) => !translatedKeys.includes(key));
    const extra = translatedKeys.filter((key) => !sourceKeys.includes(key));
    if (missing.length) errors.push(`${keyPath || '(root)'}: missing keys: ${missing.join(', ')}`);
    if (extra.length) errors.push(`${keyPath || '(root)'}: extra keys: ${extra.join(', ')}`);
    for (const key of sourceKeys) {
      if (Object.hasOwn(translated, key)) {
        checkShape(source[key], translated[key], keyPath ? `${keyPath}.${key}` : key, errors);
      }
    }
    return errors;
  }
  if (typeof source !== 'string' || typeof translated !== 'string') {
    errors.push(`${keyPath}: expected string values`);
    return errors;
  }
  if (!translated.trim()) errors.push(`${keyPath}: empty translation`);
  if (/[{}]/.test(source) || /[{}]/.test(translated)) {
    const placeholders = (text) => [...text.matchAll(/\{[a-z][a-zA-Z0-9_]*\}/g)].map((match) => match[0]).sort();
    if (placeholders(source).join('|') !== placeholders(translated).join('|')) {
      errors.push(`${keyPath}: placeholders differ (source: ${placeholders(source).join(', ') || 'none'}; translation: ${placeholders(translated).join(', ') || 'none'})`);
    }
    if (/\{\{|\}\}/.test(translated)) errors.push(`${keyPath}: double braces are not allowed`);
  }
  return errors;
}

function validateConfig() {
  if (!Array.isArray(config.locales) || config.locales.length < 2) fail('locales.json: locales must be a non-empty array');
  const codes = new Set();
  const paths = new Set();
  for (const locale of config.locales) {
    if (!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(locale.code)) fail(`Invalid locale code: ${locale.code}`);
    if (codes.has(locale.code)) fail(`Duplicate locale code: ${locale.code}`);
    if (paths.has(locale.path)) fail(`Duplicate locale path: ${locale.path}`);
    if (!locale.path.startsWith('/') || !locale.path.endsWith('/')) fail(`Locale path must start and end with "/": ${locale.path}`);
    if (!['ltr', 'rtl'].includes(locale.dir)) fail(`Invalid dir for ${locale.code}`);
    if (!locale.nativeName || !locale.shortLabel || !locale.hreflang || !locale.ogLocale) fail(`Incomplete metadata for ${locale.code}`);
    codes.add(locale.code);
    paths.add(locale.path);
  }
  if (!codes.has(config.defaultLocale)) fail('Default locale is missing');
  if (!config.siteUrl.endsWith('/')) fail('siteUrl must end with "/"');
  if (!config.assetVersion || !/^[A-Za-z0-9._-]+$/.test(config.assetVersion)) fail('assetVersion must contain only letters, digits, dots, underscores or hyphens');
  const defaultLocale = config.locales.find((locale) => locale.code === config.defaultLocale);
  if (defaultLocale.path !== '/') fail('The default locale must use "/"');
  if (!Array.isArray(config.sitemapSubdomains)) fail('sitemapSubdomains must be an array');
  const subdomainHosts = new Set();
  for (const entry of config.sitemapSubdomains) {
    let entryUrl;
    try { entryUrl = new URL(entry.loc); } catch (_) { fail(`Invalid sitemap subdomain URL: ${entry.loc}`); }
    if (entryUrl.protocol !== 'https:' || entryUrl.pathname !== '/' || entryUrl.search || entryUrl.hash || !entryUrl.hostname.endsWith('.soulmdo.com')) {
      fail(`Sitemap subdomain must be an HTTPS root URL under soulmdo.com: ${entry.loc}`);
    }
    if (subdomainHosts.has(entryUrl.hostname)) fail(`Duplicate sitemap subdomain: ${entry.loc}`);
    if (!/^0\.\d+$/.test(entry.priority)) fail(`Invalid sitemap subdomain priority: ${entry.priority}`);
    subdomainHosts.add(entryUrl.hostname);
  }
}

validateConfig();
const defaultLocale = config.locales.find((locale) => locale.code === config.defaultLocale);
const defaultUrl = pageUrl(defaultLocale);
const sourceMessages = JSON.parse(fs.readFileSync(path.join(messagesDir, `${config.defaultLocale}.json`), 'utf8'));
const messagesByLocale = new Map();
const validationErrors = [];

for (const locale of config.locales) {
  const file = path.join(messagesDir, `${locale.code}.json`);
  if (!fs.existsSync(file)) {
    validationErrors.push(`${locale.code}: missing messages file ${path.relative(root, file)}`);
    continue;
  }
  let messages;
  try {
    messages = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    validationErrors.push(`${locale.code}: invalid JSON: ${error.message}`);
    continue;
  }
  for (const error of checkShape(sourceMessages, messages)) validationErrors.push(`${locale.code}: ${error}`);
  messagesByLocale.set(locale.code, messages);
}
if (validationErrors.length) fail('Translation validation failed:\n- ' + validationErrors.join('\n- '));

function buildAlternateLinks() {
  return [
    ...config.locales.map((locale) => `  <link rel="alternate" hreflang="${escapeHtml(locale.hreflang)}" href="${escapeHtml(pageUrl(locale))}">`),
    `  <link rel="alternate" hreflang="x-default" href="${escapeHtml(defaultUrl)}">`
  ].join('\n');
}

function buildOgLocales(currentLocale) {
  return config.locales
    .filter((locale) => locale.code !== currentLocale.code)
    .map((locale) => `  <meta property="og:locale:alternate" content="${escapeHtml(locale.ogLocale)}">`)
    .join('\n');
}

function buildLanguagePicker(currentLocale) {
  const labels = messagesByLocale.get(currentLocale.code).a11y;
  const options = config.locales.map((locale) => {
    const current = locale.code === currentLocale.code ? ' aria-current="true"' : '';
    return `<li><a class="language-option" href="${escapeHtml(locale.path)}" hreflang="${escapeHtml(locale.hreflang)}" lang="${escapeHtml(locale.code)}" data-language-link${current}><span>${escapeHtml(locale.nativeName)}</span><span class="language-code" aria-hidden="true">${escapeHtml(locale.shortLabel)}</span></a></li>`;
  }).join('\n          ');
  return [
    '<span class="language-picker">',
    '      <details class="language-menu" data-language-menu>',
    `        <summary class="language-trigger" aria-label="${escapeHtml(labels.language)}: ${escapeHtml(currentLocale.nativeName)}">`,
    '          <svg class="language-globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c3.4 3.7 3.4 14.3 0 18M12 3c-3.4 3.7-3.4 14.3 0 18"></path></svg>',
    `          <span class="language-current">${escapeHtml(currentLocale.nativeName)}</span>`,
    '          <svg class="language-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 5.75 4.5 4.5 4.5-4.5"></path></svg>',
    '        </summary>',
    `        <ul class="language-options" aria-label="${escapeHtml(labels.language)}">`,
    `          ${options}`,
    '        </ul>',
    '      </details>',
    '      </span>'
  ].join('\n');
}

function buildJsonLd(locale, messages) {
  const url = pageUrl(locale);
  const imageUrl = new URL('assets/og-cover.png', config.siteUrl).href;
  const organizationId = new URL('#organization', config.siteUrl).href;
  const siteId = url + '#website';
  const pageId = url + '#webpage';
  const services = messages.services.items.map((item, index) => ({
    '@type': 'Service',
    serviceType: item.tag,
    name: item.title,
    description: item.text,
    url: serviceUrl(config, servicePageData.pages[index].slug),
    provider: { '@id': organizationId },
    areaServed: { '@type': 'Place', name: 'Worldwide' }
  }));
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: 'soulmdo.com',
        alternateName: 'soulmdo.com',
        url: config.siteUrl,
        logo: { '@type': 'ImageObject', url: new URL('icon-512.png', config.siteUrl).href, width: 512, height: 512 },
        sameAs: [
          'https://github.com/wuzhiguoyy/dating-fourm-official-website',
          'https://github.com/wuzhiguoyy/dating-fourm-app'
        ],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: messages.services.kicker,
          itemListElement: services.map((service, index) => ({
            '@type': 'Offer',
            position: index + 1,
            item: service
          }))
        },
        description: messages.schema.organizationDescription
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        url,
        name: 'soulmdo.com',
        inLanguage: locale.code,
        publisher: { '@id': organizationId }
      },
      {
        '@type': 'WebPage',
        '@id': pageId,
        url,
        name: messages.meta.title,
        description: messages.meta.description,
        inLanguage: locale.code,
        isPartOf: { '@id': siteId },
        about: { '@id': organizationId },
        primaryImageOfPage: { '@type': 'ImageObject', url: imageUrl }
      },
      {
        '@type': 'FAQPage',
        '@id': url + '#faq',
        url,
        inLanguage: locale.code,
        mainEntity: messages.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      }
    ]
  };
  const json = JSON.stringify(data, null, 2).replaceAll('<', '\\u003c');
  return `  <script type="application/ld+json">\n${json}\n  </script>`;
}

function buildRuntimeJson(messages) {
  return JSON.stringify(messages.runtime)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function renderHtml(locale, messages) {
  const url = pageUrl(locale);
  const context = {
    ...messages,
    localeCode: locale.code,
    assetVersion: config.assetVersion,
    htmlLang: locale.code,
    dir: locale.dir,
    shortLabel: locale.shortLabel,
    htmlDir: locale.dir,
    pageUrl: url,
    ogLocale: locale.ogLocale,
    shareImageUrl: new URL('assets/og-cover.png', config.siteUrl).href,
    manifestHref: manifestHref(locale),
    hreflangLinks: buildAlternateLinks(),
    ogLocaleAlternates: buildOgLocales(locale),
    languagePicker: buildLanguagePicker(locale),
    runtimeJson: buildRuntimeJson(messages),
    jsonLd: buildJsonLd(locale, messages)
  };
  const html = template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, token) => {
    if (rawTokens.has(token)) {
      if (context[token] == null) fail(`Unknown raw template token: ${token}`);
      return context[token];
    }
    const value = getPath(context, token);
    if (value == null) fail(`Unknown template token for ${locale.code}: ${token}`);
    if (typeof value === 'object') fail(`Template token is not a string for ${locale.code}: ${token}`);
    return escapeHtml(value);
  });
  if (/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/.test(html)) fail(`Unresolved template tokens in ${locale.code}`);
  return html.replaceAll('__SITE_URL__', config.siteUrl);
}

function buildManifest(locale, messages) {
  return JSON.stringify({
    name: 'soulmdo.com',
    short_name: 'soulmdo.com',
    description: messages.manifest.description,
    lang: locale.code,
    dir: locale.dir,
    start_url: locale.path,
    scope: '/',
    display: 'browser',
    background_color: '#f5f0e6',
    theme_color: '#173d35',
    icons: [
      { src: '/favicon-32x32.png', sizes: '32x32', type: 'image/png', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
    ]
  }, null, 2) + '\n';
}

function buildSitemap() {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
  ];
  for (const locale of config.locales) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(pageUrl(locale))}</loc>`);
    lines.push(`    <lastmod>${escapeXml(config.lastmod)}</lastmod>`);
    lines.push('    <changefreq>weekly</changefreq>');
    lines.push('    <priority>1.0</priority>');
    for (const alternate of config.locales) {
      lines.push(`    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(pageUrl(alternate))}" />`);
    }
    lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultUrl)}" />`);
    if (locale.code === config.defaultLocale) {
      for (const name of ['discover.png', 'chat.png', 'in-call.png', 'moments.png']) {
        lines.push(`    <image:image><image:loc>${escapeXml(new URL('screens/' + name, config.siteUrl).href)}</image:loc></image:image>`);
      }
    }
    lines.push('  </url>');
  }
  const serviceEntries = [
    { loc: serviceUrl(config), priority: '0.8' },
    ...servicePageData.pages.map((page) => ({ loc: serviceUrl(config, page.slug), priority: '0.9' }))
  ];
  for (const entry of serviceEntries) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(config.lastmod)}</lastmod>`);
    lines.push('    <changefreq>monthly</changefreq>');
    lines.push(`    <priority>${entry.priority}</priority>`);
    lines.push(`    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(entry.loc)}" />`);
    lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.loc)}" />`);
    lines.push('  </url>');
  }
  for (const entry of config.sitemapSubdomains) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    lines.push(`    <lastmod>${escapeXml(config.lastmod)}</lastmod>`);
    lines.push('    <changefreq>weekly</changefreq>');
    lines.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
    lines.push('  </url>');
  }
  lines.push('</urlset>');
  return lines.join('\n') + '\n';
}

const outputs = new Map();
for (const locale of config.locales) {
  const messages = messagesByLocale.get(locale.code);
  const htmlPath = path.join(root, locale.path.replace(/^\/|\/$/g, ''), 'index.html');
  const manifestPath = path.join(root, manifestHref(locale).replace(/^\//, ''));
  outputs.set(htmlPath, renderHtml(locale, messages));
  outputs.set(manifestPath, buildManifest(locale, messages));
}
outputs.set(path.join(root, 'sitemap.xml'), buildSitemap());
for (const [relativePath, content] of buildServicePages(config)) {
  outputs.set(path.join(root, relativePath), content);
}

function relative(file) {
  return path.relative(root, file).replaceAll('\\', '/');
}

let changed = 0;
let stale = 0;
for (const [file, content] of outputs) {
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  const differs = existing !== content;
  if (!differs) continue;
  if (checkOnly) {
    stale += 1;
    console.error(`STALE  ${relative(file)}`);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
    changed += 1;
    console.log(`WROTE  ${relative(file)}`);
  }
}

if (checkOnly) {
  if (stale) {
    console.error(`i18n output is stale: ${stale} file(s) differ. Run node build-i18n.mjs.`);
    process.exit(1);
  }
  console.log(`i18n check passed: ${outputs.size} files match ${config.locales.length} locales.`);
} else {
  console.log(`i18n build complete: ${config.locales.length} locales, ${changed} file(s) updated, ${outputs.size - changed} unchanged.`);
}
