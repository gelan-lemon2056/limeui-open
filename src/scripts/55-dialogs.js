function openLog(){
    logModal.hidden = false;
    document.body.style.overflow = "hidden";
    $("logClose").focus();
    sfx("tap");
  }
  function closeLog(){
    logModal.hidden = true;
    document.body.style.overflow = "";
    logBtn.focus();
  }

  logBtn.addEventListener("click", openLog);
  $("logClose").addEventListener("click", closeLog);
  $("logMask").addEventListener("click", closeLog);
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && !logModal.hidden) closeLog();
  });

  /* ── 赞助弹窗 ── */
  var sponsorModal = $("sponsorModal"), sponsorBtn = $("sponsorBtn");
  function openSponsor(){
    sponsorModal.hidden = false;
    document.body.style.overflow = "hidden";
    $("sponsorClose").focus();
    sfx("tap");
  }
  function closeSponsor(){
    sponsorModal.hidden = true;
    document.body.style.overflow = "";
    sponsorBtn.focus();
  }
  sponsorBtn.addEventListener("click", openSponsor);
  $("sponsorClose").addEventListener("click", closeSponsor);
  $("sponsorMask").addEventListener("click", closeSponsor);
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && !sponsorModal.hidden) closeSponsor();
  });
