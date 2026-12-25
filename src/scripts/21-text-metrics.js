/* ── 文本墨迹测量 ── */
  var HAS_MIXED_SCRIPT = /[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef\uac00-\ud7af]/;

  function inkMetrics(ctx, text){
    var m = ctx.measureText(text);
    return {
      left: m.actualBoundingBoxLeft || 0,
      right: m.actualBoundingBoxRight || 0,
      ascent: m.actualBoundingBoxAscent || 0,
      descent: m.actualBoundingBoxDescent || 0
    };
  }

  function inkMetricsSafe(ctx, text){
    if (!text) return { left:0, right:0, ascent:0, descent:0 };
    var full = ctx.measureText(text);
    if (!HAS_MIXED_SCRIPT.test(text)){
      return {
        left: full.actualBoundingBoxLeft || 0,
        right: full.actualBoundingBoxRight || 0,
        ascent: full.actualBoundingBoxAscent || 0,
        descent: full.actualBoundingBoxDescent || 0
      };
    }
    var ascent = 0, descent = 0, chars = Array.from(text), i, cm;
    for (i = 0; i < chars.length; i++){
      cm = ctx.measureText(chars[i]);
      if (cm.actualBoundingBoxAscent > ascent) ascent = cm.actualBoundingBoxAscent;
      if (cm.actualBoundingBoxDescent > descent) descent = cm.actualBoundingBoxDescent;
    }
    var left = full.actualBoundingBoxLeft || 0;
    return { left:left, right: full.width - left, ascent:ascent, descent:descent };
  }

  function tw(m){ return m.left + m.right; }
  function th(m){ return m.ascent + m.descent; }

  function layoutMetrics(m, align, x, y){
    var w = tw(m), h = th(m), drawX, drawY;
    if (align === "center"){
      drawX = x - w/2 - m.left;
      drawY = y - h/2 + m.ascent;
    } else if (align === "right"){
      drawX = x - w - m.left;
      drawY = y + m.ascent;
    } else {
      drawX = x - m.left;
      drawY = y + m.ascent;
    }
    return { drawX:drawX, drawY:drawY, nextX: drawX + m.left + w };
  }

  /* 配色由整图色相旋转统一处理，文字颜色保持配置原值 */
  /* 原版：green / custom 都把模板里的 #FE7715 换成绿色素材主色 #4FC914（custom 在此基础上再旋转色相） */
  /* 文字基色跟随当前素材包：绿色素材 → #4FC914；橘黄素材 → 保留模板原色 #FE7715 */
  function themeColor(theme, color){
    if (color == null || ASSET_THEME === "orange") return color;
    var up = String(color).trim().toUpperCase();
    return up === "#FE7715" ? "#4FC914" : color;
  }
