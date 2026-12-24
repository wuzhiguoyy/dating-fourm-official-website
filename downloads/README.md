# soulmdo Android 下载与发布

官网 `site-config.js` 的 `apkUrl` 使用固定入口：

```text
https://m.soulmdo.com/api/v1/app/android
```

后端 `GET /api/v1/app/android` 每次按当前对象 key 读取私有 bucket，并直接流式返回 APK（bucket 私有，与头像/视频同一套 MinIO 机制）。不让手机端访问 MinIO 跳转域名，避免手机浏览器 DNS/网络解析失败。

MinIO 固定对象：

```text
releases/android/soulmdo-android.apk
```

## 发布新版本

1. 先备份当前对象：复制到 `releases/android/backups/soulmdo-android-<打包时间>-<短SHA256>.apk`
2. 上传新 APK 覆盖 `releases/android/soulmdo-android.apk`
3. 验证固定入口 200 下载的 APK 大小/SHA-256 与新包一致

以后只需替换 MinIO 对象，不需要重新部署官网或后端。

## 当前对象（2026-12-23 19:18 打包，v0.1.1 / versionCode 11）

- 包含 `VideoPlayer`、`Camera` 模块
- 大小：19,985,167 字节
- SHA-256：`020B0CA262E0006A33002F1E8448298718A3B1297AA15F1D489C919297E7C31B`
- 备份：`releases/android/backups/soulmdo-android-20261223191812-020B0CA2.apk`
- 上一版备份：`releases/android/backups/soulmdo-android-20261223183750-B1D11C66.apk`
- 上一版备份：`releases/android/backups/soulmdo-android-20261223181630-3C2D5932.apk`

`downloads/soulmdo-android.apk` 仅保留为本地备份，官网已不再引用该静态路径。
