/* =====================================================================
   * 渲染引擎（移植自 src/renderer.ts）
   * ===================================================================== */
  function newCanvas(w, h){
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function hexToRgba(hex){
    var h = String(hex).trim();
    if (h.charAt(0) !== "#") return h;
    h = h.slice(1);
    if (h.length === 8){
      return "rgba(" + parseInt(h.slice(0,2),16) + "," + parseInt(h.slice(2,4),16) + "," +
             parseInt(h.slice(4,6),16) + "," + (parseInt(h.slice(6,8),16)/255) + ")";
    }
    if (h.length === 6){
      return "rgb(" + parseInt(h.slice(0,2),16) + "," + parseInt(h.slice(2,4),16) + "," +
             parseInt(h.slice(4,6),16) + ")";
    }
    return hex;
  }

  function baseName(p){
    return String(p || "arial.ttf").replace(/^.*[\\/]/, "").replace(/\.[^.]+$/, "");
  }

  function fontString(fontSize, fontPath, sel){
    var key = baseName(fontPath);
    var f = FONT_MAP[key] || { family:key, weight:"400", style:"normal" };
    if (sel && sel.fam){
      /* 用户选了字体：优先自定义字体，缺字回退原版字体，再回退系统字体 */
      return (sel.st || "normal") + " " + (sel.w || 400) + " " + fontSize + "px \"" + sel.fam + "\", \"" +
             f.family + "\", sans-serif";
    }
    return f.style + " " + f.weight + " " + fontSize + "px \"" + f.family + "\"";
  }

  var imgCache = new Map();
  function loadImg(name){
    var key = ASSET_THEME + ":" + String(name).toLowerCase();
    if (imgCache.has(key)) return imgCache.get(key);
    var src = null, k, SET = ASSET_THEME === "green" ? IMG_SRC_GREEN : IMG_SRC;
    for (k in SET){ if (k.toLowerCase() === key.slice(ASSET_THEME.length + 1)){ src = SET[k]; break; } }
    var p = new Promise(function(res, rej){
      if (!src) { rej(new Error("素材缺失: " + name)); return; }
      var im = new Image();
      im.onload = function(){ res(im); };
      im.onerror = function(){ rej(new Error("素材加载失败: " + name)); };
      im.src = src;
    });
    imgCache.set(key, p);
    return p;
  }
