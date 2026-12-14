// 文案与产物红线检查：扫描源码与构建产物，命中任一条即失败。
//   node scripts/verify-claims.mjs --src     扫描 src/
//   node scripts/verify-claims.mjs --dist    扫描 dist/（构建后）
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const args = new Set(process.argv.slice(2));
const roots = [args.has('--src') && 'src', args.has('--dist') && 'dist'].filter(Boolean);
if (!roots.length) roots.push('src');

// 只允许以否定形式出现的说法：命中词前 12 个字符内必须有否定词（列表式的句子可放宽到 30 个字符，见 win）。
const NEG = /(未|没有|不|尚未|并非|不是|无|非|还没|暂无|不能|不会|禁止|不要|不等于)/;
// 1.0.0 之后的事实变化：macOS 已完成 Developer ID 签名与 Apple 公证，Android 首次发布 APK，1.0.0 已正式发布。
// 这些可以写；仍然拦截的是没有做过或不能公开说的部分（Windows 签名、iOS 下载入口、端到端加密、私密资料）。
const RULES = [
  // macOS：公证是真的，但「已公证」前面不能带否定之外的含糊条件；只拦「已通过公证」这类没有实据的措辞之外，
  // 更要拦的仍是把 Beta12.1 或未签名的包说成公证版。Beta12.1 的历史叙述必须保留原样。
  { re: /(ad-hoc|未经 Apple 公证)[^。\n]{0,30}(1\.0|正式版)/g, why: '把 1.0 的包说成 ad-hoc 或未公证' },
  { re: /(Beta ?12\.1|0\.1\.0-beta)[^。\n]{0,40}(已通过 Apple 公证|Developer ID 签名)/g, why: '把 Beta12.1 说成已签名或公证' },
  // Windows：始终没有 Authenticode 签名、没有完成实机验证
  { re: /(Authenticode[^。\n]{0,6}(已签名|签名完成))|Windows[^。\n]{0,8}代码签名[^。\n]{0,4}已完成/g, why: '宣称 Windows 已做代码签名' },
  { re: /安全签名版/g, why: '宣称 Windows 安全签名版' },
  { re: /Windows ?11[^。\n]{0,4}(已验收|已支持|完美)/g, why: '宣称 Windows 11 已验收' },
  // iOS：只有 TestFlight 准备中，没有下载入口
  { re: /(下载|安装)[^。\n]{0,4}IPA/g, why: 'IPA 下载说法', neg: true },
  { re: /iOS[^。\n]{0,8}(已发布|正式版已|现已推出)/g, why: '声称 iOS 已发布', neg: true },
  { re: /App Store[^。\n]{0,6}(下载|获取|入口)/g, why: 'App Store 下载入口说法', neg: true, win: 30 },
  // Android：已发布，但只能指向 GitHub Release 的 APK，不能声称上架应用商店
  { re: /(Google Play|应用商店)[^。\n]{0,6}(下载|获取|上架)/g, why: 'Android 上架应用商店说法', neg: true, win: 30 },
  // 版本号：下一版不再叫 v1.0；1.0 已发布，旧版本不得写成「当前」
  { re: /Beta ?13/gi, why: '出现 Beta13' },
  { re: /(当前(公开)?版本|最新版本)[^。\n]{0,12}(Beta12\.1|0\.1\.0-beta)/g, why: '把 Beta12.1 说成当前版本' },
  { re: /(Beta12\.1|0\.1\.0-beta\.12\.1)[^。\n]{0,10}(预发布|当前)/g, why: '把 Beta12.1 当作当前预发布', neg: true },
  // 安全与隐私：始终不能这么写
  { re: /端到端加密/g, why: '端到端加密说法', neg: true },
  { re: /零知识/g, why: '零知识说法', neg: true },
  { re: /API ?Key[^。\n]{0,8}(会|自动)同步/g, why: 'API Key 会同步', neg: true },
  { re: /(高速|极速|秒速)下载/g, why: '承诺下载速度' },
  // 私密资料与密钥
  { re: /PROJECT_ROADMAP/g, why: '私密路线图' },
  { re: /\/Users\/[A-Za-z0-9._-]+/g, why: '本地绝对路径' },
  { re: /\b(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, why: '疑似密钥' },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g, why: '私钥' },
];

const TEXT = new Set(['.astro', '.ts', '.js', '.mjs', '.css', '.html', '.json', '.md', '.txt', '.svg', '.xml']);
const SKIP_FILES = new Set(['verify-claims.mjs']);
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') yield* walk(p); }
    else if (TEXT.has(extname(e.name)) && !SKIP_FILES.has(e.name)) yield p;
  }
}

const hits = [];
for (const root of roots) {
  try { await stat(root); } catch { console.error(`跳过：${root} 不存在`); continue; }
  for await (const file of walk(root)) {
    const text = await readFile(file, 'utf8');
    for (const r of RULES) {
      for (const m of text.matchAll(r.re)) {
        const before = text.slice(Math.max(0, m.index - (r.win ?? 12)), m.index);
        if (r.neg && NEG.test(before)) continue;
        const line = text.slice(0, m.index).split('\n').length;
        hits.push(`${file}:${line}  ${r.why}  «${text.slice(Math.max(0, m.index - 16), m.index + m[0].length + 8).replace(/\s+/g, ' ')}»`);
      }
    }
  }
}
if (hits.length) {
  hits.forEach((h) => console.error('  ✗ ' + h));
  console.error(`\n${hits.length} 处违反文案或产物红线。`);
  process.exit(1);
}
console.log(`红线检查通过（${roots.join(', ')}）。`);
