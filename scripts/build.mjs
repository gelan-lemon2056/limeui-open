/**
 * LimeUI 构建脚本（零依赖，纯 Node 内置模块）
 *
 *   node scripts/build.mjs            生成单文件版 dist/liteui.html + dist/liteui-beta.html
 *   node scripts/build.mjs --split    额外生成「拆分加速版」dist/site/（图片字体外置，多连接并行下载）
 *
 * 做的事：
 *   1. 读 src/index.html 作为页面骨架
 *   2. 按文件名顺序拼接 src/styles/*.css  → 注入 <style>，其中 __FONTFACE__ 换成 @font-face 列表
 *   3. 按文件名顺序拼接 src/scripts/*.js → 注入 <script>
 *   4. 把 UI4.0.json、素材 PNG、字体、赞助二维码按 __XXX__ 占位符填进去
 *   5. __BETA__ 决定这是公布版还是内测版
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => join(ROOT, ...a);
const read = (f) => readFileSync(p(f), 'utf8');
const b64 = (f) => readFileSync(p(f)).toString('base64');

/* 内置字体：字体名、样式、字重、文件名 */
const FACES = [
  ['Cascadia Code',    'normal', '400', 'cascadia-400.woff2'],
  ['Cascadia Code',    'normal', '700', 'cascadia-700.woff2'],
  ['Dela Gothic One',  'normal', '400', 'DelaGothicOne-Regular.woff2'],
  ['Noto Sans SC',     'normal', '900', 'NotoSansSC-Black.woff2'],
  ['Space Grotesk',    'normal', '700', 'SpaceGrotesk-Bold.woff2'],
  ['Space Mono',       'italic', '700', 'SpaceMono-BoldItalic.woff2'],
  ['Noto Sans SC Reg', 'normal', '400', 'NotoSansSC-Regular.woff2'],
  ['Noto Serif SC',    'normal', '900', 'NotoSerifSC-Black.woff2'],
  ['LXGW WenKai',      'normal', '400', 'LXGWWenKai-Medium.woff2'],
];

const split = process.argv.includes('--split');
const outDir = p('dist');

/* ---------- 素材映射：inline 走 data URI，split 走相对路径 ---------- */
function imgMap(dirName, outPrefix, inline){
  const files = readdirSync(p('assets', dirName)).filter((f) => f.endsWith('.png')).sort();
  const map = {};
  for (const f of files){
    map[f] = inline
      ? 'data:image/png;base64,' + b64(join('assets', dirName, f))
      : `${outPrefix}${f}`;
  }
  return map;
}

function fontCss(inline){
  return FACES.map(([fam, style, weight, file]) => {
    const src = inline
      ? 'url(data:font/woff2;base64,' + b64(join('assets', 'fonts', file)) + ')'
      : `url(assets/${file})`;
    return `@font-face{font-family:'${fam}';font-style:${style};font-weight:${weight};`
         + `font-display:block;src:${src} format('woff2');}`;
  }).join('\n');
}

/* ---------- 拼接样式与脚本 ---------- */
const cssFiles = readdirSync(p('src', 'styles')).filter((f) => f.endsWith('.css')).sort();
const jsFiles  = readdirSync(p('src', 'scripts')).filter((f) => f.endsWith('.js')).sort();

const css = cssFiles.map((f) => read(join('src', 'styles', f))).join('\n');
const js  = jsFiles.map((f) => read(join('src', 'scripts', f))).join('\n');

/* ---------- 注入 ---------- */
const inlineSponsor = 'data:image/png;base64,' + b64(join('assets', 'sponsor.png'));

const shell = read(join('src', 'index.html'));
function render(beta, inline){
  return shell
    .replace('/* @inject:styles */', () => css.replace('__FONTFACE__', fontCss(inline)))
    .replace('/* @inject:scripts */', () => js)
    .replace('__CONFIG_JSON__', () => JSON.stringify(JSON.parse(read(join('src', 'data', 'UI4.0.json'))), null, 1))
    .replace('__IMG_MAP__', () => JSON.stringify(imgMap('img', 'assets/', inline), null, 0))
    .replace('__IMG_MAP_GREEN__', () => JSON.stringify(imgMap('img-green', 'assets/green/', inline), null, 0))
    .replace('__SPONSOR__', () => inline ? inlineSponsor : 'assets/sponsor.png')
    .replace('__NOTICE_CSS__', '')
    .replace('__NOTICE_HTML__', '')
    .replace('__BETA__', () => String(beta));
}

/* ---------- 输出 ---------- */
mkdirSync(outDir, { recursive: true });
const t0 = Date.now();
const kb = (n) => (n / 1024).toFixed(0) + ' KB';

for (const [file, beta] of [['liteui.html', false], ['liteui-beta.html', true]]){
  const html = render(beta, true);
  writeFileSync(join(outDir, file), html);
  console.log(`✓ dist/${file}  ${kb(Buffer.byteLength(html))}`);
}

if (split){
  const site = join(outDir, 'site');
  rmSync(site, { recursive: true, force: true });
  mkdirSync(join(site, 'assets', 'green'), { recursive: true });

  for (const f of readdirSync(p('assets', 'img')))
    copyFileSync(p('assets', 'img', f), join(site, 'assets', f));
  for (const f of readdirSync(p('assets', 'img-green')))
    copyFileSync(p('assets', 'img-green', f), join(site, 'assets', 'green', f));
  for (const f of readdirSync(p('assets', 'fonts')))
    copyFileSync(p('assets', 'fonts', f), join(site, 'assets', f));
  copyFileSync(p('assets', 'sponsor.png'), join(site, 'assets', 'sponsor.png'));

  writeFileSync(join(site, 'index.html'), render(false, false));
  writeFileSync(join(site, 'index-beta.html'), render(true, false));

  let total = 0;
  (function walk(d){
    for (const f of readdirSync(d)){
      const full = join(d, f);
      if (statSync(full).isDirectory()) walk(full); else total += statSync(full).size;
    }
  })(site);
  console.log(`✓ dist/site/  index.html + index-beta.html + assets/  ${kb(total)}`);
}

console.log(`完成，用时 ${Date.now() - t0}ms · 样式 ${cssFiles.length} 个 · 脚本 ${jsFiles.length} 个`);
