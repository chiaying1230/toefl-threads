// 唐詩英文單字測驗 — standalone page, no login, no tracking. Reads window.TANG_EPISODES (data.js).
(function () {
  "use strict";
  var EPS = (window.TANG_EPISODES || []).slice().sort(function (a, b) { return a.ep - b.ep; });
  var app = document.getElementById("app");
  var audio = new Audio();

  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function playFile(src) { try { audio.pause(); audio.src = src; audio.currentTime = 0; audio.play(); } catch (e) {} }
  function speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.9; speechSynthesis.speak(u);
    } catch (e) {}
  }
  function epUrl(n) { return "?ep=" + n; }
  function top() { window.scrollTo(0, 0); }

  function list() {
    document.title = "唐詩英文單字測驗 · toEfu";
    var items = EPS.slice().reverse().map(function (e) {
      return '<li><a href="' + epUrl(e.ep) + '"><span><b>Ep.' + pad(e.ep) + "｜" + esc(e.title) + "</b> · " + esc(e.author) +
        '<br><span class="en muted">' + esc(e.titleEn) + '</span></span><span aria-hidden="true">›</span></a></li>';
    }).join("");
    app.innerHTML = '<div class="card"><h1>唐詩英文單字測驗</h1><p class="sub">一首唐詩、五個英文單字。選一首來挑戰：</p>' +
      '<ul class="eps">' + items + "</ul></div>";
    top();
  }

  function intro(e) {
    document.title = "Ep." + pad(e.ep) + " " + e.title + " · 唐詩英文單字測驗";
    var lines = e.lines.map(function (l, i) {
      return '<li><div class="txt"><div class="zh">' + esc(l.zh) + '</div><div class="en">' + esc(l.en) + "</div></div>" +
        '<button class="play" data-line="' + i + '" aria-label="播放第 ' + (i + 1) + ' 句英文">▶</button></li>';
    }).join("");
    app.innerHTML =
      '<div class="card"><div class="label">Ep.' + pad(e.ep) + "</div><h1>" + esc(e.title) + " · " + esc(e.author) + "</h1>" +
      '<p class="sub en">' + esc(e.titleEn) + " · " + esc(e.authorEn) + '</p><ul class="poem">' + lines + "</ul></div>" +
      '<div class="card explainer"><div class="label">In short</div><div class="word"><p class="en" style="margin:0;flex:1;font-size:18px">' +
      esc(e.explainer.en) + '</p><button class="play" id="playEx" aria-label="播放英文解說">▶</button></div>' +
      '<p class="muted" style="margin:8px 0 0">' + esc(e.explainer.zh) + "</p></div>" +
      '<button class="btn" id="start">開始挑戰（' + e.questions.length + " 題）</button>";
    app.querySelectorAll(".play[data-line]").forEach(function (b) {
      b.onclick = function () { playFile(e.lines[+b.dataset.line].audio); };
    });
    document.getElementById("playEx").onclick = function () { playFile(e.explainer.audio); };
    document.getElementById("start").onclick = function () { quiz(e); };
    top();
  }

  function quiz(e) {
    var qs = e.questions.map(function (q) { return Object.assign({}, q, { options: shuffle(q.options) }); });
    var i = 0, results = [];

    function wordCard(key) {
      var w = e.words[key];
      return '<div class="word"><b>' + esc(key) + '</b><span class="muted">' + esc(w.pos) + "</span><span>" + esc(w.zh) + "</span>" +
        '<button class="play" style="margin-left:auto" data-say="' + esc(key) + '" aria-label="唸出 ' + esc(key) + '">🔊</button></div>' +
        '<p class="en" style="margin:8px 0 0">' + esc(w.ex) + '</p><p class="muted" style="margin:2px 0 0">' + esc(w.exZh) + "</p>";
    }

    function show() {
      var q = qs[i];
      var enOpts = q.type !== "en2zh";
      var head = "";
      if (q.type === "en2zh") head = '<div class="hint">這個字是什麼意思？</div><div class="prompt en">' + esc(q.prompt) + "</div>";
      if (q.type === "zh2en") head = '<div class="hint">英文怎麼說？</div><div class="prompt">' + esc(q.prompt) + "</div>";
      if (q.type === "cloze") head = '<div class="hint">填入詩句裡的字（' + esc(q.hint) + '）</div><div class="prompt en">' + esc(q.prompt) + "</div>";
      if (q.type === "listen") head = '<div class="hint">' + esc(q.prompt) + '</div><button class="btn ghost" id="listen">▶ 播放這一句</button>';
      app.innerHTML =
        '<div class="qmeta"><span>Ep.' + pad(e.ep) + "｜" + esc(e.title) + "</span><span>" + (i + 1) + " / " + qs.length + "</span></div>" +
        '<div class="progress"><i style="width:' + (i / qs.length * 100) + '%"></i></div>' +
        '<div class="card">' + head + '<div class="opts">' + q.options.map(function (o, k) {
          return '<button class="opt' + (enOpts ? " en" : "") + '" data-k="' + k + '">' + esc(o) + "</button>";
        }).join("") + '</div><div id="fb"></div></div>';
      if (q.type === "listen") {
        document.getElementById("listen").onclick = function () { playFile(q.audio); };
      }
      app.querySelectorAll(".opt").forEach(function (b) { b.onclick = function () { answer(b); }; });
      top();
    }

    function answer(b) {
      var q = qs[i], pick = q.options[+b.dataset.k], ok = pick === q.answer;
      results.push({ word: q.word, ok: ok });
      app.querySelectorAll(".opt").forEach(function (o) {
        o.disabled = true;
        if (q.options[+o.dataset.k] === q.answer) o.classList.add("right");
      });
      if (!ok) b.classList.add("wrong");
      var fb = document.getElementById("fb");
      fb.innerHTML = '<div class="feedback"><div class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "答對了！" : "正確答案：" + esc(q.answer)) + "</div>" +
        wordCard(q.word) + "</div>" +
        '<button class="btn" id="next">' + (i + 1 < qs.length ? "下一題" : "看結果") + "</button>";
      fb.querySelector("[data-say]").onclick = function () { speak(q.word); };
      document.getElementById("next").onclick = function () { i++; if (i < qs.length) show(); else done(); };
      fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function done() {
      var n = results.filter(function (r) { return r.ok; }).length;
      var msg = n === qs.length ? "全對！你比李白還清醒 🌙" : n >= qs.length - 1 ? "很接近了，再一次就全對！" : "多看幾次影片，再來挑戰！";
      var nextEp = EPS.filter(function (x) { return x.ep > e.ep; })[0];
      var review = results.map(function (r) {
        var w = e.words[r.word];
        return "<li><span>" + (r.ok ? "✅" : "❌") + '</span><span><b class="en">' + esc(r.word) + "</b> " + esc(w.pos) + " " + esc(w.zh) + "</span></li>";
      }).join("");
      app.innerHTML =
        '<div class="card center"><div class="label">Ep.' + pad(e.ep) + "｜" + esc(e.title) + '</div><div class="score">' + n + " / " + qs.length + "</div>" +
        "<p>" + msg + "</p></div>" +
        '<div class="card"><div class="label">這一首的單字</div><ul class="review">' + review + "</ul></div>" +
        '<button class="btn" id="again">再挑戰一次</button>' +
        (nextEp ? '<a class="btn ghost" href="' + epUrl(nextEp.ep) + '">下一首：Ep.' + pad(nextEp.ep) + "｜" + esc(nextEp.title) + "</a>"
                : '<a class="btn ghost" href="./">看全部唐詩測驗</a>') +
        '<a class="btn ghost" href="../">到 toEfu 學更多英文單字</a>' +
        ("share" in navigator ? '<button class="btn ghost" id="share">分享給朋友挑戰</button>' : "");
      document.getElementById("again").onclick = function () { quiz(e); };
      var sh = document.getElementById("share");
      if (sh) sh.onclick = function () {
        navigator.share({ title: "唐詩英文單字測驗", text: "我在《" + e.title + "》英文單字測驗拿到 " + n + "/" + qs.length + "，換你！", url: location.origin + location.pathname + epUrl(e.ep) }).catch(function () {});
      };
      top();
    }

    show();
  }

  var m = /[?&]ep=(\d+)/.exec(location.search);
  var e = m && EPS.filter(function (x) { return x.ep === +m[1]; })[0];
  if (e) intro(e); else list();
})();
