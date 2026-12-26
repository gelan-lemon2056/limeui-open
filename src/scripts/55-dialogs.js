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

