/* ── 圣诞彩蛋：12/24 18:00 – 12/26 06:00 飘雪 + 圣诞歌 ─────────────── */
  var XMAS_KEY = NS + "xmas";
  var xmasOn = true;
  try{ if (localStorage.getItem(XMAS_KEY) === "off") xmasOn = false; }catch(e){}

  var XMAS_FORCE = /[?&]xmas=1/.test(location.search);   /* 预览用：?xmas=1 */
  var testXMAS = false;

  function inXmasWindow(){
    if (XMAS_FORCE || testXMAS) return true;
    var now = Date.now(), y = new Date().getFullYear();
    for (var yy = y - 1; yy <= y + 1; yy++){
      if (now >= new Date(yy, 11, 24, 18, 0, 0).getTime() &&
          now <  new Date(yy, 11, 26, 6, 0, 0).getTime()) return true;
    }
    return false;
  }

  /* 轻量飘雪（canvas，低开销；系统开启「减少动态」时只画静态一层） */
  var snow = (function(){
    var cv = document.getElementById("snow"), c2 = cv.getContext("2d");
    var flakes = [], raf = null, W = 0, H = 0, dpr = 1, started = false;
    var still = false;
    try{ still = window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}

    function resize(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seed(){
      flakes = [];
      var n = Math.round(Math.min(110, Math.max(40, W / 11)));
      for (var i = 0; i < n; i++){
        flakes.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 1 + Math.random() * 2.4,
          vy: 16 + Math.random() * 34,
          sway: 8 + Math.random() * 22,
          ph: Math.random() * Math.PI * 2,
          a: 0.35 + Math.random() * 0.5
        });
      }
    }
    function paint(dt){
      c2.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++){
        var f = flakes[i];
        c2.beginPath();
        c2.arc(f.x + Math.sin(f.ph) * f.sway, f.y, f.r, 0, 6.2832);
        c2.fillStyle = "rgba(255,255,255," + f.a + ")";
        c2.fill();
        if (dt){
          f.ph += dt * 0.9;
          f.y += f.vy * dt;
          if (f.y > H + 6){ f.y = -6; f.x = Math.random() * W; }
        }
      }
    }
    var last = 0;
    function frame(ts){
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      paint(dt);
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener("resize", function(){
      if (!started) return;
      resize(); seed(); paint(0);
    });
    return {
      start: function(){
        if (started) return;
        started = true; last = 0;
        resize(); seed(); paint(0);
        cv.classList.add("on");
        if (!still) raf = requestAnimationFrame(frame);
      },
      stop: function(){
        if (!started) return;
        started = false;
        if (raf) cancelAnimationFrame(raf), raf = null;
        cv.classList.remove("on");
        setTimeout(function(){ if (!started){ c2.clearRect(0, 0, W, H); } }, 650);
      }
    };
  })();

  function syncXmasBtns(){
    $("xmasToggle").setAttribute("aria-pressed", xmasOn ? "true" : "false");
    $("xmasToggle").querySelector("b").textContent = xmasOn ? "开" : "关";
  }

  function renderXmas(){
    var inWin = inXmasWindow();
    /* 公布版：只在时段内出现这两行；内测版常驻 */
    $("eggXmasRow").hidden = !(inWin || BETA);
    $("xmasHint").textContent = inWin ? "进行中 · 可手动关闭" : "12/24 18:00 – 12/26 06:00";
    $("eggLock").textContent = (BETA || inWin || eggPhase(CNY_T) === "active" || eggPhase(NY_T) === "active")
      ? "" : "当前时段未解锁";
    if (!inWin){ snow.stop(); syncXmasBtns(); return; }
    if (xmasOn) snow.start(); else snow.stop();
    syncXmasBtns();
  }

  $("xmasToggle").addEventListener("click", function(){
    xmasOn = !xmasOn;
    try{ localStorage.setItem(XMAS_KEY, xmasOn ? "on" : "off"); }catch(e){}
    renderXmas();
    sfx("tap");
  });

  document.getElementById("testXmasBtn").addEventListener("click", function(){
    testXMAS = !testXMAS;
    this.classList.toggle("on", testXMAS);
    this.setAttribute("aria-pressed", testXMAS ? "true" : "false");
    renderXmas();
    sfx("tap");
  });
