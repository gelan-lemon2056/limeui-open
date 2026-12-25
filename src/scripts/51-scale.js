/* ── 出图倍率 ───────────────────────────────────────────────
     2× 是超采样：同一张素材按 2 倍像素渲染再输出，边缘更锐但工作量是 4 倍。
     手机上（尤其华为/鸿蒙平板这类弱 GPU + 软件光栅）2× 很容易被放大成
     几十秒。原尺寸 = 本项目设计稿尺寸，也是原版 LiteUI 的输出大小，
     在手机上快约 4 倍，观感几乎无差。默认「自动」：低配设备走原尺寸。 */
  var SCALE_MODES = ["auto", "1", "2"];
  var scaleMode = "2";   /* 默认最高画质；「自动」在低配机会降到原尺寸，观感偏糊，改为默认高清 */
  try{
    var _sc = localStorage.getItem(NS + "scale");
    if (_sc === "1" || _sc === "2") scaleMode = _sc;   /* 旧存档的 auto 视为未选择，迁到高清 */
  }catch(e){}

  function weakDevice(){
    var cpu = navigator.hardwareConcurrency || 4;
    var mem = navigator.deviceMemory || 4;
    if (mem <= 4) return true;
    if (isHandheld() && cpu <= 8) return true;
    return false;
  }
  function pickScale(){
    var base = Number(CONFIG.scale || 2);
    if (scaleMode === "1") return 1;
    if (scaleMode === "2") return base;
    return weakDevice() ? 1 : base;
  }
  function syncScaleUI(){
    var map = { auto:"scAuto", "1":"sc1", "2":"sc2" };
    Object.keys(map).forEach(function(k){
      var el = $(map[k]); if (!el) return;
      if (k === scaleMode) el.classList.add("on"); else el.classList.remove("on");
    });
    var hint = $("scaleHint");
    if (hint){
      hint.textContent = scaleMode === "auto"
        ? (weakDevice() ? "自动 · 本机按原尺寸" : "自动 · 本机按高清")
        : (scaleMode === "1" ? "原尺寸 · 最快" : "高清 · 最清晰");
    }
  }
