import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
export const servicePageData = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'service-pages.en.json'), 'utf8'));

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function absolute(config, relative) {
  return new URL(relative, config.siteUrl).href;
}

export function serviceUrl(config, slug) {
  return absolute(config, slug ? `services/${slug}/` : 'services/');
}

function breadcrumbSchema(config, page) {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: absolute(config, '') },
    { '@type': 'ListItem', position: 2, name: 'Services', item: serviceUrl(config) }
  ];
  if (page) {
    items.push({ '@type': 'ListItem', position: 3, name: page.shortTitle, item: serviceUrl(config, page.slug) });
  }
  return { '@type': 'BreadcrumbList', '@id': `${page ? serviceUrl(config, page.slug) : serviceUrl(config)}#breadcrumb`, itemListElement: items };
}

function commonGraph(config, url, title, description) {
  const siteUrl = absolute(config, '');
  const organizationId = `${siteUrl}#organization`;
  return [
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: 'soulmdo.com',
      url: siteUrl,
      logo: { '@type': 'ImageObject', url: absolute(config, 'icon-512.png'), width: 512, height: 512 },
      sameAs: [
        'https://github.com/wuzhiguoyy/dating-fourm-official-website',
        'https://github.com/wuzhiguoyy/dating-fourm-app'
      ]
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
      url: siteUrl,
      name: 'soulmdo.com',
      inLanguage: 'en',
      publisher: { '@id': organizationId }
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': `${siteUrl}#website` },
      about: { '@id': organizationId },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      primaryImageOfPage: { '@type': 'ImageObject', url: absolute(config, 'assets/og-cover.png') }
    }
  ];
}

function schemaForPage(config, page) {
  const url = serviceUrl(config, page.slug);
  const graph = commonGraph(config, url, page.metaTitle, page.metaDescription);
  graph.push({
    '@type': 'Service',
    '@id': `${url}#service`,
    name: page.shortTitle,
    serviceType: page.tag,
    description: page.metaDescription,
    url,
    areaServed: { '@type': 'Place', name: 'Worldwide' },
    provider: { '@id': `${absolute(config, '')}#organization` }
  });
  graph.push({
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    inLanguage: 'en',
    mainEntity: page.faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  });
  graph.push(breadcrumbSchema(config, page));
  return { '@context': 'https://schema.org', '@graph': graph };
}

function schemaForHub(config) {
  const hub = servicePageData.hub;
  const url = serviceUrl(config);
  const graph = commonGraph(config, url, hub.title, hub.description);
  graph[2]['@type'] = 'CollectionPage';
  graph.push({
    '@type': 'ItemList',
    '@id': `${url}#services`,
    name: hub.introHeading,
    numberOfItems: servicePageData.pages.length,
    itemListElement: servicePageData.pages.map((page, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: serviceUrl(config, page.slug),
      name: page.shortTitle
    }))
  });
  graph.push(breadcrumbSchema(config));
  return { '@context': 'https://schema.org', '@graph': graph };
}

