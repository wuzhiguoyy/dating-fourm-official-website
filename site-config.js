/*
 * 官网两条线路配置：
 *   soulmdo.com      → 国际线路（global）
 *   cf.soulmdo.com   → 中国大陆加速线路（mainland）
 * 当前访问域名由 main.js 判断，并选用对应的产品入口和下载地址。
 * 修改 h5Url 后需同步重新生成对应线路的二维码并更新 qrImage 版本号。
 */
window.SOULMDO_SITE_CONFIG = {
  routes: {
    global: {
      pcUrl: 'https://pc.soulmdo.com/',
      h5Url: 'https://m.soulmdo.com/',
      qrImage: '/assets/qr-h5.svg?v=20261222',
      // 固定下载入口：后端从当前 MinIO 对象流式读取，直接返回 APK。
      // 发新版本只需替换 MinIO 的 releases/android/soulmdo-android.apk，无需重新部署官网。
      apkUrl: 'https://m.soulmdo.com/api/v1/app/android',
      apkReady: true,
      // 可选的 iOS 上架链接；为空时 iOS 用户会被引导到手机 H5。
      iosUrl: ''
    },
    mainland: {
      pcUrl: 'https://cf-pc.soulmdo.com/',
      h5Url: 'https://cf-h5.soulmdo.com/',
      qrImage: '/assets/qr-h5-cn.svg?v=20261224',
      apkUrl: 'https://cf-h5.soulmdo.com/api/v1/app/android',
      apkReady: true,
      iosUrl: ''
    }
  },
  routeSwitch: {
    mainlandHost: 'cf.soulmdo.com',
    mainlandOrigin: 'https://cf.soulmdo.com',
    globalOrigin: 'https://soulmdo.com'
  }
};
