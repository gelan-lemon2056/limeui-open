/* ── 单个文本任务绘制 ── */
  function resolveTextTask(task, settings, row, rank, scale, lastX, theme){
    var text = evaluateContent(task.text_content != null ? task.text_content
                                     : (settings.text_content != null ? settings.text_content : ""), row, rank);
    var padded = text;
    var pad = task.pad_width != null ? task.pad_width : settings.pad_width;
    if (pad && /^\d+$/.test(padded)) padded = String(padded).padStart(pad, "0");
    var replace = task.replace_zero != null ? task.replace_zero : settings.replace_zero;
    if (replace && (padded === "00" || padded === "0")) padded = String(replace);

    var fontPath = task.font_path || settings.font_path || "arial.ttf";
    var x = ("relative_x" in task)
      ? lastX + (task.relative_x || 0) * scale
      : ((task.x != null ? task.x : settings.x) || 0) * scale;
    var y = ((task.y != null ? task.y : settings.y) || 0) * scale;

    return {
      text: padded,
      fontPath: fontPath,
      fam: slotFont(textSlot(padded)),
      fontSize: ((task.font_size != null ? task.font_size : settings.font_size) || 40) * scale,
      color: textTintHex(themeColor(theme, task.color || settings.color || "#000000")),
      x: x, y: y,
      align: String(task.alignment || settings.alignment || "left").toLowerCase(),
      strokeWidth: ((task.stroke_width != null ? task.stroke_width : settings.stroke_width) || 0) * scale,
      strokeColor: textTintHex(task.stroke_color || settings.stroke_color || "#000000"),
      shadowX: ((task.shadow_x != null ? task.shadow_x : settings.shadow_x) || 0) * scale,
      shadowY: ((task.shadow_y != null ? task.shadow_y : settings.shadow_y) || 0) * scale,
      shadowColor: task.shadow_color ? tintHex(task.shadow_color) : (settings.shadow_color ? tintHex(settings.shadow_color) : null),
      shadowBlur: ((task.shadow_blur != null ? task.shadow_blur : settings.shadow_blur) || 0) * scale,
      letterSpacing: ((task.letter_spacing != null ? task.letter_spacing : settings.letter_spacing) || 0) * scale
    };
  }

  function drawText(ctx, t){
    ctx.font = fontString(t.fontSize, t.fontPath, t.fam);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    var metrics = inkMetricsSafe(ctx, t.text);
    var lay = layoutMetrics(metrics, t.align, t.x, t.y);
    var drawX = lay.drawX, drawY = lay.drawY;
    var hasStroke = t.strokeWidth > 0;
    var spacing = t.letterSpacing;

    if (t.shadowColor){
      ctx.save();
      ctx.shadowColor = hexToRgba(t.shadowColor);
      ctx.shadowOffsetX = t.shadowX;
      ctx.shadowOffsetY = t.shadowY;
      ctx.shadowBlur = t.shadowBlur;
      ctx.fillStyle = textPaint(ctx, t.color);
      ctx.fillText(t.text, drawX, drawY);
      if (hasStroke){
        ctx.strokeStyle = hexToRgba(t.shadowColor);
        ctx.lineWidth = t.strokeWidth;
        ctx.strokeText(t.text, drawX, drawY);
      }
      ctx.restore();
    }

    if (hasStroke) return drawTextOuterStroke(ctx, t, drawX, drawY);

    ctx.fillStyle = textPaint(ctx, t.color);
    if (spacing !== 0){
      var cx = drawX, chars = Array.from(t.text), i, cm;
      for (i = 0; i < chars.length; i++){
        cm = inkMetrics(ctx, chars[i]);
        ctx.fillText(chars[i], cx - cm.left, drawY);
        cx += tw(cm) + spacing;
      }
      return cx - spacing;
    }
    ctx.fillText(t.text, drawX, drawY);
    return lay.nextX;
  }

  /* 外扩描边：离屏两遍 + 像素合成，描边完全落在字形外侧 */
  function drawTextOuterStroke(ctx, t, drawX, drawY){
    var spacing = t.letterSpacing;
    var lw = t.strokeWidth * 2;
    if (!t.text) return drawX;

    var chars = Array.from(t.text);
    var inkTotal, totalWidth, ink = [], i, cm, cx;

    if (spacing !== 0){
      inkTotal = { left:0, right:0, ascent:0, descent:0 };
      cx = 0;
      for (i = 0; i < chars.length; i++){
        cm = inkMetrics(ctx, chars[i]);
        ink.push(cm);
        inkTotal.ascent = Math.max(inkTotal.ascent, cm.ascent);
        inkTotal.descent = Math.max(inkTotal.descent, cm.descent);
        cx += tw(cm) + spacing;
      }
      totalWidth = cx - spacing;
    } else {
      inkTotal = inkMetricsSafe(ctx, t.text);
      totalWidth = tw(inkTotal);
    }

    var bx = Math.floor(drawX - lw - 2);
    var by = Math.floor(drawY - inkTotal.ascent - lw - 2);
    var bw = Math.ceil(totalWidth + lw * 2 + 4);
    var bh = Math.ceil(inkTotal.ascent + inkTotal.descent + lw * 2 + 4);
    if (bw < 2 || bh < 2) return drawX + totalWidth;

    var F1 = newCanvas(bw, bh), f1 = F1.getContext("2d", { willReadFrequently: true });
    f1.translate(-bx, -by);
    f1.font = ctx.font; f1.textAlign = "left"; f1.textBaseline = "alphabetic";
    f1.fillStyle = textPaint(f1, t.color);
    if (spacing !== 0){
      cx = drawX;
      for (i = 0; i < chars.length; i++){
        f1.fillText(chars[i], cx - ink[i].left, drawY);
        cx += tw(ink[i]) + spacing;
      }
    } else {
      f1.fillText(t.text, drawX, drawY);
    }

    var F2 = newCanvas(bw, bh), f2 = F2.getContext("2d", { willReadFrequently: true });
    f2.translate(-bx, -by);
    f2.font = ctx.font; f2.textAlign = "left"; f2.textBaseline = "alphabetic";
    f2.lineJoin = "round"; f2.lineCap = "round";
    var sc = hexToRgba(t.strokeColor);
    f2.fillStyle = sc; f2.strokeStyle = sc; f2.lineWidth = lw;
    if (spacing !== 0){
      cx = drawX;
      for (i = 0; i < chars.length; i++){
        var x = cx - ink[i].left;
        f2.fillText(chars[i], x, drawY);
        f2.strokeText(chars[i], x, drawY);
        cx += tw(ink[i]) + spacing;
      }
    } else {
      f2.fillText(t.text, drawX, drawY);
      f2.strokeText(t.text, drawX, drawY);
    }

    var i1 = f1.getImageData(0, 0, bw, bh), i2 = f2.getImageData(0, 0, bw, bh);
    var out = new Uint8ClampedArray(bw * bh * 4);
    /* 用 32 位视图整像素搬运：一次比较 alpha 字节，比逐通道拷贝少 4 倍循环 */
    var v1 = new Uint32Array(i1.data.buffer, i1.data.byteOffset, bw * bh);
    var v2 = new Uint32Array(i2.data.buffer, i2.data.byteOffset, bw * bh);
    var vo = new Uint32Array(out.buffer, out.byteOffset, bw * bh);
    for (i = 0; i < bw * bh; i++){
      var px = v1[i];
      vo[i] = (px >>> 24) ? px : v2[i];
    }
    var R = newCanvas(bw, bh);
    R.getContext("2d").putImageData(new ImageData(out, bw, bh), 0, 0);
    ctx.drawImage(R, bx, by);

    return drawX + totalWidth;
  }
