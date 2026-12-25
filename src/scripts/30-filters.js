/* =====================================================================
   * 后期滤镜（全部用 Canvas 合成模式，走 GPU，不做逐像素循环）
   * ===================================================================== */
  var FILTER_IDS = ["none","warm","cool","water","retro","mono"];
  var filterId = "none";
  try{ var _fl = localStorage.getItem(NS + "filter"); if (FILTER_IDS.indexOf(_fl) >= 0) filterId = _fl; }catch(e){}

  var paperCanvas = null;
  /* 纸纹：细颗粒 + 斑驳水渍，一次生成反复复用 */
  function paperTex(){
    if (paperCanvas) return paperCanvas;
    var s = 256, c = newCanvas(s, s), g = c.getContext("2d");
    var im = g.createImageData(s, s), d = im.data, i, n;
    for (i = 0; i < d.length; i += 4){
      n = Math.random();
      d[i] = d[i+1] = d[i+2] = n < 0.5 ? 0 : 255;
      d[i+3] = Math.round(Math.abs(n - 0.5) * 150);
    }
    g.putImageData(im, 0, 0);
    for (var k = 0; k < 24; k++){
      var x = Math.random()*s, y = Math.random()*s, r = 12 + Math.random()*46;
      var rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, "rgba(0,0,0,0)");
      rg.addColorStop(0.72, "rgba(0,0,0," + (0.05 + Math.random()*0.07).toFixed(3) + ")");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
    paperCanvas = c;
    return c;
  }

  function fxCopy(cv, paint){
    var t = newCanvas(cv.width, cv.height), g = t.getContext("2d");
    g.drawImage(cv, 0, 0);
    paint(g, cv.width, cv.height);
    return t;
  }
  function fxMask(t, cv){
    var g = t.getContext("2d");
    g.globalCompositeOperation = "destination-in";
    g.drawImage(cv, 0, 0);
    g.globalCompositeOperation = "source-over";
    return t;
  }

  function applyFilter(cv){
    if (!cv || filterId === "none") return cv;
    var W = cv.width, H = cv.height, out, t, g;

    if (filterId === "warm" || filterId === "cool"){
      return fxCopy(cv, function(g){
        g.globalCompositeOperation = "source-atop";
        var lg = g.createLinearGradient(0, 0, 0, H);
        if (filterId === "warm"){
          lg.addColorStop(0, "rgba(255,178,90,.34)");
          lg.addColorStop(1, "rgba(255,108,52,.27)");
        } else {
          lg.addColorStop(0, "rgba(118,174,255,.32)");
          lg.addColorStop(1, "rgba(148,118,255,.26)");
        }
        g.fillStyle = lg; g.fillRect(0, 0, W, H);
        g.fillStyle = filterId === "warm" ? "rgba(255,238,204,.14)" : "rgba(216,240,255,.10)";
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "source-over";
      });
    }

    if (filterId === "mono"){
      out = fxCopy(cv, function(g){
        g.globalCompositeOperation = "saturation";
        g.fillStyle = "#808080"; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "source-over";
      });
      return fxMask(out, cv);
    }

    if (filterId === "water"){
      /* 1) 晕染层：缩到 30% 再放大，色块自然化开 */
      var sw = Math.max(1, Math.round(W * 0.30)), sh = Math.max(1, Math.round(H * 0.30));
      var small = newCanvas(sw, sh);
      small.getContext("2d").drawImage(cv, 0, 0, sw, sh);
      var wash = newCanvas(W, H), wg = wash.getContext("2d");
      wg.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in wg) wg.imageSmoothingQuality = "high";
      wg.drawImage(small, 0, 0, W, H);
      /* 2) 清晰底 + 晕染层压上：保住白边与黑色描边，只把内部画成水彩 */
      out = newCanvas(W, H); g = out.getContext("2d");
      g.drawImage(cv, 0, 0);
      g.globalCompositeOperation = "source-atop";
      g.globalAlpha = 0.62; g.drawImage(wash, 0, 0); g.globalAlpha = 1;
      /* 3) 颜料兑水，整体提亮 */
      g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
      /* 4) 纸纹：先压暗（颗粒）再轻微提亮（纤维），像水彩纸吃色 */
      t = fxCopy(out, function(gg){
        var pat = gg.createPattern(paperTex(), "repeat");
        gg.globalCompositeOperation = "multiply";
        gg.globalAlpha = 0.42; gg.fillStyle = pat; gg.fillRect(0, 0, W, H);
        gg.globalCompositeOperation = "screen";
        gg.globalAlpha = 0.14; gg.fillStyle = pat; gg.fillRect(0, 0, W, H);
        gg.globalAlpha = 1; gg.globalCompositeOperation = "source-over";
      });
      return fxMask(t, cv);
    }

    /* retro：暖褐调 + 暗角 + 颗粒 */
    out = fxCopy(cv, function(g){
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(198,144,86,.30)"; g.fillRect(0, 0, W, H);
      var vg = g.createRadialGradient(W/2, H/2, Math.min(W, H)*0.22, W/2, H/2, Math.max(W, H)*0.72);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(26,12,2,.44)");
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
    });
    t = fxCopy(out, function(gg){
      gg.globalCompositeOperation = "overlay";
      gg.fillStyle = gg.createPattern(paperTex(), "repeat");
      gg.fillRect(0, 0, W, H);
      gg.globalCompositeOperation = "source-over";
    });
    return fxMask(t, cv);
  }
