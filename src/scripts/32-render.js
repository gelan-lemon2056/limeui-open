function renderElement(settings, row, rank, scale, theme){
    var useBase = !!settings.use_base_image;
    var fullW = Math.round((settings.canvas_width || 1920) * scale);
    var fullH = Math.round((settings.canvas_height || 1080) * scale);
    /* 只在「纯文字 + 自动裁剪」的元素上缩小画布；带叠图/居中叠图的保持原尺寸 */
    var box = (!(useBase && settings.base_image) && settings.auto_crop &&
               !(settings.top_image && settings.center_top_image))
      ? contentBox(settings, row, rank, scale, theme, fullW, fullH) : null;

    var prep;
    if (useBase && settings.base_image){
      var baseNameStr = String(settings.base_image).indexOf("{") >= 0
        ? evaluateContent(settings.base_image, row, rank) : settings.base_image;
      prep = loadImg(baseNameStr).then(function(img){
        var cw = Math.round((img.naturalWidth || img.width) * scale);
        var ch = Math.round((img.naturalHeight || img.height) * scale);
        /* 底图是不透明满铺图：按原尺寸上色（像素量只有放大后的 1/4），再放大绘制，
           与旧版「放大后整图调色」的结果逐像素一致 */
        var src = tintedImage(img, baseNameStr);
        var canvas = newCanvas(cw, ch);
        canvas.getContext("2d").drawImage(src, 0, 0, cw, ch);
        return canvas;
      });
    } else {
      prep = Promise.resolve(newCanvas(box ? box.w : fullW, box ? box.h : fullH));
    }

    return prep.then(function(canvas){
      var g = canvas.getContext("2d");
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      if (box) g.translate(-box.x0, -box.y0);   /* 用平移把设计坐标映射到小画布 */
      PAINT_RECT.x0 = box ? box.x0 : 0;
      PAINT_RECT.y0 = box ? box.y0 : 0;
      PAINT_RECT.w  = box ? box.w  : canvas.width;
      PAINT_RECT.h  = box ? box.h  : canvas.height;

      var tasks = settings.texts && settings.texts.length ? settings.texts : [settings];
      var lastX = 0, i;
      for (i = 0; i < tasks.length; i++){
        var t = resolveTextTask(tasks[i], settings, row, rank, scale, lastX, theme);
        lastX = drawText(g, t);
      }

      var topChain = Promise.resolve();
      if (settings.top_image){
        topChain = (function(){
          var topName = String(settings.top_image).indexOf("{") >= 0
            ? evaluateContent(settings.top_image, row, rank) : settings.top_image;
          return loadImg(topName).then(function(img){
            var tw2 = Math.round((img.naturalWidth || img.width) * scale);
            var th2 = Math.round((img.naturalHeight || img.height) * scale);
            var ti = tintedScaled(img, topName, tw2, th2);
            if (settings.center_top_image){
              g.drawImage(ti.src, (canvas.width - tw2) / 2, (canvas.height - th2) / 2, tw2, th2);
            } else {
              g.drawImage(ti.src, 0, 0, tw2, th2);
            }
          }).catch(function(){ /* 叠图缺失则跳过 */ });
        })();
      }

      return topChain.then(function(){
        /* 歌曲信息：P主 行若以英文字母开头，按墨迹左边缘与歌名行对齐（日文/中文开头不动） */
        if (settings.texts && settings.texts.length){
          var hasArtist = false;
          for (var ii = 0; ii < settings.texts.length; ii++){
            if (/\{P主\}/.test(String(settings.texts[ii].text_content || ""))){ hasArtist = true; break; }
          }
          if (hasArtist) canvas = alignArtistRow(canvas, $("f-author").value.trim());
        }
        if (!useBase && settings.auto_crop){
          canvas = autoCrop(canvas, settings.crop_padding || 0, scale);
        }
        return canvas;
      });
    });
  }
