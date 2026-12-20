/* ============================================================
   WE ARE ONE — DIGITAL NEWS : main script
   Video feed, search, filters, menu, forms
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- mobile nav ---------- */
  var burger = $('#burger'), navl = $('#navLinks');
  if (burger && navl) {
    burger.addEventListener('click', function () {
      navl.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(navl.classList.contains('open')));
    });
    document.addEventListener('click', function (e) {
      if (navl.classList.contains('open') && !navl.contains(e.target) && !burger.contains(e.target)) {
        navl.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- back to top ---------- */
  var btt = $('#backTop');
  if (btt) {
    window.addEventListener('scroll', function () {
      btt.classList.toggle('show', window.scrollY > 700);
    }, { passive: true });
    btt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- current date line ---------- */
  var nowEl = $('#nowDate');
  if (nowEl) {
    try {
      var d = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      nowEl.textContent = d;
    } catch (e) { /* keep static */ }
  }

  /* ---------- data + feed ---------- */
  var metas = {
    war: { label: 'War Report', cls: 'chip-war', icon: '✸' },
    news: { label: 'NewsBlast', cls: 'chip-news', icon: '◉' },
    short: { label: 'Short', cls: 'chip-short', icon: '⤢' },
    other: { label: 'Dispatch', cls: 'chip-other', icon: '▸' }
  };
  var byId = {};
  var videos = [];
  window.WAR_VIDEOS = videos;

  function th(v) { return v.thumb || ('https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg'); }

  function fill(dest, cb) {
    fetch('/data/feed.json')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        videos.length = 0;
        data.videos.forEach(function (v, i) { v.i = i; byId[v.id] = v; videos.push(v); });
        if (data.lastBuilt) window.WAR_BUILT = data.lastBuilt;
        cb(data);
      })
      .catch(function (e) {
        if (dest) dest.innerHTML = '<div class="empty">Feed unavailable — check connection (network error).</div>';
        console.error('feed', e);
      });
  }

  function cardHTML(v) {
    var m = metas[v.sec] || metas.other;
    var op = v.op ? ' <span class="ep">' + v.op + '</span>' : '';
    var extra = v.dateRaw ? '<span class="date">' + v.dateRaw + '</span>' : '';
    return '' +
      '<article class="video-card" data-sec="' + v.sec + '" data-views="' + (v.views || 0) + '">' +
      '  <a class="thumb" href="' + (v.url || ('https://www.youtube.com/watch?v=' + v.id)) + '" target="_blank" rel="noopener">' +
      '    <img src="' + th(v) + '" alt="' + esc(v.title) + '" loading="lazy">' +
      '    <span class="play"><i>▶</i></span>' +
      '    <span class="dur">' + (v.duration || '') + '</span>' +
      '  </a>' +
      '  <div class="vc-body">' +
      '    <span class="chip ' + m.cls + '">' + m.icon + ' ' + m.label + '</span>' + op +
      '    <h3 class="vc-title">' + esc(v.title) + '</h3>' +
      '    <div class="vc-meta"><span class="views">' + (v.views ? fmtNum(v.views) + ' views' : '') + '</span>' + extra + '</div>' +
      '  </div>' +
      '</article>';
  }

  function rowHTML(v) {
    var m = metas[v.sec] || metas.other;
    return '' +
      '<article class="row-video" data-sec="' + v.sec + '">' +
      '  <a class="thumb" href="' + (v.url || ('https://www.youtube.com/watch?v=' + v.id)) + '" target="_blank" rel="noopener">' +
      '    <img src="' + th(v) + '" alt="' + esc(v.title) + '" loading="lazy">' +
      '    <span class="dur">' + (v.duration || '') + '</span>' +
      '  </a>' +
      '  <div class="rv-body">' +
      '    <span class="date-tag">' + (v.dateRaw || '') + '</span>' +
      '    <span class="chip ' + m.cls + '">' + m.icon + ' ' + m.label + '</span>' +
      '    <h3 class="vc-title">' + esc(v.title) + '</h3>' +
      '    <div class="vc-meta"><span class="views">' + (v.views ? fmtNum(v.views) + ' views' : '') + '</span></div>' +
      '  </div>' +
      '</article>';
  }

  function fmtNum(n) {
    n = Number(n) || 0;
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- archive page: search + filters ---------- */
  var gridEl = $('#feedGrid'), countEl = $('#resultCount');
  if (gridEl) {
    var state = { q: '', sec: 'all', sort: 'new' };
    var qEl = $('#q'), chipsEl = $('#chips'), sortEl = $('#sort');

    function apply() {
      var q = state.q.trim().toLowerCase();
      var list = videos.filter(function (v) {
        if (state.sec !== 'all' && v.sec !== state.sec) return false;
        if (!q) return true;
        var hay = (v.title + ' ' + (v.op || '') + ' ' + (v.dateRaw || '')).toLowerCase();
        return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
      });
      if (state.sort === 'views') list = list.slice().sort(function (a, b) { return (b.views || 0) - (a.views || 0); });
      if (state.sort === 'az') list = list.slice().sort(function (a, b) { return a.title.localeCompare(b.title); });
      if (countEl) countEl.textContent = list.length + (list.length === 1 ? ' dispatch' : ' dispatches');
      if (!list.length) { gridEl.innerHTML = '<div class="empty">No dispatches match. Try another keyword.</div>'; return; }
      gridEl.innerHTML = list.map(rowHTML).join('');
    }

    if (qEl) qEl.addEventListener('input', function () { state.q = qEl.value; apply(); });
    if (sortEl) sortEl.addEventListener('change', function () { state.sort = sortEl.value; apply(); });
    if (chipsEl) chipsEl.addEventListener('click', function (e) {
      var b = e.target.closest('.chip-btn'); if (!b) return;
      $$('.chip-btn', chipsEl).forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      state.sec = b.getAttribute('data-sec');
      apply();
    });
    fill(gridEl, function () { apply(); });
  }

  /* ---------- home page feed ---------- */
  var homeGrid = $('#homeFeed');
  if (homeGrid) {
    fill(homeGrid, function (data) {
      var war = videos.filter(function (v) { return v.sec === 'war'; });
      var news = videos.filter(function (v) { return v.sec === 'news'; });
      var shorts = videos.filter(function (v) { return v.sec === 'short'; }).sort(function (a, b) { return Number(!!b.isShort) - Number(!!a.isShort); });
      homeGrid.innerHTML = war.slice(0, 6).map(cardHTML).join('');
      var n2 = $('#newsHome'); if (n2) n2.innerHTML = news.slice(0, 6).map(cardHTML).join('');
      var s2 = $('#shortsHome'); if (s2) s2.innerHTML = shorts.slice(0, 4).map(cardHTML).join('');
      var f = $('#featured'); if (f && data.videos[0]) f.innerHTML = '<a class="thumb" href="' + (data.videos[0].url || '#') + '" target="_blank" rel="noopener"><img src="' + th(data.videos[0]) + '" alt="' + esc(data.videos[0].title) + '"><span class="play"><i>▶</i></span><span class="dur">' + (data.videos[0].duration || '') + '</span></a>';
    });
  }

  /* ---------- war reports page ---------- */
  var warGrid = $('#warGrid');
  if (warGrid) {
    fill(warGrid, function () {
      warGrid.innerHTML = videos.filter(function (v) { return v.sec === 'war'; }).map(cardHTML).join('');
    });
  }

  /* ---------- newsblast page ---------- */
  var newsGrid = $('#newsGrid');
  if (newsGrid) {
    fill(newsGrid, function () {
      newsGrid.innerHTML = videos.filter(function (v) { return v.sec === 'news'; }).map(cardHTML).join('');
    });
  }

  /* ---------- shorts page ---------- */
  var shortGrid = $('#shortGrid');
  if (shortGrid) {
    fill(shortGrid, function () {
      shortGrid.innerHTML = videos.filter(function (v) { return v.sec === 'short'; }).sort(function (a, b) { return Number(!!b.isShort) - Number(!!a.isShort); }).map(cardHTML).join('');
    });
  }

  /* ---------- watch page: related dispatches only (player is server-rendered) ---------- */
  var relList = $('#relatedList');
  if (relList) {
    var relVid = decodeURIComponent((location.pathname.match(/\/watch\/([^/]+)/) || [])[1] || '');
    fill(null, function () {
      relList.innerHTML = videos.filter(function (x) { return x.id !== relVid; })
        .slice(0, 5).map(rowHTML).join('');
    });
  }

  /* ---------- forms: posted straight to the static-form endpoint ----------
     Works on GitHub Pages (no backend needed). Set WAR_FORMS.endpoint below. */
  var WAR_FORMS = {
    endpoint: 'https://formspree.io/f/mqppwknw',
    okMsg: 'You\'re on the list, Guardian. The next dispatch is on its way.',
    contactOk: 'Message received \u2014 the ops desk will reply by email.',
    badEmail: 'That email address doesn\'t look right \u2014 check it and try again.',
    noEndpoint: 'Submissions are not connected yet \u2014 please try again shortly.',
    fail: 'Something went wrong. Please try again.'
  };

  function isEmail(v) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test((v || '').trim());
  }

  function bindForm(sel, okMessage, requireMessage) {
    var f = $(sel); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#formStatus');
      function say(text, good) {
        if (!msg) return;
        msg.textContent = text;
        msg.className = 'form-msg ' + (good ? 'ok' : 'err');
      }
      var data = new FormData(f);
      var email = (data.get('email') || '').trim();
      if (!isEmail(email)) { say(WAR_FORMS.badEmail, false); return; }
      if (requireMessage && (data.get('message') || '').trim().length < 5) {
        say('Please add a message of at least a few words.', false); return;
      }
      if (!WAR_FORMS.endpoint) { say(WAR_FORMS.noEndpoint, false); return; }

      var btn = f.querySelector('button[type=submit]');
      var old = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
      say('', true);

      data.append('_subject', sel === '#contactForm' ? 'WE ARE ONE \u2014 contact message' : 'WE ARE ONE \u2014 new subscriber');
      fetch(WAR_FORMS.endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: data
      })
        .then(function (r) {
          if (r.ok) return r;
          return r.json().catch(function () { return {}; }).then(function (j) {
            var err = (j && j.errors && j.errors[0] && j.errors[0].message) || WAR_FORMS.fail;
            throw new Error(err);
          });
        })
        .then(function () { say(okMessage, true); f.reset(); })
        .catch(function (err) { say(err.message || WAR_FORMS.fail, false); })
        .then(function () { if (btn) { btn.disabled = false; btn.textContent = old; } });
    });
  }
  bindForm('#subForm', WAR_FORMS.okMsg, false);
  bindForm('#contactForm', WAR_FORMS.contactOk, true);
})();

