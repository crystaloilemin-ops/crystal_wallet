
(function(){
  'use strict';
  var DEF = {
    pin:'0700',
    main: {rub: 1000000},
    project: {rub: 550000},
    rates: {usd: 82.3316, eur: 88.0125},
    goal: null,
    ops: []
  };
  var S;
  try { S = JSON.parse(localStorage.getItem('myWallet')) || null; } catch(e){ S = null; }
  if (!S || !S.rates) S = JSON.parse(JSON.stringify(DEF));
  ['main','project'].forEach(function(w){ if (!S[w]) S[w] = {rub:0}; });
  if (!Array.isArray(S.ops)) S.ops = [];
  function save(){ localStorage.setItem('myWallet', JSON.stringify(S)); }

  var $ = function(id){ return document.getElementById(id); };
  var nf = new Intl.NumberFormat('ru-RU');
  function fmt(n){ return nf.format(Math.round(n*100)/100); }
  function conv(rub, cur){
    if (cur === 'rub') return [fmt(rub), '₽'];
    var r = cur === 'usd' ? S.rates.usd : S.rates.eur;
    if (!r || r <= 0) return ['—', cur === 'usd' ? '$' : '€'];
    var v = Math.round(rub / r * 100) / 100;
    return [fmt(v), cur === 'usd' ? '$' : '€'];
  }
  function toast(msg){
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('show'); }, 2200);
  }

  /* ---------- вход по PIN ---------- */
  var buf = '';
  function paintDots(){
    var dots = $('pinDots').children;
    for (var i = 0; i < 4; i++) dots[i].classList.toggle('on', i < buf.length);
  }
  $('keypad').addEventListener('click', function(e){
    var b = e.target.closest('button[data-digit]');
    if (b && buf.length < 4){
      buf += b.dataset.digit; paintDots();
      if (buf.length === 4){
        if (buf === S.pin){ setTimeout(unlock, 160); }
        else {
          $('pinError').textContent = 'Неверный PIN-код';
          $('pinDots').classList.add('shake');
          setTimeout(function(){ buf=''; paintDots(); $('pinDots').classList.remove('shake'); }, 380);
        }
      }
    }
  });
  $('pinBack').addEventListener('click', function(){
    buf = buf.slice(0, -1); $('pinError').textContent = ''; paintDots();
  });
  function unlock(){
    buf = ''; paintDots(); $('pinError').textContent = '';
    $('scr-lock').classList.remove('active');
    $('scr-main').classList.add('active');
  }
  $('lockBtn').addEventListener('click', function(){
    $('scr-main').classList.remove('active');
    $('scr-lock').classList.add('active');
  });

  /* ---------- вкладки ---------- */
  var TAB_TITLE = {balance:'Общий баланс', project:'Проект'};
  document.querySelectorAll('.nav-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.nav-btn').forEach(function(b){ b.classList.toggle('on', b === btn); });
      document.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('active'); });
      $('tab-' + btn.dataset.tab).classList.add('active');
      $('pageTitle').textContent = TAB_TITLE[btn.dataset.tab];
    });
  });

  /* ---------- чипы валют ---------- */
  var cur = {balance:'rub', project:'rub'};
  [['chipsMain','balance','balanceMain'], ['chipsProject','project','balanceProject']].forEach(function(cfg){
    $(cfg[0]).addEventListener('click', function(e){
      var c = e.target.closest('.chip'); if (!c) return;
      cur[cfg[1]] = c.dataset.cur;
      $(cfg[0]).querySelectorAll('.chip').forEach(function(x){ x.classList.toggle('on', x === c); });
      renderBalances();
    });
  });

  function renderBalances(){
    var m = conv(S.main.rub, cur.balance);
    var p = conv(S.project.rub, cur.project);
    $('balanceMain').textContent = m[0] + ' ' + m[1];
    $('balanceProject').textContent = p[0] + ' ' + p[1];
  }

  /* ---------- история ---------- */
  var IC_IN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7L7 17"/><path d="M8 7h9v9"/></svg>';
  var IC_OUT = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><path d="M16 17V8H7"/></svg>';
  var IC_X = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function renderHist(){
    ['histMain','histProject'].forEach(function(ulId){
      var ul = $(ulId); ul.textContent = '';
      var wallet = ulId === 'histMain' ? 'main' : 'project';
      var list = S.ops.filter(function(o){ return o.wallet === wallet; });
      if (!list.length){
        var li = document.createElement('li'); li.className = 'empty';
        li.textContent = 'Пока нет операций'; ul.appendChild(li); return;
      }
      list.forEach(function(o){
        var li = document.createElement('li');
        var ic = document.createElement('span');
        ic.className = 'op-ic ' + (o.type === 'income' ? 'in' : 'out');
        ic.innerHTML = o.type === 'income' ? IC_IN : IC_OUT;
        var body = document.createElement('div'); body.className = 'op-body';
        var c = document.createElement('div'); c.className = 'op-comment';
        c.textContent = o.comment || (o.type === 'income' ? 'Доход' : 'Расход');
        var d = document.createElement('div'); d.className = 'op-date';
        d.textContent = new Date(o.ts).toLocaleString('ru-RU', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
        body.appendChild(c); body.appendChild(d);
        var sum = document.createElement('span');
        sum.className = 'op-sum ' + (o.type === 'income' ? 'plus' : 'minus');
        sum.textContent = (o.type === 'income' ? '+' : '−') + fmt(o.amount) + ' ₽';
        var del = document.createElement('button');
        del.className = 'op-del'; del.innerHTML = IC_X; del.setAttribute('aria-label','Удалить операцию');
        del.addEventListener('click', function(){
          S[wallet].rub += o.type === 'income' ? -o.amount : o.amount;
          S.ops = S.ops.filter(function(x){ return x.id !== o.id; });
          save(); renderAll(); toast('Операция удалена');
        });
        li.appendChild(ic); li.appendChild(body); li.appendChild(sum); li.appendChild(del);
        ul.appendChild(li);
      });
    });
  }

  /* ---------- новая операция ---------- */
  var opType = 'expense', opWallet = 'main';
  $('segType').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    opType = b.dataset.type;
    $('segType').querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
  });
  $('segWallet').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    opWallet = b.dataset.wallet;
    $('segWallet').querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
  });
  $('fabAdd').addEventListener('click', function(){
    $('opAmount').value = ''; $('opComment').value = '';
    $('modalAdd').classList.add('open'); $('opAmount').focus();
  });
  $('modalClose').addEventListener('click', function(){ $('modalAdd').classList.remove('open'); });
  $('modalAdd').addEventListener('click', function(e){ if (e.target === $('modalAdd')) $('modalAdd').classList.remove('open'); });
  $('opSave').addEventListener('click', function(){
    var raw = ($('opAmount').value || '').replace(',', '.');
    var amount = parseFloat(raw);
    if (!(amount > 0)){ toast('Введите сумму больше нуля'); return; }
    var comment = $('opComment').value.trim();
    if (opType === 'expense'){
      var avail = S[opWallet].rub;
      if (amount > avail + 0.001){ toast('Недостаточно средств'); return; }
      S[opWallet].rub -= amount;
    } else {
      S[opWallet].rub += amount;
    }
    S.ops.unshift({id: Date.now() + '_' + Math.random().toString(36).slice(2,7),
      type: opType, wallet: opWallet, amount: amount, comment: comment, ts: Date.now()});
    save(); renderAll();
    $('modalAdd').classList.remove('open');
    toast(opType === 'income' ? 'Доход добавлен' : 'Расход добавлен');
  });

  /* ---------- правка балансов и курсов ---------- */
  function bindEdit(btnId, rowId, inputId, saveId, get, set, label){
    $(btnId).addEventListener('click', function(){
      $(inputId).value = get(); $(rowId).classList.toggle('open');
      if ($(rowId).classList.contains('open')) $(inputId).focus();
    });
    $(saveId).addEventListener('click', function(){
      var v = parseFloat(($(inputId).value || '').replace(',', '.'));
      if (isNaN(v) || v < 0){ toast('Введите корректное число'); return; }
      set(v); save(); renderAll(); $(rowId).classList.remove('open'); toast(label);
    });
  }
  bindEdit('editMain','editMainRow','editMainInput','editMainSave',
    function(){ return S.main.rub; }, function(v){ S.main.rub = v; }, 'Баланс обновлён');
  bindEdit('editProject','editProjectRow','editProjectInput','editProjectSave',
    function(){ return S.project.rub; }, function(v){ S.project.rub = v; }, 'Баланс проекта обновлён');
  bindEdit('editGoal','goalEditRow','goalInput','goalSave',
    function(){ return S.goal || ''; }, function(v){ S.goal = v > 0 ? v : null; }, 'Цель сохранена');

  ['rateUsd','rateEur'].forEach(function(id, i){
    $(id).addEventListener('change', function(){
      var v = parseFloat($(id).value.replace(',', '.'));
      if (isNaN(v) || v <= 0){ $(id).value = String(i ? S.rates.eur : S.rates.usd).replace('.', ','); return; }
      if (i) S.rates.eur = v; else S.rates.usd = v;
      save(); renderAll();
    });
  });

  /* ---------- цель: кольцо ---------- */
  var CIRC = 276.5;
  function renderGoal(){
    var goal = S.goal, rub = S.project.rub;
    if (!goal || goal <= 0){
      $('goalPct').textContent = '—';
      $('goalOf').textContent = 'Цель не задана';
      $('goalBar').style.strokeDashoffset = CIRC;
      return;
    }
    var pct = Math.max(0, Math.min(100, rub / goal * 100));
    $('goalPct').textContent = Math.round(pct) + '%';
    $('goalOf').textContent = fmt(rub) + ' ₽ из ' + fmt(goal) + ' ₽';
    $('goalBar').style.strokeDashoffset = CIRC * (1 - pct / 100);
  }

  function renderAll(){ renderBalances(); renderHist(); renderGoal(); }

  /* init */
  $('rateUsd').value = String(S.rates.usd).replace('.', ',');
  $('rateEur').value = String(S.rates.eur).replace('.', ',');
  renderAll();
})();
