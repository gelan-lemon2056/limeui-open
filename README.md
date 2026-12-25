# LimeUI · 榜单素材生成器（网页版）

**在线体验**：[https://limeui.wwh.us.ci/](https://limeui.wwh.us.ci/) —— 免安装，打开即用。

> **来源与致谢**
> 本项目是 [LiteUI](https://github.com/LaoSiBai/LiteUI-oss)（作者 **LaoSiBai**，MIT 许可）的浏览器端移植版：
> 原版的版式定义（`UI4.0.json`）、元素素材与配色体系来自上游，本仓库把服务端 Skia 渲染改写为
> 纯前端 Canvas 2D，并新增了「合成整张榜单图」导出、渐变上色、字体切换等功能。
> 上游版权声明保留在 [`LICENSE-UPSTREAM`](LICENSE-UPSTREAM)，本仓库同样以 MIT 协议开源。

把原版 LiteUI（Node/TypeScript + 服务端 Skia）的榜单素材生成能力，完整移植到浏览器端的
纯前端实现：Canvas 2D 渲染、零外部请求、单文件可离线运行，并额外提供「合成整张榜单图」导出。

```
npm install     # 本项目零运行时依赖，这步其实只是让 npm 认一下 package.json
npm run build   # 生成 dist/liteui.html 与 dist/liteui-beta.html（单文件，双击即用）
npm run serve   # 起本地服务预览（http://localhost:5173/）
npm run dev     # 构建 + 起服务
```

无 Node 环境也能直接打开 `dist/liteui.html` —— 素材与字体全部内联，不发任何网络请求。

---

## 目录结构

```
src/
  index.html              页面骨架（用 /* @inject:styles */ 和 /* @inject:scripts */ 作为注入点）
  styles/                 样式，构建时按文件名顺序拼接
    01-base.css             变量、字体占位、基础元素
    02-layout.css           布局与栅格
    03-controls.css         按钮、滑杆、开关等控件
    04-dialogs.css          弹窗、日志、灯箱
    05-egg.css              节日彩蛋
  scripts/                逻辑，构建时按文件名顺序拼接进同一个作用域
    00-boot.js              版本号命名空间（公布版 / 内测版共域名的 storage 隔离）
    10-config.js            UI4.0.json 注入、字体表、素材与主题常量
    20-canvas.js            画布与图片加载、字体串拼接
    21-text-metrics.js      文本墨迹测量（把字体度量对齐到原版 Skia 的效果）
    22-evaluate.js          模板求值（移植自原版 src/evaluate.ts）
    23-text-draw.js         单段文字绘制、外扩描边
    24-autocrop.js          透明边缘自动裁剪
    25-content-box.js       内容包围盒
    30-filters.js           滤镜（暖色 / 冷色 / 水彩 / 复古 / 黑白）
    31-align-artist.js      「P主 - 歌姬」行与歌名行墨迹左边缘对齐
    32-render.js            单张元素渲染主流程
    40-color.js             调色：HSV 旋转、渐变 LUT、整图上色
    50-bili.js              哔哩哔哩入口（电脑 / 移动端分流）
    51-scale.js             出图倍率与弱机判定
    52-font-picker.js       字体选择与上传（IndexedDB 持久化）
    53-sfx.js               音效（Freesound CC0 冰块录音，base64 内联）
    54-changelog.js         更新日志
    55-dialogs.js           日志 / 赞助弹窗
    60-egg-newyear.js       元旦 / 春节倒计时彩蛋
    61-egg-xmas.js          圣诞彩蛋（飘雪）
    70-settings.js          设置面板
    71-ui-theme.js          界面深浅色
    72-form.js              表单取值
    73-color-ui.js          配色面板：滑杆、十六进制、渐变、滴管取色
    80-generate.js          批量生成 15 张
    81-grid.js              结果网格与灯箱
    82-encode.js            PNG 编码池（Worker + OffscreenCanvas）
    90-compose.js           合成整张榜单图（周榜 / 传说榜两套版式）
    91-zip.js               极简 ZIP（store 模式，PNG 原始字节直接入包）
    99-boot-demo.js         示例数据、启动
  data/UI4.0.json         元素定义：画布尺寸、字体、字号、文本结构与相对坐标
assets/
  img/                    橘黄主题素材（原版 Img/）
  img-green/              绿色主题素材
  fonts/                  内置字体子集（woff2，含中 / 日 / 英字形）
  sponsor.png             赞助二维码
scripts/
  build.mjs               构建：拼接样式脚本 + 注入素材，产出单文件 / 拆分版
  serve.mjs               预览服务（Node 内置 http，零依赖）
```

## 构建产物

| 命令 | 产物 | 说明 |
| --- | --- | --- |
| `npm run build` | `dist/liteui.html`、`dist/liteui-beta.html` | 单文件版，素材字体全内联，约 8 MB，可直接分发 / 离线打开 |
| `npm run build:split` | 额外生成 `dist/site/` | 拆分加速版：`index.html` 约 340 KB + `assets/` 外置，走多连接并行下载，适合放服务器 |

公布版与内测版差别只在 `__BETA__`：内测版的彩蛋设置常驻可见，公布版只在彩蛋时间窗内出现。
两者同域部署时 localStorage 会被共享，所以 `00-boot.js` 里按版本加了键前缀做隔离。

## 常见改造位置

| 想改什么 | 改哪里 |
| --- | --- |
| 元素尺寸、字号、文本结构 | `src/data/UI4.0.json` |
| 合成整图的元素坐标（周榜） | `src/scripts/90-compose.js` 的 `COMPOSE_SPEC` |
| 另一套版式（传说榜）覆盖 | 同文件 `COMPOSE_PRESETS.legend.ov` |
| 配色 / 渐变 / 滤镜 | `src/scripts/40-color.js`、`73-color-ui.js` |
| 出图倍率、性能策略 | `51-scale.js`、`82-encode.js` |
| 版本号与更新日志 | `54-changelog.js`（首条决定页脚版本号） |
| 界面样式 | `src/styles/*.css` |

### 两条硬约束（改版式时请遵守）

1. **素材只允许等比缩放 + 平移**，不能按宽高分别贴合参考框，否则元素会被拉伸。
2. **会随数据换形态的元素**（排名变化图标：上升 / 下降 / 持平 / New / Re / Rf；上周排名的 `~` 与数字）
   必须按**素材画布**整体缩放，不能按内容包围盒缩放 —— 否则「持平」这种扁横条会被按高度放大成一条巨杠。

## 许可

本项目基于 [LiteUI-oss](https://github.com/LaoSiBai/LiteUI-oss)（作者 LaoSiBai，MIT，Copyright (c) 2026）的版式与素材定义移植，
同样以 MIT 协议开源，见 `LICENSE` 与 `LICENSE-UPSTREAM`。
内置字体均为可再分发的开源字体，音效为 Freesound CC0 素材。
