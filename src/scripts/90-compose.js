/* =====================================================================
   * 合成整图：把 12 个元素按官方版式摆进 1920×1080，导出透明 PNG
   * 坐标以「素材内容包围盒」为基准（不看画布留白），锚点 c=中心 / lt=左上 /
   * rt=右上 / rb=右下；数组顺序就是图层顺序（先画的在下）
   * ===================================================================== */
  /* 图层顺序 = 从下往上；坐标/尺寸均为 1920×1080 设计像素
     a: c 中心 / lt 左上 / rt 右上（y 为上沿） / rb 右下（y 为下沿）
     h: 目标内容高度（设计像素，按素材内容包围盒等比缩放，换字体/换倍率都不会变形）
     s: 设计倍率（没有 h 时使用）；d:1 表示该附带素材本身就是 1× 设计尺寸 */
  /* 坐标以 1920×1080 设计画布为基准。下表默认值 = 「术力口周榜」，逐元素量自现实周榜截图：
     圆盘外径 203 中心(141,938)、白胶囊 607×136、胶囊内数字更大、Rate 胶囊 180×43 右上齐 1858、
     四行 y=107/155/203/251、日期右端 1815、标签带 1000..1039 */
  var COMPOSE_SPEC = [
    { f:"排名底图.png",   a:"c",  x:141,  y:938,  s:0.957, d:1 },
    { f:"1_排名.png",     a:"c",  x:142,  y:937,  h:76 },
    { f:"1_排名图标.png", a:"c",  x:214,  y:1000, h:62 },
    { f:"1_歌曲信息.png", a:"lt", x:288,  y:917,  s:0.78 },
    { f:"1_总分.png",     a:"rt", x:1880, y:39,   s:0.77 },
    { f:"1_播放分.png",   a:"rt", x:1854, y:101,  s:0.76 },
    { f:"1_点赞分.png",   a:"rt", x:1854, y:143,  s:0.76 },
    { f:"1_投币分.png",   a:"rt", x:1854, y:185,  s:0.76 },
    { f:"1_收藏分.png",   a:"rt", x:1854, y:227,  s:0.76 },
    { f:"1_投稿日期.png", a:"rt", x:1816, y:848,  s:0.78 },
    { f:"历史底图.png",   a:"rb", x:1878, y:1041, s:0.988, d:1 },
    { f:"1_上周排名.png", a:"c",  x:1370, y:965,  h:68, symW:71 },
    { f:"1_在榜周数.png", a:"c",  x:1571, y:965,  h:68 },
    { f:"1_最高排名.png", a:"c",  x:1776, y:965,  h:68 },
    { f:"历史顶图.png",   a:"rb", x:1869, y:1041, s:0.980, d:1 }
  ];

  /* 两套版式各自量自自己的参考图（传说榜：圆盘外径 186 中心(144,938)、白胶囊 596×135、
     四行 y=119/171/223/275、日期右端 1854、标签带贴 1043）。ov 里给 s 会顶掉表里的 h/w，
     给 h/w 会顶掉表里的 s。 */
  var COMPOSE_PRESETS = {
    week:   { label:"术力口周榜",   ov:{} },
    legend: {
      label:"术力口传说榜",
      ov:{
        "排名底图.png":   { x:144, y:938,  s:0.877 },
        "1_排名.png":     { x:140, y:937,  h:64 },
        "1_排名图标.png": { x:210, y:993, h:57 },
        "1_歌曲信息.png": { x:277, y:892,  s:0.75 },
        "1_总分.png":     { x:1877, y:44,  s:0.96 },
        "1_播放分.png":   { x:1848, y:119, s:1.00 },
        "1_点赞分.png":   { x:1848, y:171, s:1.00 },
        "1_投币分.png":   { x:1848, y:223, s:1.00 },
        "1_收藏分.png":   { x:1848, y:275, s:1.00 },
        "1_投稿日期.png": { x:1854, y:851, s:0.90 },
        "历史底图.png":   { x:1872, y:1035, s:0.979 },
        "1_上周排名.png": { x:1380, y:960, h:58, symW:62 },
        "1_在榜周数.png": { x:1577, y:960, h:58 },
        "1_最高排名.png": { x:1778, y:960, h:58 },
        "历史顶图.png":   { x:1869, y:1043, s:0.97 }
      }
    }
  };

  function loadBlobImage(blob){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(blob);
      var im = new Image();
      im.onload = function(){ res({ img:im, url:u }); };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error("素材解码失败")); };
      im.src = u;
    });
  }

  /* 素材内容包围盒（去掉四周透明留白），用于按内容对齐 */
  function alphaBox(img){
    var c = newCanvas(img.width, img.height);
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, img.width, img.height).data;
    var x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
    for (var y = 0; y < img.height; y++){
      var row = y * img.width * 4;
      for (var x = 0; x < img.width; x++){
        if (d[row + x * 4 + 3] > 8){
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return { x:0, y:0, w:img.width, h:img.height };
    return { x:x0, y:y0, w:x1 - x0 + 1, h:y1 - y0 + 1 };
  }

  function composeReady(){
    var have = {};
    state.files.forEach(function(f){ have[f.name] = 1; });
    for (var i = 0; i < COMPOSE_SPEC.length; i++){
      if (!have[COMPOSE_SPEC[i].f]) return false;
    }
    return true;
  }

  function composeExport(presetKey){
    if (state.busy) return;
    var preset = COMPOSE_PRESETS[presetKey];
    if (!preset) return;
    var byName = {};
    state.files.forEach(function(f){ byName[f.name] = f; });
    for (var i = 0; i < COMPOSE_SPEC.length; i++){
      if (!byName[COMPOSE_SPEC[i].f]){
        sfx("err");
        setStatus("还缺素材：" + COMPOSE_SPEC[i].f + "，请先点「生成 15 张素材」", "err");
        return;
      }
    }
    state.busy = true;
    sfx("start");
    $("cmpWeek").disabled = true;
    $("cmpLegend").disabled = true;

    var S = 2;                        /* 1920×1080 → 3840×2160 */
    var eff = state.lastScale || 2;   /* 素材自身的渲染倍率 */
    var out = newCanvas(1920 * S, 1080 * S);
    var g = out.getContext("2d");
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";

    setStatus("合成 " + preset.label + " …", "");
    var chain = Promise.resolve();

    COMPOSE_SPEC.forEach(function(L, idx){
      chain = chain.then(function(){
        setProgress((idx + 1) / COMPOSE_SPEC.length, "合成 " + L.f);
        var o = preset.ov[L.f] || {};
        var ax = (o.x != null ? o.x : L.x) * S;
        var ay = (o.y != null ? o.y : L.y) * S;
        return loadBlobImage(byName[L.f].blob).then(function(res){
          /* full：按「素材画布」整体缩放（不看内容包围盒）。
             图标会随排名变化换成箭头 / New / 横杠等不同形状，只有按画布缩放才能保证
             各种形状大小一致、也不会因为横扁图形按高缩放而炸成一条巨杠。 */
          var fu = (o.full != null ? o.full : L.full);
          if (fu != null){
            var fsc = (S * fu) / res.img.height;
            var fw = res.img.width * fsc, fh = res.img.height * fsc;
            g.drawImage(res.img, 0, 0, res.img.width, res.img.height,
                        ax - fw / 2, ay - fh / 2, fw, fh);
            URL.revokeObjectURL(res.url);
            return;
          }
          var box = alphaBox(res.img);
          /* h 优先：按内容包围盒高度反推缩放，换字体/换出图倍率都不会变形或溢出；
             否则按设计倍率 s（附带素材为 1× 设计尺寸，其余元素是 eff 倍） */
          var hh = (o.h != null ? o.h : (o.s != null ? null : L.h));
          var ww = (o.w != null ? o.w : (o.s != null || o.h != null ? null : L.w));
          /* 「~」这种扁平符号按宽度对齐，数字一律按同一字号（h）对齐，保证三格数字等大。
             直接看数据：上周排名填 0 / 空 / ~ 表示没有可比排名，此时才是符号；
             填数字时一律走 h，避免两位数字被当成扁符号缩小。 */
          if (ww == null && L.symW){
            var lv = "";
            try { var el = $("f-last"); if (el) lv = String(el.value || "").trim(); } catch(e){}
            if (lv === "" || lv === "0" || lv === "~"){ ww = L.symW; hh = null; }
          }
          var ss = (o.s != null ? o.s : (L.s || 1));
          /* 只等比缩放 + 平移，绝不拉伸素材：给了 h 按高对齐，否则按宽，否则按设计倍率 */
          var sc = (hh != null) ? (S * hh) / box.h
                 : (ww != null) ? (S * ww) / box.w
                 : (S * ss) / (L.d || eff);
          var w = box.w * sc, h = box.h * sc, dx, dy;
          if (L.a === "c"){ dx = ax - w / 2; dy = ay - h / 2; }
          else if (L.a === "lt"){ dx = ax; dy = ay; }
          else if (L.a === "rt"){ dx = ax - w; dy = ay; }
          else { dx = ax - w; dy = ay - h; }        /* rb */
          g.drawImage(res.img, box.x, box.y, box.w, box.h, dx, dy, w, h);
          URL.revokeObjectURL(res.url);
        });
      });
    });

    chain.then(function(){
      return new Promise(function(res, rej){
        if (out.toBlob) out.toBlob(function(b){ b ? res(b) : rej(new Error("PNG 编码失败")); }, "image/png");
        else {
          try{
            var b64 = out.toDataURL("image/png").split(",")[1];
            var bin = atob(b64), arr = new Uint8Array(bin.length);
            for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
            res(new Blob([arr], { type:"image/png" }));
          }catch(e){ rej(e); }
        }
      });
    }).then(function(blob){
      var name = preset.label + "合成.png";
      if (state.compose && state.compose.url) URL.revokeObjectURL(state.compose.url);
      state.compose = { name:name, blob:blob, url:URL.createObjectURL(blob), w:out.width, h:out.height, bytes:blob.size };
      $("cmpImg").src = state.compose.url;
      $("cmpInfo").textContent = name + " · " + out.width + "×" + out.height + " · " + Math.round(blob.size / 1024) + " KB";
      $("cmpOut").style.display = "block";
      finishProgress();
      state.busy = false;
      $("cmpWeek").disabled = false;
      $("cmpLegend").disabled = false;
      sfx("done");
      setStatus("已合成「" + preset.label + "」· " + out.width + "×" + out.height
        + " 透明 PNG · 点预览里的「下载」保存", "ok");
    }).catch(function(e){
      state.busy = false;
      $("cmpWeek").disabled = false;
      $("cmpLegend").disabled = false;
      sfx("err");
      setStatus("合成失败：" + (e && e.message ? e.message : e), "err");
    });
  }
