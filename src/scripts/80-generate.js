/* 生成 */
  /* 性能探针：地址加 ?perf=1 后在控制台/状态栏输出分段耗时，便于定位弱机瓶颈 */
  var PERF = /(?:\?|&)perf=1/.test(location.search);
  var perf = { font:0, render:[], encode:[], total:0 };

  function nextFrame(){
    return new Promise(function(r){
      if (window.requestAnimationFrame) requestAnimationFrame(function(){ r(); });
      else setTimeout(r, 0);
    });
  }

  function generate(){
    if (state.busy) return;
    state.busy = true;
    $("genBtn").disabled = true;
    $("genBtn").textContent = "渲染中…";
    $("cmpWeek").disabled = true;
    $("cmpLegend").disabled = true;
    $("cmpOut").style.display = "none";
    setStatus("准备字体与素材…", "");
    sfx("start");

    var row = collectFields();
    var scale = pickScale();
    state.lastScale = scale;
    var theme = state.theme;
    /* custom 以 green 素材为基色，再叠加用户色相；green 本身用固定偏移 */
    /* 目标色相 → 旋转量；custom 直接就是滑杆上的度数 */
    /* 暖色段（红/橙/黄/品红偏暖）用橘黄纹理，冷色段（绿/青/蓝/紫）用绿色纹理 */
    ASSET_THEME = (theme === "orange") ? "orange"
                : (theme === "green") ? "green"
                : (isWarmHue(state.hue) ? "orange" : "green");
    var srcHue = ASSET_HUE[ASSET_THEME];
    SRC_HUE = srcHue;
    var targetHue = theme === "custom" ? state.hue : srcHue;
    var shift = targetHue - srcHue;
    var satPct = theme === "custom" ? state.sat : 100;
    var valPct = theme === "custom" ? state.val : 100;
    var renderTheme = (theme === "custom") ? "custom" : theme;
    setTint(shift, satPct / 100, valPct / 100);
    if (theme === "custom" && state.mode === "grad"){
      setGradient(state.gradDir, state.gradStops.slice(0, state.gradN));
    }

    /* 确保字体已加载（否则 measureText 用回退字体，字宽会错） */
    var families = [
      '400 40px "Dela Gothic One"',
      '900 40px "Noto Sans SC"',
      '700 40px "Space Grotesk"',
      'italic 700 40px "Space Mono"'
    ];

    [FONT_SEL.num, FONT_SEL.name].forEach(function(c){
      if (!c || !c.fam) return;
      var str = (c.st || "normal") + " " + (c.w || 400) + ' 40px "' + c.fam + '"';
      if (families.indexOf(str) < 0) families.push(str);
    });

    var fontReady = Promise.race([
      Promise.all(families.map(function(f){
        return document.fonts.load(f, "A").catch(function(){ return null; });
      })).then(function(){ return document.fonts.ready; }),
      new Promise(function(r){ setTimeout(r, 6000); })
    ]);

    var tGen = performance.now();
    fontReady.then(function(){
      perf.font = Math.round(performance.now() - tGen);
      var elements = CONFIG.elements || {};
      var keys = Object.keys(elements);
      var results = [];
      var errors = [];
      var encodes = [];          /* 编码不阻塞下一张的渲染：PNG 压缩在浏览器线程池里跑 */
      var chain = Promise.resolve();

      keys.forEach(function(key, idx){
        chain = chain.then(function(){
          setStatus("渲染 " + (idx + 1) + " / " + keys.length + " · " + key, "");
          setProgress((idx) / (keys.length + EXTRA_ASSETS.length), "渲染 " + key);
          var settings = elements[key];
          var t0 = performance.now();
          var slot = results.length;
          results.push(null);
          return renderElement(settings, row, 1, scale, renderTheme)
            .then(function(canvas){
              if (filterId !== "none") canvas = applyFilter(canvas);
              var t1 = performance.now();
              var task = canvasToFile(canvas, "1_" + (settings.export_name || key) + ".png")
                .then(function(item){
                  if (PERF) perf.render.push([key, Math.round(t1 - t0), Math.round(performance.now() - t1),
                                              canvas.width + "x" + canvas.height]);
                  results[slot] = item;
                });
              encodes.push(task);
              /* 只让出一帧给进度条，紧接着渲染下一张，和上一张的 PNG 编码并行 */
              return nextFrame();
            })
            .catch(function(e){ errors.push(key + ": " + (e && e.message ? e.message : e)); });
        });
      });

      /* 附带素材 */
      EXTRA_ASSETS.forEach(function(a){
        chain = chain.then(function(){
          return loadImg(a.file).then(function(img){
            var src = tintedImage(img, a.file);
            var c = newCanvas(src.width, src.height);
            c.getContext("2d").drawImage(src, 0, 0);
            if (filterId !== "none") c = applyFilter(c);
            var slot2 = results.length;
            results.push(null);
            var t2 = canvasToFile(c, a.name).then(function(item){ results[slot2] = item; });
            encodes.push(t2);
            return nextFrame();
          }).catch(function(){ /* 缺素材则跳过 */ });
        });
      });

      return chain.then(function(){ return Promise.all(encodes); }).then(function(){
        results = results.filter(Boolean);
        state.files.forEach(function(old){ if (old.url) URL.revokeObjectURL(old.url); });
        state.files = results;
        finishProgress();
        renderGrid();
        perf.total = Math.round(performance.now() - tGen);
        state.busy = false;
        $("genBtn").disabled = false;
        $("genBtn").textContent = "重新生成";
        $("zipBtn").disabled = results.length === 0;
        var okCmp = composeReady();
        $("cmpWeek").disabled = !okCmp;
        $("cmpLegend").disabled = !okCmp;
        if (errors.length){
          sfx("err");
          setStatus("完成，但有 " + errors.length + " 项失败：" + errors[0], "err");
        } else {
          var secs = perf.total / 1000;
          setStatus("完成 · " + results.length + " 张素材已就绪"
            + (state.lastScale === 1 ? "（原尺寸）" : "")
            + (secs >= 10 ? " · 本次耗时 " + secs.toFixed(1) + "s · 想更快可在设置里切到原尺寸" : ""), "ok");
          sfx("done");
        }
        if (PERF){
          /* 诊断信息追加在最终状态后面，不会被覆盖 */
          var slow = perf.render.slice().sort(function(a,b){ return (b[1]+b[2]) - (a[1]+a[2]); }).slice(0,3);
          setStatus("耗时 " + (perf.total/1000).toFixed(1) + "s · 字体 " + perf.font + "ms · 最慢："
            + slow.map(function(r){ return r[0] + " " + r[3] + " 渲染" + r[1] + "ms/编码" + r[2] + "ms"; }).join("；"), "ok");
          try{ console.log("[perf]", JSON.stringify(perf)); }catch(e){}
        }
      });
    }).catch(function(e){
      state.busy = false;
      $("genBtn").disabled = false;
      $("genBtn").textContent = "生成 15 张素材";
      setStatus("渲染失败：" + (e && e.message ? e.message : e), "err");
    });
  }
