/* ── 界面主题：默认深色，记住用户选择 ── */
  function applyUiTheme(mode){
    document.documentElement.setAttribute("data-theme", mode);
    /* 同步浏览器地址栏配色 + 原生控件配色 */
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute("content", mode === "light" ? "#eef3f7" : "#0b1218");
    $("tgDark").classList.toggle("on", mode === "dark");
    $("tgLight").classList.toggle("on", mode === "light");
    try{ localStorage.setItem(NS + "ui-theme", mode); }catch(e){}
  }
  (function initUiTheme(){
    var saved = null;
    try{ saved = localStorage.getItem(NS + "ui-theme"); }catch(e){}
    applyUiTheme(saved === "light" ? "light" : "dark");
  })();
  $("tgDark").addEventListener("click", function(){ applyUiTheme("dark"); });
  $("tgLight").addEventListener("click", function(){ applyUiTheme("light"); });
