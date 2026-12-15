(function () {
  'use strict';
  var C = window.SITE_CONFIG;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var state = { all: [], products: [], category: 'All', search: '', inStock: false, current: null, size: '' };
  var FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#f2ece2"/><path d="M0 0L300 400M300 0L0 400" stroke="#e4ddd2"/></svg>');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return C.currencySymbol + Number(n).toLocaleString('en-IN'); }
  function waLink(text) { return 'https://wa.me/' + C.whatsappNumber + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function phoneDisplay() { var n = C.whatsappNumber; return '+' + n.slice(0, 2) + ' ' + n.slice(2, 7) + ' ' + n.slice(7); }

  // ---------- branding ----------
  function brand() {
    var t = C.themeColors, r = document.documentElement.style;
    r.setProperty('--bg', t.background); r.setProperty('--ink', t.ink); r.setProperty('--accent', t.accent);
    document.title = C.shopName + ' | ' + C.city;
    var meta = $('meta[name="description"]'); if (meta) meta.content = C.tagline + '. ' + C.city + '.';
    document.querySelectorAll('[data-bind]').forEach(function (el) { el.textContent = C[el.dataset.bind] || ''; });
    document.querySelectorAll('[data-wa]').forEach(function (el) {
      el.href = waLink('Hello ' + C.shopName + ', I would like to know more about your collection.');
    });
    $('#footPhone').textContent = phoneDisplay() + ' (WhatsApp)';
    $('#mapLink').href = C.mapUrl; $('#footMap').href = C.mapUrl;
    var d = $('#v-date'); if (d) d.min = new Date().toISOString().slice(0, 10);
    var why = $('#whyList');
    (C.highlights || []).forEach(function (h) {
      var el = document.createElement('div'); el.className = 'why-item';
      el.innerHTML = '<h3>' + esc(h.title) + '</h3><p>' + esc(h.text) + '</p>';
      why.appendChild(el);
    });
    if (!(C.highlights || []).length) $('#why').hidden = true;
    heroImage();
    fabVisibility();
  }

  // ---------- hero photo (one error fallback, no retry loop) ----------
  function heroImage() {
    var img = $('#heroImg');
    if (!img || !C.heroImage) return;
    img.addEventListener('load', function () { img.classList.add('ready'); }, { once: true });
    img.addEventListener('error', function () { img.removeAttribute('src'); img.hidden = true; }, { once: true });
    img.src = C.heroImage;
  }

  // ---------- hide the floating button over form buttons and the footer ----------
  function fabVisibility() {
    var fab = $('.fab');
    if (!fab || !('IntersectionObserver' in window)) return;
    var seen = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      fab.classList.toggle('away', seen.size > 0);
    });
    document.querySelectorAll('#visitForm button[type=submit], .footer').forEach(function (el) { io.observe(el); });
  }

  // ---------- cards ----------
  function makeCard(p) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'card' + (p.inStock ? '' : ' sold');
    b.setAttribute('aria-label', 'View details for ' + p.title);
    b.innerHTML =
      '<div class="card-img"><img loading="lazy" alt="' + esc(p.title) + '" src="' + esc(p.imageUrl) + '"></div>' +
      '<div class="card-body"><p class="code">' + esc(p.code) + '</p><h3>' + esc(p.title) + '</h3>' +
      '<span class="fabric-tag">' + esc(p.fabric) + '</span>' +
      '<div class="card-foot"><p class="price">' + money(p.price) + '</p>' +
      '<span class="pill-stock' + (p.inStock ? '' : ' out') + '">' + (p.inStock ? 'In Stock' : 'Sold Out') + '</span></div></div>';
    b.querySelector('img').addEventListener('error', function (e) { e.target.src = FALLBACK; }, { once: true });
    b.addEventListener('click', function () { openModal(p); });
    return b;
  }
  function fill(el, list) { el.innerHTML = ''; list.forEach(function (p) { el.appendChild(makeCard(p)); }); }

  // ---------- catalog ----------
  function renderPills() {
    var wrap = $('#pills');
    wrap.innerHTML = '';
    ['All'].concat(C.categories).forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pill'; b.textContent = cat;
      b.setAttribute('aria-pressed', String(cat === state.category));
      b.addEventListener('click', function () { state.category = cat; renderPills(); load(); });
      wrap.appendChild(b);
    });
  }
  function skeletons() { $('#grid').innerHTML = new Array(8).join('<div class="skeleton"></div>') + '<div class="skeleton"></div>'; }

  var reqId = 0;
  async function load() {
    var id = ++reqId, status = $('#status');
    status.textContent = 'Loading pieces...'; skeletons();
    var q = new URLSearchParams();
    if (state.category !== 'All') q.set('category', state.category);
    if (state.search) q.set('search', state.search);
    if (state.inStock) q.set('inStock', 'true');
    try {
      var res = await fetch('/api/products?' + q.toString());
      var data = await res.json();
      if (id !== reqId) return;
      if (!res.ok) throw new Error(data.error || 'Request failed');
      state.products = data.products;
      fill($('#grid'), state.products);
      status.textContent = data.count ? data.count + (data.count === 1 ? ' piece' : ' pieces') :
        'No pieces match these filters. Clear the search or choose another category.';
      if (!q.toString() && !state.all.length) { state.all = data.products; renderFeatured(); openFromUrl(); }
    } catch (err) {
      if (id !== reqId) return;
      $('#grid').innerHTML = '';
      status.textContent = 'The collection could not be loaded. Check your connection and refresh the page.';
    }
  }
  function renderFeatured() {
    var feat = state.all.filter(function (p) { return p.featured; });
    if (!feat.length) return;
    fill($('#featuredRow'), feat);
    $('#featured').hidden = false;
  }

  // ---------- modal ----------
  var dlg = $('#modal');
  function updateWa() {
    var p = state.current; if (!p) return;
    $('#m-wa').href = waLink('Hello ' + C.shopName + ', I would like to reserve this item:\n' +
      p.title + '\nCode: ' + p.code + '\nPrice: ' + money(p.price) +
      (state.size ? '\nSize: ' + state.size : '') + '\nIs it available?');
  }
  function renderRelated(p) {
    var list = state.all.filter(function (x) { return x._id !== p._id && x.category === p.category; })
      .sort(function (a, b) { return Number(b.inStock) - Number(a.inStock); });
    if (list.length < 3) {
      list = list.concat(state.all.filter(function (x) { return x._id !== p._id && x.category !== p.category && x.inStock; }));
    }
    list = list.slice(0, 4);
    $('#related').hidden = !list.length;
    fill($('#relatedRow'), list);
  }
  function openModal(p) {
    state.current = p; state.size = p.sizes && p.sizes.length === 1 ? p.sizes[0] : '';
    var img = $('#m-img'); img.src = p.imageUrl; img.alt = p.title;
    img.onerror = function () { img.onerror = null; img.src = FALLBACK; };
    $('#m-code').textContent = p.code; $('#m-title').textContent = p.title; $('#m-price').textContent = money(p.price);
    var st = $('#m-stock'); st.textContent = p.inStock ? 'In Stock' : 'Sold Out'; st.className = 'pill-stock' + (p.inStock ? '' : ' out');
    $('#m-fabric').textContent = p.fabric; $('#m-desc').textContent = p.description;
    var sizes = $('#m-sizes'); sizes.innerHTML = '';
    (p.sizes || []).forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'size'; b.textContent = s; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(s === state.size));
      b.addEventListener('click', function () {
        state.size = s;
        sizes.querySelectorAll('.size').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        updateWa();
      });
      sizes.appendChild(b);
    });
    $('.sizes-wrap').hidden = !(p.sizes && p.sizes.length);
    $('#m-hold').open = false;
    clearForm($('#holdForm'));
    updateWa(); renderRelated(p);
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    history.replaceState(null, '', '?item=' + encodeURIComponent(p.code));
  }
  function openFromUrl() {
    var code = new URLSearchParams(location.search).get('item');
    if (!code) return;
    var p = state.all.find(function (x) { return x.code === code.toUpperCase(); });
    if (p) openModal(p);
  }
  $('#mClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { history.replaceState(null, '', location.pathname + location.hash); });

  // ---------- forms ----------
  function clearForm(form) {
    form.reset();
    form.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
    form.querySelectorAll('.invalid').forEach(function (e) { e.classList.remove('invalid'); });
    var m = form.querySelector('.form-msg'); m.textContent = ''; m.className = 'form-msg wide';
  }
  function showErrors(form, fields) {
    Object.keys(fields || {}).forEach(function (k) {
      var e = form.querySelector('[data-err="' + k + '"]');
      if (e) { e.textContent = fields[k]; e.closest('.field').classList.add('invalid'); }
    });
  }
  function clientCheck(form) {
    var f = {}, name = form.name.value.trim(), digits = form.phone.value.replace(/\D/g, '');
    if (name.length < 2) f.name = 'Enter your name (at least 2 characters).';
    if (digits.length < 10 || digits.length > 13) f.phone = 'Enter a valid phone number with 10 to 13 digits.';
    return f;
  }
  async function submitForm(form, extra) {
    var msg = form.querySelector('.form-msg'), btn = form.querySelector('button[type=submit]');
    form.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
    form.querySelectorAll('.invalid').forEach(function (e) { e.classList.remove('invalid'); });
    msg.className = 'form-msg wide'; msg.textContent = '';
    var bad = clientCheck(form);
    if (Object.keys(bad).length) { showErrors(form, bad); msg.className = 'form-msg wide bad'; msg.textContent = 'Please correct the highlighted fields.'; return; }
    var body = Object.assign({ name: form.name.value, phone: form.phone.value, message: form.message ? form.message.value : '' }, extra);
    btn.disabled = true;
    try {
      var res = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) {
        showErrors(form, data.fields);
        msg.className = 'form-msg wide bad'; msg.textContent = data.error || 'Could not send. Please try again.';
        return;
      }
      form.reset();
      msg.className = 'form-msg wide ok';
      msg.textContent = 'Request received. Your reference is ' + data.reference.slice(-8).toUpperCase() + '. We will contact you shortly.';
    } catch (e) {
      msg.className = 'form-msg wide bad'; msg.textContent = 'Network error. Check your connection and try again.';
    } finally { btn.disabled = false; }
  }
  $('#visitForm').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    submitForm(f, { inquiryType: f.inquiryType.value, preferredDate: f.preferredDate.value });
  });
  $('#holdForm').addEventListener('submit', function (e) {
    e.preventDefault(); var p = state.current; if (!p) return;
    submitForm(e.target, { inquiryType: 'Item Hold', productId: p._id, selectedSize: state.size });
  });

  // ---------- init ----------
  var timer;
  $('#search').addEventListener('input', function (e) {
    clearTimeout(timer);
    timer = setTimeout(function () { state.search = e.target.value.trim(); load(); }, 250);
  });
  $('#stockOnly').addEventListener('change', function (e) { state.inStock = e.target.checked; load(); });
  brand(); renderPills(); load();
})();