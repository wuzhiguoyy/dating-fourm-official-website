<div align="center">

# soulmdo — Official Website

**Open-source, ten-language website for soulmdo: an interest-based dating and friendship app. English is the primary language and the default home page.**

[Live website](https://soulmdo.com/) · [GitHub repository](https://github.com/wuzhiguoyy/dating-fourm-official-website) · [App source](https://github.com/wuzhiguoyy/dating-fourm-app) · [中文说明](README.zh-CN.md)

![Static site](https://img.shields.io/badge/HTML%20%2F%20CSS%20%2F%20JS-Static%20site-173d35?style=flat-square)
![Languages](https://img.shields.io/badge/languages-10-f0664d?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-4c6b60?style=flat-square)

</div>

![soulmdo — Find someone on your wavelength](assets/og-cover.png)

## Open-source and customer projects

> ### Want to build a social, dating or communication product? Contact WeChat: `wxgsdc`
>
> **Social & dating apps · IM instant messaging · Business communication · Global trade communication**
>
> App / H5 / PC / WeChat Mini Program development, deployment consulting and open-source collaboration. Mention **soulmdo** when adding me.

This is the complete source behind [soulmdo.com](https://soulmdo.com/) — not a theme or landing-page mockup. The site presents the soulmdo dating and friendship product and the custom communication software services we offer to international clients.

## Preview

| English home | Services section |
| :---: | :---: |
| ![English home page](docs/screenshots/home-en.png) | ![English services section](docs/screenshots/services-en.png) |

| Service overview | Dating app development | 
| :---: | :---: |
| ![English services overview](docs/screenshots/services-hub-en.png) | ![Custom dating app development](docs/screenshots/service-detail-en.png) |

## What the website does

### soulmdo dating & friendship product

- Interest-based discovery, moments, private messages and one-to-one voice calls
- Email sign-up without a phone number
- Desktop PC site, mobile H5 by QR code and Android app download
- Clear privacy boundaries, account security, blocking and reporting

### Software services for customers

| Service | What we build | Detail page |
| --- | --- | --- |
| **Social & dating app development** | Interest discovery, profiles, moments, private chat, voice calls, memberships, content safety | [Custom dating app development](https://soulmdo.com/services/custom-dating-app-development/) |
| **IM instant messaging** | Direct and group chat, media and file sharing, delivery states, offline notifications, multi-device sync | [Instant messaging app development](https://soulmdo.com/services/instant-messaging-app-development/) |
| **Business communication** | Shared customer inbox, inquiry follow-up, team collaboration, roles, notifications and integrations | [Business communication software](https://soulmdo.com/services/business-communication-software/) |
| **Global trade communication** | Buyer, seller and supplier messaging, inquiry context, multilingual workflows, documents and time zones | [Global trade communication software](https://soulmdo.com/services/global-trade-communication-software/) |

See the [services overview](https://soulmdo.com/services/) for all four offers in one place.

## Languages and routes

| Language | Route | Role |
| --- | --- | --- |
| **English** | `/` | Primary language, default page and `x-default` |
| 简体中文 | `/zh/` | Chinese |
| 繁體中文 | `/zh-tw/` | Traditional Chinese |
| 한국어 | `/ko/` | Korean |
| 조선어 | `/ko-kp/` | Korean (North Korea) |
| Français | `/fr/` | French |
| Русский | `/ru/` | Russian |
| Español | `/es/` | Spanish |
| العربية | `/ar/` | Arabic, RTL |
| 日本語 | `/ja/` | Japanese |

The old `/en/` address redirects to `/` (HTTP 301 on the bundled server; a meta-refresh page is included for static hosts).

## Built to be found by customers

- **English root page** with a direct title, H1 and description for interest-based dating and friendship
- **Unique page titles and descriptions** for the homepage, all language versions and all five English service pages
- **Canonical URLs** on every page; reciprocal `hreflang` across ten languages and `x-default` on the English root
- **Five dedicated English service pages** for the main customer searches:
  - `/services/` — custom social, messaging and trade communication software
  - `/services/custom-dating-app-development/` — custom dating app development
  - `/services/instant-messaging-app-development/` — IM and chat app development
  - `/services/business-communication-software/` — business and customer communication software
  - `/services/global-trade-communication-software/` — multilingual global trade communication software
- **Real explanatory content** on each service page: capabilities, delivery approach, platform notes and service-specific FAQs
- **Structured data** for `Organization`, `WebSite`, `WebPage`, `FAQPage` (6 questions on the homepage), `OfferCatalog` (4 services), plus `Service`, `BreadcrumbList`, `CollectionPage` and `ItemList` on the service pages
- **Fresh English sharing artwork** in a 1200×630 `assets/og-cover.png`, with matching Open Graph and Twitter Card tags
- **One XML sitemap** listing 17 canonical URLs: ten language homepages, five English service pages and the `pc` / `m` subdomain entry points, with language alternates
- **Fast static HTML**, local icons, a locale-aware `site.webmanifest`, robots.txt and retained Bing / Google verification files
- **Self-hosted fonts**, local product screenshots and no external font or image CDN

## Technical structure

- Plain HTML / CSS / JS — **zero runtime dependencies and no bundler**
- `i18n/locales.json` defines languages, routes, site URL and asset version
- `i18n/messages/*.json` holds the ten language packs
- `i18n/service-pages.en.json` holds the detailed English service content
- `build-i18n.mjs` builds localized pages, manifests, sitemap, metadata and structured data
- `service-pages.mjs` renders the English service hub and detail pages
- `verify-i18n.mjs` validates titles, canonical tags, language links, FAQ / service data, sitemap entries and more
- `server.mjs` serves the site on port `8388` with directory indexes and legacy `/en` redirects

```text
i18n/
  locales.json                  language routes: en at /, zh-CN at /zh/
  messages/*.json               10 translated language packs
  service-pages.en.json         detailed English service pages
  template.html                 localized home page template
services/
  index.html                    English services overview
  custom-dating-app-development/
  instant-messaging-app-development/
  business-communication-software/
  global-trade-communication-software/
screens/                        product screenshots
assets/fonts/                   local fonts and compact WOFF2 subsets
assets/og-cover.png             1200×630 English sharing image
landing.css / service-pages.mjs service page styling and renderer
docs/screenshots/               English preview images for this README
```

## Run locally

Requirements: **Node.js 18+**. No npm dependencies are needed.

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-official-website.git
cd dating-fourm-official-website
npm start
```

Open `http://127.0.0.1:8388`. The site defaults to English at `/`.

After editing translations or service content:

```powershell
npm run build:i18n
npm run check:i18n
```

Environment variables: `PORT` (default `8388`), `SITE_URL` (default `https://soulmdo.com/`), `SCREEN_ROOT` (default local `screens`), `PRODUCT_ASSET_ROOT` (default local `assets`).

## Contributing

Fork the repository and create a `feat/xxx` or `fix/xxx` branch. After editing content, run `npm run build:i18n` and `npm run check:i18n`, then open a pull request. Issues should include the page URL, language, device, browser and reproduction steps.

Maintainers: the ready-to-paste GitHub description, website field, topics and launch checklist are in [GitHub publishing](docs/github-publishing.md).

## License

Released under the **MIT License** — see [LICENSE](LICENSE).

Want to discuss a social, dating or communication software project? Contact WeChat **wxgsdc**.
