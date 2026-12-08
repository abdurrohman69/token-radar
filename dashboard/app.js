// Token Radar — the dashboard. Static page, no network: it reads window.RADAR
// (written by main.ts from the same board) and renders the board, the detail view
// for every protocol, the filters and the already-trading table.
//
// Views by hash, for screenshots and sharing:
//   #detail=<slug>   open a protocol's detail view
//   #only=watchlist  show the watchlist alone
//   #cat=<category>  filter to one category
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) { document.body.textContent = 'No radar data loaded.'; return; }

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function money(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n == null) return '<span class="flat">—</span>';
    var cls = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
    var sign = n > 0 ? '+' : '';
    return '<span class="' + cls + '">' + sign + n.toFixed(1) + '%</span>';
  }
  function age(n) {
    if (n == null) return '—';
    if (n < 30) return n + 'd';
    if (n < 365) return (n / 30).toFixed(1) + 'mo';
    return (n / 365).toFixed(1) + 'y';
  }
  function bySlug(slug) {
    for (var i = 0; i < R.rows.length; i++) if (R.rows[i].slug === slug) return R.rows[i];
    return null;
  }
  function chainList(chains) {
    if (!chains || !chains.length) return '—';
    return chains.slice(0, 2).join(', ') + (chains.length > 2 ? ' +' + (chains.length - 2) : '');
  }

  // ---- header stats ----
  var top = R.rows[0];
  var topV = top ? top.implied_value_usd : 1;
  $('stats').innerHTML =
    '<div class="stat"><b>' + R.watchlist_size + '</b><span>watchlist</span></div>' +
    '<div class="stat"><b>' + R.board_size + '</b><span>ranked rows</span></div>' +
    '<div class="stat"><b>' + money(R.total_implied_usd) + '</b><span>total implied</span></div>' +
    '<div class="stat wide"><b>' + money(top ? top.implied_value_usd : 0) + '</b><span>top pick · ' + esc(top ? top.name : '—') + '</span></div>';

  // ---- filter controls ----
  var cats = {}, chains = {};
  R.rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  function fillSelect(el, values, allLabel) {
    el.innerHTML = '<option value="">' + esc(allLabel) + '</option>' +
      values.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
  }
  fillSelect($('cat'), Object.keys(cats).sort(), 'All categories');
  fillSelect($('chain'), Object.keys(chains).sort(), 'All chains');

  // ---- top-ten chart: re-rendered with the board, so it follows the active filter ----
  function renderChart(list) {
    var byValue = list.slice().sort(function (a, b) { return a.rank - b.rank; }).slice(0, 10);
    var maxV = byValue.length ? byValue[0].implied_value_usd : 1;
    var label = '';
    if ($('watch').checked) label = 'watchlist';
    else if ($('cat').value) label = $('cat').value;
    else if ($('chain').value) label = $('chain').value;
    else if ($('q').value.trim()) label = 'search “' + $('q').value.trim() + '”';
    var head = 'Top ten by implied value' + (label ? ' · ' + label : ' · snapshot ' + R.as_of);
    $('chart').innerHTML = '<h3>' + esc(head) + '</h3>' +
      (byValue.map(function (r) {
        var w = Math.max(2, Math.round(r.implied_value_usd / maxV * 100));
        return '<div class="crow"><span class="nm"><b>#' + r.rank + '</b>' + esc(r.name) + '</span>' +
          '<span class="cbar"><i style="width:' + w + '%"></i></span>' +
          '<span class="vl">' + money(r.implied_value_usd) + '</span></div>';
      }).join('') || '<p class="note">No protocols match these filters.</p>');
  }

  // ---- board ----
  var selected = null;
  var watchSlugs = {};
  R.rows.forEach(function (r) { if (r.watch) watchSlugs[r.slug] = true; });
  function isWatch(slug) { return !!watchSlugs[slug]; }
  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value, chain = $('chain').value, watch = $('watch').checked;
    var list = R.rows.filter(function (r) {
      if (watch && !isWatch(r.slug)) return false;
      if (cat && r.category !== cat) return false;
      if (chain && r.chains.indexOf(chain) < 0) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var sort = $('sort').value;
    list.sort(function (a, b) {
      if (sort === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (sort === 'growth') return (b.change_7d || 0) - (a.change_7d || 0);
      if (sort === 'age') return (b.age_days || 0) - (a.age_days || 0);
      return a.rank - b.rank;
    });
    return list;
  }
  function renderBoard() {
    var list = filtered();
    renderChart(list);
    $('count').textContent = list.length + ' of ' + R.board_size + ' protocols';
    $('boardTitle').textContent = $('watch').checked ? 'The board — watchlist' : 'The board';
    $('rows').innerHTML = list.map(function (r) {
      var w = Math.max(2, Math.round(r.implied_value_usd / topV * 100));
      var tag = isWatch(r.slug) ? '<span class="tag">WATCHLIST</span>' : '';
      return '<tr data-slug="' + esc(r.slug) + '"' + (selected === r.slug ? ' class="sel"' : '') + '>' +
        '<td class="num rk">' + r.rank + '</td>' +
        '<td class="nm">' + esc(r.name) + tag + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(chainList(r.chains)) + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td>' +
        '<td><div class="share" title="' + Math.round(r.implied_value_usd / topV * 100) + '% of #1"><i style="width:' + w + '%"></i></div></td></tr>';
    }).join('') || '<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:22px">No protocol matches these filters.</td></tr>';
    $('boardNote').textContent = 'Implied value is this radar’s own claim from the snapshot’s figures — TVL, 7-day growth, age with no token, chain reach and sector. Wrapped, staked and bridged products of tokens that already trade are never ranked. The Share of #1 bar is each row’s implied value against the #1 protocol. Click a row for its farm plan.';
  }

  // ---- detail view ----
  function showDetail(slug) {
    var r = bySlug(slug);
    var el = $('detail');
    if (!r) {
      el.className = 'detail empty';
      var tp = R.rows[0];
      el.innerHTML = '<p><b>Top pick: ' + esc(tp ? tp.name : '—') + ' — ' + money(tp ? tp.implied_value_usd : 0) + ' implied.</b></p>' +
        '<p>Pick a row on the board to see its farm plan and how its implied value is built. Filter by category, chain or watchlist to narrow the board first.</p>';
      selected = null;
      return;
    }
    selected = slug;
    var base = r.tvl_usd * R.model.base_multiple;
    var shareLabel = r.rank === 1 ? '#1' : Math.round(r.implied_value_usd / topV * 100) + '% of #1';
    el.className = 'detail';
    el.innerHTML =
      '<button class="close" type="button" aria-label="Close detail">✕</button>' +
      '<h2>#' + r.rank + ' · ' + esc(r.name) + '</h2>' +
      '<p class="meta">' + esc(r.category || 'Uncategorised') + ' · ' + esc(chainList(r.chains)) +
      ' · tracked since ' + esc(r.listed_at || 'unknown') + ' · records no token</p>' +
      '<div class="kv">' +
      '<div><b>' + money(r.implied_value_usd) + '</b><span>implied value · ' + shareLabel + '</span></div>' +
      '<div><b>' + money(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div><b>' + pct(r.change_7d) + '</b><span>TVL change · 7d</span></div>' +
      '<div><b>' + age(r.age_days) + '</b><span>age with no token</span></div>' +
      '</div>' +
      '<h3>How the value is built</h3>' +
      '<div class="model-line">' + money(base) + ' base (TVL × ' + R.model.base_multiple + ')' +
      '<br>× <b>' + r.growth_multiplier.toFixed(2) + '</b> growth' +
      '<br>× <b>' + r.maturity_multiplier.toFixed(2) + '</b> maturity' +
      '<br>× <b>' + r.breadth_multiplier.toFixed(2) + '</b> chain reach' +
      '<br>× <b>' + r.category_multiplier.toFixed(2) + '</b> sector' +
      '<br>= <b>' + money(r.implied_value_usd) + '</b> implied launch value</div>' +
      '<h3>How to farm it</h3>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<div class="warn">No token is promised, and the implied value is an order-of-magnitude claim, not a price. Farm only with money you can lose, and never pay anyone to claim for you.</div>';
  }

  // ---- already trading ----
  $('liveRows').innerHTML = R.live.map(function (p) {
    var ratio = p.mcap_usd && p.tvl_usd ? (p.mcap_usd / p.tvl_usd).toFixed(2) + '×' : '—';
    return '<tr><td class="nm">' + esc(p.name) + '</td><td>' + esc(p.category || '—') + '</td>' +
      '<td>' + esc(p.chains.slice(0, 2).join(', ') || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td><td class="num"><b>' + money(p.mcap_usd) + '</b></td>' +
      '<td class="num">' + pct(p.change_7d) + '</td><td class="num">' + ratio + '</td></tr>';
  }).join('');

  // ---- methodology ----
  var m = R.model;
  $('formula').innerHTML = 'Model <code>' + esc(R.model_version) + '</code>: implied value = TVL × <code>' + m.base_multiple +
    '</code> × growth (7-day change clamped to ' + m.growth_floor + '%…+' + m.growth_cap + '%, weight ' + m.growth_weight +
    ') × maturity (0.65 + age up to ' + m.maturity_days + ' days × 0.35) × chain reach (+' + Math.round(m.breadth_per_chain * 100) +
    '% a chain, up to ' + m.breadth_max_chains + ' extra) × sector multiple. The watchlist floor is <code>' + money(R.floor_usd) +
    '</code> of TVL, and it is a floor, never a ceiling: the board ranks all ' + R.board_size +
    ' protocols that record no token and are not a wrapped, staked or bridged product of a token that already trades (' +
    R.watchlist_size + ' watchlist + ' + R.early_size + ' beyond it, at any size), by the same formula. ' +
    'The model was checked against the live-token protocols in the same snapshot, whose market caps are shown above; ' +
    'implied values are order-of-magnitude claims. No protocol name is ever special-cased.';
  $('source').textContent = R.source;

  // ---- wiring ----
  ['q', 'cat', 'chain', 'watch', 'sort'].forEach(function (id) {
    $(id).addEventListener('input', renderBoard);
    $(id).addEventListener('change', renderBoard);
  });
  $('rows').addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-slug]');
    if (!tr) return;
    showDetail(tr.getAttribute('data-slug'));
    renderBoard();
    document.querySelector('.detail').scrollIntoView({ block: 'nearest' });
  });
  $('detail').addEventListener('click', function (ev) {
    if (ev.target.closest('.close')) { showDetail(null); renderBoard(); }
  });

  // ---- hash views ----
  function applyHash() {
    var h = new URLSearchParams(location.hash.slice(1));
    if (h.get('only') === 'watchlist') $('watch').checked = true;
    if (h.get('cat')) $('cat').value = h.get('cat');
    if (h.get('chain')) $('chain').value = h.get('chain');
    if (h.get('q')) $('q').value = h.get('q');
    renderBoard();
    if (h.get('detail')) {
      showDetail(h.get('detail')); renderBoard();
      document.querySelector('.detail').scrollIntoView();
    }
  }

  // Watchlist flags ride on each row as `watch` (main.ts marks them from the snapshot).

  showDetail(null);
  applyHash();
  window.__shotReady = true;
})();
