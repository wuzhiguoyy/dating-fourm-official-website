import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8388);
const siteUrl = (process.env.SITE_URL || 'https://soulmdo.com/').replace(/\/+$/, '') + '/';
const screenRoot = path.resolve(process.env.SCREEN_ROOT || path.join(root, 'screens'));
const productAssetRoot = path.resolve(process.env.PRODUCT_ASSET_ROOT || path.join(root, 'assets'));
const locales = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'locales.json'), 'utf8')).locales;
const localePageFiles = new Map(locales.map((locale) => [
  locale.path,
  path.join(locale.path.replace(/^\//, ''), 'index.html')
]));
const legacyLocalePaths = new Set(['/en', '/en/', '/en/index.html']);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.ico': 'image/x-icon',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.apk': 'application/vnd.android.package-archive'
};
const staticTypes = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.ttf', '.woff2']);

function safeJoin(base, relative) {
  const target = path.resolve(base, '.' + decodeURIComponent(relative));
  return target === base || target.startsWith(base + path.sep) ? target : null;
}

function sendFile(res, base, relative) {
  const target = safeJoin(base, relative);
  if (!target) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.stat(target, (err, stat) => {
    if (!err && stat.isDirectory()) return sendFile(res, target, '/index.html');
    if (err || !stat.isFile()) { res.writeHead(404); res.end('Not found'); return; }
    const ext = path.extname(target).toLowerCase();
    const headers = {
      'Content-Type': mime[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': staticTypes.has(ext) ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    };
    if (ext === '.apk') headers['Content-Disposition'] = 'attachment; filename="soulmdo-android.apk"';
    res.writeHead(200, headers);
    fs.createReadStream(target).pipe(res);
  });
}

function sendText(res, type, body, status = 200) {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  res.end(body);
}

function sendLocalizedPage(res, relativePath = 'index.html') {
  fs.readFile(path.join(root, relativePath), 'utf8', (err, source) => {
    if (err) { sendText(res, 'text/plain; charset=utf-8', 'Not found', 404); return; }
    const html = source.replaceAll('__SITE_URL__', siteUrl);
    sendText(res, 'text/html; charset=utf-8', html);
  });
}

function sendRedirect(res, location) {
  res.writeHead(301, { Location: location });
  res.end();
}

function sendRobots(res) {
  sendText(res, 'text/plain; charset=utf-8',
    ['User-agent: *', 'Allow: /', '', 'Sitemap: ' + siteUrl + 'sitemap.xml', ''].join('\n'));
}

function sendSitemap(res) {
  fs.readFile(path.join(root, 'sitemap.xml'), 'utf8', (err, source) => {
    if (err) { sendText(res, 'text/plain; charset=utf-8', 'Not found', 404); return; }
    sendText(res, 'application/xml; charset=utf-8', source.replaceAll('https://soulmdo.com/', siteUrl));
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  const pathname = decodeURIComponent(url.pathname);
  if (pathname === '/robots.txt') return sendRobots(res);
  if (pathname === '/sitemap.xml') return sendSitemap(res);
  if (pathname.startsWith('/screens/')) return sendFile(res, screenRoot, pathname.slice('/screens'.length));
  if (pathname === '/assets/qr-h5.svg' || pathname === '/assets/qr-h5-cn.svg') return sendFile(res, root, pathname);
  if (pathname.startsWith('/assets/')) return sendFile(res, productAssetRoot, pathname.slice('/assets'.length));
  if (legacyLocalePaths.has(pathname)) return sendRedirect(res, '/' + url.search);
  for (const locale of locales) {
    if (locale.path !== '/' && pathname === locale.path.slice(0, -1)) return sendRedirect(res, locale.path + url.search);
    if (locale.path !== '/' && pathname === locale.path + 'index.html') return sendRedirect(res, locale.path + url.search);
  }
  if (localePageFiles.has(pathname)) return sendLocalizedPage(res, localePageFiles.get(pathname));
  if (pathname === '/index.html') return sendLocalizedPage(res, 'index.html');
  return sendFile(res, root, pathname);
}).listen(port, '0.0.0.0', () => console.log(`soulmdo.com website: http://127.0.0.1:${port}`));
