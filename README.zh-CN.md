# soulmdo · 官方网站（中文说明）

**开源、十语言的 soulmdo 官网源码：同频交友、兴趣社交与软件定制开发。GitHub 仓库以英文为默认语言，英文首页位于 `/`。**

[访问官网](https://soulmdo.com/) · [GitHub 仓库](https://github.com/wuzhiguoyy/dating-fourm-official-website) · [App 源码](https://github.com/wuzhiguoyy/dating-fourm-app) · [English README](README.md)

![soulmdo — Find someone on your wavelength](assets/og-cover.png)

## 找我们做项目

> **想做社交、交友、即时通信或贸易沟通软件？联系微信：`wxgsdc`**
>
> 社交 / 交友 App、IM 即时通信、商务沟通、全球贸易通讯，以及 App / H5 / PC / 小程序开发。添加微信请备注 **soulmdo**。

这是 [soulmdo.com](https://soulmdo.com/) 正在使用的完整官网源码，不是主题模板。官网同时展示 soulmdo 交友产品和面向全球客户的定制开发服务。

## 官网预览

| 英文首页 | 定制开发服务 |
| :---: | :---: |
| ![英文首页](docs/screenshots/home-en.png) | ![英文定制开发服务](docs/screenshots/services-en.png) |

| 服务总览 | 交友 App 定制开发 |
| :---: | :---: |
| ![英文服务总览](docs/screenshots/services-hub-en.png) | ![交友 App 定制开发](docs/screenshots/service-detail-en.png) |

## 网站内容

- **soulmdo 交友产品**：兴趣发现、动态、私信、一对一语音、邮箱注册、隐私边界与账号安全
- **社交 / 交友软件**：兴趣匹配、个人资料、动态、私信、语音、会员与内容安全
- **IM 即时通信**：单聊群聊、图片文件、消息状态、离线通知与多端同步
- **商务通信**：客户会话、询盘跟进、团队协作、权限、通知和系统集成
- **全球贸易通信**：买卖家与供应商沟通、询盘上下文、翻译流程、文档与时区

## 语言与地址

| 语言 | 路径 |
| --- | --- |
| **English（默认）** | `/` |
| 简体中文 | `/zh/` |
| 繁體中文 | `/zh-tw/` |
| 한국어 | `/ko/` |
| 조선어 | `/ko-kp/` |
| Français | `/fr/` |
| Русский | `/ru/` |
| Español | `/es/` |
| العربية | `/ar/` |
| 日本語 | `/ja/` |

旧 `/en/` 地址由服务器以 HTTP 301 跳转到 `/`；静态托管时由随附的 `en/index.html` 做等价跳转。

## 让客户搜得到

- 英文首页直接围绕 **interest-based dating and friendship app** 写标题、H1 和描述
- 十个语言首页都有独立本地化标题、描述、Canonical 与 `hreflang`，英文根页面为 `x-default`
- 新增五个英文服务页面，分别对应客户实际搜索的定制交友 App、IM 即时通讯、商务沟通、全球贸易通信需求
- 每个服务页有独立标题、H1、正文、常见问题、面包屑和相邻服务内链
- 结构化数据：`Organization`、`WebSite`、`WebPage`、`FAQPage`、`OfferCatalog`、`Service`、`BreadcrumbList`、`CollectionPage`、`ItemList`
- 17 条规范 URL 写入同一份 `sitemap.xml`：10 个语言首页、5 个英文服务页和 `pc` / `m` 两个子域入口，并列出语言替代地址
- 新的 1200×630 英文分享图、Open Graph、Twitter Card、本地图标与 manifest
- 本地字体、本地截图、没有外部字体或图片 CDN，页面为快速静态 HTML

## 技术结构

- 原生 HTML / CSS / JS，无运行时依赖、无打包器
- `i18n/locales.json`：语言、路径、站点域名、资源版本
- `i18n/messages/*.json`：十语言文案
- `i18n/service-pages.en.json`：英文服务页正文与问答
- `build-i18n.mjs`：生成多语言首页、manifest、sitemap、元数据和结构化数据
- `service-pages.mjs`：生成英文服务总览和四个服务详情页
- `verify-i18n.mjs`：验证标题、Canonical、语言链接、FAQ、Service 数据、sitemap 和内链
- `server.mjs`：默认端口 `8388`，支持目录首页与旧 `/en` 跳转

```text
i18n/                         语言配置、十语言文案、页面模板与服务内容
services/                     服务总览 + 四个英文服务页
screens/                      官网产品截图
assets/fonts/                 本地字体与精简 WOFF2
assets/og-cover.png           英文分享封面
landing.css                   服务页样式
service-pages.mjs             服务页生成器
docs/screenshots/             README 英文预览图
```

## 本地运行

环境要求：Node.js 18+，不需要安装 npm 依赖。

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-official-website.git
cd dating-fourm-official-website
npm start
```

打开 `http://127.0.0.1:8388`，默认进入英文首页。

修改文案或服务内容后：

```powershell
npm run build:i18n
npm run check:i18n
```

环境变量：`PORT`（默认 `8388`）、`SITE_URL`（默认 `https://soulmdo.com/`）、`SCREEN_ROOT`（默认本仓库 `screens`）、`PRODUCT_ASSET_ROOT`（默认本仓库 `assets`）。

## 参与贡献

Fork 仓库并创建 `feat/xxx` 或 `fix/xxx` 分支。修改内容后运行 `npm run build:i18n` 和 `npm run check:i18n`，再提交 Pull Request。Issue 请附页面地址、语言、设备、浏览器和复现步骤。

## License

本项目以 **MIT License** 开源，详见 [LICENSE](LICENSE)。

想做社交、交友或通信软件？联系微信 **wxgsdc**。
