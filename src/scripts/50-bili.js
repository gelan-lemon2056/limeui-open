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

  /* 手持设备判断：出图倍率用它决定要不要降档 */
  function isHandheld(){
    var ua = navigator.userAgent || "";
    if (/Android|iPhone|iPod|iPad|Tablet|Mobile|HarmonyOS|Silk|Kindle/i.test(ua)) return true;
    /* iPadOS 13+ 的 Safari 会伪装成 Macintosh，用触点数量补判 */
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return true;
    return false;
  }
