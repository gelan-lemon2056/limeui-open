/* 主题按钮 */
  Array.prototype.forEach.call(document.querySelectorAll(".theme"), function(el){
    el.addEventListener("click", function(){
      document.querySelectorAll(".theme").forEach(function(x){ x.classList.remove("on"); });
      el.classList.add("on");
      state.theme = el.getAttribute("data-t");
      $("hueWrap").classList.toggle("show", state.theme === "custom");
      if (state.theme === "custom") syncColorLabels();
    });
  });

  function cssRgb(h, s, v){
    var c = hsvToRgb(((h % 360) + 360) % 360, Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, v)));
    return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  }

  /* 用素材主色 #FE7715 走一遍同样的变换，得到「实际输出色」 */
  function previewColor(){
    var base = rgbToHsv(0x4F, 0xC9, 0x14);
    var s2 = Math.min(1, base[1] * state.sat / 100);
    var v2 = Math.min(1, base[2] * state.val / 100);
    return cssRgb(state.hue, s2, v2);
  }

  function syncColorLabels(fromHex){
    $("hueVal").textContent = state.hue + "°";
    $("satVal").textContent = Math.round(state.sat) + "%";
    $("valVal").textContent = Math.round(state.val) + "%";
    var pc = previewColor();
    $("huePrev").style.background = pc;
    if ($("hexNow")){
      var hx = toHex(pc);
      $("hexNow").textContent = hx;
      $("hexPrev").style.background = pc;
      if (!fromHex) $("hexIn").value = hx;
      if (!fromHex) $("hexIn").classList.remove("bad");
    }
    /* 三个轨道都跟着当前色相走，看到什么颜色就是什么颜色 */
    $("sat").style.setProperty("--sat-a", cssRgb(state.hue, 0.04, 0.86));
    $("sat").style.setProperty("--sat-b", cssRgb(state.hue, baseSat(), baseVal()));
    $("val").style.setProperty("--val-a", cssRgb(state.hue, baseSat(), baseVal() * 0.55));
    $("val").style.setProperty("--val-b", cssRgb(state.hue, baseSat(), Math.min(1, baseVal() * 1.35)));
  }

  function baseSat(){ var b = rgbToHsv(0x4F, 0xC9, 0x14); return Math.min(1, b[1] * state.sat / 100); }
  function baseVal(){ var b = rgbToHsv(0x4F, 0xC9, 0x14); return Math.min(1, b[2] * state.val / 100); }

  [["hue","hueVal","°",0],["sat","satVal","%",100],["val","valVal","%",100]].forEach(function(cfg){
    var el = $(cfg[0]);
    el.addEventListener("input", function(){
      state[cfg[0]] = parseInt(this.value, 10);
      if (isNaN(state[cfg[0]])) state[cfg[0]] = cfg[3];
      syncColorLabels();
    });
    /* 松手后如果已经有结果，自动按新配色重渲染 */
    el.addEventListener("change", function(){
      if (state.theme === "custom" && state.files.length && !state.busy) generate();
    });
  });

  /* ── 十六进制颜色输入 ── */
  var HEX_BASE = rgbToHsv(0x4F, 0xC9, 0x14);

  function toHex(str){
    var m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(str);
    if (!m) return "#000000";
    return "#" + [1, 2, 3].map(function(i){
      var v = parseInt(m[i], 10).toString(16).toUpperCase();
      return v.length < 2 ? "0" + v : v;
    }).join("");
  }

  function parseHex(v){
    v = String(v || "").trim().replace(/^#/, "").replace(/[^0-9a-fA-F]/g, "");
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.split("").map(function(c){ return c + c; }).join("");
    if (!/^[0-9a-fA-F]{6}$/.test(v)) return null;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }

  /* 把输入的颜色换算成「色相 + 饱和度倍率 + 明度倍率」 */
  function applyHex(silent){
    var inp = $("hexIn"), rgb = parseHex(inp.value);
    if (!rgb){ inp.classList.add("bad"); return false; }
    inp.classList.remove("bad");
    var hsv = rgbToHsv(rgb[0], rgb[1], rgb[2]);
    state.hue = ((Math.round(hsv[0]) % 360) + 360) % 360;
    state.sat = Math.max(0, Math.min(200, hsv[1] / Math.max(HEX_BASE[1], 0.0001) * 100));
    state.val = Math.max(0, Math.min(200, hsv[2] / Math.max(HEX_BASE[2], 0.0001) * 100));
    $("hue").value = state.hue;
    $("sat").value = Math.round(state.sat);
    $("val").value = Math.round(state.val);
    syncColorLabels(true);
    return true;
  }

  $("hexIn").addEventListener("input", function(){
    applyHex(true);
  });
  $("hexIn").addEventListener("change", function(){
    if (applyHex(true) && state.theme === "custom" && state.files.length && !state.busy) generate();
  });
  $("hexIn").addEventListener("keydown", function(e){
    if (e.key === "Enter"){
      e.preventDefault();
      if (applyHex(true) && state.theme === "custom" && state.files.length && !state.busy) generate();
    }
  });

  /* ── 自定义配色：纯色 / 渐变 ── */
  function gradCss(){
    var st = state.gradStops.slice(0, state.gradN);
    var dir = state.gradDir;
    if (dir === "v") return "linear-gradient(180deg," + st.join(",") + ")";
    if (dir === "h") return "linear-gradient(90deg," + st.join(",") + ")";
    return "radial-gradient(circle at 50% 50%," + st.join(",") + ")";
  }

  function syncGradUI(){
    $("gradPrev").style.background = gradCss();
    $("stopNVal").textContent = state.gradN + " 次渐变";
    $("stopN").value = state.gradN;
    $("gradDirTxt").textContent = state.gradDir === "v" ? "上下"
                                 : state.gradDir === "h" ? "左右" : "由内到外";
    var ids = ["dirV","dirH","dirR"], vals = ["v","h","r"];
    for (var i = 0; i < ids.length; i++) $(ids[i]).classList.toggle("on", state.gradDir === vals[i]);
  }

  function normHexInput(v){
    var rgb = parseHex(String(v || "").trim());
    if (!rgb) return null;
    return ("#" + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2])).toUpperCase();
  }

  function autoGen(){
    if (state.theme === "custom" && state.files.length && !state.busy) generate();
  }

  var SVG_DROP = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 3.5l7 7-2.5 2.5-1.2-1.2-6.6 6.6H6v-4.2l6.6-6.6L11.4 6 13.5 3.5z"/><path d="M3.5 20.5l3-3"/></svg>';

  function renderStops(){
    var list = $("stopList");
    list.innerHTML = "";
    for (var i = 0; i < state.gradN; i++){
      (function(k){
        var row = document.createElement("div");
        row.className = "stoprow";
        var idx = document.createElement("span");
        idx.className = "idx";
        idx.textContent = "色标" + (k + 1);

        var col = document.createElement("input");
        col.type = "color";
        col.value = state.gradStops[k];
        col.setAttribute("aria-label", "第" + (k + 1) + "个色标颜色");

        var hex = document.createElement("input");
        hex.type = "text"; hex.className = "hex2"; hex.maxLength = 7;
        hex.spellcheck = false; hex.autocomplete = "off";
        hex.value = state.gradStops[k].toUpperCase();
        hex.setAttribute("aria-label", "第" + (k + 1) + "个色标色号");

        col.addEventListener("input", function(){
          state.gradStops[k] = col.value.toUpperCase();
          hex.value = state.gradStops[k];
          hex.classList.remove("bad");
          syncGradUI(); autoGen();
        });

        function commit(){
          var v = normHexInput(hex.value);
          if (!v){ hex.classList.add("bad"); return; }
          hex.classList.remove("bad");
          state.gradStops[k] = v;
          hex.value = v;
          col.value = v;
          syncGradUI(); autoGen();
        }
        hex.addEventListener("input", function(){ if (normHexInput(hex.value)) hex.classList.remove("bad"); });
        hex.addEventListener("change", commit);
        hex.addEventListener("keydown", function(e){ if (e.key === "Enter"){ e.preventDefault(); commit(); } });

        var drop = document.createElement("button");
        drop.type = "button"; drop.className = "drop-btn";
        drop.title = "从图片取色";
        drop.setAttribute("aria-label", "从图片取第 " + (k + 1) + " 个色标颜色");
        drop.innerHTML = SVG_DROP;
        drop.addEventListener("click", function(e){
          e.preventDefault();
          openPick(function(hexv){
            state.gradStops[k] = hexv.toUpperCase();
            renderStops(); autoGen();
          });
        });

        row.appendChild(idx); row.appendChild(col); row.appendChild(hex); row.appendChild(drop);
        list.appendChild(row);
      })(i);
    }
    syncGradUI();
  }

  function setMode(mode){
    state.mode = mode;
    $("modeSolid").classList.toggle("on", mode === "solid");
    $("modeGrad").classList.toggle("on", mode === "grad");
    $("solidBox").style.display = mode === "solid" ? "" : "none";
    $("gradBox").style.display = mode === "grad" ? "" : "none";
    if (mode === "grad") renderStops();
    autoGen();
  }

  $("modeSolid").addEventListener("click", function(){ setMode("solid"); });

  /* ── 从图片取色（滴管） ─────────────────────────────────────
     自己选一张图（文件 / 相册 / 拖入 / 粘贴），在图上点哪取哪，
     放大镜显示落点邻域，避免点偏。取到的色直接作用于纯色或某个渐变色标。 */
  var pickCb = null, pickHex = null, pickLoaded = false;

  function openPick(cb){
    pickCb = cb;
    $("pickModal").hidden = false;
    document.body.style.overflow = "hidden";
    try{ $("pickChoose").focus({preventScroll:true}); }catch(e){}
    sfx("tap");
  }
  function closePick(){
    $("pickModal").hidden = true;
    document.body.style.overflow = "";
  }

  (function(){
    var cv = $("pickCanvas"), ctx = cv.getContext("2d", { willReadFrequently: true });
    var loupe = $("pickLoupe"), lcv = $("loupeCanvas"), lctx = lcv.getContext("2d");
    var stage = $("pickStage"), drop = $("pickDrop"), fileIn = $("pickFile");
    var useBtn = $("pickUse"), swatch = $("pickSwatch"), hexTxt = $("pickHex");
    var dragging = false;

    function resetHex(){
      pickHex = null; useBtn.disabled = true;
      swatch.style.background = "transparent";
      hexTxt.textContent = "在图片上点击取色";
    }

    function loadFile(file){
      if (!file) return;
      if (!/^image\//.test(file.type || "")){ hexTxt.textContent = "这不是图片文件，换一张试试"; return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function(){
        var w = im.naturalWidth, h = im.naturalHeight;
        var k = Math.min(1, 1600 / Math.max(w, h));   /* 手机上别把 4000px 原图塞进画布 */
        cv.width = Math.max(1, Math.round(w * k));
        cv.height = Math.max(1, Math.round(h * k));
        ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(im, 0, 0, cv.width, cv.height);
        stage.hidden = false; drop.hidden = true;
        $("pickAgain").hidden = false;
        pickLoaded = true;
        resetHex();
        URL.revokeObjectURL(url);
      };
      im.onerror = function(){ hexTxt.textContent = "这张图读不出来，换一张试试"; URL.revokeObjectURL(url); };
      im.src = url;
    }

    function sample(ev){
      if (!pickLoaded) return;
      var r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = Math.round((ev.clientX - r.left) * cv.width / r.width);
      var y = Math.round((ev.clientY - r.top) * cv.height / r.height);
      if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return;
      var d = ctx.getImageData(x, y, 1, 1).data;
      pickHex = ("#" + hex2(d[0]) + hex2(d[1]) + hex2(d[2])).toUpperCase();
      swatch.style.background = pickHex;
      hexTxt.textContent = pickHex + " · " + (x + 1) + "," + (y + 1);
      useBtn.disabled = false;

      /* 放大镜：落点周围 15×15 像素放大到 96×96，中间画准星 */
      var N = 15, half = 7, cell = 96 / N;
      lctx.imageSmoothingEnabled = false;
      lctx.fillStyle = "#000"; lctx.fillRect(0, 0, 96, 96);
      lctx.drawImage(cv, x - half, y - half, N, N, 0, 0, 96, 96);
      var cx = half * cell, cy = half * cell;
      lctx.strokeStyle = "rgba(0,0,0,.65)"; lctx.lineWidth = 5; lctx.strokeRect(cx + .5, cy + .5, cell, cell);
      lctx.strokeStyle = "#fff"; lctx.lineWidth = 1.5; lctx.strokeRect(cx + .5, cy + .5, cell, cell);
      var sr = stage.getBoundingClientRect();
      loupe.hidden = false;
      loupe.style.left = (ev.clientX - sr.left) + "px";
      loupe.style.top = (ev.clientY - sr.top) + "px";
    }

    cv.addEventListener("pointerdown", function(e){
      dragging = true;
      try{ cv.setPointerCapture(e.pointerId); }catch(_){}
      sample(e); e.preventDefault();
    });
    cv.addEventListener("pointermove", function(e){
      if (dragging || e.pointerType === "mouse") sample(e);
    });
    cv.addEventListener("pointerup", function(){ dragging = false; });
    cv.addEventListener("pointercancel", function(){ dragging = false; });
    cv.addEventListener("pointerleave", function(){ if (!dragging) loupe.hidden = true; });

    $("pickChoose").addEventListener("click", function(){ fileIn.click(); });
    $("pickAgain").addEventListener("click", function(){ fileIn.click(); });
    fileIn.addEventListener("change", function(){ loadFile(fileIn.files && fileIn.files[0]); fileIn.value = ""; });

    /* 拖拽 / 粘贴 */
    ["dragenter", "dragover"].forEach(function(t){
      drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.add("over"); });
    });
    ["dragleave", "drop"].forEach(function(t){
      drop.addEventListener(t, function(e){ e.preventDefault(); drop.classList.remove("over"); });
    });
    drop.addEventListener("drop", function(e){
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) loadFile(f);
    });
    document.addEventListener("paste", function(e){
      if ($("pickModal").hidden) return;
      var items = (e.clipboardData && e.clipboardData.items) || [];
      for (var i = 0; i < items.length; i++){
        if (items[i].type && items[i].type.indexOf("image/") === 0){
          loadFile(items[i].getAsFile()); e.preventDefault(); break;
        }
      }
    });

    $("pickUse").addEventListener("click", function(){
      if (!pickHex || !pickCb) return;
      var cb = pickCb;
      sfx("tap");
      closePick();
      cb(pickHex);
    });
    $("pickClose").addEventListener("click", function(){ closePick(); sfx("tap"); });
    $("pickMask").addEventListener("click", closePick);
    document.addEventListener("keydown", function(e){
      if (e.key === "Escape" && !$("pickModal").hidden) closePick();
    });
  })();

  /* 纯色的滴管入口 */
  $("solidDrop").addEventListener("click", function(){
    openPick(function(hex){
      if (state.theme !== "custom"){
        document.querySelectorAll(".theme").forEach(function(x){ x.classList.remove("on"); });
        var t = document.querySelector('.theme[data-t="custom"]');
        if (t) t.classList.add("on");
        state.theme = "custom";
        $("hueWrap").classList.add("show");
      }
      $("hexIn").value = hex;
      if (applyHex(true)){
        $("hexIn").value = hex;
        autoGen();
      }
    });
  });

  $("modeGrad").addEventListener("click", function(){ setMode("grad"); });
  (function(){
    var ids = ["dirV","dirH","dirR"], vals = ["v","h","r"];
    for (var i = 0; i < ids.length; i++){
      (function(v){ $(ids[i]).addEventListener("click", function(){
        state.gradDir = v; syncGradUI(); autoGen();
      }); })(vals[i]);
    }
  })();
  $("stopN").addEventListener("input", function(){
    var n = parseInt(this.value, 10) || 2;
    state.gradN = Math.max(2, Math.min(7, n));
    renderStops(); autoGen();
  });
  renderStops();

  $("resetColor").addEventListener("click", function(){
    state.hue = 100; state.sat = 100; state.val = 100;
    $("hue").value = 100; $("sat").value = 100; $("val").value = 100;
    state.gradDir = "v"; state.gradN = 2;
    state.gradStops = ["#FF7A18","#FFD400","#35E08A","#3B8DFF","#B44BFF","#00E0D6","#FF3B6B"];
    renderStops();
    syncColorLabels();
    if (state.files.length && !state.busy) generate();
  });

  $("applyColor").addEventListener("click", function(){
    if (!state.busy) generate();
  });
