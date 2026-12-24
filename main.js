(function () {
  'use strict';

  var siteConfig = window.SOULMDO_SITE_CONFIG || {};
  var routeSwitchConfig = siteConfig.routeSwitch || {};
  var isMainlandRoute = location.hostname === (routeSwitchConfig.mainlandHost || 'cf.soulmdo.com');
  var config = siteConfig.routes
    ? (isMainlandRoute ? siteConfig.routes.mainland : siteConfig.routes.global)
    : siteConfig;
  if (!config) config = {};
  var host = location.hostname || '192.168.0.101';
  var protocol = location.protocol === 'https:' ? 'https://' : 'http://';
  var pcUrl = config.pcUrl || (protocol + host + ':8386/');
  var h5Url = config.h5Url || (protocol + host + ':8385/');
  var dialog = document.getElementById('qrDialog');
  var openH5Link = document.getElementById('openH5Link');
  var qrImage = document.getElementById('qrImage');
  var qrUrl = document.getElementById('qrUrl');
  var appDialog = document.getElementById('appDialog');
  var appDialogTitle = document.getElementById('appDialogTitle');
  var appDialogText = document.getElementById('appDialogText');
  var appDialogAction = document.getElementById('appDialogAction');
  var languageMenus = document.querySelectorAll('[data-language-menu]');
  var languageLinks = document.querySelectorAll('[data-language-link]');
  var routeSwitchLinks = document.querySelectorAll('[data-route-switch]');
  var device = detectDevice();
  document.documentElement.setAttribute('data-site-route', isMainlandRoute ? 'mainland' : 'global');

  var i18nNode = document.getElementById('siteI18n');
  var i18n = {};
  try {
    i18n = JSON.parse(i18nNode ? i18nNode.textContent : '{}') || {};
  } catch (_) {
    i18n = {};
  }

  function getMessage(key) {
    return key.split('.').reduce(function (value, part) {
      return value == null ? undefined : value[part];
    }, i18n);
  }

  function formatMessage(template, values) {
    if (typeof template !== 'string') return '';
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, key) {
      return values && Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match;
    });
  }

  function message(key, values) {
    return formatMessage(getMessage(key), values);
  }

  function detectDevice() {
    var ua = navigator.userAgent || '';
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    var touchMac = /Macintosh|Mac OS X/i.test(ua) && navigator.maxTouchPoints > 1;
    var isWeChat = /MicroMessenger/i.test(ua);
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (touchMac && /Mac/i.test(platform));
    var isHarmony = !isIOS && /HarmonyOS|OpenHarmony|ArkWeb/i.test(ua);
    var isAndroid = !isIOS && !isHarmony && /Android/i.test(ua);
    var model = '';
    var match = ua.match(/Android[^;]*;\s*([^;)]+)/i);
    if (match) model = match[1].replace(/Build[\/ ]?.*$/i, '').trim().slice(0, 40);
    return {
      os: isIOS ? 'ios' : isHarmony ? 'harmony' : isAndroid ? 'android' : 'other',
      isMobile: /Mobile|Android|iPhone|iPad|iPod/i.test(ua) || touchMac,
      isWeChat: isWeChat,
      model: model
    };
  }

  function normalizedApkUrl() {
    var configured = config.apkUrl || '/downloads/soulmdo-android.apk';
    try { return new URL(configured, location.href).href; } catch (_) { return configured; }
  }

  function apkDownloadReady() {
    return Boolean(config.apkReady);
  }

  function deviceNote() {
    if (device.isWeChat) return message('detect.wechat');
    if (device.os === 'ios') return message('detect.ios');
    if (device.os === 'android') {
      return device.model
        ? message('detect.androidModel', { model: device.model })
        : message('detect.android');
    }
    if (device.os === 'harmony') return message('detect.harmony');
    if (device.isMobile) return message('detect.mobile');
    return message('detect.desktop');
  }

  function syncAppDownload() {
    var note = document.getElementById('appDeviceNote');
    var labels = document.querySelectorAll('[data-app-download-label]');
    if (note) note.textContent = deviceNote();
    var label = apkDownloadReady() ? message('labels.downloadReady') : message('labels.downloadPending');
    labels.forEach(function (el) { el.textContent = label; });
  }

  function showAppDialog(title, text, actionLabel, actionHref) {
    if (!appDialog) {
      if (actionHref) window.location.href = actionHref;
      else window.alert(text);
      return;
    }
    if (appDialogTitle) appDialogTitle.textContent = title;
    if (appDialogText) appDialogText.textContent = text;
    if (appDialogAction) {
      if (actionLabel && actionHref) {
        appDialogAction.textContent = actionLabel;
        appDialogAction.href = actionHref;
        appDialogAction.hidden = false;
      } else {
        appDialogAction.hidden = true;
      }
    }
    if (typeof appDialog.showModal === 'function') {
      if (!appDialog.open) appDialog.showModal();
    } else {
      appDialog.setAttribute('open', '');
    }
  }

  function showRuntimeDialog(dialogKey, actionHref, values) {
    var copy = getMessage('dialogs.' + dialogKey) || {};
    showAppDialog(
      copy.title || '',
      formatMessage(copy.text || '', values),
      copy.action || '',
      actionHref
    );
  }

  function closeAppDialog() {
    if (!appDialog) return;
    if (typeof appDialog.close === 'function' && appDialog.open) appDialog.close();
    else appDialog.removeAttribute('open');
  }

  function startApkDownload() {
    var url = normalizedApkUrl();
    var link = document.createElement('a');
    link.href = url;
    link.download = 'soulmdo-android.apk';
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    var note = document.getElementById('appDeviceNote');
    if (note) note.textContent = message('labels.downloadStarted');
  }

  function handleAppDownload() {
    if (device.isWeChat) {
      showRuntimeDialog('wechat', h5Url);
      return;
    }
    if (device.os === 'ios') {
      if (config.iosUrl) showRuntimeDialog('iosAppStore', config.iosUrl);
      else showRuntimeDialog('iosNoApk', h5Url);
      return;
    }
    if (device.os === 'android' || device.os === 'harmony') {
      if (!apkDownloadReady()) {
        var deviceName = device.model || message(device.os === 'harmony' ? 'labels.harmonyDevice' : 'labels.androidPhone');
        showRuntimeDialog('androidPending', h5Url, { device: deviceName });
        return;
      }
      startApkDownload();
      return;
    }
    if (device.isMobile) {
      showRuntimeDialog('mobileUnsupported', h5Url);
      return;
    }
    showRuntimeDialog('desktop', h5Url);
  }

  function isMobile() {
    return window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  }

  function syncRouteSwitch() {
    routeSwitchLinks.forEach(function (link) {
      var targetMainland = link.getAttribute('data-route-switch') === 'mainland';
      if (targetMainland === isMainlandRoute) {
        link.hidden = true;
        return;
      }
      var origin = targetMainland ? routeSwitchConfig.mainlandOrigin : routeSwitchConfig.globalOrigin;
      if (!origin) {
        link.hidden = true;
        return;
      }
      var target = new URL(origin);
      target.pathname = location.pathname;
      target.search = location.search;
      target.hash = location.hash;
      link.href = target.href;
      link.hidden = false;
    });
  }

  function syncQr() {
    if (openH5Link) openH5Link.href = h5Url;
    if (qrUrl) qrUrl.textContent = h5Url;
    if (qrImage && config.qrImage) qrImage.src = config.qrImage;
  }

  function openQr() {
    syncQr();
    if (!dialog) { location.href = h5Url; return; }
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    if (openH5Link) openH5Link.focus();
  }

  function closeQr() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  document.addEventListener('click', function (event) {
    var entry = event.target.closest('[data-entry]');
    if (entry) {
      if (isMobile()) openQr();
      else window.location.href = pcUrl;
      return;
    }
    if (event.target.closest('[data-qr]')) { openQr(); return; }
    if (event.target.closest('[data-qr-close]')) { closeQr(); return; }
    if (dialog && event.target === dialog) closeQr();
    if (event.target.closest('[data-app-download]')) { handleAppDownload(); return; }
    if (event.target.closest('[data-open-h5]')) { window.location.href = h5Url; return; }
    if (event.target.closest('[data-app-dialog-close]')) { closeAppDialog(); return; }
    if (appDialog && event.target === appDialog) closeAppDialog();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeQr();
      closeAppDialog();
      languageMenus.forEach(function (menu) {
        if (menu.open) {
          menu.open = false;
          var trigger = menu.querySelector('summary');
          if (trigger) trigger.focus();
        }
      });
    }
  });

  languageMenus.forEach(function (menu) {
    menu.addEventListener('toggle', function () {
      if (!menu.open) return;
      languageMenus.forEach(function (other) {
        if (other !== menu) other.open = false;
      });
    });
  });

  document.addEventListener('click', function (event) {
    languageMenus.forEach(function (menu) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  });

  languageLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var languageTarget = new URL(link.href, window.location.href);
      languageTarget.search = window.location.search;
      languageTarget.hash = window.location.hash;
      event.preventDefault();
      if (languageTarget.href === window.location.href) {
        var languageMenu = link.closest('[data-language-menu]');
        if (languageMenu) languageMenu.open = false;
        return;
      }
      window.location.href = languageTarget.href;
    });
  });

  var year = document.getElementById('copyrightYear');
  if (year) year.textContent = String(new Date().getFullYear());
  syncRouteSwitch();
  syncQr();
  syncAppDownload();
  window.SOULMDO_APP = { device: device, detectDevice: detectDevice, handleDownload: handleAppDownload };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealItems = document.querySelectorAll('.section-head, .feature, .quiet, .steps li, .final-cta');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    revealItems.forEach(function (el) { el.classList.add('reveal-target'); });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(function (el) { observer.observe(el); });
  }
}());