/* ---------- social share (Facebook / X / Truth Social) ---------- */
(function () {
  'use strict';
  if (document.getElementById('shareBar')) return;

  var enc = encodeURIComponent;
  var url = location.href.split('#')[0];
  var title = (document.title || 'WE ARE ONE Digital News').replace(/\s*\|\s*WE ARE ONE Digital News\s*$/, '');

  var css = ''
    + '#shareBar{box-sizing:border-box;max-width:1200px;margin:1.6rem auto;padding:0 clamp(1rem,3vw,2rem);'
    + 'display:flex;flex-wrap:wrap;align-items:center;gap:.6rem;font-family:system-ui,sans-serif}'
    + '#shareBar .share-label{font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;'
    + 'color:#8FA9B4;margin-right:.3rem}'
    + '#shareBar a{display:inline-flex;align-items:center;gap:.5rem;padding:.55rem .95rem;border-radius:8px;'
    + 'font-size:.85rem;font-weight:700;text-decoration:none;border:1px solid transparent;'
    + 'transition:transform .12s ease,filter .12s ease;line-height:1}'
    + '#shareBar a:hover{transform:translateY(-1px);filter:brightness(1.12)}'
    + '#shareBar a svg{width:15px;height:15px;fill:currentColor;flex:none}'
    + '#shareBar .sh-fb{background:#1877F2;color:#fff}'
    + '#shareBar .sh-x{background:#0F1419;color:#fff;border-color:#3A4A55}'
    + '#shareBar .sh-ts{background:#2B0B3F;color:#fff;border-color:#6C3E8A}'
    + '@media(max-width:520px){#shareBar a{padding:.5rem .75rem;font-size:.8rem}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var icons = {
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.7-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1.1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18.1h1.7L7.3 3.8H5.5l12.3 16.3Z"/></svg>',
    ts: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.9 6.3h-2.6V15a1.4 1.4 0 0 1-2.8 0V8.3H7.9V6.1h2.6v1.2a3.3 3.3 0 0 1 5.4 2.5v.6h2.6v-2Z"/></svg>'
  };

  var bar = document.createElement('div');
  bar.id = 'shareBar';
  bar.innerHTML =
    '<span class="share-label">Share</span>'
    + '<a class="sh-fb" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" '
      + 'href="https://www.facebook.com/sharer/sharer.php?u=' + enc(url) + '">' + icons.fb + '<span>Facebook</span></a>'
    + '<a class="sh-x" target="_blank" rel="noopener noreferrer" aria-label="Share on X" '
      + 'href="https://twitter.com/intent/tweet?url=' + enc(url) + '&text=' + enc(title) + '">' + icons.x + '<span>X</span></a>'
    + '<a class="sh-ts" target="_blank" rel="noopener noreferrer" aria-label="Share on Truth Social" '
      + 'href="https://truthsocial.com/share?text=' + enc(title + ' ' + url) + '">' + icons.ts + '<span>Truth Social</span></a>';

  var meta = document.querySelector('.watch-meta');
  if (meta && meta.parentNode) {
    meta.parentNode.insertBefore(bar, meta.nextSibling);
  } else {
    var foot = document.querySelector('footer');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(bar, foot);
    else document.body.appendChild(bar);
  }
})();

