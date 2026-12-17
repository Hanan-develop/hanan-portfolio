/* =========================================================
   ABDUL HANAN — PORTFOLIO v2 · Google Sheet data loader
   ---------------------------------------------------------
   Loads content from the Google Sheet admin (Apps Script)
   and updates the page. If the Sheet is unreachable or a
   section is empty, the content written in index.html stays.

   - Settings, Skills, Services, Awards, What's New and
     Testimonials: the Sheet REPLACES the HTML content.
   - Projects: the Sheet is MERGED with the HTML cards by
     title (Sheet values win, HTML-only projects stay).
   - Every card added here is revealed via AH.reveal(), so
     cards never stay invisible.
   ========================================================= */
(function () {
  'use strict';

  var API_URL = 'https://script.google.com/macros/s/AKfycbx2sQwvMTOCeNdiE255oLaoqXUHvdsKrcn423nUIqrwqRtcWTdUL6LPm9VJjVz4M6dE/exec';
  var CACHE_KEY = 'ah_portfolio_v2';
  var CACHE_MS = 2 * 60 * 1000;

  var AH = window.AH = window.AH || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:|mailto:|tel:|#)/i.test(u) ? u : '';
  }
  function safeColor(c) {
    c = String(c || '').trim();
    return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '';
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function dedupe(items, field) {
    var seen = {};
    return (items || []).filter(function (it) {
      var k = norm(it[field]);
      if (!k || seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }
  function visible(items) { return (items || []).filter(function (i) { return String(i.visible || 'yes').toLowerCase() !== 'no'; }); }
  function byOrder(a, b) { return (parseInt(a.orderNum, 10) || 99) - (parseInt(b.orderNum, 10) || 99); }
  function icon(name, fallback) {
    name = String(name || fallback || 'fa-code').trim();
    if (!/^fa-[a-z0-9-]+$/i.test(name)) name = fallback || 'fa-code';
    var brands = ['wordpress', 'shopify', 'html5', 'css3', 'js', 'bootstrap', 'php', 'github', 'git-alt', 'linkedin', 'youtube', 'whatsapp', 'facebook', 'instagram', 'twitter', 'figma', 'node', 'react', 'elementor', 'google'];
    for (var i = 0; i < brands.length; i++) if (name.indexOf(brands[i]) !== -1) return 'fa-brands ' + name;
    return 'fa-solid ' + name;
  }
  function initials(name) {
    var w = String(name || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
    return ((w[0] || '')[0] || '') + ((w[1] || '')[0] || (w[0] || '')[1] || '');
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function done(container) { if (container && AH.reveal) AH.reveal(container); }

  /* ---------- Settings ---------- */
  function applySettings(s) {
    AH.settings = s;
    $$('[data-set]').forEach(function (el) {
      var v = s[el.getAttribute('data-set')];
      if (v !== undefined && v !== null && String(v).trim() !== '') el.textContent = v;
    });
    if (s.hero_cta_link && safeUrl(s.hero_cta_link)) $$('[data-set-link="hero_cta_link"]').forEach(function (a) { a.setAttribute('href', safeUrl(s.hero_cta_link)); });

    $$('[data-key]').forEach(function (el) {
      var v = parseInt(s[el.getAttribute('data-key')], 10);
      if (!isNaN(v) && AH.setCount) AH.setCount(el, v);
    });

    ['github', 'linkedin', 'youtube', 'twitter', 'instagram', 'facebook'].forEach(function (p) {
      var url = safeUrl(s['social_' + p]);
      if (!url) return;
      $$('[data-social="' + p + '"]').forEach(function (a) { a.setAttribute('href', url); });
    });

    if (s.contact_whatsapp) {
      var wa = String(s.contact_whatsapp).replace(/\D/g, '');
      if (wa) {
        if (AH.config) AH.config.whatsapp = wa;
        $$('[data-wa]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').replace(/wa\.me\/\d+/, 'wa.me/' + wa)); });
      }
    }
    if (s.contact_email) $$('[data-mail]').forEach(function (a) { a.setAttribute('href', 'mailto:' + String(s.contact_email).trim()); });
    if (s.contact_phone) $$('[data-tel]').forEach(function (a) { a.setAttribute('href', 'tel:' + String(s.contact_phone).replace(/[^\d+]/g, '')); });

    if (s.contact_availability) {
      var off = String(s.contact_availability).toLowerCase() !== 'available';
      $$('.pill').forEach(function (p) { p.classList.toggle('busy', off); });
      $$('.status-text').forEach(function (t) { t.textContent = off ? 'Not accepting new projects' : 'Available for new projects'; });
    }
  }

  /* ---------- Section visibility ---------- */
  var SECTION_IDS = { hero: 'home', about: 'about', skills: 'skills', services: 'services', projects: 'portfolio', testimonials: 'testimonials', education: 'experience', achievements: 'achievements', whatsnew: 'whatsnew', faq: 'faq', contact: 'contact' };
  function applyVisibility(v) {
    Object.keys(v || {}).forEach(function (k) {
      var id = SECTION_IDS[k.replace('section_', '')];
      var el = id && document.getElementById(id);
      if (el) el.style.display = String(v[k]).toLowerCase() === 'off' ? 'none' : '';
    });
  }

  /* ---------- Skills ---------- */
  function renderSkills(items) {
    items = dedupe(items, 'name');
    var box = $('#skillBars');
    if (!items.length || !box) return;
    items.sort(function (a, b) { return (parseInt(b.percent, 10) || 0) - (parseInt(a.percent, 10) || 0); });
    box.innerHTML = items.map(function (s) {
      var p = Math.max(0, Math.min(100, parseInt(s.percent, 10) || 50));
      return '<div class="skill" data-percent="' + p + '"><div class="skill-top"><span><i class="' + icon(s.icon, 'fa-code') + '"></i> ' + esc(s.name) + '</span><span>' + p + '%</span></div><div class="bar"><span></span></div></div>';
    }).join('');
    if (AH.refreshBars) AH.refreshBars(box);
  }

  /* ---------- Services ---------- */
  function renderServices(items) {
    items = dedupe(visible(items), 'title').sort(byOrder);
    var box = $('#servicesGrid');
    if (!items.length || !box) return;
    box.innerHTML = items.map(function (s, i) {
      var feats = String(s.features || '').split(/\r?\n/).filter(function (f) { return f.trim(); });
      var tag = String(s.tag || '').toLowerCase();
      var badge = tag === 'featured' ? 'Most loved' : (tag ? tag.charAt(0).toUpperCase() + tag.slice(1) : '');
      var c = safeColor(s.color);
      return '<article class="spot service reveal" data-delay="' + (i * 80) + '"' + (c ? ' style="--sc:' + c + '"' : '') + '>' +
        '<span class="num">' + String(i + 1).padStart(2, '0') + '</span><i class="' + icon(s.icon, 'fa-briefcase') + ' s-icon"></i>' +
        '<h3>' + esc(s.title) + '</h3><p>' + esc(s.description) + '</p>' +
        (feats.length ? '<ul>' + feats.map(function (f) { return '<li>' + esc(f.trim()) + '</li>'; }).join('') + '</ul>' : '') +
        (badge ? '<span class="badge">' + esc(badge) + '</span>' : '') +
      '</article>';
    }).join('');
    done(box);
  }

  /* ---------- Awards ---------- */
  function renderAchievements(items) {
    items = dedupe(visible(items), 'title').sort(byOrder);
    var box = $('#awardsGrid');
    if (!items.length || !box) return;
    box.innerHTML = items.map(function (a, i) {
      var c = safeColor(a.color);
      return '<div class="spot award reveal" data-delay="' + ((i % 3) * 60) + '"' + (c ? ' style="--ac:' + c + '"' : '') + '>' +
        '<i class="' + icon(a.icon, 'fa-trophy') + '"></i><span class="year">' + esc(a.year || '') + '</span>' +
        '<h4>' + esc(a.title) + '</h4><p>' + esc(a.description || '') + '</p></div>';
    }).join('');
    done(box);
  }

  /* ---------- What's new ---------- */
  function relDate(d) {
    var diff = (Date.now() - d.getTime()) / 86400000;
    if (diff < 1) return 'Today';
    if (diff < 7) return 'This week';
    if (diff < 14) return 'Last week';
    if (diff < 30) return Math.floor(diff / 7) + ' weeks ago';
    if (diff < 60) return 'Last month';
    if (diff < 365) return Math.floor(diff / 30) + ' months ago';
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
  function renderWhatsNew(items) {
    items = dedupe(items, 'title');
    var box = $('#changelog');
    if (!items.length || !box) return;
    items.sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); });
    box.innerHTML = items.slice(0, 5).map(function (u) {
      var tag = String(u.tag || 'UPDATE').toUpperCase();
      var d = u.date ? new Date(u.date) : null;
      var link = safeUrl(u.link);
      var title = link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(u.title) + ' ↗</a>' : esc(u.title);
      return '<li><span class="tag tag-' + esc(tag.toLowerCase()) + '">' + esc(tag) + '</span><div><h4>' + title + '</h4><p>' + esc(u.description || '') + '</p></div><time>' + (d && !isNaN(d) ? relDate(d) : '') + '</time></li>';
    }).join('');
  }

  /* ---------- Projects (merge with HTML cards) ---------- */
  function platformOf(p) {
    var t = (String(p.tech || '') + ' ' + String(p.category || '')).toLowerCase();
    if (t.indexOf('shopify') !== -1) return 'shopify';
    if (t.indexOf('wordpress') !== -1 || t.indexOf('woocommerce') !== -1) return 'wordpress';
    return 'web';
  }
  var PLAT_LABEL = { shopify: 'Shopify', wordpress: 'WordPress', web: 'Web Design' };
  function renderProjects(items) {
    items = dedupe(items, 'title');
    var grid = $('#projectsGrid');
    if (!items.length || !grid) return;

    items.forEach(function (p) {
      var card = $$('.project', grid).filter(function (c) { return norm(c.getAttribute('data-title')) === norm(p.title); })[0];
      var isNew = !card;
      if (isNew) {
        var cat = platformOf(p);
        card = document.createElement('a');
        card.className = 'spot project reveal';
        card.setAttribute('data-title', p.title);
        card.setAttribute('data-cat', cat);
        card.target = '_blank';
        card.rel = 'noopener';
        card.innerHTML = '<div class="p-thumb"><span class="p-initial"></span><span class="p-domain"></span></div>' +
          '<div class="p-body"><div class="p-meta"><span class="p-cat"></span><span class="p-plat">' + PLAT_LABEL[cat] + '</span></div>' +
          '<h3><span class="p-title"></span> <i class="fa-solid fa-arrow-up-right-from-square"></i></h3><p class="p-desc"></p><div class="chips"></div></div>';
        $('.p-initial', card).textContent = initials(p.title).toUpperCase();
        $('.p-title', card).textContent = p.title;
        grid.appendChild(card);
      }

      var url = safeUrl(p.liveUrl);
      if (url) { card.setAttribute('href', url); $('.p-domain', card).textContent = host(url); }
      if (isNew && !url) $('.p-domain', card).style.display = 'none';
      var c = safeColor(p.color);
      if (c) card.style.setProperty('--c', c);
      if (p.category) $('.p-cat', card).textContent = p.category;
      if (p.description) $('.p-body p', card).textContent = p.description;
      if (p.tech) {
        $('.chips', card).innerHTML = String(p.tech).split(',').map(function (t) { return t.trim(); }).filter(Boolean)
          .map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      }
      var img = safeUrl(p.imageUrl);
      if (img && /^https?:/i.test(img)) {
        var thumb = $('.p-thumb', card), old = $('img', thumb);
        if (old) old.remove();
        var im = document.createElement('img');
        im.src = img; im.alt = p.title; im.loading = 'lazy';
        im.onerror = function () { im.remove(); };
        thumb.insertBefore(im, thumb.firstChild);
      }
    });

    if (AH.updateFilterCounts) AH.updateFilterCounts();
    var active = $('.filter.active');
    if (AH.applyFilter && active) AH.applyFilter(active.getAttribute('data-filter'));
    done(grid);
  }

  /* ---------- Testimonials ---------- */
  function renderTestimonials(items) {
    items = dedupe(items, 'message');
    var box = $('#reviewsGrid');
    if (!items.length || !box) return;
    items.sort(function (a, b) { return (b.featured === true || b.featured === 'yes') - (a.featured === true || a.featured === 'yes'); });
    box.innerHTML = items.map(function (t, i) {
      var r = Math.max(1, Math.min(5, parseInt(t.rating, 10) || 5));
      var feat = t.featured === true || String(t.featured).toLowerCase() === 'yes' || String(t.featured).toLowerCase() === 'true';
      var sub = [t.role, t.company].filter(Boolean).join(', ');
      var av = safeUrl(t.avatar);
      var avatar = av && /^https?:/i.test(av) ? '<img class="av" src="' + esc(av) + '" alt="" loading="lazy" />' : '<span class="av">' + esc(initials(t.name).toUpperCase()) + '</span>';
      return '<figure class="spot review reveal' + (feat ? ' featured' : '') + '" data-delay="' + ((i % 3) * 60) + '">' +
        '<div class="stars" aria-label="' + r + ' out of 5">' + '★★★★★'.slice(0, r) + '</div>' +
        '<blockquote>' + esc(String(t.message || '').replace(/\s+/g, ' ').trim()) + '</blockquote>' +
        '<figcaption>' + avatar + '<div><b>' + esc(t.name) + '</b><small>' + esc(sub) + '</small></div></figcaption></figure>';
    }).join('');
    done(box);
  }

  /* ---------- Main ---------- */
  function renderAll(data) {
    var jobs = [
      ['settings', function () { if (data.settings) applySettings(data.settings); }],
      ['visibility', function () { if (data.visibility) applyVisibility(data.visibility); }],
      ['skills', function () { renderSkills(data.skills); }],
      ['services', function () { renderServices(data.services); }],
      ['achievements', function () { renderAchievements(data.achievements); }],
      ['whatsnew', function () { renderWhatsNew(data.whatsnew || data.updates); }],
      ['projects', function () { renderProjects(data.projects); }],
      ['testimonials', function () { renderTestimonials(data.testimonials); }]
    ];
    jobs.forEach(function (j) { try { j[1](); } catch (e) { console.warn('[portfolio] ' + j[0] + ':', e); } });
  }

  function getCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY));
      return c && Date.now() - c.t < CACHE_MS ? c.d : null;
    } catch (e) { return null; }
  }
  function setCache(d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }

  function load() {
    var cached = getCache();
    if (cached) { renderAll(cached); return; }
    fetch(API_URL + '?action=getAllData')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok !== false) { setCache(data); renderAll(data); }
      })
      .catch(function (err) { console.warn('[portfolio] Sheet not reachable, showing built-in content:', err && err.message); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
