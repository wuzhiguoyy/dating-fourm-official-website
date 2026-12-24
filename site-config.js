/*
 * 官网正式入口配置。
 * 修改 h5Url 后需同步重新生成 assets/qr-h5.svg，并更新 qrImage 的版本号。
 */
window.SOULMDO_SITE_CONFIG = {
  pcUrl: 'https://pc.soulmdo.com/',
  h5Url: 'https://m.soulmdo.com/',
  qrImage: '/assets/qr-h5.svg?v=20261222',
  // 固定下载入口：后端从当前 MinIO 对象流式读取，直接返回 APK。
  // 发新版本只需替换 MinIO 的 releases/android/soulmdo-android.apk，无需重新部署官网。
  apkUrl: 'https://m.soulmdo.com/api/v1/app/android',
  apkReady: true,
  // 可选的 iOS 上架链接；为空时 iOS 用户会被引导到手机 H5。
  iosUrl: ''
};
