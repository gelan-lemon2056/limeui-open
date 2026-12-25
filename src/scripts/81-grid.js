/* 结果网格 */
  function renderGrid(){
    var grid = $("grid");
    grid.innerHTML = "";
    $("empty").style.display = "none";
    grid.style.display = "grid";
    $("resCnt").textContent = state.files.length + " / 15";

    state.files.forEach(function(f, i){
      var card = document.createElement("div");
      card.className = "card";

      var thumb = document.createElement("div");
      thumb.className = "thumb";
      var img = document.createElement("img");
      img.src = f.url;
      img.alt = f.name;
      img.loading = "lazy";
      thumb.appendChild(img);
      thumb.addEventListener("click", function(){ openLightbox(i); });

      var foot = document.createElement("div");
      foot.className = "card-foot";
      var nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = f.name;
      nm.title = f.name;
      var sz = document.createElement("span");
      sz.className = "sz";
      sz.textContent = f.w + "×" + f.h;
      var btn = document.createElement("button");
      btn.className = "mini";
      btn.textContent = "下载";
      btn.addEventListener("click", function(e){ e.stopPropagation(); saveOne(i); });

      foot.appendChild(nm); foot.appendChild(sz); foot.appendChild(btn);
      card.appendChild(thumb); card.appendChild(foot);
      grid.appendChild(card);
    });
  }

  /* 灯箱 */
  var lbIndex = 0;
  function openLightbox(i){
    lbIndex = i;
    var f = state.files[i];
    $("lbImg").src = f.url;
    $("lbName").textContent = f.name + " · " + f.w + "×" + f.h;
    $("lightbox").classList.add("on");
  }
  function closeLightbox(){ $("lightbox").classList.remove("on"); }
  $("lbClose").addEventListener("click", closeLightbox);
  $("lightbox").addEventListener("click", function(e){
    if (e.target === $("lightbox")) closeLightbox();
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape") closeLightbox();
  });
  $("lbSave").addEventListener("click", function(){ saveOne(lbIndex); });

  /* ── 进度条控制 ── */
  function setProgress(ratio, label){
    var el = $("progWrap");
    if (el && !el.classList.contains("show")) el.classList.add("show");
    var pct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    $("progBar").style.width = pct + "%";
    $("progPct").textContent = pct + "%";
    if (label) $("progLabel").textContent = label;
  }
  function finishProgress(){
    setProgress(1, "完成");
    setTimeout(function(){ $("progWrap").classList.remove("show"); }, 1200);
  }
