/* 示例数据：方便一打开就能看到效果 */
  function fillDemo(){
    $("f-rank").value = 3;
    $("f-change").value = "up";
    $("f-video").value = "夜に駆ける";
    $("f-song").value = "夜に駆ける";
    $("f-author").value = "Ayase";
    $("f-singer").value = "初音ミク";
    $("f-date").value = "2026-12-20";
    $("f-last").value = 0;
    $("f-weeks").value = 2;
    $("f-best").value = 3;
    $("f-play").value = 184300;
    $("f-like").value = 21500;
    $("f-coin").value = 4200;
    $("f-fav").value = 9800;
    $("f-total").value = 220100;
    $("f-rate").value = "S";
  }
  fillDemo();
  syncColorLabels();
  setStatus("就绪 · 已填入示例数据，点「生成」试试", "");

  /* 供自检脚本调用 */
  window.LiteUI = { generate: generate, state: state, collectFields: collectFields, sfx: sfx, changelog: CHANGELOG, iceDecoded: function(){ return !!iceBufs; },
                    isHandheld: isHandheld, applyBiliLink: applyBiliLink };

  /* 等待素材解码完成后再放开按钮 */
  Promise.all(Object.keys(IMG_SRC).map(function(k){ return loadImg(k).catch(function(){}); })
    .concat(Object.keys(IMG_SRC_GREEN).map(function(k){
      ASSET_THEME = "green";
      var p = loadImg(k).catch(function(){});
      ASSET_THEME = "orange";
      return p;
    })))
    .then(function(){ setStatus("素材就绪 · 点「生成 15 张素材」", ""); });
})();
