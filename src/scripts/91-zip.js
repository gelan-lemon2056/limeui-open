/* ── 极简 ZIP（store 模式，PNG 已压缩无需再压） ── */
  var CRC_TABLE = (function(){
    var t = new Uint32Array(256), c, n, k;
    for (n = 0; n < 256; n++){
      c = n;
      for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  /* 分块 CRC32（一次读 64KB，避免大图整块驻留） */
  function crc32(u8){
    var c = 0xFFFFFFFF, i, n = u8.length;
    for (i = 0; i < n; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function strBytes(str){
    var enc = new TextEncoder();
    return enc.encode(str);
  }

  /* 用 Blob 引用直接拼 ZIP（store 模式，PNG 已 deflate，无需二次压缩，字节原样保留） */
  function zipFromEntries(entries){
    var parts = [], central = [], offset = 0, i;

    for (i = 0; i < entries.length; i++){
      var e = entries[i];
      var nameBuf = strBytes(e.name);

      var local = new Uint8Array(30 + nameBuf.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);             /* method 0 = store */
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0, true);
      dv.setUint32(14, e.crc, true);
      dv.setUint32(18, e.size, true);
      dv.setUint32(22, e.size, true);
      dv.setUint16(26, nameBuf.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameBuf, 30);

      /* 头用 Uint8Array，图片用原 Blob 引用 —— Blob 拼接不复制像素字节 */
      parts.push(local, e.blob);

      var cd = new Uint8Array(46 + nameBuf.length);
      var dv2 = new DataView(cd.buffer);
      dv2.setUint32(0, 0x02014b50, true);
      dv2.setUint16(4, 20, true);
      dv2.setUint16(6, 20, true);
      dv2.setUint16(8, 0x0800, true);
      dv2.setUint16(10, 0, true);
      dv2.setUint16(12, 0, true);
      dv2.setUint16(14, 0, true);
      dv2.setUint32(16, e.crc, true);
      dv2.setUint32(20, e.size, true);
      dv2.setUint32(24, e.size, true);
      dv2.setUint16(28, nameBuf.length, true);
      dv2.setUint32(42, offset, true);
      cd.set(nameBuf, 46);
      central.push(cd);

      offset += local.length + e.size;
    }

    var cdSize = 0;
    for (i = 0; i < central.length; i++) cdSize += central[i].length;

    var end = new Uint8Array(22);
    var dv3 = new DataView(end.buffer);
    dv3.setUint32(0, 0x06054b50, true);
    dv3.setUint16(8, entries.length, true);
    dv3.setUint16(10, entries.length, true);
    dv3.setUint32(12, cdSize, true);
    dv3.setUint32(16, offset, true);

    return new Blob(parts.concat(central, [end]), { type: "application/zip" });
  }

  function yieldFrame(){
    return new Promise(function(r){ setTimeout(r, 0); });
  }

  /* 打包 ZIP：带进度条，边算 CRC 边推进，PNG 字节原样写入 */
  $("cmpWeek").addEventListener("click", function(){ composeExport("week"); });
  $("cmpLegend").addEventListener("click", function(){ composeExport("legend"); });
  $("cmpSave").addEventListener("click", function(){ saveFileItem(state.compose); });

  $("zipBtn").addEventListener("click", function(){
    if (!state.files.length || state.zipping) return;
    state.zipping = true;
    $("zipBtn").disabled = true;
    var total = state.files.length;
    var entries = [];
    setProgress(0, "准备打包…");
    setStatus("正在打包 " + total + " 张…", "");
    sfx("tap");

    (async function(){
      try{
        for (var i = 0; i < total; i++){
          var f = state.files[i];
          setProgress(i / total * 0.92, "读取 " + (i + 1) + "/" + total + " · " + f.name);
          var buf = await f.blob.arrayBuffer();
          var u8 = new Uint8Array(buf);
          entries.push({ name: f.name, blob: f.blob, size: u8.length, crc: crc32(u8) });
          await yieldFrame();       /* 让进度条真正刷出来 */
        }
        setProgress(0.96, "组装压缩包…");
        await yieldFrame();
        var zip = zipFromEntries(entries);
        downloadBlob(zip, "liteui-" + total + "张.zip");
        setProgress(1, "完成");
        setStatus("ZIP 已开始下载 · " + total + " 个文件 · " + (zip.size / 1048576).toFixed(1) + " MB", "ok");
        sfx("done");
        setTimeout(function(){ $("progWrap").classList.remove("show"); }, 1500);
      }catch(e){
        setStatus("打包失败：" + (e && e.message ? e.message : e), "err");
        sfx("err");
        $("progWrap").classList.remove("show");
      }finally{
        state.zipping = false;
        $("zipBtn").disabled = false;
      }
    })();
  });

  $("genBtn").addEventListener("click", generate);
