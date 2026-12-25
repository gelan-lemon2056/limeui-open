/* ── 渲染单张元素 ── */
  /* 内容包围盒：auto_crop 的元素其实最后只保留内容那一小块，
     但按设计稿尺寸建画布会出现 3840×2000 这种巨型画布（3000 万像素），
     低端机光是分配 + 读回就要好几秒。这里先按字体度量算出内容范围，
     只建这么大的画布并整体平移绘制，裁剪结果与旧版逐像素一致。 */
  function contentBox(settings, row, rank, scale, theme, fullW, fullH){
    var mctx = newCanvas(8, 8).getContext("2d");
    var tasks = settings.texts && settings.texts.length ? settings.texts : [settings];
    var lastX = 0, i, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    var M = 40 * scale;
    for (i = 0; i < tasks.length; i++){
      var t = resolveTextTask(tasks[i], settings, row, rank, scale, lastX, theme);
      mctx.font = fontString(t.fontSize, t.fontPath, t.fam);
      var m = inkMetricsSafe(mctx, t.text);
      var lay = layoutMetrics(m, t.align, t.x, t.y);
      var sw = (t.strokeWidth || 0) / 2 + M;
      var extra = t.letterSpacing ? Math.abs(t.letterSpacing) * String(t.text).length : 0;
      x0 = Math.min(x0, lay.drawX - m.left - sw - extra);
      x1 = Math.max(x1, lay.drawX + tw(m) + sw + extra);
      y0 = Math.min(y0, lay.drawY - m.ascent - sw);
      y1 = Math.max(y1, lay.drawY + m.descent + sw);
      lastX = lay.nextX;
    }
    if (!isFinite(x0)) return { x0:0, y0:0, w:fullW, h:fullH };
    x0 = Math.max(0, Math.floor(x0) - 8);
    y0 = Math.max(0, Math.floor(y0) - 8);
    x1 = Math.min(fullW, Math.ceil(x1) + 8);
    y1 = Math.min(fullH, Math.ceil(y1) + 8);
    if (x1 <= x0 || y1 <= y0) return { x0:0, y0:0, w:fullW, h:fullH };
    return { x0:x0, y0:y0, w:x1-x0, h:y1-y0 };
  }
