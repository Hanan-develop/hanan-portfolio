/* =========================================================
   ABDUL HANAN — PORTFOLIO v2 · UI interactions (vanilla JS)
   ========================================================= */
(function () {
  'use strict';

  var CONFIG = {
    whatsapp: '923254145534',
    email: 'abdulhanan4145534@gmail.com',
    formUrl: 'https://script.google.com/macros/s/AKfycbx2sQwvMTOCeNdiE255oLaoqXUHvdsKrcn423nUIqrwqRtcWTdUL6LPm9VJjVz4M6dE/exec'
  };
  var AH = window.AH = window.AH || {};
  AH.config = CONFIG;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Toast ---------- */
  var toastTimer;
  AH.toast = function (msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  };

  /* ---------- Reveal on scroll (also used for cards added later by portfolio.js) ---------- */
  var revealObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      setTimeout(function () { el.classList.add('in-view'); }, parseInt(el.getAttribute('data-delay'), 10) || 0);
      revealObs.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }) : null;

  AH.reveal = function (root) {
    var items = $$('.reveal:not(.in-view)', root || document);
    if (root && root.classList && root.classList.contains('reveal') && !root.classList.contains('in-view')) items.push(root);
    items.forEach(function (el) {
      if (revealObs) revealObs.observe(el); else el.classList.add('in-view');
    });
  };

  /* ---------- Count-up numbers ---------- */
  function animateCount(el) {
    var start = null, dur = 1400;
    el.setAttribute('data-done', '1');
    function step(ts) {
      if (!start) start = ts;
      var target = parseFloat(el.getAttribute('data-count')) || 0; /* re-read: Sheet may update it mid-animation */
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var countObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { animateCount(e.target); countObs.unobserve(e.target); }
    });
  }, { threshold: 0.5 }) : null;

  AH.setCount = function (el, value) {
    el.setAttribute('data-count', value);
    if (el.getAttribute('data-done')) el.textContent = value; /* already animated: just update */
  };

  /* ---------- Skill bars ---------- */
  var barObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      fillBars(e.target);
      barObs.unobserve(e.target);
    });
  }, { threshold: 0.2 }) : null;
  function fillBars(root) {
    $$('.skill', root).forEach(function (s) {
      var b = $('.bar span', s);
      if (b) b.style.width = (parseInt(s.getAttribute('data-percent'), 10) || 0) + '%';
    });
    root.setAttribute('data-filled', '1');
  }
  AH.refreshBars = function (root) {
    if (root.getAttribute('data-filled')) fillBars(root);
    else if (barObs) barObs.observe(root); else fillBars(root);
  };

  /* ---------- Project filters ---------- */
  AH.applyFilter = function (cat) {
    var grid = $('#projectsGrid'); if (grid) grid.classList.toggle('filtered', cat !== 'all');
    $$('.filter').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-filter') === cat); });
    $$('#projectsGrid .project').forEach(function (p) {
      var show = cat === 'all' || p.getAttribute('data-cat') === cat;
      p.classList.toggle('hidden', !show);
      if (show) p.classList.add('in-view');
    });
  };
  AH.updateFilterCounts = function () {
    var cards = $$('#projectsGrid .project');
    $$('[data-fcount]').forEach(function (el) {
      var cat = el.getAttribute('data-fcount');
      el.textContent = cat === 'all' ? cards.length : cards.filter(function (c) { return c.getAttribute('data-cat') === cat; }).length;
    });
  };

  /* ---------- Modals ---------- */
  var lastFocus = null;
  function openModal(id) {
    closeAll();
    lastFocus = document.activeElement;
    var m = document.getElementById(id);
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
    var f = $('input, button, a', m);
    if (f) setTimeout(function () { f.focus(); }, 50);
  }
  function closeAll() {
    $$('.modal.open').forEach(function (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); });
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }
  AH.openModal = openModal;

  /* ---------- Theme ---------- */
  function toggleTheme() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ah_theme', next); } catch (e) {}
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#100f0c' : '#f8f5ef');
  }

  /* ---------- Command palette ---------- */
  var CMDS = [
    { icon: 'fa-solid fa-house', title: 'Home', href: '#home' },
    { icon: 'fa-solid fa-user', title: 'About', href: '#about' },
    { icon: 'fa-solid fa-code', title: 'Skills', href: '#skills' },
    { icon: 'fa-solid fa-briefcase', title: 'Services', href: '#services' },
    { icon: 'fa-solid fa-images', title: 'Work / Projects', href: '#portfolio' },
    { icon: 'fa-solid fa-route', title: 'Experience & Education', href: '#experience' },
    { icon: 'fa-solid fa-trophy', title: 'Awards & Stats', href: '#achievements' },
    { icon: 'fa-solid fa-quote-left', title: 'Reviews', href: '#testimonials' },
    { icon: 'fa-solid fa-circle-question', title: 'FAQ', href: '#faq' },
    { icon: 'fa-solid fa-paper-plane', title: 'Contact', href: '#contact' },
    { icon: 'fa-solid fa-circle-half-stroke', title: 'Toggle theme', sub: 'T', run: toggleTheme },
    { icon: 'fa-regular fa-copy', title: 'Copy email', sub: CONFIG.email, run: copyEmail },
    { icon: 'fa-brands fa-whatsapp', title: 'WhatsApp me', sub: 'Quick chat', run: function () { window.open('https://wa.me/' + CONFIG.whatsapp, '_blank', 'noopener'); } },
    { icon: 'fa-solid fa-download', title: 'Download CV', run: function () { window.open('Abdul Hanan.pdf', '_blank'); } },
    { icon: 'fa-solid fa-keyboard', title: 'Keyboard shortcuts', sub: '?', run: function () { openModal('keysModal'); } }
  ];
  var cmdSel = 0, cmdFiltered = CMDS;
  function renderCmds(q) {
    q = (q || '').toLowerCase().trim();
    cmdFiltered = CMDS.filter(function (c) { return !q || (c.title + ' ' + (c.sub || '')).toLowerCase().indexOf(q) !== -1; });
    cmdSel = 0;
    var list = $('#cmdkList');
    list.innerHTML = cmdFiltered.length ? cmdFiltered.map(function (c, i) {
      return '<li data-i="' + i + '"' + (i === 0 ? ' class="sel"' : '') + '><i class="' + c.icon + '"></i>' + c.title + (c.sub ? '<small>' + c.sub + '</small>' : '') + '</li>';
    }).join('') : '<li class="empty">No results</li>';
  }
  function runCmd(i) {
    var c = cmdFiltered[i];
    if (!c) return;
    closeAll();
    if (c.run) c.run();
    else { var t = $(c.href); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
  }
  function openCmdk() { openModal('cmdkModal'); $('#cmdkInput').value = ''; renderCmds(''); }

  /* ---------- Copy email ---------- */
  function copyEmail() {
    var email = (AH.settings && AH.settings.contact_email) || CONFIG.email;
    if (navigator.clipboard) navigator.clipboard.writeText(email).then(function () { AH.toast('Email copied ✓'); }, function () { AH.toast(email); });
    else AH.toast(email);
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    AH.reveal();
    $$('[data-count]').forEach(function (el) { if (countObs) countObs.observe(el); else animateCount(el); });
    AH.refreshBars($('#skillBars'));

    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();

    /* Live Lahore clock */
    var clock = $('#liveClock');
    function tick() {
      try { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }) + ' PKT'; } catch (e) {}
    }
    if (clock) { tick(); setInterval(tick, 30000); }

    /* Nav: scrolled state, progress bar, active link */
    var nav = $('#nav'), bar = $('#progress');
    var links = $$('.nav-links a');
    var sections = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
    function onScroll() {
      var st = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      nav.classList.toggle('scrolled', st > 10);
      bar.style.width = (h > 0 ? (st / h) * 100 : 0) + '%';
      var current = null;
      sections.forEach(function (s) { if (s.getBoundingClientRect().top < 140) current = s.id; });
      links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + current); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Mobile menu */
    var menuBtn = $('#menuBtn'), navLinks = $('#navLinks');
    menuBtn.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
    });
    links.forEach(function (a) { a.addEventListener('click', function () { if (navLinks.classList.contains('open')) menuBtn.click(); }); });

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* Rotating word in hero title */
    var rot = $('.rotator');
    if (rot && !reduced) {
      var words = (rot.getAttribute('data-words') || '').split('|').filter(Boolean), wi = 0;
      if (words.length > 1) setInterval(function () {
        rot.classList.add('out');
        setTimeout(function () { wi = (wi + 1) % words.length; rot.textContent = words[wi]; rot.classList.remove('out'); }, 350);
      }, 2600);
    }

    /* Cursor spotlight on cards (works for cards added later too) */
    if (finePointer) {
      document.addEventListener('pointermove', function (e) {
        var card = e.target.closest && e.target.closest('.spot');
        if (!card) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });

      /* Magnetic primary buttons */
      if (!reduced) $$('.magnetic').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          btn.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px)';
        });
        btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
      });
    }

    /* Back-to-top ring */
    var toTop = $('#toTop'), ring = $('#topRing');
    function onTop() {
      var h = document.documentElement.scrollHeight - window.innerHeight, p = h > 0 ? window.scrollY / h : 0;
      toTop.classList.toggle('show', window.scrollY > 600);
      ring.style.strokeDashoffset = 132 - 132 * p;
    }
    window.addEventListener('scroll', onTop, { passive: true });
    onTop();

    /* Theme */
    $('#themeToggle').addEventListener('click', toggleTheme);

    /* Filters */
    $$('.filter').forEach(function (b) { b.addEventListener('click', function () { AH.applyFilter(b.getAttribute('data-filter')); }); });

    /* Copy email */
    $('#copyEmail').addEventListener('click', copyEmail);

    /* WhatsApp float: popup on mobile, direct chat on desktop */
    $('#waFloat').addEventListener('click', function () {
      if (window.matchMedia('(max-width: 900px)').matches) openModal('waModal');
      else window.open('https://wa.me/' + CONFIG.whatsapp, '_blank', 'noopener');
    });

    /* Modals: close buttons + backdrop */
    $$('[data-close]').forEach(function (el) { el.addEventListener('click', closeAll); });

    /* Command palette */
    $('#cmdkOpen').addEventListener('click', openCmdk);
    $('#cmdkInput').addEventListener('input', function () { renderCmds(this.value); });
    $('#cmdkInput').addEventListener('keydown', function (e) {
      var items = $$('#cmdkList li[data-i]');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        cmdSel = (cmdSel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (li, i) { li.classList.toggle('sel', i === cmdSel); });
        items[cmdSel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdSel); }
    });
    $('#cmdkList').addEventListener('click', function (e) {
      var li = e.target.closest('li[data-i]');
      if (li) runCmd(parseInt(li.getAttribute('data-i'), 10));
    });

    /* Keyboard shortcuts + Konami */
    var konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];
    var kPos = 0, lastG = 0;
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdk(); return; }
      if (e.key === 'Escape') { closeAll(); return; }

      kPos = e.key === konami[kPos] ? kPos + 1 : (e.key === konami[0] ? 1 : 0);
      if (kPos === konami.length) { kPos = 0; openModal('eggModal'); return; }

      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
      if ($('.modal.open')) return;
      var k = e.key.toLowerCase();
      if (e.key === '?') openModal('keysModal');
      else if (k === 't' && Date.now() - lastG > 800) toggleTheme();
      else if (k === 'c') $('#contact').scrollIntoView({ behavior: 'smooth' });
      else if (k === 'g') lastG = Date.now();
      if (Date.now() - lastG < 800 && k !== 'g') {
        if (k === 't') window.scrollTo({ top: 0, behavior: 'smooth' });
        if (k === 'b') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        lastG = 0;
      }
    });

    /* Contact form → Google Sheet */
    var form = $('#contactForm'), note = $('#formNote');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (form.elements[n].value || '').trim(); };
      note.className = 'form-note';
      if (!v('name') || !v('email') || !v('message')) { note.classList.add('err'); note.textContent = 'Please fill in your name, email and message.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) { note.classList.add('err'); note.textContent = 'Please enter a valid email address.'; return; }

      var btn = $('button[type="submit"]', form), orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = 'Sending… <i class="fa-solid fa-circle-notch fa-spin"></i>';

      var fd = new FormData();
      fd.append('name', v('name'));
      fd.append('email', v('email'));
      fd.append('phone', v('mobile'));
      fd.append('projectType', v('project'));
      fd.append('message', v('message'));

      fetch(CONFIG.formUrl, { method: 'POST', body: fd })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            note.classList.add('ok'); note.textContent = '✓ Message sent! I will reply soon.';
            form.reset();
          } else {
            note.classList.add('err'); note.textContent = (res && res.error) || 'Could not send. Please try again.';
          }
        })
        .catch(function () { note.classList.add('err'); note.textContent = 'Network error. Please try again or WhatsApp me.'; })
        .finally(function () { btn.disabled = false; btn.innerHTML = orig; });
    });
  });
})();
