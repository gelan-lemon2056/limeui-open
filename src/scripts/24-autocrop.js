/* ── 自动裁剪 ── */
  function autoCrop(canvas, cropPadding, scale){
    var ctx = canvas.getContext("2d");
    var w = canvas.width, h = canvas.height;
    var data = ctx.getImageData(0, 0, w, h).data;
    /* 用 32 位视图直接看 alpha 字节：比逐通道取 data[i+3] 快 2~3 倍 */
    var u32 = new Uint32Array(data.buffer, data.byteOffset, w * h);
    var top = -1, bottom = -1, left = w, right = -1, x, y, row, v, any;

    /* 第一遍：只判断整行是否全透明，先锁定上下边界（大多行是空的，跳过很快） */
    for (y = 0; y < h; y++){
      row = y * w; any = false;
      for (x = 0; x < w; x++){ if (u32[row + x] >>> 24){ any = true; break; } }
      if (any){ if (top === -1) top = y; bottom = y; }
    }
    if (bottom === -1) return canvas;

    /* 第二遍：只在有内容的行里找左右边界 */
    for (y = top; y <= bottom; y++){
      row = y * w;
      for (x = 0; x < left; x++){ if (u32[row + x] >>> 24) break; }
      if (x < left) left = x;
      for (x = w - 1; x > right; x--){ if (u32[row + x] >>> 24) break; }
      if (x > right) right = x;
    }
    if (left > right) return canvas;

    var pad = (cropPadding || 0) * scale;
    var x0 = Math.max(0, Math.floor(left - pad));
    var y0 = Math.max(0, Math.floor(top - pad));
    var x1 = Math.min(w, Math.ceil(right + pad));
    var y1 = Math.min(h, Math.ceil(bottom + pad));

    var cropped = newCanvas(x1 - x0, y1 - y0);
    cropped.getContext("2d").drawImage(canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    return cropped;
  }