/* ---------- hero: read feed.featured at runtime so it never goes stale ---------- */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var cta = $('#heroCta'), frame = $('#featFrame');
  if (!cta && !frame) return;

  var CHIP = {
    war:  { cls: 'chip chip-war',  icon: '\u2738', label: 'War Report' },
    news: { cls: 'chip chip-news', icon: '\u25C9', label: 'NewsBlast' },
    short:{ cls: 'chip chip-short',icon: '\u2924', label: 'Short' },
    other:{ cls: 'chip chip-other',icon: '\u25B8', label: 'Dispatch' }
  };

  function setText(sel, txt) { var el = $(sel); if (el && txt != null) el.textContent = txt; }

  fetch('/data/feed.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      var v = data.featured || (data.videos && data.videos[0]);
      if (!v || !v.id) return;
      var watch = '/watch/' + v.id;
      var thumb = 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg';
      var yt = v.url || ('https://www.youtube.com/watch?v=' + v.id);

      if (cta) cta.setAttribute('href', watch);

      if (frame) {
        frame.setAttribute('src', 'https://www.youtube-nocookie.com/embed/' + v.id +
          '?rel=0&modestbranding=1&color=white');
        frame.setAttribute('title', v.title || 'Latest War Report');
      }

      var a = $('#featThumb'); if (a) a.setAttribute('href', watch);

      var img = $('#featImg');
      if (img) {
        img.setAttribute('src', thumb);
        img.setAttribute('alt', v.title || '');
        img.onerror = function () {
          img.onerror = null;
          img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
        };
      }

      setText('#featDur', v.duration || '');
      setText('#featTitle', v.title || '');

      var chip = $('#featChip');
      if (chip) {
        var m = CHIP[v.sec] || CHIP.other;
        chip.className = m.cls;
        chip.textContent = m.icon + ' ' + m.label;
      }

      var meta = $('#featMeta');
      if (meta) {
        var bits = [];
        if (v.views != null) bits.push('<span class="views">' + v.views + ' views</span>');
        if (v.dateRaw) bits.push('<span>' + v.dateRaw + '</span>');
        meta.innerHTML = bits.join('');
      }

      var ytEl = $('#featYt'); if (ytEl) ytEl.setAttribute('href', yt);

      var og = document.querySelector('meta[property="og:image"]');
      if (og) og.setAttribute('content', 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg');

      if (data.counts) {
        setText('#statTotal', String(data.total || (data.videos || []).length));
        setText('#statWar', String(data.counts.war || 0));
        setText('#statNews', String(data.counts.news || 0));
      }
    })
    .catch(function () { /* keep the server-rendered fallback */ });
})();
