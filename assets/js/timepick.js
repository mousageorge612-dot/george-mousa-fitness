/* Easy time picker (no typing): every <input type="time"> becomes two rows of tap chips.
   1) pick the part of the day (الصبح / الظهر / العصر / المسا / بالليل / بعد نص الليل)
   2) pick the hour in that part (every 30 min).
   The value is stored in a hidden <select> as a readable Arabic label ("7:30 المسا"),
   so it reaches the WhatsApp message as-is and the existing form code keeps working. */
(function(){
  var PERIODS = [
    { name: "الصبح", from: 5, to: 12 },
    { name: "الظهر", from: 12, to: 15 },
    { name: "العصر", from: 15, to: 18 },
    { name: "المسا", from: 18, to: 22 },
    { name: "بالليل", from: 22, to: 24 },
    { name: "بعد نص الليل", from: 0, to: 5 }
  ];
  function periodOf(h){ for(var i = 0; i < PERIODS.length; i++){ if(h >= PERIODS[i].from && h < PERIODS[i].to) return PERIODS[i]; } }
  function hm(h, m){ var h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ":" + (m < 10 ? "0" + m : m); }
  var TIMES = [];
  for(var i = 0; i < 48; i++){
    var mins = (5 * 60 + i * 30) % (24 * 60), h = Math.floor(mins / 60), m = mins % 60, p = periodOf(h);
    TIMES.push({ short: hm(h, m), period: p.name, label: hm(h, m) + " " + p.name });
  }

  var css = document.createElement("style");
  css.textContent =
    ".tp{display:grid;gap:8px}" +
    ".tp-row{display:flex;flex-wrap:wrap;gap:6px}" +
    ".tp button{font:inherit;font-size:13px;font-weight:700;background:#0d0d0d;color:#ddd;border:1px solid #333;border-radius:999px;padding:7px 12px;cursor:pointer;line-height:1.2}" +
    ".tp .tp-t button{min-width:58px;direction:ltr}" +
    ".tp button.on{background:#ffb800;border-color:#ffb800;color:#0a0a0a}" +
    ".tp .tp-t:empty{display:none}" +
    ".tp-val{font-size:13px;font-weight:800;color:#ffb800;min-height:1em}" +
    ".tp-val:empty{display:none}" +
    "select.time-pick{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important}";
  document.head.appendChild(css);

  function enhance(sel){
    if(sel._tp) return;
    if(sel.options.length < 2){
      TIMES.forEach(function(t){ var o = document.createElement("option"); o.value = t.label; o.textContent = t.label; sel.appendChild(o); });
    }
    sel.classList.add("time-pick");
    sel.tabIndex = -1;
    var box = document.createElement("div"); box.className = "tp";
    var rowP = document.createElement("div"); rowP.className = "tp-row tp-p";
    var rowT = document.createElement("div"); rowT.className = "tp-row tp-t";
    var val = document.createElement("div"); val.className = "tp-val";
    box.appendChild(rowP); box.appendChild(rowT); box.appendChild(val);
    sel.parentNode.insertBefore(box, sel.nextSibling);
    var current = null;

    PERIODS.forEach(function(p){
      var b = document.createElement("button"); b.type = "button"; b.textContent = p.name;
      b.onclick = function(){ showPeriod(p.name); };
      rowP.appendChild(b);
    });
    function showPeriod(name){
      current = name;
      [].forEach.call(rowP.children, function(b){ b.classList.toggle("on", b.textContent === name); });
      rowT.innerHTML = "";
      TIMES.filter(function(t){ return t.period === name; }).forEach(function(t){
        var b = document.createElement("button"); b.type = "button"; b.textContent = t.short;
        if(sel.value === t.label) b.classList.add("on");
        b.onclick = function(){
          sel.value = t.label;
          sel.dispatchEvent(new Event("input", { bubbles: true }));
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          refresh();
        };
        rowT.appendChild(b);
      });
    }
    function refresh(){
      var t = TIMES.filter(function(x){ return x.label === sel.value; })[0];
      val.textContent = t ? "✓ " + t.label : "";
      if(t) showPeriod(t.period);
      else if(current) showPeriod(current);
    }
    sel._tp = refresh;
    refresh();
  }

  function makeSelect(inp){
    var s = document.createElement("select");
    for(var k = 0; k < inp.attributes.length; k++){
      var a = inp.attributes[k];
      if(a.name !== "type" && a.name !== "placeholder") s.setAttribute(a.name, a.value);
    }
    var o = document.createElement("option"); o.value = ""; o.textContent = "اختر الوقت";
    s.appendChild(o);
    inp.parentNode.replaceChild(s, inp);
    return s;
  }
  function refreshAll(){ document.querySelectorAll("select.time-pick").forEach(function(s){ if(s._tp) s._tp(); }); }

  window.GMTimeEnhance = enhance;
  document.querySelectorAll('input[type="time"]').forEach(function(inp){ enhance(makeSelect(inp)); });
  /* saved drafts are restored by other scripts after this one: re-sync the chips */
  document.addEventListener("DOMContentLoaded", function(){ setTimeout(refreshAll, 0); });
  window.addEventListener("load", refreshAll);
})();
