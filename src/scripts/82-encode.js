/* canvas → PNG Blob（无损，保留 alpha 透明通道；不缩放、不重采样） */
  /* ── PNG 编码池：压缩丢给多个 Worker 并行跑。手机上一个 toBlob 要 200~300ms，
        15 张在主线程排队就要 4s 以上；并行后通常 1s 内收工。失败回退主线程 toBlob。 ── */
  var ENC_POOL = null;
  function encPool(){
    if (ENC_POOL !== null) return ENC_POOL;
    ENC_POOL = false;
    try{
      if (typeof OffscreenCanvas === "undefined" || typeof createImageBitmap !== "function" ||
          typeof Worker === "undefined" || typeof Blob === "undefined") return ENC_POOL;
      var src = "self.onmessage=function(e){var d=e.data;try{var oc=new OffscreenCanvas(d.w,d.h);"
        + "var g=oc.getContext('2d');g.drawImage(d.bmp,0,0);d.bmp.close&&d.bmp.close();"
        + "oc.convertToBlob({type:'image/png'}).then(function(b){self.postMessage({i:d.i,b:b});},"
        + "function(err){self.postMessage({i:d.i,e:String(err)});});}"
        + "catch(err){self.postMessage({i:d.i,e:String(err)});}};";
      var url = URL.createObjectURL(new Blob([src], { type:"text/javascript" }));
      var hr = navigator.hardwareConcurrency || 4;
      var n = Math.max(3, Math.min(6, hr - 1));
      var pend = {}, seq = 0, list = [];
      for (var k = 0; k < n; k++){
        var w = new Worker(url);
        w.onmessage = function(ev){
          var d = ev.data, cb = pend[d.i];
          if (!cb) return;
          delete pend[d.i];
          cb(d.e ? null : d.b, d.e || null);
        };
        list.push(w);
      }
      ENC_POOL = { workers:list, seq:0, pend:pend, next:0 };
    }catch(e){ ENC_POOL = false; }
    return ENC_POOL;
  }
  function encodeViaPool(canvas){
    var p = encPool();
    if (!p) return Promise.resolve(null);
    return createImageBitmap(canvas).then(function(bmp){
      return new Promise(function(res, rej){
        var i = ++p.seq;
        p.pend[i] = function(blob, err){ err ? rej(new Error(err)) : res(blob); };
        var w = p.workers[p.next++ % p.workers.length];
        try{ w.postMessage({ i:i, w:bmp.width, h:bmp.height, bmp:bmp }, [bmp]); }
        catch(e){ delete p.pend[i]; rej(e); }
      });
    }).catch(function(){ return null; });
  }

  /* 页面空闲时预热编码池，点「生成」时不再等 Worker 冷启动 */
  setTimeout(function(){ try{ encPool(); }catch(e){} }, 1200);
  if (typeof requestIdleCallback === "function"){
    requestIdleCallback(function(){ try{ encPool(); }catch(e){} }, { timeout:3000 });
  }

  function canvasToFile(canvas, name){
    return new Promise(function(resolve, reject){
      var done = function(blob){
        if (!blob){ reject(new Error("PNG 编码失败")); return; }
        resolve({
          name: name,
          blob: blob,                        /* 原始 PNG 字节，zip 直接复用，不再重编码 */
          url: URL.createObjectURL(blob),    /* 预览用，避免一次性挂 15 个大 base64 */
          w: canvas.width,
          h: canvas.height,
          bytes: blob.size
        });
      };
      encodeViaPool(canvas).then(function(b){
        if (b){ done(b); return; }
        if (canvas.toBlob) canvas.toBlob(done, "image/png");
        else fallback();
      }, function(){ canvas.toBlob ? canvas.toBlob(done, "image/png") : fallback(); });
      function fallback(){
        try{
          var b64 = canvas.toDataURL("image/png").split(",")[1];
          var bin = atob(b64), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          done(new Blob([arr], { type: "image/png" }));
        }catch(e){ reject(e); }
      }
    });
  }

  function downloadBlob(blob, name){
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }

  function saveFileItem(f){
    if (!f) return;
    /* 移动端优先系统分享（可直接存相册） */
    if (navigator.canShare && window.File){
      try{
        var file = new File([f.blob], f.name, { type: "image/png" });
        if (navigator.canShare({ files: [file] })){
          navigator.share({ files: [file] }).catch(function(){
            downloadBlob(new Blob([f.blob], { type: "application/octet-stream" }), f.name);
          });
          return;
        }
      }catch(e){ /* 降级下载 */ }
    }
    downloadBlob(new Blob([f.blob], { type: "application/octet-stream" }), f.name);
    setStatus("已保存 " + f.name, "ok");
  }

  function saveOne(i){
    saveFileItem(state.files[i]);
  }
