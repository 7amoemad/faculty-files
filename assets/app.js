/* =========================================================
   ملفات المواد — منطق الموقع
   مفيش مكتبات خارجية. أي تعديل في الشكل بيبقى في style.css
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var ROOT = String(CFG.filesRoot || "files").replace(/^\/+|\/+$/g, "");
  var CACHE_KEY = "faculty-files-v1";
  var CACHE_TTL = 2 * 60 * 1000; /* دقيقتين */

  var CAT_ORDER = ["lectures", "sections", "exams", "other"];
  var CATS = [
    { key: "lectures", ar: "محاضرات", alias: ["lectures", "lecture", "lec", "محاضرات", "محاضرة"] },
    { key: "sections", ar: "سكاشن",   alias: ["sections", "section", "sec", "سكاشن", "سكشن"] },
    { key: "exams",    ar: "امتحانات", alias: ["exams", "exam", "امتحانات", "امتحان"] },
    { key: "other",    ar: "ملفات تانية", alias: ["other", "misc", "extra", "أخرى", "اخرى", "ملفات"] }
  ];
  var EXT_KIND = {
    pdf: "pdf",
    doc: "doc", docx: "doc", xls: "doc", xlsx: "doc", txt: "doc",
    ppt: "ppt", pptx: "ppt",
    zip: "zip", rar: "zip", "7z": "zip",
    png: "img", jpg: "img", jpeg: "img", gif: "img", webp: "img",
    mp4: "vid", mov: "vid", mkv: "vid", avi: "vid"
  };

  var COURSE_DECL = Array.isArray(CFG.courses) ? CFG.courses : [];
  var COURSE_META = {};
  COURSE_DECL.forEach(function (d) { if (d && d.key) COURSE_META[d.key] = d; });

  var coll = new Intl.Collator("ar", { numeric: true, sensitivity: "base" });
  var dateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  var state = { model: null, q: "", error: null };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647")
      .replace(/\u0624/g, "\u0648").replace(/\u0626/g, "\u064A")
      .replace(/\s+/g, " ").trim();
  }
  function pretty(s) { return String(s || "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim(); }
  function hrefFor(p) { return p.split("/").map(encodeURIComponent).join("/"); }
  function fmtSize(b) {
    if (!b) return "";
    if (b < 1024) return b + " بايت";
    if (b < 1024 * 1024) return Math.round(b / 1024) + " KB";
    return (b / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
  }
  function fmtDate(d) {
    if (!d) return "";
    var t = new Date(d);
    if (isNaN(t.getTime())) return "";
    return dateFmt.format(t);
  }
  function pluralFiles(n) {
    return n === 0 ? "لسه فاضي" : n === 1 ? "ملف واحد" : n === 2 ? "ملفين" : (n >= 3 && n <= 10) ? n + " ملفات" : n + " ملف";
  }
  function pluralCats(n) {
    return n === 1 ? "قسم واحد" : n === 2 ? "قسمين" : (n >= 3 && n <= 10) ? n + " أقسام" : n + " قسم";
  }
  function pluralResults(n) {
    return n === 1 ? "نتيجة واحدة" : n === 2 ? "نتيجتين" : (n >= 3 && n <= 10) ? n + " نتايج" : n + " نتيجة";
  }
  function matchCat(raw) {
    var n = norm(raw);
    for (var i = 0; i < CATS.length; i++) if (CATS[i].alias.indexOf(n) >= 0) return CATS[i];
    return { key: "x:" + n, ar: pretty(raw) || "ملفات" };
  }
  function courseMeta(folder) {
    var m = COURSE_META[folder] || (CFG.courseNames || {})[folder];
    if (typeof m === "string") return { ar: m, en: "", code: "" };
    m = m || {};
    return { ar: m.ar || pretty(folder), en: m.en || "", code: m.code || "" };
  }
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }
  function setTitle(s) { document.title = s ? s + " — " + (CFG.facultyAr || "ملفات المواد") : "ملفات المواد — " + (CFG.facultyAr || "كلية الحاسبات"); }

  /* ---------- data ---------- */
  function buildModel(list) {
    var map = {}, courses = [];
    (list || []).forEach(function (item) {
      var p = String((item && item.path) || item || "").replace(/^\.?\//, "");
      if (p.indexOf(ROOT + "/") !== 0) return;
      var parts = p.slice(ROOT.length + 1).split("/").filter(Boolean);
      if (parts.length < 3) return;
      var name = parts[parts.length - 1];
      if (name.charAt(0) === ".") return;
      var folder = parts[0];
      var cat = matchCat(parts[1]);
      var c = map[folder];
      if (!c) {
        c = map[folder] = { key: folder, meta: courseMeta(folder), files: [], counts: {} };
        courses.push(c);
      }
      c.files.push({ name: name, path: p, size: item.size || 0, date: item.date || "", cat: cat.key, catAr: cat.ar });
      c.counts[cat.key] = (c.counts[cat.key] || 0) + 1;
    });

    courses.forEach(function (c) {
      c.files.sort(function (a, b) { return coll.compare(a.name, b.name); });
      var seen = {}, cats = [];
      c.files.forEach(function (f) {
        if (seen[f.cat]) return;
        seen[f.cat] = true;
        cats.push({ key: f.cat, ar: f.catAr, n: c.counts[f.cat] });
      });
      cats.sort(function (a, b) {
        var ia = CAT_ORDER.indexOf(a.key), ib = CAT_ORDER.indexOf(b.key);
        return (ia < 0 ? 90 : ia) - (ib < 0 ? 90 : ib);
      });
      c.cats = cats;
      c.total = c.files.length;
    });

    COURSE_DECL.forEach(function (d) {
      if (!d || !d.key) return;
      if (!map[d.key]) {
        var nc = map[d.key] = { key: d.key, meta: courseMeta(d.key), files: [], counts: {}, cats: [], total: 0 };
        courses.push(nc);
      }
    });

    var order = {};
    COURSE_DECL.forEach(function (d, i) { if (d && d.key) order[d.key] = i; });
    courses.sort(function (a, b) {
      var ia = order[a.key], ib = order[b.key];
      if (ia != null && ib != null) return ia - ib;
      if (ia != null) return -1;
      if (ib != null) return 1;
      return coll.compare(a.meta.ar, b.meta.ar);
    });
    return courses;
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.at || Date.now() - o.at > CACHE_TTL || !o.files) return null;
      return o.files;
    } catch (e) { return null; }
  }
  function writeCache(files) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), files: files })); } catch (e) {}
  }
  function manifestFiles() {
    return (window.SITE_DATA && window.SITE_DATA.files) || [];
  }
  function loadFiles() {
    if (!CFG.repo) return Promise.resolve(manifestFiles());
    var cached = readCache();
    if (cached) return Promise.resolve(cached);
    var url = "https://api.github.com/repos/" + CFG.repo + "/git/trees/" + (CFG.branch || "main") + "?recursive=1";
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error("github " + r.status); return r.json(); })
      .then(function (j) {
        var files = (j.tree || []).filter(function (t) { return t.type === "blob"; })
          .map(function (t) { return { path: t.path, size: t.size || 0 }; });
        if (!files.length) throw new Error("empty");
        writeCache(files);
        return files;
      })
      .catch(function () {
        var m = manifestFiles();
        if (m.length) { toast("مقدرناش نجيب آخر تحديث، بنعرض آخر نسخة"); return m; }
        throw new Error("no-data");
      });
  }

  /* ---------- views ---------- */
  function fileRow(f, opts) {
    opts = opts || {};
    var ext = (f.name.split(".").pop() || "").toLowerCase();
    var kind = EXT_KIND[ext] || "";
    var label = (ext || "file").toUpperCase().slice(0, 4);
    var href = hrefFor(f.path);
    var sub = [fmtSize(f.size), fmtDate(f.date)];
    if (opts.where) sub.unshift(opts.where);
    sub = sub.filter(Boolean).join(" · ");
    return '<li class="frow">' +
      '<span class="ficon ' + kind + '">' + esc(label) + '</span>' +
      '<div class="fmeta">' +
        '<span class="fname">' + (opts.html || esc(f.name)) + '</span>' +
        '<span class="fsub">' + esc(sub) + '</span>' +
      '</div>' +
      '<div class="facts">' +
        '<a class="btn" href="' + esc(href) + '" target="_blank" rel="noopener">' +
          '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>' +
          '<span class="btn-t">فتح</span></a>' +
        '<button class="btn ghost" type="button" data-copy="' + esc(href) + '">نسخ اللينك</button>' +
      '</div></li>';
  }

  function courseCard(c) {
    return '<a class="ccard" href="#/c/' + encodeURIComponent(c.key) + '">' +
      '<div class="ccard-top">' +
        (c.meta.code ? '<span class="code">' + esc(c.meta.code) + '</span>' : '<span></span>') +
        '<span class="ccount">' + pluralFiles(c.total) + '</span>' +
      '</div>' +
      '<h3 class="ccard-ar">' + esc(c.meta.ar) + '</h3>' +
      (c.meta.en ? '<p class="ccard-en" dir="ltr">' + esc(c.meta.en) + '</p>' : '') +
      '<div class="chips">' + c.cats.map(function (k) {
        return '<span class="chip">' + esc(k.ar) + ' <b>' + k.n + '</b></span>';
      }).join("") + '</div>' +
    '</a>';
  }

  function emptyBox(title, body) {
    return '<div class="empty"><h3>' + esc(title) + '</h3><p>' + esc(body) + '</p></div>';
  }

  function renderHome() {
    var courses = state.model;
    var total = courses.reduce(function (s, c) { return s + c.total; }, 0);
    var lectures = courses.reduce(function (s, c) { return s + (c.counts.lectures || 0); }, 0);
    if (!courses.length) {
      return '<section class="hero"><h1>ملفات المواد</h1>' +
        '<p>لسه مفيش ملفات. حط أول PDF في فولدر <code dir="ltr">files/اسم-المادة/lectures</code> وهيظهر هنا لوحده.</p></section>' +
        emptyBox("مفيش ملفات لسه", "افتح صفحة «إزاي أضيف ملف؟» وفولّو الخطوات.");
    }
    return '<section class="hero">' +
        '<h1>ملفات المواد</h1>' +
        '<p>كل المحاضرات والسكاشن والامتحانات في مكان واحد. دوّر باسم الملف أو المادة، أو افتح المادة اللي محتاجها.</p>' +
        '<div class="stats">' +
          '<span class="stat"><b>' + courses.length + '</b><span>مواد</span></span>' +
          '<span class="stat"><b>' + total + '</b><span>ملف</span></span>' +
          '<span class="stat"><b>' + lectures + '</b><span>محاضرة</span></span>' +
        '</div>' +
      '</section>' +
      '<div class="sec-head"><h2>المواد</h2><span class="hint">اضغط على المادة تشوف ملفاتها</span></div>' +
      '<div class="grid">' + courses.map(courseCard).join("") + '</div>';
  }

  function renderCourse(key) {
    var c = null;
    state.model.forEach(function (x) { if (x.key === key) c = x; });
    if (!c) {
      return '<nav class="crumb"><a href="#/">كل المواد</a></nav>' +
        emptyBox("المادة مش موجودة", "يمكن اللينك قديم. ارجع لكل المواد واختار المادة من هناك.");
    }
    var html = '<nav class="crumb"><a href="#/">كل المواد</a><span class="sep">/</span><span>' + esc(c.meta.ar) + '</span></nav>' +
      '<header class="chead">' +
        '<div><h1>' + esc(c.meta.ar) + '</h1>' +
        (c.meta.en ? '<p class="chead-en" dir="ltr">' + esc(c.meta.en) + '</p>' : '') + '</div>' +
        '<div class="meta">' + pluralFiles(c.total) + ' في ' + pluralCats(c.cats.length) + '</div>' +
      '</header>' +
      '<div class="catnav">' + c.cats.map(function (k, i) {
        return '<a href="#cat-' + i + '">' + esc(k.ar) + '<i>' + k.n + '</i></a>';
      }).join("") + '</div>';

    if (!c.total) {
      html += '<div class="empty"><h3>المادة دي لسه فيها ملفات</h3>' +
        '<p>أول ما تحط ملف في الفولدر بتاعها هيظهر هنا لوحده.</p>' +
        '<p style="margin-top:10px;font-family:var(--mono);direction:ltr;font-size:12.5px;color:var(--ink-2)">files/' +
        esc(c.key) + '/lectures &nbsp;·&nbsp; sections &nbsp;·&nbsp; exams</p></div>';
      return html;
    }

    c.cats.forEach(function (cat, i) {
      var files = c.files.filter(function (f) { return f.cat === cat.key; });
      html += '<section class="catblock" id="cat-' + i + '">' +
        '<h2><span class="bar"></span>' + esc(cat.ar) +
        '<span class="count-pill">' + pluralFiles(files.length) + '</span></h2>' +
        '<ul class="flist">' + files.map(function (f) { return fileRow(f); }).join("") + '</ul>' +
      '</section>';
    });
    return html;
  }

  function highlight(name, q) {
    var i = name.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(name);
    return esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length));
  }

  function renderSearch(q) {
    var nq = norm(q), hits = [];
    state.model.forEach(function (c) {
      c.files.forEach(function (f) {
        var hay = norm(f.name) + " " + norm(c.meta.ar) + " " + norm(c.meta.en) + " " + norm(f.catAr);
        if (hay.indexOf(nq) >= 0) hits.push({ f: f, c: c });
      });
    });
    var head = '<nav class="crumb"><a href="#/">كل المواد</a><span class="sep">/</span><span>بحث</span></nav>' +
      '<div class="chead"><div><h1>' + esc(q) + '</h1>' +
      '<p class="chead-en">' + (hits.length ? pluralResults(hits.length) : 'مفيش نتايج') + '</p></div>' +
      '<div class="meta"><a href="#/" style="color:var(--brand);font-weight:600">امسح البحث</a></div></div>';

    if (!hits.length) {
      return head + emptyBox("مفيش حاجة بالاسم ده", "جرّب كلمة أقصر، أو اسم المادة بدل اسم الملف.");
    }
    return head + '<ul class="hits">' + hits.map(function (h) {
      var where = h.c.meta.ar + " · " + h.f.catAr;
      return fileRow(h.f, { where: where, html: highlight(h.f.name, q.trim()) });
    }).join("") + '</ul>';
  }

  /* ---------- router ---------- */
  function route(scrollTop) {
    var app = $("#app");
    if (!state.model) return;
    var q = state.q.trim();
    if (q) {
      app.innerHTML = renderSearch(q);
      setTitle("بحث: " + q);
    } else {
      var m = (location.hash || "").match(/^#\/c\/(.+)$/);
      if (m) {
        var key = decodeURIComponent(m[1]);
        app.innerHTML = renderCourse(key);
        var c = null;
        state.model.forEach(function (x) { if (x.key === key) c = x; });
        setTitle(c ? c.meta.ar : "مادة");
      } else {
        app.innerHTML = renderHome();
        setTitle("");
      }
    }
    if (scrollTop !== false) window.scrollTo(0, 0);
  }

  /* ---------- events ---------- */
  function copyText(text) {
    var done = function () { toast("اتنسخ اللينك"); };
    var fail = function () {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("مقدرتش أنسخ، انسخه بإيدك"); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else fail();
  }

  function init() {
    $("#brandAr").textContent = CFG.facultyAr || "كلية الحاسبات";
    $("#brandEn").textContent = CFG.facultyEn || "Faculty of Computers";
    if (!CFG.repo) $("#notice").hidden = false;
    $("#footNote").textContent = (CFG.facultyAr || "كلية الحاسبات") + " — ملفات المواد";

    var gen = window.SITE_DATA && window.SITE_DATA.generated;
    $("#stamp").textContent = "آخر تحديث للقائمة: " + (fmtDate(gen) || fmtDate(new Date().toISOString()));

    $("#app").innerHTML = '<div class="hero"><div class="skel" style="width:220px;height:26px"></div>' +
      '<div class="skel" style="width:380px;max-width:80%;margin-top:14px"></div></div>' +
      '<div class="grid">' + new Array(4).join('<div class="ccard"><div class="skel" style="width:60%"></div>' +
      '<div class="skel" style="width:80%;margin-top:12px"></div></div>') + '</div>';

    loadFiles().then(function (list) {
      state.model = buildModel(list);
      route();
    }).catch(function () {
      $("#app").innerHTML = emptyBox("مش قادر أحمّل قائمة الملفات",
        "اتأكد إن اسم الريبو في data/config.js صح، وإن فيه فولدر files جواه ملفات.");
    });

    var q = $("#q");
    q.addEventListener("input", function () {
      state.q = q.value;
      route(false);
    });
    q.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { q.value = ""; state.q = ""; route(false); q.blur(); }
    });
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); q.focus(); q.select(); }
    });
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-copy]") : null;
      if (!btn) return;
      e.preventDefault();
      var abs = btn.getAttribute("data-copy");
      try { abs = new URL(abs, location.href).href; } catch (err) {}
      copyText(abs);
    });
    window.addEventListener("hashchange", function () {
      if ((location.hash || "").indexOf("#/") !== 0) return; /* #cat-1 scroll only */
      route();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