function renderSections(page) {
  return page.sections.map((section, index) => {
    const paragraphs = (section.paragraphs || []).map((item) => `<p>${escapeHtml(item)}</p>`).join('\n');
    const bullets = (section.bullets || []).length
      ? `<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '';
    return `<section class="landing-section">
  <div class="landing-section-head"><span>${String(index + 1).padStart(2, '0')}</span><h2>${escapeHtml(section.heading)}</h2></div>
  <div class="landing-section-copy">${paragraphs}${bullets}</div>
</section>`;
  }).join('\n');
}

function renderFaqs(page) {
  return `<section class="landing-faq" id="faq">
  <p class="landing-eyebrow">QUESTIONS ABOUT THIS SERVICE</p>
  <h2>Common questions</h2>
  ${page.faqs.map((item) => `<details><summary>${escapeHtml(item.q)}</summary><p>${escapeHtml(item.a)}</p></details>`).join('\n  ')}
</section>`;
}

function renderMoreServices(currentSlug) {
  const links = servicePageData.pages
    .filter((page) => page.slug !== currentSlug)
    .map((page) => `<a href="${escapeHtml(serviceUrlForPath(page.slug))}"><span>${escapeHtml(page.tag)}</span><strong>${escapeHtml(page.shortTitle)}</strong><b aria-hidden="true">↗</b></a>`)
    .join('\n');
  return `<section class="landing-more">
  <div class="landing-section-head"><span>EXPLORE</span><h2>More ways we can help</h2></div>
  <div class="landing-more-grid">${links}<a href="/services/"><span>ALL SERVICES</span><strong>View the full service overview</strong><b aria-hidden="true">↗</b></a></div>
</section>`;
}

function serviceUrlForPath(slug) {
  return `/services/${slug}/`;
}

function pageHead(config, { title, description, canonical, schema, isHub = false }) {
  const graph = JSON.stringify(schema).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#173d35">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
  <meta name="application-name" content="soulmdo.com">
  <meta name="author" content="soulmdo.com">
  <title>${escapeHtml(title)}</title>
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="alternate" hreflang="en" href="${escapeHtml(canonical)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="soulmdo.com">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(absolute(config, 'assets/og-cover.png'))}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="soulmdo — interest-based dating and friendship app. Hear your frequency, draw closer.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(absolute(config, 'assets/og-cover.png'))}">
  <link rel="stylesheet" href="/assets/fonts/fonts.css">
  <link rel="stylesheet" href="/styles.css?v=${escapeHtml(config.assetVersion)}">
  <link rel="stylesheet" href="/landing.css?v=${escapeHtml(config.assetVersion)}">
  <script type="application/ld+json">
${graph}
  </script>
</head>`;
}

function brand() {
  return `<a class="brand" href="/" aria-label="soulmdo.com home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="brand-name">soulmdo.com<small>GLOBAL FRIENDSHIP</small></span></a>`;
}

function routeSwitchLinks() {
  return `<a class="route-switch" data-route-switch="mainland" href="https://cf.soulmdo.com/" hidden aria-label="Mainland China accelerated site"><span class="route-switch-full">Mainland China accelerated site</span><span class="route-switch-short">CN</span> <span aria-hidden="true">↗</span></a><a class="route-switch" data-route-switch="global" href="https://soulmdo.com/" hidden aria-label="Global site"><span class="route-switch-full">Global site</span><span class="route-switch-short">Global</span> <span aria-hidden="true">↗</span></a>`;
}

function header() {
  return `<header class="landing-header">
  ${brand()}
  <nav class="landing-nav" aria-label="Primary navigation">
    <a href="/">Home</a>
    <a href="/services/">Services</a>
    <a href="/#faq">FAQ</a>
    <a href="https://github.com/wuzhiguoyy/dating-fourm-official-website" target="_blank" rel="noopener">GitHub ↗</a>
  </nav>
  ${routeSwitchLinks()}
  <a class="landing-contact" href="#contact">WeChat: wxgsdc</a>
</header>`;
}

function footer() {
  return `<footer class="site-footer landing-footer">
  ${brand()}
  <p>Get to know kindred people, slowly, through words and voice. Build a social product people love.</p>
  <div class="footer-links"><a href="/">Home</a><a href="/services/">Services</a><a href="/#faq">FAQ</a><a href="/zh/">中文</a><a href="https://github.com/wuzhiguoyy/dating-fourm-official-website" target="_blank" rel="noopener">GitHub ↗</a></div>
  <small>© <span>2026</span> soulmdo.com</small>
</footer>`;
}

function hero(config, content, isHub) {
  const highlights = (content.highlights || []).length
    ? `<ul class="landing-highlights">${content.highlights.map((item) => `<li><span aria-hidden="true">✓</span>${escapeHtml(item)}</li>`).join('')}</ul>`
    : '';
  return `<section class="landing-hero">
  <p class="landing-eyebrow">${escapeHtml(content.eyebrow)}</p>
  <h1>${escapeHtml(content.headline)}</h1>
  <p class="landing-lede">${escapeHtml(content.lede)}</p>
  <div class="landing-actions"><a class="btn btn-primary" href="#contact">Start a project <span aria-hidden="true">↗</span></a><a class="btn btn-text" href="https://github.com/wuzhiguoyy/dating-fourm-app" target="_blank" rel="noopener">See open-source code ↗</a></div>
  ${highlights}
</section>`;
}

function cta(config, content) {
  return `<section class="landing-cta" id="contact">
  <div><p class="landing-eyebrow">LET’S BUILD SOMETHING USEFUL</p><h2>${escapeHtml(content.ctaTitle)}</h2><p>${escapeHtml(content.ctaText)}</p></div>
  <div class="landing-cta-contact"><span>WECHAT</span><strong>wxgsdc</strong><small>Mention what you want to build.</small></div>
</section>`;
}

function wrapPage(config, { title, description, canonical, schema, content, body, isHub = false }) {
  const breadcrumb = isHub
    ? '<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Services</li></ol></nav>'
    : `<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/services/">Services</a></li><li aria-current="page">${escapeHtml(content.shortTitle)}</li></ol></nav>`;
  return `${pageHead(config, { title, description, canonical, schema, isHub })}
<body class="landing-page">
  <a class="skip-link" href="#main">Skip to main content</a>
  ${header()}
  <main id="main">
    ${breadcrumb}
    ${hero(config, content, isHub)}
    ${body}
    ${isHub ? '' : renderMoreServices(content.slug)}
    ${cta(config, content)}
  </main>
  ${footer()}
  <script src="/site-config.js?v=${escapeHtml(config.assetVersion)}"></script>
  <script defer src="/main.js?v=${escapeHtml(config.assetVersion)}"></script>
</body>
</html>
`;
}

function renderPage(config, page) {
  const body = `<article class="landing-sections">
${renderSections(page)}
</article>
${renderFaqs(page)}`;
  const canonical = serviceUrl(config, page.slug);
  return wrapPage(config, {
    title: page.metaTitle,
    description: page.metaDescription,
    canonical,
    schema: schemaForPage(config, page),
    content: page,
    body
  });
}

function renderHub(config) {
  const hub = servicePageData.hub;
  const cards = servicePageData.pages.map((page, index) => `<a class="landing-service-card landing-service-card-${index + 1}" href="${escapeHtml(serviceUrlForPath(page.slug))}">
  <span class="landing-card-no">${String(index + 1).padStart(2, '0')} / ${escapeHtml(page.tag)}</span>
  <h2>${escapeHtml(page.shortTitle)}</h2>
  <p>${escapeHtml(page.metaDescription)}</p>
  <b>Explore this service <span aria-hidden="true">↗</span></b>
</a>`).join('\n');
  const body = `<section class="landing-hub-intro">
  <h2>${escapeHtml(hub.introHeading)}</h2>
  <p>${escapeHtml(hub.introText)}</p>
</section>
<section class="landing-hub-grid" aria-label="Our services">
${cards}
</section>`;
  return wrapPage(config, {
    title: hub.title,
    description: hub.description,
    canonical: serviceUrl(config),
    schema: schemaForHub(config),
    content: hub,
    body,
    isHub: true
  });
}

export function buildServicePages(config) {
  const outputs = new Map();
  outputs.set('services/index.html', renderHub(config));
  for (const page of servicePageData.pages) {
    outputs.set(`services/${page.slug}/index.html`, renderPage(config, page));
  }
  return outputs;
}
