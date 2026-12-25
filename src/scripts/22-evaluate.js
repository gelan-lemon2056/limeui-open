/* ── 模板求值（移植自 src/evaluate.ts） ── */
  var SLICE_TAIL_RE = /\[(-?\d*:-?\d*(?::-?\d*)?|-?\d+)\]$/;

  function applySlice(value, expr){
    var parts = expr.split(":");
    function num(p){ return p === "" || p === undefined ? undefined : parseInt(p, 10); }
    return value.slice(num(parts[0]), num(parts[1]));
  }

  function pythonFormatValue(value, spec){
    var s = String(value);
    if (!spec) return s;
    var m = /^(.?)([<>^])(\d+)$/.exec(spec);
    if (m){
      var fill = m[1], align = m[2], w = parseInt(m[3], 10);
      var f = fill === "" ? " " : fill;
      if (align === ">") return s.length >= w ? s : s.padStart(w, f);
      if (align === "<") return s.length >= w ? s : s.padEnd(w, f);
      var padBoth = w - s.length;
      if (padBoth <= 0) return s;
      var left = Math.floor(padBoth / 2);
      return f.repeat(left) + s + f.repeat(padBoth - left);
    }
    var wOnly = /^(\d+)$/.exec(spec);
    if (wOnly) return s.padEnd(parseInt(wOnly[1], 10), " ");
    var decInt = /^0?(\d+)d$/.exec(spec);
    if (decInt) return s.padStart(parseInt(decInt[1], 10), "0");
    throw new Error("unsupported format spec: " + spec);
  }

  function pythonFormatString(fmt, ctxRow){
    var out = "", i = 0, ch, end, inner, colonIdx, name, spec;
    while (i < fmt.length){
      ch = fmt.charAt(i);
      if (ch === "{"){
        if (fmt.charAt(i+1) === "{"){ out += "{"; i += 2; continue; }
        end = fmt.indexOf("}", i);
        if (end === -1) throw new Error("unmatched '{'");
        inner = fmt.slice(i+1, end);
        colonIdx = inner.indexOf(":");
        name = colonIdx === -1 ? inner : inner.slice(0, colonIdx);
        spec = colonIdx === -1 ? "" : inner.slice(colonIdx + 1);
        if (!(name in ctxRow)) throw new Error("column not found: " + name);
        out += pythonFormatValue(ctxRow[name], spec);
        i = end + 1;
        continue;
      }
      if (ch === "}"){
        if (fmt.charAt(i+1) === "}"){ out += "}"; i += 2; continue; }
        throw new Error("unmatched '}'");
      }
      out += ch;
      i++;
    }
    return out;
  }

  function evalResultToString(r){
    if (typeof r === "number" && Number.isInteger(r)) return String(r);
    return String(r);
  }

  function evaluateContent(expr, row, rankIndex){
    if (expr === "RANK_INDEX") return String(rankIndex);

    var trimmed = String(expr).trim();
    var sm = SLICE_TAIL_RE.exec(trimmed);
    if (sm){
      var colPart = trimmed.slice(0, sm.index).replace(/\s+$/, "");
      for (var len = colPart.length; len >= 1; len--){
        var candidate = colPart.slice(-len);
        if (candidate in row){
          var prefix = colPart.slice(0, -len);
          return prefix + applySlice(String(row[candidate]), sm[1]);
        }
      }
    }

    try{
      return pythonFormatString(expr, row);
    }catch(e){
      try{
        var keys = Object.keys(row);
        var args = keys.map(function(k){ return row[k]; });
        var fn = new Function(keys.join(","), "return (" + expr + ")");
        return evalResultToString(fn.apply(null, args));
      }catch(e2){
        var direct = row[expr];
        return direct === undefined ? expr : String(direct);
      }
    }
  }
