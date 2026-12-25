/* ── 新年彩蛋：元旦 / 春节倒计时 ───────────────────────────── */
  /* 统一按北京时间（UTC+8）锁定目标时刻，不受设备时区影响：
     Date.UTC(年, 月-1, 日, 时-8, 分) 得到的正是「北京时间该时刻」的绝对时间戳 */
  var NY_T  = Date.UTC(2026, 11, 31, 16, 0, 0);   /* 2027-01-01 00:00 北京时间 */
  var CNY_T = Date.UTC(2027, 1, 5, 16, 0, 0);     /* 2027-02-06 00:00 北京时间（大年初一） */
  var EGG_SPAN = 86400000;                               /* 庆祝持续 24 小时 */
  var eggTimer = null;

  var testNY = false, testCNY = false;
  var festiveOn = true;
  try{ if (localStorage.getItem(NS + "festive") === "off") festiveOn = false; }catch(e){}
  var TEST_TTL = 2 * 3600 * 1000;   /* 预览态最多保留 2 小时，过期自动清掉 */
  /* 一次性清零：v25 及以前公布版/内测版共用同一组存储键，残留的预览态会串到公布版 */
  try{
    if (!localStorage.getItem(NS + "reset26")){
      localStorage.removeItem(NS + "eggtest");
      localStorage.removeItem(NS + "eggtestAt");
      localStorage.setItem(NS + "reset26", "1");
    }
  }catch(e){}
  try{
    var tg = localStorage.getItem(NS + "eggtest") || "";
    var tgt = parseInt(localStorage.getItem(NS + "eggtestAt") || "0", 10) || 0;
    if (tg && Date.now() - tgt < TEST_TTL){
      testNY = tg === "ny";
      testCNY = tg === "cny";
    } else if (tg){
      localStorage.removeItem(NS + "eggtest");
      localStorage.removeItem(NS + "eggtestAt");
    }
  }catch(e){}

  /* 预览用：?egg=ny / ?egg=cny / ?egg=off 可直接看彩蛋效果 */
  (function(){
    var m = /[?&]egg=(ny|cny|off)/.exec(location.search);
    if (!m) return;
    if (m[1] === "ny") NY_T = Date.now() - 1000;
    if (m[1] === "cny") CNY_T = Date.now() - 1000;
    if (m[1] === "off"){ NY_T = 0; CNY_T = 0; }
  })();

  function pad2(n){ return (n < 10 ? "0" : "") + n; }

  function cdText(ms){
    if (ms < 0) ms = 0;
    var t = Math.floor(ms / 1000);
    var d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600),
        m = Math.floor(t % 3600 / 60), s = t % 60;
    return (d > 0 ? d + " 天 " : "") + pad2(h) + ":" + pad2(m) + ":" + pad2(s);
  }

  /* before = 还在倒数；active = 庆祝中的 24 小时；over = 彩蛋彻底结束 */
  function eggPhase(t){
    var now = Date.now();
    if (now < t) return "before";
    if (now < t + EGG_SPAN) return "active";
    return "over";
  }

  function renderEgg(){
    var now = Date.now();
    var pNY = testNY ? "active" : eggPhase(NY_T);
    var pCNY = testCNY ? "active" : eggPhase(CNY_T);

    /* 元旦 */
    var ny = $("cdNY");
    if (pNY === "over"){ ny.hidden = true; }
    else if (pNY === "before"){
      ny.hidden = false;
      $("cdNYl").textContent = "距离 2027 元旦（北京时间）";
      $("cdNYv").textContent = cdText(NY_T - now);
    } else {
      ny.hidden = false;
      $("cdNYl").textContent = testNY ? "元旦彩蛋预览" : "2027 元旦";
      $("cdNYv").textContent = "拜拜 2026，你好 2027";
    }

    /* 春节 */
    var cy = $("cdCNY");
    if (pCNY === "over"){ cy.hidden = true; }
    else if (pCNY === "before"){
      cy.hidden = false;
      $("cdCNYl").textContent = "距离春节（北京时间）";
      $("cdCNYv").textContent = cdText(CNY_T - now);

    } else {
      cy.hidden = false;
      $("cdCNYl").textContent = testCNY ? "春节彩蛋预览" : "新年快乐";
      $("cdCNYv").textContent = "恭喜发财，万事如意";
    }

    var anyActive = (pNY === "active") || (pCNY === "active");
    var festive = anyActive && festiveOn;
    document.documentElement.classList.toggle("festive", festive);
    /* 倒计时结束后才出现「新年配色」开关 */
    /* 设置面板里的可见性：公布版只在彩蛋时间窗内出现，内测版常驻 */
    var fb = $("festBtn");
    fb.setAttribute("aria-pressed", festiveOn ? "true" : "false");
    fb.querySelector("b").textContent = festiveOn ? "开" : "关";
    $("eggNyRow").hidden = !(anyActive || BETA);
    $("nyHint").textContent = anyActive ? "倒计时已结束 · 可随时关闭" : "彩蛋倒计时结束后自动开启";

    renderXmas();
    $("cdBar").hidden = (ny.hidden && cy.hidden);
  }

  function syncTestBtns(){
    $("testNyBtn").classList.toggle("on", testNY);
    $("testCnyBtn").classList.toggle("on", testCNY);
    $("testNyBtn").setAttribute("aria-pressed", testNY ? "true" : "false");
    $("testCnyBtn").setAttribute("aria-pressed", testCNY ? "true" : "false");
  }

  function saveTest(){
    try{
      localStorage.setItem(NS + "eggtest", testNY ? "ny" : (testCNY ? "cny" : ""));
      localStorage.setItem(NS + "eggtestAt", String(Date.now()));
    }catch(e){}
    syncTestBtns();
    window.__cnyTried = false;
    renderEgg();
  }

  $("festBtn").addEventListener("click", function(){
    festiveOn = !festiveOn;
    try{ localStorage.setItem(NS + "festive", festiveOn ? "on" : "off"); }catch(e){}
    renderEgg();
    sfx("tap");
  });

  $("testNyBtn").addEventListener("click", function(){
    testNY = !testNY;
    if (testNY) testCNY = false;
    saveTest();
    sfx("tap");
  });

  $("testCnyBtn").addEventListener("click", function(){
    testCNY = !testCNY;
    if (testCNY) testNY = false;
    saveTest();
    sfx("tap");
  });

  syncTestBtns();

  setTimeout(renderEgg, 0);
  eggTimer = setInterval(renderEgg, 1000);
