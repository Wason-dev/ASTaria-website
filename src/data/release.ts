// 官网唯一的公开发布信息来源。发新版时只改这个文件，然后运行 `npm run verify:release`。
// 所有字段必须与 GitHub Release 的公开资产一致；verify-release.mjs 会逐项比对。
// 1.0.0：2026-12-13 发布。macOS 已完成 Developer ID 签名与 Apple 公证；Windows 未做 Authenticode 签名、未完成实机验证；Android 首次发布，APK 用发行密钥签名；iOS 仍在处理 TestFlight。

export type PlatformId = 'macos' | 'windows' | 'android' | 'ios';
export type Status = 'available' | 'testing' | 'planned' | 'unavailable';

export interface Asset {
  label: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
}

export interface Platform {
  platform: PlatformId;
  name: string;
  architecture?: string;
  requirement?: string;
  status: Status;
  statusLabel: string;
  signingStatus: string;
  assets: Asset[];
  notes: string[];
  installAnchor: string;
}

export interface ReleaseManifest {
  version: string;
  displayName: string;
  tag: string;
  publishedAt: string;
  prerelease: boolean;
  repo: string;
  platforms: Platform[];
}

export const release: ReleaseManifest = {
  version: '1.0.0',
  displayName: '1.0.0',
  tag: 'v1.0.0',
  publishedAt: '2026-12-13T15:09:29Z',
  prerelease: false,
  repo: 'Wason-dev/ASTaria',
  platforms: [
    {
      platform: 'macos',
      name: 'macOS',
      architecture: 'Apple Silicon（arm64）',
      requirement: 'macOS 13 或更新版本，M 系列芯片。不支持 Intel Mac。',
      status: 'available',
      statusLabel: '可下载 · 正式版',
      signingStatus: 'Developer ID 签名，已通过 Apple 公证',
      assets: [
        {
          label: 'DMG 磁盘映像',
          fileName: 'ASTaria-1.0.0-mac-arm64-signed.dmg',
          sizeBytes: 261027449,
          sha256: '573a4c4351b51a0daf431d1e55392a4f68e146cf58246b0f3093ecd405f0fb21',
        },
      ],
      notes: [
        '本版已完成 Developer ID 签名与 Apple 公证。首次打开时，macOS 仍可能询问是否打开从互联网下载的应用，按提示确认即可；不需要解除隔离，也不要关闭 Gatekeeper。',
        '如果提示签名无效、文件已损坏或含有恶意软件，请停止安装，从官方 Release 重新下载并核对 SHA-256。',
        'Beta12.1 的 Mac 用户请从正式发布页手动下载升级。',
      ],
      installAnchor: 'macos',
    },
    {
      platform: 'windows',
      name: 'Windows',
      architecture: 'x64',
      requirement: 'Windows x64。Windows 10 有历史测试记录。',
      status: 'testing',
      statusLabel: '可下载 · 未完成实机验证',
      signingStatus: '未做 Authenticode 代码签名',
      assets: [
        {
          label: '安装程序',
          fileName: 'ASTaria-1.0.0-win-x64-setup.exe',
          sizeBytes: 231659116,
          sha256: '0c10b29057755f17cbcdcab2160ad890fefaab692b037481e9fcd2ffadc1424e',
        },
        {
          label: '便携包',
          fileName: 'ASTaria-1.0.0-win-x64-portable.zip',
          sizeBytes: 276316508,
          sha256: '2f9fadcbc4495744e202c6311f56dd51001421fecbfa447207a07d903bdc62be',
        },
      ],
      notes: [
        '本版 Windows 包的实机安装与交互、Windows 11、真实自动升级与失败回退都尚未验证。',
        '可能出现 SmartScreen 提示，原因是安装包没有代码签名。请只从 GitHub Release 获取，并核对 SHA-256。',
      ],
      installAnchor: 'windows',
    },
    {
      platform: 'android',
      name: 'Android',
      architecture: 'arm64',
      requirement: 'Android 7.0 或更新版本。首次正式发布 Android 版。',
      status: 'available',
      statusLabel: '可下载 · 首次发布',
      signingStatus: '发行密钥签名（APK）',
      assets: [
        {
          label: 'APK 安装包',
          fileName: 'ASTaria-1.0.0-android-release.apk',
          sizeBytes: 152215180,
          sha256: '2e0a414103860f600a5e0a55903fd0851161564cf2b0b0ea1cd272ad1a2d514d',
        },
      ],
      notes: [
        '这是 ASTaria 第一次正式发布 Android 版。文件来自 GitHub Release，使用发行密钥签名。',
        '下载后在文件管理器或浏览器里打开 APK，按系统提示允许来自这一来源的安装；不通过 Google Play 分发。',
        '手机云模型目前只支持 DeepSeek API；本机事项、日程、对话和设置保存在当前设备，可用 JSON 备份导出与恢复。',
      ],
      installAnchor: 'android',
    },
    {
      platform: 'ios',
      name: 'iOS',
      status: 'testing',
      statusLabel: 'TestFlight 测试准备中',
      signingStatus: '—',
      assets: [],
      notes: [
        'iOS（iPhone 和 iPad）正在处理 TestFlight 测试，正式版将在后续发布。',
        '目前没有公开邀请链接、IPA 下载或 App Store 入口，也没有承诺发布日期。',
      ],
      installAnchor: 'ios',
    },
  ],
};

// ---- 派生值：页面只读这些，不手写 URL 与大小 ----

export const releaseUrl = `https://github.com/${release.repo}/releases/tag/${release.tag}`;
export const releasesIndexUrl = `https://github.com/${release.repo}/releases`;
export const repoUrl = `https://github.com/${release.repo}`;
export const assetUrl = (fileName: string) =>
  `https://github.com/${release.repo}/releases/download/${release.tag}/${fileName}`;
export const checksumUrl = (fileName: string) => `${assetUrl(fileName)}.sha256`;

export const formatSize = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MiB`;
export const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};
export const publishedDate = formatDate(release.publishedAt);
export const downloadablePlatforms = release.platforms.filter((p) => p.assets.length > 0);
export const platformOf = (id: PlatformId) => release.platforms.find((p) => p.platform === id)!;
