function setStatus(msg, kind){
    var el = $("status");
    el.textContent = msg;
    el.className = "status" + (kind ? " " + kind : "");
  }

  /* 表单 → 数据行 */
  function collectFields(){
    function num(id){ return parseInt($(id).value, 10) || 0; }
    var rank = parseInt($("f-rank").value, 10) || 1;
    return {
      "排名": rank,
      "排名变化": $("f-change").value,
      "视频名": $("f-video").value.trim(),
      "曲名": $("f-song").value.trim(),
      "P主": $("f-author").value.trim(),
      "歌姬": $("f-singer").value.trim(),
      "投稿日期": $("f-date").value || "",
      "上周排名": num("f-last"),
      "在榜周数": num("f-weeks"),
      "最高排名": num("f-best"),
      "播放分": num("f-play"),
      "点赞分": num("f-like"),
      "投币分": num("f-coin"),
      "收藏分": num("f-fav"),
      "得分": num("f-total"),
      "Rate": $("f-rate").value.trim()
    };
  }
