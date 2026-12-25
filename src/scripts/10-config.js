/* =====================================================================
   * 配置（UI4.0.json 原样内嵌）
   * ===================================================================== */
  var CONFIG = __CONFIG_JSON__;

  /* 素材：本地 Img/ 目录的 PNG，内嵌为 dataURL（key 为文件名） */
  var IMG_SRC = __IMG_MAP__;
  var IMG_SRC_GREEN = __IMG_MAP_GREEN__;

  /* 素材与字体的主题映射 */
  var FONT_MAP = {
    "DelaGothicOne-Regular": { family:"Dela Gothic One", weight:"400", style:"normal" },
    "NotoSansSC-Black":      { family:"Noto Sans SC",    weight:"900", style:"normal" },
    "SpaceGrotesk-Bold":     { family:"Space Grotesk",   weight:"700", style:"normal" },
    "SpaceMono-BoldItalic":  { family:"Space Mono",      weight:"700", style:"italic" }
  };

  /* 可选字体（全部含中 / 日 / 英字形，fam 为空表示跟随素材原版） */
  var FONT_CHOICES = [
    { fam:"",                 label:"原版（跟随素材）",  w:400 },
    { fam:"Noto Sans SC",     label:"思源黑体 Black",    w:900 },
    { fam:"Noto Sans SC Reg", label:"思源黑体 常规",     w:400 },
    { fam:"Noto Serif SC",    label:"思源宋体 Black",    w:900 },
    { fam:"LXGW WenKai",      label:"霞鹜文楷",          w:400 },
    { fam:"Dela Gothic One",  label:"Dela 粗黑（英数）",  w:400 },
    { fam:"Space Grotesk",    label:"Space Grotesk（英数）", w:700 },
    { fam:"Space Mono",       label:"Space Mono（英数等宽）", w:700, st:"italic" }
  ];
  var FONT_SEL = { num:{ fam:"", w:400 }, name:{ fam:"", w:400 } };
  var UP_FONTS = [];            /* 用户上传的字体 */
  function findFont(fam){
    var i;
    for (i = 0; i < FONT_CHOICES.length; i++) if (FONT_CHOICES[i].fam === fam) return FONT_CHOICES[i];
    for (i = 0; i < UP_FONTS.length; i++) if (UP_FONTS[i].fam === fam) return UP_FONTS[i];
    return null;
  }
  /* 纯数字/英文/符号走数字字体，含中日文字符的走排名字体 */
  function textSlot(text){
    return /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(String(text == null ? "" : text)) ? "name" : "num";
  }
  function slotFont(slot){
    var c = FONT_SEL[slot];
    return c && c.fam ? c : null;
  }

  /* 素材图包的原始主色是橘黄 #FE7715（hue≈25）。主题色由「目标色相」反推旋转量，
     这样滑杆上选多少度，输出就是多少度的颜色，不再有偏移误差。 */
  /* 原版 LiteUI 是「换一整套 PNG」实现主题：orange=橘黄素材、green=绿色素材。
     我们两套都内置，主题色不再靠旋转橘黄素材硬扭（那会得到高饱和荧光绿）。 */
  var ASSET_HUE = { orange: 25, green: 100.4 };
  var ASSET_BASE_RGB = { orange: [0xFE, 0x77, 0x15], green: [0x4F, 0xC9, 0x14] };
  var ASSET_THEME = "orange";   /* 当前渲染所用素材包，generate 开始时设定 */
  /* 色相冷暖：0-70 红橙黄、320-360 品红偏暖 → 暖色；70-320（绿青蓝紫）→ 冷色 */
  function isWarmHue(h){ h = ((h % 360) + 360) % 360; return h < 70 || h > 320; }
  var SRC_HUE = 100.4;          /* 调色基准 = 绿色素材主色 #4FC914 的色相 */

  var EXTRA_ASSETS = [
    { file:"icon-rank-base-yellow.png",   name:"排名底图.png" },
    { file:"icon-history-bace-yellow.png", name:"历史底图.png" },
    { file:"icon-history-cover.png",       name:"历史顶图.png" }
  ];
