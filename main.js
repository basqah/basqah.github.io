// Basqah site: language, nav state, scroll story, team flip cards, reveal on scroll.
(function () {
  var root = document.documentElement;
  var hasJS = root.classList.contains('js');

  document.getElementById('langBtn').addEventListener('click', function () {
    var lang = root.lang === 'ar' ? 'en' : 'ar';
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('basqah-lang', lang); } catch (e) {}
  });

  // ---------- contact form: one form for farmers / investors / partners → Google Sheet (Apps Script doPost) ----------
  // Paste the Apps Script web-app URL (ends in /exec) here after deploying it.
  var JOIN_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzV7IBaIhaRPWcHkDIfypkr63ukYa7UbgVr0spBE7O4PRDQFf0qVp8LGfLDRSKAvfW1Tw/exec';
  (function () {
    var form = document.getElementById('joinForm');
    var F = form ? form.elements : null;
    if (!form) return;
    var card = document.getElementById('join');
    var sets = form.querySelectorAll('.jf-set');

    // placeholders + select options follow the page language
    function applyLang() {
      var l = root.lang === 'en' ? 'en' : 'ar';
      form.querySelectorAll('[data-ph-ar]').forEach(function (el) { el.placeholder = el.getAttribute('data-ph-' + l); });
      form.querySelectorAll('option[data-ar]').forEach(function (o) { o.textContent = o.getAttribute('data-' + l); });
    }
    applyLang();
    new MutationObserver(applyLang).observe(root, { attributes: true, attributeFilter: ['lang'] });

    // show only the fields of the chosen audience; hidden fields are disabled so they're never checked or sent
    function setType(t) {
      form.setAttribute('data-type', t);
      var r = form.querySelector('input[name="type"][value="' + t + '"]'); if (r) r.checked = true;
      sets.forEach(function (s) {
        var on = (' ' + s.getAttribute('data-for') + ' ').indexOf(' ' + t + ' ') > -1;
        s.classList.toggle('on', on);
        s.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = !on; });
      });
      var org = document.getElementById('jfOrg'); org.required = (t === 'partner');
      form.querySelectorAll('.jf-f.bad').forEach(function (f) { f.classList.remove('bad'); });
      form.classList.remove('failed');
    }
    form.querySelectorAll('input[name="type"]').forEach(function (r) { r.addEventListener('change', function () { setType(r.value); }); });

    // audience-card buttons (and shared links like basqah.net/#join-farmer) open the form on the right type
    function fromHash() {
      var m = /^#join-(farmer|investor|partner)$/.exec(location.hash);
      if (m) { card.classList.remove('sent'); setType(m[1]); }
      return !!m;
    }
    document.querySelectorAll('[data-join]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        card.classList.remove('sent');
        setType(a.getAttribute('data-join'));
        history.replaceState(null, '', '#join-' + a.getAttribute('data-join'));
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    window.addEventListener('hashchange', function () { if (fromHash()) card.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if (!fromHash()) setType('farmer');
    else setTimeout(function () { card.scrollIntoView({ block: 'start' }); }, 60);

    // digits: accept Arabic-Indic numerals, strip +966 / leading 0
    function latin(s) { return String(s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }); }
    var phone = document.getElementById('jfPhone');
    phone.addEventListener('input', function () {
      var v = latin(phone.value).replace(/[^0-9]/g, '');
      if (v.indexOf('966') === 0) v = v.slice(3);
      if (v.charAt(0) === '0') v = v.slice(1);
      phone.value = v.slice(0, 9);
    });
    var palms = document.getElementById('jfPalms');
    palms.addEventListener('input', function () { palms.value = latin(palms.value).replace(/[^0-9]/g, '').slice(0, 7); });

    function valid(el) {
      var ok = el.checkValidity();
      if (el === palms) ok = /^[1-9][0-9]*$/.test(el.value);
      if (el.required && !el.value.trim()) ok = false;
      el.closest('.jf-f').classList.toggle('bad', !ok);
      return ok;
    }
    function live() { return Array.prototype.filter.call(form.querySelectorAll('.jf-f input, .jf-f select'), function (el) { return !el.disabled && (el.required || (el.type === 'url' && el.value)); }); }
    form.addEventListener('focusout', function (e) { var el = e.target; if (el.required && !el.disabled && el.value) valid(el); });
    form.addEventListener('input', function (e) { var f = e.target.closest && e.target.closest('.jf-f.bad'); if (f) valid(e.target); });
    form.addEventListener('change', function (e) { var f = e.target.closest && e.target.closest('.jf-f.bad'); if (f) valid(e.target); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = live().filter(function (el) { return !valid(el); });
      if (bad.length) { bad[0].focus(); return; }

      var t = form.getAttribute('data-type');
      var data = { type: t, lang: root.lang, name: F.name.value.trim(), phone: phone.value, website: F.website.value };
      if (t === 'farmer') {
        data.farmName = F.farmName.value.trim(); data.region = F.region.value; data.palmCount = palms.value;
        data.farmSize = F.farmSize.value.trim(); data.mapLink = F.mapLink.value.trim();
      } else {
        data.email = F.email.value.trim(); data.organization = F.organization.value.trim(); data.message = F.message.value.trim();
      }

      form.classList.add('busy'); form.classList.remove('failed');
      form.querySelector('.jf-submit').disabled = true;
      function done(ok) {
        form.classList.remove('busy'); form.querySelector('.jf-submit').disabled = false;
        if (!ok) { form.classList.add('failed'); return; }
        // analytics (Google Tag Manager): one event per successful sign-up, with its audience
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'basqah_signup', signup_type: t });
        var keep = t; form.reset(); setType(keep);
        card.classList.add('sent');
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      if (!JOIN_ENDPOINT) {
        // no endpoint yet: pretend locally, never on the live site
        var local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
        setTimeout(function () { done(local); }, 800);
        return;
      }
      // text/plain body = a "simple" request (no CORS preflight), which Apps Script accepts
      fetch(JOIN_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (res) { done(res && res.ok); })
        .catch(function () { done(false); });
    });

    card.querySelector('.jf-again').addEventListener('click', function () { card.classList.remove('sent'); F.name.focus(); });
  })();

  // nav: transparent over the hero, solid light bar after it
  var nav = document.getElementById('nav');
  var hero = document.querySelector('.hero');
  function onScroll() { nav.classList.toggle('solid', window.scrollY > hero.offsetHeight - 80); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // "From the sky to the palm"
  //   wide screens: the sticky stage follows whichever step is in the middle of the screen
  //   phones: the stage sits on top and the steps play by themselves while the section is on screen
  var stage = document.getElementById('stage');
  var steps = document.querySelectorAll('.step');
  var narrow = window.matchMedia('(max-width: 880px)');
  var current = 1, timer = null, pauseUntil = 0;
  function setStep(n) {
    current = +n;
    stage.dataset.step = current;
    steps.forEach(function (s) { s.classList.toggle('active', s.dataset.step === String(current)); });
  }
  function startAuto() {
    if (timer) return;
    timer = setInterval(function () { if (Date.now() > pauseUntil) setStep(current % 3 + 1); }, 3400);
  }
  function stopAuto() { clearInterval(timer); timer = null; }
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      if (narrow.matches) return;
      entries.forEach(function (e) { if (e.isIntersecting) setStep(e.target.dataset.step); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    steps.forEach(function (s) { so.observe(s); });
    new IntersectionObserver(function (entries) {
      var on = entries[0].isIntersecting && narrow.matches && hasJS;
      if (on) startAuto(); else stopAuto();
    }, { threshold: .35 }).observe(document.getElementById('system'));
  }
  steps.forEach(function (s) {
    s.addEventListener('click', function () { setStep(s.dataset.step); pauseUntil = Date.now() + 6000; });
  });

  // team: tap a founder to flip to their contacts, tap the back to flip again.
  // A 2-D flip (squash → swap faces → open) — smooth on every device and nothing bleeds through.
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // audience cards: a finger plays the hover animation, every time
  document.querySelectorAll('.member').forEach(function (m) {
    var front = m.querySelector('.front'), back = m.querySelector('.back'), busy = false;
    function toggle(open) {
      if (busy) return;
      var swap = function () {
        m.classList.toggle('open', open);
        front.setAttribute('aria-expanded', String(open));
        (open ? back : front).focus({ preventScroll: true });
      };
      if (reduceMotion) { swap(); return; }
      busy = true;
      m.classList.add('squash');
      setTimeout(function () { swap(); m.classList.remove('squash'); setTimeout(function () { busy = false; }, 280); }, 270);
    }
    var touchedAt = 0;
    front.addEventListener('touchstart', function () { m.classList.add('touched'); touchedAt = Date.now(); }, { passive: true });
    front.addEventListener('click', function () {
      var wait = 0;   // let the scan play before flipping
      touchedAt = 0;
      setTimeout(function () { toggle(true); }, wait);
    });
    back.addEventListener('touchstart', function () { m.classList.remove('touched'); }, { passive: true });
    back.addEventListener('click', function (e) { if (!e.target.closest('a')) toggle(false); });
    back.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('a')) { e.preventDefault(); toggle(false); }
    });
  });

  // audience cards. Laptop: the hovered card opens, the others narrow (state is kept while the mouse
  // crosses the gaps, so it never jitters). Phone/tablet: one card is open and the others peek; tap one to open it.
  var aud = document.querySelector('.audience');
  var auds = document.querySelectorAll('.aud');
  var narrow = window.matchMedia('(max-width: 900px)');
  var canHover = window.matchMedia('(hover: hover)');
  function openAud(c) {
    auds.forEach(function (x) { x.classList.toggle('open', x === c); });
    if (aud) aud.classList.toggle('has-open', !!c);
  }
  function resetAud() { openAud(narrow.matches ? auds[0] : null); }
  if (auds.length) {
    resetAud();
    narrow.addEventListener ? narrow.addEventListener('change', resetAud) : narrow.addListener(resetAud);
    auds.forEach(function (card) {
      card.addEventListener('mouseenter', function () { if (canHover.matches && !narrow.matches) openAud(card); });
      card.addEventListener('click', function (e) {
        if (!card.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); openAud(card); }
      }, true);
    });
    aud.addEventListener('mouseleave', function () { if (canHover.matches && !narrow.matches) openAud(null); });
  }

  document.querySelectorAll('.aud').forEach(function (card) {
    var t = null;
    card.addEventListener('touchstart', function () {
      card.classList.remove('hot'); void card.offsetWidth; card.classList.add('hot');
      clearTimeout(t); t = setTimeout(function () { card.classList.remove('hot'); }, 1600);
    }, { passive: true });
  });

  // reveal on scroll (staggered within each group); (team cards no longer scan)
  var touch = window.matchMedia('(hover: none)').matches;
  var items = document.querySelectorAll('.reveal');
  if (!hasJS || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
      var delay = Math.min(sibs.indexOf(el), 5) * 90;
      el.style.transitionDelay = delay + 'ms';
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
})();
