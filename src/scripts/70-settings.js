/* ── 设置面板 ── */
  (function(){
    var m = $("setModal");
    if (BETA) $("eggTestRow").hidden = false; else $("eggTestRow").hidden = true;
    function openSet(){
      m.hidden = false;
      document.body.style.overflow = "hidden";
      $("eggTestRow").hidden = !BETA;
      renderEgg(); renderXmas();
      var h = document.querySelector(".set-body"); if (h) h.scrollTop = 0;
      try{ $("setClose").focus({preventScroll:true}); }catch(e){}
    }
    function closeSet(){
      m.hidden = true;
      document.body.style.overflow = "";
      try{ $("setBtn").focus({preventScroll:true}); }catch(e){}
    }
    $("setBtn").addEventListener("click", function(){ openSet(); sfx("tap"); });
    $("setClose").addEventListener("click", function(){ closeSet(); sfx("tap"); });
    $("setMask").addEventListener("click", function(){ closeSet(); });
    document.addEventListener("keydown", function(e){
      if (m.hidden) return;
      if (e.key === "Escape"){ closeSet(); return; }
      if (e.key !== "Tab") return;
      var f = m.querySelectorAll("button:not([hidden]),a[href],input");
      if (!f.length) return;
      var list = [];
      for (var i = 0; i < f.length; i++){
        var r = f[i].getBoundingClientRect();
        if (r.width > 0 && r.height > 0) list.push(f[i]);
      }
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    });
  })();
