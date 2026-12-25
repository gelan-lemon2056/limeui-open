/* ── 色相旋转（RGB → HSV 循环 → RGB） ── */
  function rgbToHsv(r, g, b){
    var rn = r/255, gn = g/255, bn = b/255;
    var max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min, h = 0;
    if (d !== 0){
      if (max === rn) h = 60 * (((gn - bn) / d) % 6);
      else if (max === gn) h = 60 * ((bn - rn) / d + 2);
      else h = 60 * ((rn - gn) / d + 4);
    }
    if (h < 0) h += 360;
    return [h, max === 0 ? 0 : d / max, max];
  }

  function hsvToRgb(h, s, v){
    var c = v * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = v - c, r = 0, g = 0, b = 0;
    if (h < 60){ r = c; g = x; }
    else if (h < 120){ r = x; g = c; }
    else if (h < 180){ g = c; b = x; }
    else if (h < 240){ g = x; b = c; }
    else if (h < 300){ r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r+m)*255), Math.round((g+m)*255), Math.round((b+m)*255)];
  }

  /* 素材先缩放到目标尺寸、再上色：与旧版「先 drawImage 缩放 → 整图调色」
     的像素顺序完全一致，避免缩放混色与色相旋转的先后差异 */
  var tintScaleCache = new Map();
  function tintedScaled(img, key, tw, th){
    if (!TINT.active){
      return { src: img, w: tw, h: th };
    }
    var ck = key + "|" + tw + "x" + th + "|" + tintKey();
    var hit = tintScaleCache.get(ck);
    if (hit) return hit;
    var c = newCanvas(tw, th), g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, tw, th);
    var id = g.getImageData(0, 0, tw, th), d = id.data;
    if (TINT.grad) tintPixelsGrad(d, tw, th);
    else tintPixelsSolid(d, TINT.deg, TINT.sf, TINT.vf);
    g.putImageData(id, 0, 0);
    if (tintScaleCache.size > 24) tintScaleCache.clear();
    var out = { src: c, w: tw, h: th };
    tintScaleCache.set(ck, out);
    return out;
  }

  /* ── 主题调色（性能关键路径）───────────────────────────────
     旧做法：每张画布渲染完整体 getImageData → 逐像素 HSV → putImageData。
     scale=2 时单张画布可达 8.3M 像素，15 张合计约 2100 万像素，
     低端机（华为 / 鸿蒙 ArkWeb）软件光栅上会跑到几十秒甚至几分钟。
     新做法：把调色下沉到「颜色来源」上——
       · 素材图：按 (deg,sat,val) 上色一次并缓存，之后直接 drawImage；
       · 彩色文字：直接把 fill/stroke 的十六进制色按同一套 HSV 规则换算；
       · 白/灰/黑（饱和度 < GRAY_EPS）一律原样保留，和旧行为一致。
     这样整张画布不再需要任何逐像素读写，输出构图与旧版完全一致。 */
  var TINT = { active:false, deg:0, sf:1, vf:1 };

  function setTint(deg, sf, vf){
    var d = ((deg % 360) + 360) % 360;
    TINT.deg = d; TINT.sf = sf; TINT.vf = vf;
    TINT.grad = null;
    TINT.active = !(d === 0 && sf === 1 && vf === 1);
  }

  /* ── 渐变上色 ────────────────────────────────────────────
     纯色上色的推广：把「色相旋转量 / 饱和度倍率 / 明度倍率」做成
     沿位置 t∈[0,1] 变化的查找表（256 级），逐像素按位置取一组参数。
     素材与文字都走同一套规则，所以渐变的观感与纯色完全同源。 */
  var GradLUT_N = 256;

  function tintKey(){
    if (TINT.grad) return "g:" + TINT.grad.dir + ":" + TINT.grad.stops.join("-");
    return TINT.deg + "|" + TINT.sf + "|" + TINT.vf;
  }

  /* 把色标列表编译成 256 级 LUT（相对素材主色 #FE7715） */
  function setGradient(dir, stops){
    var base = rgbToHsv(0x4F, 0xC9, 0x14);
    var cols = [], i, c;
    for (i = 0; i < stops.length; i++){
      c = parseHex(stops[i]);
      if (c) cols.push(c);
    }
    if (cols.length < 2) cols = [[255,122,24],[255,212,0]];
    var N = GradLUT_N;
    var degL = new Float32Array(N), sfL = new Float32Array(N), vfL = new Float32Array(N);
    for (i = 0; i < N; i++){
      var t = i / (N - 1);
      var seg = Math.min(cols.length - 2, Math.floor(t * (cols.length - 1)));
      var f = t * (cols.length - 1) - seg;
      var a = cols[seg], b2 = cols[seg + 1];
      var rgb = [a[0] + (b2[0] - a[0]) * f, a[1] + (b2[1] - a[1]) * f, a[2] + (b2[2] - a[2]) * f];
      var hsv = rgbToHsv(rgb[0], rgb[1], rgb[2]);
      degL[i] = ((hsv[0] - SRC_HUE) % 360 + 360) % 360;
      sfL[i] = hsv[1] / Math.max(base[1], 0.0001);
      vfL[i] = hsv[2] / Math.max(base[2], 0.0001);
    }
    TINT.grad = { dir: dir, stops: stops.slice(), degL: degL, sfL: sfL, vfL: vfL };
    TINT.active = true;
  }

  /* 纯色上色（逐像素，与原实现逐字节一致） */
  function tintPixelsSolid(d, deg, sf, vf){
    var i, r, gg, b, mx, mn, dd, hh, ss, vv, c2, xx, mm;
    for (i = 0; i < d.length; i += 4){
      if (d[i+3] === 0) continue;
      r = d[i] / 255; gg = d[i+1] / 255; b = d[i+2] / 255;
      mx = r > gg ? (r > b ? r : b) : (gg > b ? gg : b);
      mn = r < gg ? (r < b ? r : b) : (gg < b ? gg : b);
      dd = mx - mn;
      if (mx === 0) continue;
      ss = dd / mx;
      if (ss < GRAY_EPS) continue;
      if (dd === 0) hh = 0;
      else if (mx === r) hh = 60 * (((gg - b) / dd) % 6);
      else if (mx === gg) hh = 60 * ((b - r) / dd + 2);
      else hh = 60 * ((r - gg) / dd + 4);
      if (hh < 0) hh += 360;
      hh = (hh + deg) % 360;
      ss *= sf; if (ss > 1) ss = 1;
      vv = mx * vf; if (vv > 1) vv = 1;
      c2 = vv * ss; xx = c2 * (1 - Math.abs(((hh / 60) % 2) - 1)); mm = vv - c2;
      if (hh < 60){ r = c2; gg = xx; b = 0; }
      else if (hh < 120){ r = xx; gg = c2; b = 0; }
      else if (hh < 180){ r = 0; gg = c2; b = xx; }
      else if (hh < 240){ r = 0; gg = xx; b = c2; }
      else if (hh < 300){ r = xx; gg = 0; b = c2; }
      else { r = c2; gg = 0; b = xx; }
      d[i] = (r + mm) * 255; d[i+1] = (gg + mm) * 255; d[i+2] = (b + mm) * 255;
    }
  }

  /* 渐变上色：每个素材单独一条渐变。
     上下 / 左右 = 沿该轴的线性渐变，端点取该素材「彩色像素」在该轴上的两端，
     所以色阶 0→1 正好铺满彩色部分，范围中心就是彩色区的中心；
     由内到外 = 径向，以彩色像素质心为中心、半径按彩色部分实际形状取
     （按角度分桶记录边界距离，插值后得到贴合形状的半径 R(θ)）。
     透明区域与白色描边一律保持原样。 */
  var SHAPE_BINS = 96;

  function tintPixelsGrad(d, w, h){
    var G = TINT.grad, degL = G.degL, sfL = G.sfL, vfL = G.vfL;
    var i, x, y, q, r, gg, b, mx, mn, dd, ss, n = 0, sx = 0, sy = 0;
    var bx0 = w, bx1 = -1, by0 = h, by1 = -1;

    /* ① 找彩色像素的质心（忽略透明像素与白/灰/黑） */
    for (y = 0; y < h; y++){
      for (x = 0; x < w; x++){
        q = (y * w + x) * 4;
        if (d[q+3] === 0) continue;
        r = d[q]; gg = d[q+1]; b = d[q+2];
        mx = r > gg ? (r > b ? r : b) : (gg > b ? gg : b);
        mn = r < gg ? (r < b ? r : b) : (gg < b ? gg : b);
        if (mx === 0 || (mx - mn) / mx < GRAY_EPS) continue;
        sx += x; sy += y; n++;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
        if (y < by0) by0 = y; if (y > by1) by1 = y;
      }
    }
    if (!n) return;
    var cx = sx / n, cy = sy / n;

    /* 渐变范围：上下 / 左右 是沿轴的线性渐变，端点取彩色区在该轴上的两端，
       因此色阶 0→1 正好铺满彩色部分，范围中心就是彩色区的中心；
       只有「由内到外」才用径向。 */
    var dir = G.dir || "v";
    var linear = dir !== "r";
    var span = 1, base = 0;
    if (linear){
      span = dir === "h" ? (bx1 - bx0) : (by1 - by0);
      base = dir === "h" ? bx0 : by0;
      if (span < 1) span = 1;
    }

    /* ② 只有「由内到外」才量形状半径 */
    var NB = SHAPE_BINS, sm = null;
    var ang, bin, dx, dy, dist, PI2 = Math.PI * 2;
    if (!linear){
    var rad = new Float32Array(NB), cnt = new Int32Array(NB);
    for (y = 0; y < h; y++){
      for (x = 0; x < w; x++){
        q = (y * w + x) * 4;
        if (d[q+3] === 0) continue;
        r = d[q]; gg = d[q+1]; b = d[q+2];
        mx = r > gg ? (r > b ? r : b) : (gg > b ? gg : b);
        mn = r < gg ? (r < b ? r : b) : (gg < b ? gg : b);
        if (mx === 0 || (mx - mn) / mx < GRAY_EPS) continue;
        dx = x - cx; dy = y - cy;
        dist = Math.sqrt(dx * dx + dy * dy);
        ang = Math.atan2(dy, dx);
        bin = Math.floor((ang + Math.PI) / PI2 * NB);
        if (bin < 0) bin = 0; if (bin > NB - 1) bin = NB - 1;
        if (dist > rad[bin]) rad[bin] = dist;
        cnt[bin]++;
      }
    }
    /* 空桶按左右最近的非空桶线性插值（含 360° 回绕），再整体环形平滑 */
    var first = -1, lastB = -1, k, j, idx, prev;
    for (k = 0; k < NB; k++) if (cnt[k]) { if (first < 0) first = k; lastB = k; }
    if (first < 0) return;
    prev = first;
    for (k = first + 1; k <= lastB; k++){
      if (!cnt[k]) continue;
      for (j = prev + 1; j < k; j++) rad[j] = rad[prev] + (rad[k] - rad[prev]) * (j - prev) / (k - prev);
      prev = k;
    }
    var spanAll = (NB - lastB) + first;
    for (j = lastB + 1; j < NB; j++) rad[j] = rad[lastB] + (rad[first] - rad[lastB]) * (j - lastB) / spanAll;
    for (j = 0; j < first; j++) rad[j] = rad[lastB] + (rad[first] - rad[lastB]) * (NB - lastB + j) / spanAll;
    var sm = new Float32Array(NB);
    for (k = 0; k < NB; k++){
      var acc = 0, wsum = 0;
      for (j = -3; j <= 3; j++){
        idx = (k + j + NB) % NB;
        var wj = 1 / (1 + Math.abs(j));
        acc += rad[idx] * wj; wsum += wj;
      }
      sm[k] = Math.max(1, acc / wsum);
    }
    }

    /* ③ 逐像素取色标：线性走轴投影，径向走「到质心距离 / 形状半径」 */
    var t, kk, hh, vv, c2, xx, mm;
    for (y = 0; y < h; y++){
      for (x = 0; x < w; x++){
        q = (y * w + x) * 4;
        if (d[q+3] === 0) continue;
        r = d[q] / 255; gg = d[q+1] / 255; b = d[q+2] / 255;
        mx = r > gg ? (r > b ? r : b) : (gg > b ? gg : b);
        mn = r < gg ? (r < b ? r : b) : (gg < b ? gg : b);
        dd = mx - mn;
        if (mx === 0) continue;
        ss = dd / mx;
        if (ss < GRAY_EPS) continue;
        if (linear){
          t = ((dir === "h" ? x : y) - base) / span;
          if (t < 0) t = 0; else if (t > 1) t = 1;
        } else {
          dx = x - cx; dy = y - cy;
          dist = Math.sqrt(dx * dx + dy * dy);
          ang = Math.atan2(dy, dx);
          bin = Math.floor((ang + Math.PI) / PI2 * NB);
          if (bin < 0) bin = 0; if (bin > NB - 1) bin = NB - 1;
          t = sm[bin] > 0 ? dist / sm[bin] : 1;
          if (t > 1) t = 1;
        }
        kk = (t * (GradLUT_N - 1)) | 0;
        if (dd === 0) hh = 0;
        else if (mx === r) hh = 60 * (((gg - b) / dd) % 6);
        else if (mx === gg) hh = 60 * ((b - r) / dd + 2);
        else hh = 60 * ((r - gg) / dd + 4);
        if (hh < 0) hh += 360;
        hh = (hh + degL[kk]) % 360;
        ss *= sfL[kk]; if (ss > 1) ss = 1;
        vv = mx * vfL[kk]; if (vv > 1) vv = 1;
        c2 = vv * ss; xx = c2 * (1 - Math.abs(((hh / 60) % 2) - 1)); mm = vv - c2;
        if (hh < 60){ r = c2; gg = xx; b = 0; }
        else if (hh < 120){ r = xx; gg = c2; b = 0; }
        else if (hh < 180){ r = 0; gg = c2; b = xx; }
        else if (hh < 240){ r = 0; gg = xx; b = c2; }
        else if (hh < 300){ r = xx; gg = 0; b = c2; }
        else { r = c2; gg = 0; b = xx; }
        d[q] = (r + mm) * 255; d[q+1] = (gg + mm) * 255; d[q+2] = (b + mm) * 255;
      }
    }
  }

  /* 文字填充：渐变模式下返回 CanvasGradient，否则返回纯色 hex。
     只对「彩色」文字生效（白色/灰色文字饱和度接近 0，保持原样）。 */
  var PAINT_RECT = { x0:0, y0:0, w:1, h:1 };

  /* 渐变模式下文字颜色不做单色换算，保留原色，绘制时再铺渐变 */
  function textTintHex(hex){
    if (!TINT.active) return hex;
    if (!TINT.grad) return tintHex(hex);
    return hex;
  }

  function textPaint(ctx, hex){
    /* 纯色模式：颜色已在 resolveTextTask 里换算过，这里原样返回，避免二次换算 */
    if (!TINT.active || !TINT.grad) return hex;
    var m = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(String(hex || "").trim());
    if (!m) return hex;
    var hsv0 = rgbToHsv(parseInt(m[1].slice(0,2),16), parseInt(m[1].slice(2,4),16), parseInt(m[1].slice(4,6),16));
    if (hsv0[1] < GRAY_EPS) return hex;
    var alpha = m[2] || "", R = PAINT_RECT, gr;
    var gdir = TINT.grad.dir || "v";
    if (gdir === "r"){
      var cx = R.x0 + R.w / 2, cy = R.y0 + R.h / 2;
      gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(R.w, R.h) / 2);
    } else if (gdir === "h"){
      gr = ctx.createLinearGradient(R.x0, R.y0, R.x0 + R.w, R.y0);
    } else {
      gr = ctx.createLinearGradient(R.x0, R.y0, R.x0, R.y0 + R.h);
    }
    var st = TINT.grad.stops;
    for (var i = 0; i < st.length; i++){
      gr.addColorStop(st.length === 1 ? 0 : i / (st.length - 1), st[i] + alpha);
    }
    return gr;
  }

  function hex2(n){ return (n < 16 ? "0" : "") + n.toString(16); }

  /* 单个颜色按主题换算（与整图调色同一套 HSV 规则） */
  function tintHex(hex){
    if (!TINT.active) return hex;
    var m = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(String(hex || ""));
    if (!m) return hex;
    var r = parseInt(m[1].slice(0,2),16), g = parseInt(m[1].slice(2,4),16), b = parseInt(m[1].slice(4,6),16);
    var hsv = rgbToHsv(r, g, b);
    if (hsv[1] < GRAY_EPS) return hex;
    var s2 = hsv[1] * TINT.sf; if (s2 > 1) s2 = 1;
    var v2 = hsv[2] * TINT.vf; if (v2 > 1) v2 = 1;
    var rgb = hsvToRgb((hsv[0] + TINT.deg) % 360, s2, v2);
    return "#" + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2]) + (m[2] || "");
  }

  /* 素材图按主题上色，按 (名字+参数) 缓存：15 张图共用同一批素材，只算一次 */
  var tintCache = new Map();
  function tintedImage(img, key){
    if (!TINT.active) return img;
    var ck = key + "|" + tintKey();
    var hit = tintCache.get(ck);
    if (hit) return hit;
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var c = newCanvas(w, h), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    var id = g.getImageData(0, 0, w, h), d = id.data;
    if (TINT.grad) tintPixelsGrad(d, w, h);
    else tintPixelsSolid(d, TINT.deg, TINT.sf, TINT.vf);
    g.putImageData(id, 0, 0);
    if (tintCache.size > 24) tintCache.clear();
    tintCache.set(ck, c);
    return c;
  }

  /* 整图调色：色相旋转 + 饱和度倍率 + 明度倍率（HSV 空间）
     只改「彩色像素」：饱和度低于 GRAY_EPS 的白/灰/黑（白色文字、黑色描边、
     透明底）一律原样保留，所以调明度不会把整张图（含白字）压暗。 */
  var GRAY_EPS = 0.06;

  function colorTransform(canvas, degrees, satPct, valPct){
    var deg = ((degrees % 360) + 360) % 360;
    var sf = (satPct == null ? 100 : satPct) / 100;
    var vf = (valPct == null ? 100 : valPct) / 100;
    if (!deg && sf === 1 && vf === 1) return canvas;

    var w = canvas.width, h = canvas.height;
    var g = canvas.getContext("2d");
    var img = g.getImageData(0, 0, w, h);
    var data = img.data, i, hsv, rgb, s2, v2;
    for (i = 0; i < data.length; i += 4){
      if (data[i+3] === 0) continue;
      hsv = rgbToHsv(data[i], data[i+1], data[i+2]);
      if (hsv[1] < GRAY_EPS) continue;   /* 白/灰/黑：完全不动 */
      s2 = hsv[1] * sf; if (s2 > 1) s2 = 1;
      v2 = hsv[2] * vf; if (v2 > 1) v2 = 1;
      rgb = hsvToRgb((hsv[0] + deg) % 360, s2, v2);
      data[i] = rgb[0]; data[i+1] = rgb[1]; data[i+2] = rgb[2];
    }
    g.putImageData(img, 0, 0);
    return canvas;
  }
