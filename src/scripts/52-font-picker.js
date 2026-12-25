/* ── 字体选择 ── */
  function isUpFont(fam){ return !!fam && UP_FONTS.some(function(f){ return f.fam === fam; }); }
  function buildFontSelect(el, slot){
    if (!el) return;
    var html = "", i, c, list = FONT_CHOICES.concat(UP_FONTS);
    for (i = 0; i < list.length; i++){
      c = list[i];
      html += '<option value="' + c.fam.replace(/"/g, "&quot;") + '">' + c.label + "</option>";
    }
    el.innerHTML = html;
    el.value = FONT_SEL[slot].fam || "";
    if (el.selectedIndex < 0) el.selectedIndex = 0;
  }
  function syncFontUI(){
    ["num", "name"].forEach(function(slot){
      var el = $(slot === "num" ? "fNum" : "fName");
      if (el) el.value = FONT_SEL[slot].fam || "";
      var sm = $(slot === "num" ? "fNumSample" : "fNameSample");
      if (sm){
        var c = FONT_SEL[slot];
        sm.style.fontFamily = c.fam ? '"' + c.fam + '", "Noto Sans SC", sans-serif' : '"Noto Sans SC", sans-serif';
        sm.style.fontWeight = c.fam ? String(c.w || 400) : "900";
        sm.style.fontStyle = c.fam && c.st ? c.st : "normal";
      }
      var del = $(slot === "num" ? "fNumDel" : "fNameDel");
      if (del) del.style.display = isUpFont(FONT_SEL[slot].fam) ? "" : "none";
    });
  }
  function fontLoad(list){
    var jobs = list.filter(function(c){ return c && c.fam; }).map(function(c){
      return document.fonts.load((c.st || "normal") + " " + (c.w || 400) + ' 40px "' + c.fam + '"', "A中あ")
        .catch(function(){ return null; });
    });
    if (!jobs.length) return Promise.resolve();
    return Promise.race([Promise.all(jobs), new Promise(function(r){ setTimeout(r, 8000); })]);
  }
  function pickFont(slot, fam){
    var c = findFont(fam) || FONT_CHOICES[0];
    FONT_SEL[slot] = { fam: c.fam || "", w: c.w || 400, st: c.st || "normal" };
    try{ localStorage.setItem(NS + "font-" + slot, FONT_SEL[slot].fam); }catch(e){}
    syncFontUI(); sfx("tap");
    fontLoad([FONT_SEL[slot]]).then(function(){
      if (state.files.length && !state.busy) generate();
    });
  }
  /* 上传字体：只在本机生效，尽量存进 IndexedDB，刷新后还在 */
  function fdb(){
    if (!fdb.p){
      fdb.p = new Promise(function(res){
        try{
          var rq = indexedDB.open("liteui-fonts", 1);
          rq.onupgradeneeded = function(){
            if (!rq.result.objectStoreNames.contains("fonts"))
              rq.result.createObjectStore("fonts", { keyPath:"key" });
          };
          rq.onsuccess = function(){ res(rq.result); };
          rq.onerror = function(){ res(null); };
        }catch(e){ res(null); }
      });
    }
    return fdb.p;
  }
  function saveUpFont(item, buf){
    fdb().then(function(db){
      if (!db) return;
      try{
        db.transaction("fonts", "readwrite").objectStore("fonts").put(
          { key: NS + item.fam, fam: item.fam, label: item.label, file: item.file, data: buf });
      }catch(e){}
    });
  }
  function dropUpFont(fam){
    fdb().then(function(db){
      if (!db) return;
      try{ db.transaction("fonts", "readwrite").objectStore("fonts").delete(NS + fam); }catch(e){}
    });
  }
  function loadUpFonts(){
    return fdb().then(function(db){
      if (!db) return [];
      return new Promise(function(res){
        try{
          var rq = db.transaction("fonts").objectStore("fonts").getAll();
          rq.onsuccess = function(){ res(rq.result || []); };
          rq.onerror = function(){ res([]); };
        }catch(e){ res([]); }
      });
    }).then(function(list){
      var mine = list.filter(function(r){ return r && r.key && r.key.indexOf(NS) === 0 && r.fam; });
      return Promise.all(mine.map(function(r){
        try{
          var ff = new FontFace(r.fam, r.data);
          return ff.load().then(function(){
            document.fonts.add(ff);
            UP_FONTS.push({ fam:r.fam, label:r.label, w:400, file:r.file });
          }).catch(function(){});
        }catch(e){ return null; }
      }));
    }).catch(function(){});
  }
  var upTarget = "num";
  function askUpload(slot){
    upTarget = slot;
    var f = $("fFile");
    if (!f) return;
    f.value = "";
    f.click();
  }
  $("fNumUp").addEventListener("click", function(){ askUpload("num"); });
  $("fNameUp").addEventListener("click", function(){ askUpload("name"); });
  $("fNum").addEventListener("change", function(){ pickFont("num", this.value); });
  $("fName").addEventListener("change", function(){ pickFont("name", this.value); });
  function delUp(slot){
    var fam = FONT_SEL[slot].fam;
    if (!isUpFont(fam)) return;
    UP_FONTS = UP_FONTS.filter(function(f){ return f.fam !== fam; });
    try{
      var kill = [];
      document.fonts.forEach(function(f){ if (f.family === fam) kill.push(f); });
      kill.forEach(function(f){ document.fonts.delete(f); });
    }catch(e){}
    dropUpFont(fam);
    FONT_SEL[slot] = { fam:"", w:400 };
    try{ localStorage.setItem(NS + "font-" + slot, ""); }catch(e){}
    buildFontSelect($("fNum"), "num"); buildFontSelect($("fName"), "name"); syncFontUI();
    setStatus("已移除上传字体", "");
    if (state.files.length && !state.busy) generate();
  }
  $("fNumDel").addEventListener("click", function(){ delUp("num"); });
  $("fNameDel").addEventListener("click", function(){ delUp("name"); });
  $("fFile").addEventListener("change", function(){
    var file = this.files && this.files[0];
    if (!file) return;
    var slot = upTarget;
    if (!/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/.test(file.name)){
      setStatus("请选 .ttf / .otf / .woff / .woff2 字体文件", "err"); sfx("err"); return;
    }
    var fr = new FileReader();
    fr.onload = function(){
      var buf = fr.result;
      var base = file.name.replace(/\.[^.]+$/, "").slice(0, 26) || "自定义字体";
      var fam = "UPF-" + Math.random().toString(36).slice(2, 8) + "-" + base;
      var ff;
      try{ ff = new FontFace(fam, buf); }catch(e){ setStatus("这个字体文件读不了", "err"); sfx("err"); return; }
      ff.load().then(function(){
        document.fonts.add(ff);
        var item = { fam:fam, label:"上传 · " + base, w:400, file:file.name };
        UP_FONTS.push(item);
        if (buf.byteLength <= 12 * 1024 * 1024) saveUpFont(item, buf);
        FONT_SEL[slot] = { fam: fam, w:400 };
        try{ localStorage.setItem(NS + "font-" + slot, fam); }catch(e){}
        buildFontSelect($("fNum"), "num"); buildFontSelect($("fName"), "name"); syncFontUI();
        sfx("done");
        setStatus("字体已载入：" + base + (buf.byteLength > 12 * 1024 * 1024 ? "（文件较大，仅本次有效）" : ""), "ok");
        if (state.files.length && !state.busy) generate();
      }).catch(function(){
        setStatus("这个字体文件解析失败（可能不是标准字体）", "err"); sfx("err");
      });
    };
    fr.onerror = function(){ setStatus("文件读取失败", "err"); sfx("err"); };
    fr.readAsArrayBuffer(file);
  });
  ["num", "name"].forEach(function(slot){
    var v = "";
    try{ v = localStorage.getItem(NS + "font-" + slot) || ""; }catch(e){}
    var c = findFont(v);
    /* 上传的字体要等 IndexedDB 异步读完才认识，先原样记住，读完再确认 */
    FONT_SEL[slot] = { fam: c ? c.fam : v, w: c && c.w ? c.w : 400 };
  });
  buildFontSelect($("fNum"), "num"); buildFontSelect($("fName"), "name"); syncFontUI();
  loadUpFonts().then(function(){
    ["num", "name"].forEach(function(slot){
      var c = findFont(FONT_SEL[slot].fam);
      FONT_SEL[slot] = { fam: c ? c.fam : "", w: c && c.w ? c.w : 400 };
    });
    buildFontSelect($("fNum"), "num"); buildFontSelect($("fName"), "name"); syncFontUI();
  });

  /* 滤镜选择 */
  Array.prototype.forEach.call(document.querySelectorAll(".flt"), function(el){
    el.classList.toggle("on", el.getAttribute("data-f") === filterId);
    el.addEventListener("click", function(){
      filterId = el.getAttribute("data-f");
      try{ localStorage.setItem(NS + "filter", filterId); }catch(e){}
      Array.prototype.forEach.call(document.querySelectorAll(".flt"), function(x){
        x.classList.toggle("on", x === el);
      });
      sfx("tap");
      if (state.files.length && !state.busy) generate();
    });
  });

  ["scAuto", "sc1", "sc2"].forEach(function(id, i){
    var el = $(id); if (!el) return;
    el.addEventListener("click", function(){
      scaleMode = SCALE_MODES[i];
      try{ localStorage.setItem(NS + "scale", scaleMode); }catch(e){}
      syncScaleUI(); sfx("tap");
      if (state.files.length && !state.busy) generate();
    });
  });
  syncScaleUI();

  /* 空闲时先把出图字体预热好，用户点「生成」时不必再等下载 */
  window.addEventListener("load", function(){
    setTimeout(function(){
      ['900 40px "Noto Sans SC"', '400 40px "Dela Gothic One"',
       '700 40px "Space Grotesk"', 'italic 700 40px "Space Mono"'].forEach(function(f){
        try{ document.fonts.load(f, "A").catch(function(){}); }catch(e){}
      });
    }, 400);
  });
