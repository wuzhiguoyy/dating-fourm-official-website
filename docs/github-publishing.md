# GitHub publishing and discovery checklist

This repository is the public source of `https://soulmdo.com/`. The site content itself is already English-first and search-ready; the GitHub About fields below help developers and prospective customers find the repository as well.

## Repository About

**Description**

```text
soulmdo.com official website — open-source, ten-language static site for an interest-based dating and friendship app, plus custom social, IM, business and global trade communication software. English-first, zero dependencies.
```

**Website**

```text
https://soulmdo.com/
```

**Topics**

```text
soulmdo, dating-app, open-source-dating-app, friendship-app, social-network, interest-based-dating, official-website, static-site, multilingual-website, internationalization, nodejs, html, css, javascript, instant-messaging, global-trade, business-communication, software-development, open-source, web-development
```

Upload `assets/og-cover.png` as the repository Social preview image.

## Push the prepared commit

The commit is prepared locally on `main`. Review it and push it when ready:

```powershell
cd D:\sort\github\dating-fourm-official-website
git log -1 --stat
git push origin main
```

Do not add `.idea/`, `node_modules/`, logs or APK files. They are excluded by `.gitignore`.

## Put the new site in front of customers

The code makes the site technically ready to be indexed. Visibility also depends on publishing those files at the live domain and asking search engines to crawl them:

1. Deploy the repository to `https://soulmdo.com/` so the **English page is at `/`**, Chinese is at `/zh/`, and the five `/services/.../` pages exist.
2. In Google Search Console, verify the `soulmdo.com` property, submit `https://soulmdo.com/sitemap.xml`, and request indexing for `/` and each service page.
3. In Bing Webmaster Tools, verify the domain and submit the same sitemap. The repository already contains `BingSiteAuth.xml` and `google30568a9615270688.html`; keep both at the site root.
4. Confirm `https://soulmdo.com/robots.txt` allows crawling and references the sitemap.
5. Use the **URL Inspection** tools after a few days to check that `/`, `/zh/` and the service pages are discovered. Search performance reports will show the actual queries customers use.
6. Link to the website from the GitHub repositories, WeChat articles, business profiles and other public pages — earned links and mentions are what turn technical readiness into real visibility.

## Content already prepared

- English home page at `/`, with the old `/en/` address redirected to it
- Chinese at `/zh/`, plus Traditional Chinese, Korean, French, Russian, Spanish, Arabic and Japanese home pages
- Five English service pages: `/services/`, custom dating app development, instant messaging app development, business communication software and global trade communication software
- Unique titles, descriptions, H1 headings, Open Graph tags and social cover
- Canonical URLs, ten-language hreflang alternates and `x-default`
- FAQ content with matching `FAQPage` structured data
- `Service`, `Organization`, `OfferCatalog`, `BreadcrumbList` and service-hub structured data
- `sitemap.xml` with 17 canonical URLs, plus `robots.txt` and locale manifests
