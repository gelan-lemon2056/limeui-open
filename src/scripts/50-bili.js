/* =====================================================================
   * 交互
   * ===================================================================== */
  var $ = function(id){ return document.getElementById(id); };

  var state = {
    theme:"green", hue:100, sat:100, val:100,
    mode:"solid", gradDir:"v", gradN:2,
    gradStops:["#FF7A18","#FFD400","#35E08A","#3B8DFF","#B44BFF","#00E0D6","#FF3B6B"],
    files:[], busy:false, zipping:false, lastScale:0, compose:null
  };

  /* ── 哔哩哔哩入口：电脑走空间链接，手机/平板走短链 ── */
  var BILI_DESKTOP = "https://space.bilibili.com/3546639495071910?spm_id_from=333.337.0.0";
  var BILI_MOBILE  = "https://b23.tv/o2d0swh";

  function isHandheld(){
    var ua = navigator.userAgent || "";
    if (/Android|iPhone|iPod|iPad|Tablet|Mobile|HarmonyOS|Silk|Kindle/i.test(ua)) return true;
    /* iPadOS 13+ 的 Safari 会伪装成 Macintosh，用触点数量补判 */
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return true;
    return false;
  }
  function applyBiliLink(){
    var el = $("biliBtn");
    if (!el) return;
    el.setAttribute("href", isHandheld() ? BILI_MOBILE : BILI_DESKTOP);
  }
  applyBiliLink();
