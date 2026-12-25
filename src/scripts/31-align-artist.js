/* 把「P主 - 歌姬」这一行整体水平平移到与第一行（歌名）墨迹左边缘对齐。
     只有首字符是英文字母时才动；日文/中文开头保持原样。 */
  function alignArtistRow(canvas, artistText){
    if (!artistText || !/^[A-Za-z]/.test(artistText)) return canvas;
    var g = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var data;
    try { data = g.getImageData(0, 0, W, H).data; } catch (e){ return canvas; }

    var rowMin = new Int32Array(H), y, x;
    for (y = 0; y < H; y++){
      rowMin[y] = -1;
      var base = y * W * 4;
      for (x = 0; x < W; x++){
        if (data[base + x * 4 + 3] > 60){ rowMin[y] = x; break; }
      }
    }
    /* 按空白行切段 */
    var segs = [], start = -1;
    for (y = 0; y < H; y++){
      var has = rowMin[y] >= 0;
      if (has && start < 0) start = y;
      if (!has && start >= 0){ segs.push([start, y - 1]); start = -1; }
    }
    if (start >= 0) segs.push([start, H - 1]);
    if (segs.length < 2) return canvas;

    function segLeft(seg){
      var mn = -1;
      for (var yy = seg[0]; yy <= seg[1]; yy++){
        if (rowMin[yy] >= 0 && (mn < 0 || rowMin[yy] < mn)) mn = rowMin[yy];
      }
      return mn;
    }
    var top = segs[0], bottom = segs[segs.length - 1];
    var l1 = segLeft(top), l3 = segLeft(bottom);
    if (l1 < 0 || l3 < 0) return canvas;
    var dx = l1 - l3;
    if (dx === 0) return canvas;

    var hh = bottom[1] - bottom[0] + 1;
    var strip = newCanvas(W, hh);
    strip.getContext("2d").drawImage(canvas, 0, bottom[0], W, hh, 0, 0, W, hh);
    g.clearRect(0, bottom[0], W, hh);
    g.drawImage(strip, dx, bottom[0]);
    return canvas;
  }
