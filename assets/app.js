/* app.js — 화면과 조작 */
(function () {
  'use strict';

  var R = window.RP;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var TABS = ['books', 'list', 'listening', 'study', 'stats', 'shelf', 'compare', 'settings'];

  var ui = {
    tab: 'books',
    bookFilter: { q: '', lang: '', status: '', level: '', category: '' },
    listFilter: { q: '', lang: 'ko', level: '', wish: false },   // 📚 책 목록 (찜해 둔 책 모아 보기)
    listLimit: 60,
    listenDraft: { type: 'focus', minutes: 0, date: R.todayStr(), rating: 0 },
    studyMode: 'day',
    studyPane: 'write',              // 학습노트: 쓰기(write) · 보기(view) · 학습계획(plan) · 결과분석(result) · 포트폴리오 분석(analysis) · 항목 관리(cats)
    planDraft: null,                 // 작성·수정 중인 학습계획 (이 기기 메모리에만)
    planSel: '',                     // 결과분석에서 고른 계획 id
    planView: 'report',              // 결과분석 보기: report · plan(계획표)
    pfTab: 'area',                   // 포트폴리오 분석 탭: area · month · avg · graph · levels
    pfAvgMode: 'avg',                // 일 평균 탭 계산: avg(기록일수로 나눈 하루 평균, 기본) · sum(월 합계)
    pfPeriod: 'recent',              // 영역별 기간: recent · lastMonth · thisMonth · custom
    pfFrom: '', pfTo: '',
    pfFilter: '',                    // 영역 필터: '' 전체 · 'en' 영어 · 항목 id
    pfMonth: R.monthKey(R.todayStr()),
    pfYear: R.academicYearOf(R.todayStr()),
    pfGraphHiddenEn: {},
    pfGraphHiddenAll: {},
    noteCollapsed: true,             // 쓰기 화면에서 달력·책벌레 상태는 기본 접힘 (필요할 때만 펼침)
    noteExtraOpen: false,            // 영어책·흘듣·집듣·한글책·연산·음미체·엄마공부·MEMO 밖의 예전 영역 펼치기
    questAddCat: '',                 // 🎮 퀘스트 추가에서 고른 공부 항목
    questAddMin: 20,                 // 🎮 퀘스트 목표 시간(분)
    questHabit: '',                  // 🎮 직접 적는 습관 퀘스트 이름
    extBanner: null,                 // 🔗 외부 학습기록을 받았을 때 학습노트 위에 띄우는 배너 { count, skipped, at }
    bookSort: 'recent',              // 책벌레 목록 정렬: recent · level · title · series · author
    bwArea: bwPref('area', 'en'),     // 책벌레 영역: ko · en · focus · passive
    bwSub: bwPref('sub', 'input'),    // 책벌레 서브 탭: input · list · my · goal
    bwQ: '',                         // 입력 화면 검색어 (ISBN·제목·지은이)
    bwLastQ: '',                     // 마지막으로 실제 검색한 검색어 (설정에서 키를 저장한 뒤 이어서 찾기)
    bwLastArea: '',                  // 그 검색을 하던 영역 (ko·en·focus·passive)
    bwDate: R.todayStr(),            // 입력 화면에서 고른 읽은·들은 날짜
    bwFindOpen: false,               // 입력 화면의 '읽은책 검색' 패널
    bwFindQ: '',
    bwListQ: '',                     // 읽은책목록 검색어
    bwListLevel: '',                 // 읽은책목록 단계 필터
    bwBulkDate: '',                  // v71: 목록에서 체크한 항목을 넣을 날짜 (비우면 오늘)
    bwTake: 20,                      // 한 번에 보여 줄 줄 수 (100개씩보기)
    bwWhen: 'all',                   // 읽은책목록 기간: all · today · d1 · d2 · d3 · week · range
    bwFrom: '',                      // 기간 직접 고르기 — 시작일
    bwTo: '',                        // 기간 직접 고르기 — 끝일
    bwTodayOpen: false,              // 입력 화면 '오늘 입력 내용보기' 펼침
    bwTipOpen: false,                // 입력 화면 '바코드가 안 찍혀요~' 도움말 펼침
    bwListen: { minutes: 20 },       // 듣기 입력에서 고른 들린 시간
    bwEntry: null,                   // 책벌레 입력 화면에서 쓰고 있는 책 (입력칸)
    bwPassiveAudio: false,           // 흘려듣기: 오디오 흘려듣기 입력 모드
    bwMyBaseEdit: '',                // My기록 '우리 목표 기준선' 편집 중인 영역 ('' 이면 보기만)
    quickQ: '',                      // (예전) 빠른 책 검색어
    studyDate: R.todayStr(),
    studyMonth: R.monthKey(R.todayStr()),
    weekStart: R.weekStart(R.todayStr()),
    monthCursor: R.monthKey(R.todayStr()),
    yearCursor: R.academicYearOf(R.todayStr()),
    statsPeriod: 'month',
    statsMonth: R.monthKey(R.todayStr()),
    statsWeek: R.weekStart(R.todayStr()),
    statsYear: R.academicYearOf(R.todayStr()),
    statsTotalMode: false,          // false: 일 평균, true: 월 누적
    statsEnHidden: {},              // 꺼 둔 영어 세부 영역
    statsAllHidden: { calc: 1, arts: 1, hanja: 1 },
    statsBookLang: 'ko',
    statsBookMetric: 'pages',
    statsMonthPick: '',
    levelView: 'quarter',           // 분기별 · 연도별
    levelMetric: 'pages',           // 쪽수 · 권수
    shelfLang: 'ko',
    shelfAudioOnly: false,          // 우리집 책장: 🎧 오디오 있는 책만 보기
    compare: { name: '', code: '', url: '', incoming: null, incomingCode: '' }
  };

  var acState = { items: [], index: -1 };
  var netState = { items: [], query: '', loading: false, seq: 0 };

  /* 책벌레 '책 추가' 창과 책장 '책장에 추가·수정' 창은 같은 자동완성·인터넷 검색을 쓴다.
     지금 열린 시트가 어느 쪽인지 보고 채울 칸을 고른다. */
  var AC_IDS = {
    book: {
      box: '#bkAc', title: '#bkTitle', series: '#bkSeries', author: '#bkAuthor',
      publisher: '#bkPublisher', pages: '#bkPages', level: '#bkLevel', cat: '#bkCat', hint: '#bkAcHint',
      isbn: '#bkIsbn', isbnHint: '#bkIsbnHint'
    },
    shelf: {
      box: '#shAc', title: '#shTitle', author: '#shAuthor', pages: '#shPages', level: '#shLevel', cat: '#shCat', hint: '#shHint',
      isbn: '#shIsbn', isbnHint: '#shIsbnHint'
    }
  };

  function sheetKind() {
    var form = $('#sheetForm');
    if (!form || !form.getAttribute) return '';
    return String(form.getAttribute('data-form') || '');
  }

  function isShelfSheet() {
    var k = sheetKind();
    return k === 'shelf' || k.indexOf('shelf-') === 0;
  }

  function fieldIds() { return isShelfSheet() ? AC_IDS.shelf : AC_IDS.book; }

  /* ── 작은 도우미 ─────────────────────── */

  function toast(msg) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s ease';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 260);
    }, 2000);
  }

  function saveOrWarn() {
    if (!R.save()) {
      toast('저장 공간이 부족해 기록을 저장하지 못했어요. 사파리 일반 모드에서 다시 열어 주세요.');
      return false;
    }
    return true;
  }

  function starsHtml(rating) {
    if (!rating) return '';
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= rating ? '' : 'off') + '">★</span>';
    return '<span class="stars" aria-label="별점 ' + rating + '점">' + out + '</span>';
  }

  function rateText(v) {
    var r = R.RATES.filter(function (x) { return x.v === Number(v); })[0];
    return r ? r.face + ' ' + r.label : '';
  }

  function levelTag(level) {
    return level ? '<span class="tag lv">' + R.esc(level) + '</span>' : '';
  }

  function catTag(cat) {
    return cat ? '<span class="tag cat">' + R.esc(cat) + '</span>' : '';
  }

  function langPill(lang) {
    return '<span class="pill ' + (lang === 'en' ? 'en' : 'ko') + '">' + R.LANGS[lang] + '</span>';
  }

  function emptyBox(emoji, text) {
    return '<div class="empty"><span class="emoji">' + emoji + '</span><p>' + text + '</p></div>';
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function stamp() { return R.todayStr().replace(/-/g, ''); }

  function levelOptions(lang, selected) {
    return R.LEVELS[lang === 'en' ? 'en' : 'ko'].map(function (lv) {
      return '<option value="' + lv + '"' + (lv === selected ? ' selected' : '') + '>' + lv + '</option>';
    }).join('');
  }

  // 단계별 책 수·쪽수 막대 (책벌레·월간·학년도에서 같이 씀)
  function levelCardHtml(levels, title, hint) {
    if (!levels || (!levels.ko.books && !levels.en.books)) return '';
    var blocks = [['ko', '한글책'], ['en', '영어책']].map(function (p) {
      var g = levels[p[0]];
      if (!g || !g.books) return '';
      var max = Math.max.apply(null, g.levels.map(function (r) { return r.pages || r.books; }).concat([1]));
      var color = p[0] === 'en' ? '#5E8C74' : '#D9704F';
      return '<div class="lv-block">' +
        '<div class="lv-head">' +
          '<span class="pill ' + p[0] + '">' + p[1] + '</span>' +
          '<span class="tiny muted">' + g.books + '권 · ' + g.pages.toLocaleString() + '쪽</span>' +
        '</div>' +
        '<div class="lv-rows">' + g.levels.map(function (r) {
          return '<div class="lv-row">' +
            '<span class="lv-name">' + R.esc(r.level || '미지정') + '</span>' +
            '<span class="lv-track"><i style="width:' + Math.max(4, Math.round((r.pages || r.books) / max * 100)) + '%;background:' + color + '"></i></span>' +
            '<span class="lv-val">' + r.books + '권 · ' + r.pages + '쪽</span>' +
          '</div>';
        }).join('') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="card"><div class="card-title"><h3>' + title + '</h3>' +
      '<span class="hint">' + (hint || '') + '</span></div><div class="lv-grid">' + blocks + '</div></div>';
  }

  function datalist(id, values) {
    var uniq = values.filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 60);
    if (!uniq.length) return '';
    return '<datalist id="' + id + '">' + uniq.map(function (v) {
      return '<option value="' + R.esc(v) + '"></option>';
    }).join('') + '</datalist>';
  }

  function treeSVG(pct, tone) {
    var p = R.clamp(Number(pct) || 0, 0, 1);
    var filled = Math.round(p * 14);
    var spots = [
      [54, 36], [40, 46], [68, 46], [54, 50], [32, 58], [76, 58],
      [46, 62], [62, 62], [38, 72], [70, 72], [54, 74], [48, 38], [60, 40], [54, 62]
    ];
    var fruits = spots.map(function (s, i) {
      var on = i < filled;
      return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="4.4" fill="' +
        (on ? (tone === 'en' ? '#7FAE8F' : '#E08462') : '#FFFFFF') +
        '" stroke="' + (on ? 'none' : '#DCE7DC') + '" stroke-width="1.2"/>';
    }).join('');
    return '<svg viewBox="0 0 108 126" width="96" height="112" role="img" aria-label="독서 나무 ' + Math.round(p * 100) + '%">' +
      '<g>' +
      '<rect x="50" y="82" width="9" height="34" rx="4.2" fill="#B58A63"/>' +
      '<path d="M54 96c-4-6-10-8-16-8" stroke="#B58A63" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<path d="M56 102c4-5 9-7 15-7" stroke="#B58A63" stroke-width="4.4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="54" cy="52" r="31" fill="#E6EFE4"/>' +
      '<circle cx="35" cy="62" r="20" fill="#E6EFE4"/>' +
      '<circle cx="73" cy="62" r="20" fill="#E6EFE4"/>' +
      fruits +
      '</g></svg>';
  }

  /* ── 시트(모달) ─────────────────────── */

  var lastFocus = null;

  function openSheet(title, bodyHtml, formType, opts) {
    lastFocus = document.activeElement;
    $('#sheetTitle').textContent = title;
    var body = $('#sheetBody');
    body.className = 'sheet-body' + (opts && opts.bodyClass ? ' ' + opts.bodyClass : '');
    body.innerHTML = '<form id="sheetForm" data-form="' + formType + '" novalidate>' + bodyHtml + '</form>';
    // 수정 창은 이미 굴라 둔 구분을 지킨다 (ISBN 찾기가 마음대로 바꾸지 않도록)
    var formEl = $('#sheetForm');
    if (formEl && formEl.setAttribute) formEl.setAttribute('data-lang-touched', /-edit/.test(String(formType)) ? '1' : '0');
    $('#sheetBackdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () {
      var f = $('#sheetForm input:not([type=radio]):not([type=hidden]), #sheetForm textarea, #sheetForm select');
      if (f) f.focus();
    }, 60);
  }

  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    $('#sheetBody').className = 'sheet-body';
    $('#sheetBody').innerHTML = '';
    document.body.style.overflow = '';
    qt.finish = null;
    hideBookSuggest();
    hideBatchSuggest();
    netReset();
    isbnState.lastIsbn = '';
    isbnState.lastFilled = {};
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  /* ── 라우팅 ─────────────────────────── */

  function setTab(tab, opts) {
    if (ui.tab === 'study' && ui.studyPane === 'plan') planCapture();
    if (TABS.indexOf(tab) < 0) tab = 'books';
    if (tab !== 'books') bwBulkReset();
    ui.tab = tab;
    $$('#topNav a, #bottomNav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-tab') === tab);
    });
    render();
    if (!opts || !opts.keepScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function render() {
    var view = $('#view');
    if (!view) return;
    var html = '';
    if (ui.tab === 'books') html = viewBooks();
    else if (ui.tab === 'list') html = viewList();
    else if (ui.tab === 'listening') html = viewListening();
    else if (ui.tab === 'study') html = viewStudy();
    else if (ui.tab === 'stats') html = viewStats();
    else if (ui.tab === 'shelf') html = viewShelf();
    else if (ui.tab === 'compare') html = viewCompare();
    else html = viewSettings();
    if (ui.tab === 'study' && ui.extBanner) html = extBannerHtml() + html;
    view.innerHTML = html;
    updateBrand();
    bwBulkBodyClass();
    if (ui.tab === 'study' && ui.studyPane === 'quest') { try { qtAfterRender(); } catch (e) {} }
  }

  /* ── 🔗 외부 학습 앱 기록 받기 (공통 브릿지) ──
     인박스(localStorage readingPortfolio.externalInbox.v1)나 주소의 ?importStudy=… 를 보고
     지금 프로필 학습노트에 합친다. 같은 id 는 한 번만 들어가고, 인박스는 쓰고 비운다. */
  function extBannerHtml() {
    if (!ui.extBanner) return '';
    var b = ui.extBanner;
    var added = b.added != null ? b.added : (b.count || 0);
    var upd = b.updated || 0;
    var head;
    if (added && upd) head = '🔗 외부 학습기록 <b>' + added + '건</b>이 저장되고 <b>' + upd + '건</b>이 새로 고쳐졌어요!';
    else if (added) head = '🔗 외부 학습기록 <b>' + added + '건</b>이 포트폴리오(학습노트)에 저장됐어요!';
    else head = '🔄 외부 학습기록 <b>' + upd + '건</b>을 최신 내용으로 새로 고쳤어요!';
    return '<div class="card ext-banner" id="extBanner">' +
      '<span>' + head +
      (b.listening ? ' · <b>책벌레 흘려듣기 들은목록</b>에도 ' + b.listening + '건 담았어요' : '') +
      (b.books ? ' · <b>책벌레 책 기록</b>에 ' + b.books + '권 담았어요' : '') +
      (b.focus ? ' · <b>집중듣기 기록</b>에 ' + b.focus + '건 담았어요' : '') +
      (b.skipped ? ' <small>(이미 있던 ' + b.skipped + '건은 건넜어요)</small>' : '') + '</span>' +
      '<button type="button" class="icon-btn" data-act="ext-banner-close" aria-label="배너 닫기">✕</button>' +
    '</div>';
  }

  function extCheckOnOpen(opts) {
    var O = opts || {};
    var loc = (typeof location !== 'undefined' && location) ? location : {};
    var search = String(loc.search || '');
    var hash = String(loc.hash || '');
    var qval = null;
    var m = search.match(/[?&]importStudy=([^&]*)/);
    if (m) qval = m[1];
    if (qval == null && /[?&]importStudy=/.test(hash)) {
      var hm = hash.match(/[?&]importStudy=([^&]*)/);
      qval = hm ? hm[1] : '1';
    }
    var triggered = qval != null;
    var records = [];
    if (triggered) {
      var pq = R.parseExternalQuery(qval);
      if (pq && pq.records && pq.records.length) records = pq.records.slice();
    }
    var inbox = R.readExternalInbox();
    if (inbox && inbox.length) records = records.concat(inbox);
    if (!records.length) return { added: 0, skipped: 0, items: [] };
    var res = R.importExternalStudy(records);
    R.clearExternalInbox();
    if (triggered) {   // 주소창의 importStudy 는 한 번 쓰고 치운다
      try {
        var ns = search.replace(/([?&])importStudy=[^&]*/, '$1').replace(/[?&]$/, '').replace(/^&/, '?');
        var nh = hash.replace(/([?&])importStudy=[^&]*/, '$1').replace(/[?&]$/, '');
        if (history && history.replaceState) history.replaceState(null, '', String(loc.pathname || '') + (ns === '?' ? '' : ns) + nh);
      } catch (e) { /* 주소 정리는 못 해도 바로 된다 */ }
    }
    var upd = res.updated || 0;
    var bsync = (res.booksAdded || 0) + (res.booksUpdated || 0);
    var fsync = (res.focusAdded || 0) + (res.focusUpdated || 0);
    if (res.added || upd || bsync || fsync) {
      var lsync = (res.listeningAdded || 0) + (res.listeningUpdated || 0);
      ui.extBanner = { count: res.added + upd + bsync + fsync, added: res.added, updated: upd, skipped: res.skipped || 0, listening: lsync, books: bsync, focus: fsync, at: new Date().toISOString() };
      noteCache = {};   // 학습노트 카드가 새 기록([JD] 칩·합산 시간)으로 다시 그려지게
      noteSkipCapture = true;   // 다시 그리기 전 옛 화면(빈 카드)을 캐시로 덮어쓰지 않게
      saveOrWarn();
      var msg;
      if (res.added) {
        msg = ('🔗 외부 학습기록 ' + res.added + '건이 포트폴리오에 저장됐어요!' + (upd ? ' (' + upd + '건은 새로 고침)' : '') + (res.skipped ? ' (이미 있던 ' + res.skipped + '건은 건넜어요)' : ''));
      } else if (upd) {
        msg = ('🔄 외부 학습기록 ' + upd + '건을 최신 내용으로 새로 고쳤어요!');
      } else {
        msg = '🔗 외부 학습기록을 책벌레 기록에 반영했어요';
      }
      if (lsync) msg += ' · 책벌레 흘려듣기 들은목록에도 ' + lsync + '건 담았어요';
      if (bsync) msg += ' · 책 기록 ' + bsync + '권';
      if (fsync) msg += ' · 집중듣기 ' + fsync + '건';
      toast(msg);
      if (!O.skipRender) render();
    } else if (res.skipped && !O.silent) {
      toast('이미 저장된 외부 학습기록이에요 (' + res.skipped + '건)');
    }
    return res;
  }

  function updateBrand() {
    var prof = R.activeProfile();
    var name = (prof && prof.name) || R.DEFAULT_PROFILE_NAME;
    var t = name ? name + '의 독서·학습 기록' : '독서·학습 포트폴리오';
    var el = $('#brandTitle');
    if (el) el.textContent = t;
    document.title = t;
    var pill = $('#profilePillName');
    if (pill) pill.textContent = name;
    updateSyncBadge();
  }

  /* ══ 책벌레 ══════════════════════════ */

  // 책벌레 목록 정렬 — 최신순 · 단계순 · 책제목순 · 시리즈순 · 작가순
  function bookSorter() {
    var order = R.LEVELS.ko.concat(R.LEVELS.en);
    var sort = ui.bookSort || 'recent';
    return function (a, b) {
      if (sort === 'level') {
        var ai = order.indexOf(a.level), bi = order.indexOf(b.level);
        if (ai < 0) ai = 99;
        if (bi < 0) bi = 99;
        return ai - bi || String(a.title).localeCompare(String(b.title), 'ko');
      }
      if (sort === 'title') return String(a.title).localeCompare(String(b.title), 'ko');
      if (sort === 'series') {
        return String(a.series || '').localeCompare(String(b.series || ''), 'ko') ||
          String(a.title).localeCompare(String(b.title), 'ko');
      }
      if (sort === 'author') {
        return String(a.author || '').localeCompare(String(b.author || ''), 'ko') ||
          String(a.title).localeCompare(String(b.title), 'ko');
      }
      return String(b.date).localeCompare(String(a.date)) || String(b.title).localeCompare(String(a.title));
    };
  }

  /* ══ 책벌레 ══════════════════════════════════════════════════════
     책벌레 화면처럼 ① 한글책 · 영어책 · 집중듣기 · 흘려듣기 · 우리집책장 영역 바,
     ② 입력 · 읽은책목록 · My기록 · 도전! 서브 탭으로 나눈다.
     입력 화면은 ISBN·제목 검색이나 바코드 한 번으로 '오늘 읽기'까지 끝나고,
     담은 책·듣기는 학습노트의 '책벌레 불러오기'로 그대로 들어간다. */

  var BW_AREAS = [['ko', '한글책'], ['en', '영어책'], ['focus', '집중듣기'], ['passive', '흘려듣기']];
  var BW_LABEL = { ko: '한글책', en: '영어책', focus: '집중듣기', passive: '흘려듣기' };
  var BW_SORTS = [['recent', '최신순'], ['level', '단계순'], ['title', '책제목순'], ['series', '시리즈순'], ['author', '작가순']];

  var BW_ICON_SEARCH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';

  // 마지막으로 보던 영역·서브 탭은 이 기기에 기억해 둔다 (앱을 다시 열면 그 자리부터)
  function bwPref(key, fallback) {
    try { var v = localStorage.getItem('readingPortfolio.bw.' + key); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function bwPrefSave(key, val) {
    try { localStorage.setItem('readingPortfolio.bw.' + key, String(val)); } catch (e) { /* 못 저장해도 화면은 그대로 */ }
  }

  function bwArea() {
    var a = ui.bwArea;
    return (a === 'ko' || a === 'en' || a === 'focus' || a === 'passive') ? a : 'en';
  }
  function bwIsBook() { var a = bwArea(); return a === 'ko' || a === 'en'; }
  function bwDate() { return R.isValidIso(ui.bwDate) ? ui.bwDate : R.todayStr(); }

  var bwState = { items: [], local: [], remote: [], focusRemote: [], loading: false, seq: 0, q: '', err: '', rateLimited: false, levels: {} };
  var bwImport = { items: [], q: '', added: {} };
  var bwPick = { src: null, lang: 'ko' };   // 담기 직전에 단계를 고르는 창

  function viewBooks() {
    var area = bwArea();
    var sub = ['input', 'list', 'my', 'treasure', 'goal'].indexOf(ui.bwSub) >= 0 ? ui.bwSub : 'input';
    var body = sub === 'input' ? bwInputHtml(area)
      : sub === 'list' ? bwListHtml(area)
        : sub === 'my' ? bwMyHtml(area)
          : sub === 'treasure' ? bwTreasureHtml(area)
            : bwGoalHtml(area);
    return '<div class="bw" data-area="' + area + '">' + bwAreaBar() + bwSubBar(area, sub) + '<div class="bw-body">' + body + '</div></div>';
  }

  function bwAreaBar() {
    var area = bwArea();
    return '<div class="bw-abar" role="tablist" aria-label="책벌레 영역">' +
      BW_AREAS.map(function (a) {
        var on = a[0] === area;
        return '<button type="button" role="tab" class="bw-atab' + (on ? ' on' : '') + '"' +
          ' aria-selected="' + on + '" data-act="bw-area" data-val="' + a[0] + '">' + a[1] + '</button>';
      }).join('') +
      '<button type="button" role="tab" class="bw-atab bw-atab-shelf" aria-selected="false" data-act="bw-shelf">우리집책장</button>' +
    '</div>';
  }

  function bwSubBar(area, sub) {
    var listLabel = (area === 'focus' || area === 'passive') ? '들은목록' : '읽은책목록';
    var goalLabel = area === 'ko' ? '도전! 한글책' : area === 'en' ? '도전! 영어책' : '도전!';
    var labels = { input: '입력', list: listLabel, my: 'My기록', treasure: 'My보물', goal: goalLabel };
    return '<div class="bw-sbar" role="tablist" aria-label="책벌레 화면">' +
      ['input', 'list', 'my', 'treasure', 'goal'].map(function (k) {
        var on = k === sub;
        return '<button type="button" role="tab" class="bw-stab' + (on ? ' on' : '') + '"' +
          ' aria-selected="' + on + '" data-act="bw-sub" data-val="' + k + '">' + labels[k] + '</button>';
      }).join('') +
    '</div>';
  }

  /* ── 입력 ───────────────────────────── */

  /* 책벌레 입력 화면(입력 → 책 고르기 → 입력칸)처럼 쓰기 위한 작은 도우미들.
     · bwRecsFor / bwAllRecs : 같은 제목의 읽은책·듣기 기록
     · bwTitleMeta          : 기록·책장·책 목록·기본 오디오 목록에서 책 정보와 오디오 러닝타임 찾기
     · bwEntryHtml          : 선택한 책의 입력칸 (쪽수 구간 · 시간 · 평가 · 날짜 · 1권 다 읽음/읽는 중) */
  function bwLongDate(iso) {
    if (!R.isValidIso(iso)) return '';
    var p = iso.split('-');
    return Number(p[0]) + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일 ' + R.weekdayName(iso) + '요일';
  }

  function bwYearDotDate(iso) {
    if (!R.isValidIso(iso)) return '';
    var p = iso.split('-');
    return p[0] + '. ' + p[1] + '. ' + p[2];
  }

  function bwRecsFor(area, title) {
    var k = R.titleKey(title);
    if (!k) return [];
    var list;
    if (area === 'ko' || area === 'en') {
      list = R.state.books.filter(function (b) { return b.lang === area && R.titleKey(b.title) === k; });
    } else {
      var type = area === 'passive' ? 'passive' : 'focus';
      list = R.state.listening.filter(function (l) { return l.type === type && R.titleKey(l.title) === k; });
    }
    // 최신 날짜 → 같은 날짜면 나중에 넣은 기록이 먼저 (이어 읽기·듣기의 기준)
    return list.map(function (r, i) { return { r: r, i: i }; })
      .sort(function (a, b) { return String(b.r.date).localeCompare(String(a.r.date)) || (b.i - a.i); })
      .map(function (x) { return x.r; });
  }

  function bwAllRecs(area) {
    if (area === 'ko' || area === 'en') return R.state.books.filter(function (b) { return b.lang === area; });
    var type = area === 'passive' ? 'passive' : 'focus';
    return R.state.listening.filter(function (l) { return l.type === type; });
  }

  // '집중듣기록 총12회 (올해 3회, 최근 2026. 08. 21)' · '책벌레기록 총N회'
  function bwSummaryLine(area, title) {
    var recs = title ? bwRecsFor(area, title) : bwAllRecs(area);
    var isBook = area === 'ko' || area === 'en';
    var label = isBook ? '책벌레기록' : (area === 'focus' ? '집중듣기록' : '흘듣기록');
    var year = R.todayStr().slice(0, 4);
    var inYear = recs.filter(function (r) { return String(r.date || '').slice(0, 4) === year; }).length;
    var latest = recs.reduce(function (m, r) { return (r.date && r.date > m) ? r.date : m; }, '');
    return '<p class="bw-sum">' + label + ' 총<b>' + recs.length + '</b>회' +
      (latest ? ' (<mark>올해 ' + inYear + '회</mark>, 최근 ' + bwYearDotDate(latest) + ')' : '') + '</p>';
  }

  function bwFindShelf(title, lang) {
    var k = R.titleKey(title);
    if (!k) return null;
    var hit = null;
    R.state.shelf.forEach(function (s) {
      if (!hit && R.titleKey(s.title) === k && (!lang || s.lang === lang)) hit = s;
    });
    return hit;
  }

  // 제목으로 이 기기의 기록·책장·책 목록·기본 오디오 목록에서 책 정보를 모은다
  function bwTitleMeta(title, lang) {
    var out = { series: '', author: '', publisher: '', pages: 0, level: '', category: '', isbn: '', audioMinutes: 0, audio: false, shelfId: '', bookId: '', lang: '' };
    var k = R.titleKey(title);
    if (!k) return out;
    var lg = lang === 'en' ? 'en' : (lang === 'ko' ? 'ko' : '');
    function take(e) {
      if (!e) return;
      if (!out.series && e.series) out.series = e.series;
      if (!out.author && e.author) out.author = e.author;
      if (!out.publisher && e.publisher) out.publisher = e.publisher;
      if (!out.pages && e.pages) out.pages = e.pages;
      if (!out.level && e.level) out.level = e.level;
      if (!out.category && e.category) out.category = e.category;
      if (!out.isbn && e.isbn) out.isbn = e.isbn;
      if (!out.audioMinutes && e.audioMinutes) out.audioMinutes = e.audioMinutes;
      if (!out.audio && e.audio) out.audio = true;
      if (!out.lang && e.lang) out.lang = e.lang;
    }
    R.state.shelf.forEach(function (s) {
      if (R.titleKey(s.title) === k && (!lg || s.lang === lg)) { take(s); if (!out.shelfId) out.shelfId = s.id; }
    });
    R.state.books.forEach(function (b) {
      if (R.titleKey(b.title) === k && (!lg || b.lang === lg)) { take(b); if (!out.bookId) out.bookId = b.id; }
    });
    R.state.catalog.forEach(function (c) {
      if (R.titleKey(c.title) === k && (!lg || c.lang === lg)) take(c);
    });
    if (!out.author || !out.pages || !out.level || !out.category || !out.audioMinutes) {
      var cat = R.findCatalog(title);
      if (cat) take(cat);
    }
    if (!out.audioMinutes) out.audioMinutes = R.lookupAudioMinutes(title) || 0;
    if (!out.lang) out.lang = lg;
    return out;
  }

  function bwTypicalMinutes(area, title, hint) {
    if (hint > 0) return hint;
    var recs = bwRecsFor(area, title);
    for (var i = 0; i < recs.length; i++) if (recs[i].minutes > 0) return recs[i].minutes;
    var m = R.lookupAudioMinutes(title);
    return m > 0 ? m : 0;
  }

  // 흘려듣기 최근 목록 — 제목별로 묶어 최근 순으로
  function bwPassiveRecent() {
    var seen = {}, out = [];
    R.state.listening.filter(function (l) { return l.type === 'passive'; })
      .slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })
      .forEach(function (l) {
        var t = String(l.title || '').trim();
        if (!t) return;
        var k = R.titleKey(t);
        if (!k || seen[k]) return;
        var rows = R.state.listening.filter(function (x) { return x.type === 'passive' && R.titleKey(x.title) === k; });
        seen[k] = { title: t, minutes: l.minutes || 0, date: l.date, n: rows.length, media: l.media || '' };
        out.push(seen[k]);
      });
    return out;
  }

  function bwEntryActive(area) {
    return !!(ui.bwEntry && ui.bwEntry.area === area);
  }

  // 검색 결과에서 책을 고르면 입력칸을 연다
  function bwOpenEntry(item, area) {
    if (!item) return;
    var t = String(item.title || '').trim();
    if (!t) return;
    var isBook = area === 'ko' || area === 'en';
    var lang = item.lang === 'en' ? 'en' : (item.lang === 'ko' ? 'ko' : (area === 'en' ? 'en' : (area === 'ko' ? 'ko' : '')));
    var meta = bwTitleMeta(t, lang);
    var pages = Number(item.pages) || meta.pages || 0;
    var recs = bwRecsFor(area, t);
    var last = recs.length ? recs[0] : null;
    var start = 1, end = pages || 0;
    if (last && last.status === 'reading' && Number(last.endPage) > 0) {
      var nextStart = Number(last.endPage) + 1;
      if (!pages || nextStart <= pages) start = nextStart;
    }
    var minutes = isBook ? 0 : Math.max(0, Math.round(Number(ui.bwListen.minutes) || 0));
    // 책은 J/JK 단계, 흘려듣기 영상은 JD 단계, 집중듣기는 책 단계(J)를 그대로 쓴다
    var lvl = isBook ? (bwPickedLevel(item) || item.level || meta.level || '')
      : (item.level || (area === 'focus' ? meta.level : '') || '');
    ui.bwEntry = {
      area: area, editId: '',
      title: t, lang: lang,
      level: lvl, series: item.series || meta.series || '',
      author: item.author || meta.author || '', publisher: item.publisher || meta.publisher || '',
      pages: pages, category: item.category || meta.category || '',
      isbn: R.normIsbn(item.isbn) || meta.isbn || '',
      audioMinutes: Number(item.audioMinutes) || meta.audioMinutes || 0,
      audio: !!meta.audio, shelfId: meta.shelfId || '', bookId: meta.bookId || '',
      startPage: start, endPage: end, minutes: minutes, rating: 0, date: bwDate(),
      coverMode: (last && last.coverMode) || 'single',
      media: area === 'passive' && ui.bwPassiveAudio ? 'audio' : ''
    };
    render();
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  // 세부기록의 [수정] — 그 기록을 입력칸에 다시 불러온다
  function bwEditEntry(kind, id) {
    var rec = null, area = '';
    if (kind === 'listen') {
      rec = R.state.listening.filter(function (l) { return l.id === id; })[0];
      if (!rec) return;
      area = rec.type === 'passive' ? 'passive' : 'focus';
    } else {
      rec = R.state.books.filter(function (b) { return b.id === id; })[0];
      if (!rec) return;
      area = rec.lang === 'en' ? 'en' : 'ko';
    }
    var lang = rec.lang === 'en' ? 'en' : (rec.lang === 'ko' ? 'ko' : (area === 'en' ? 'en' : (area === 'ko' ? 'ko' : '')));
    var meta = bwTitleMeta(rec.title, lang);
    ui.bwArea = area;
    bwPrefSave('area', area);
    ui.bwSub = 'input';
    bwPrefSave('sub', 'input');
    ui.bwEntry = {
      area: area, editId: id,
      title: rec.title, lang: lang,
      level: rec.level || meta.level || '', series: rec.series || meta.series || '',
      author: rec.author || meta.author || '', publisher: rec.publisher || meta.publisher || '',
      pages: Number(rec.pages) || meta.pages || 0, category: rec.category || meta.category || '',
      isbn: rec.isbn || meta.isbn || '', audioMinutes: Number(rec.audioMinutes) || meta.audioMinutes || 0,
      audio: !!meta.audio, shelfId: meta.shelfId || '', bookId: meta.bookId || '',
      startPage: Number(rec.startPage) || 1,
      endPage: Number(rec.endPage) || Number(rec.pages) || meta.pages || 0,
      minutes: (area === 'focus' || area === 'passive') ? Math.max(0, Math.round(Number(rec.minutes) || 0)) : 0,
      rating: Number(rec.rating) || 0,
      date: R.isValidIso(rec.date) ? rec.date : R.todayStr(),
      coverMode: rec.coverMode || 'single',
      media: rec.media || '',
      memo: rec.memo || '',
      category: rec.category || ''
    };
    render();
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  function bwEntrySyncFromDom() {
    var e = ui.bwEntry;
    if (!e) return;
    var h = $('#bweHours'), m = $('#bweMinutes');
    if ((h && String(h.value) !== '') || (m && String(m.value) !== '')) {
      e.minutes = R.clamp((Number(h && h.value) || 0) * 60 + (Number(m && m.value) || 0), 0, 1440);
    }
    var fp = $('#bweFromPage'), tp = $('#bweToPage');
    if (fp && String(fp.value) !== '') e.startPage = R.normPageNum(fp.value);
    if (tp && String(tp.value) !== '') e.endPage = R.normPageNum(tp.value);
    var dt = $('#bweDate');
    if (dt && R.isValidIso(dt.value)) e.date = dt.value;
    var ar = $('#bweArea');
    if (ar && e.area === 'passive') e.category = String(ar.value || '');
    var lvSel = $('#bweLevel');
    if (lvSel && e.area === 'passive') e.level = String(lvSel.value || '');
  }

  function bwEntryPaintTime() {
    if (!ui.bwEntry) return;
    var m = Math.max(0, Math.round(Number(ui.bwEntry.minutes) || 0));
    var hEl = $('#bweHours'), mEl = $('#bweMinutes');
    if (hEl) hEl.value = Math.floor(m / 60) || '';
    if (mEl) mEl.value = m % 60 || '';
  }

  function bwPaintListenTime() {
    var m = Math.max(0, Math.round(Number(ui.bwListen.minutes) || 0));
    var hEl = $('#bwHours'), mEl = $('#bwMinutes');
    if (hEl) hEl.value = Math.floor(m / 60) || '';
    if (mEl) mEl.value = m % 60 || '';
  }

  function bwDetailHtml(area, title) {
    if (area === 'passive') return '';
    var isBook = area === 'ko' || area === 'en';
    var recs = bwRecsFor(area, title);
    var label = isBook ? '읽은책 세부기록' : '집중듣기 세부기록';
    var rows = recs.length ? recs.map(function (r, i) {
      var bits = [];
      if (!isBook) bits.push(R.fmtMin(r.minutes));
      if (r.startPage || r.endPage) bits.push((r.startPage || 1) + '~' + (r.endPage || 0) + '쪽');
      if (r.status === 'reading') bits.push(isBook ? '읽는 중' : '듣는 중');
      if (r.rating) bits.push(r.rating + '점');
      return '<li class="bwe-drow">' +
        '<span class="bwe-dn">' + (i + 1) + '</span>' +
        '<span class="bwe-dd">' + R.esc(bwLongDate(r.date)) +
          (bits.length ? ' <span class="bwe-dmuted">' + R.esc(bits.join(' · ')) + '</span>' : '') + '</span>' +
        '<button type="button" class="bwe-dbtn" data-act="bw-entry-edit" data-kind="' + (isBook ? 'book' : 'listen') + '" data-id="' + r.id + '">수정</button>' +
        '<button type="button" class="bwe-dbtn" data-act="' + (isBook ? 'del-book' : 'del-listen') + '" data-id="' + r.id + '">삭제</button>' +
      '</li>';
    }).join('') : '<li class="bwe-dempty">아직 기록이 없어요.</li>';
    return '<div class="bwe-detail"><h4>' + label + '</h4><ol class="bwe-dlist">' + rows + '</ol></div>';
  }

  // 흘려듣기 입력칸의 '영역' 고르기 — My기록의 영역별 보기 표에 쓰인다
  function bwAreaSelectHtml(cur) {
    var list = R.ENJOY_AREAS || [];
    return '<div class="bwe-sec bwe-areasec">' +
        '<label class="bwe-k" for="bweArea">영역</label>' +
        '<select id="bweArea" aria-label="흘려듣기 영역">' +
          '<option value="">선택 안 함</option>' +
          list.map(function (a) { return '<option value="' + R.esc(a) + '"' + (cur === a ? ' selected' : '') + '>' + R.esc(a) + '</option>'; }).join('') +
        '</select>' +
      '</div>';
  }

  // 흘려듣기 입력칸의 '단계' 고르기 — 영상 카탈로그에서 고르면 JD 단계가 저절로 채워진다
  function bwLevelSelectHtml(cur) {
    var list = ['JD1', 'JD2', 'JD3', 'JD4', 'JD5', 'JD6', 'JD7', 'JD8', 'JD9', 'JD10'];
    var curU = String(cur || '').toUpperCase();
    return '<div class="bwe-sec bwe-lvsec">' +
        '<label class="bwe-k" for="bweLevel">단계</label>' +
        '<select id="bweLevel" aria-label="흘려듣기 단계">' +
          '<option value="">선택 안 함</option>' +
          list.map(function (v) { return '<option value="' + v + '"' + (curU === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
        '</select>' +
      '</div>';
  }

  // 책벌레 입력칸 — 선택한 책 정보 · 표지 · 쪽수 구간 · 시간/빠른 버튼 · 평가 · 날짜 · 완료 버튼 · 세부기록
  function bwEntryHtml(area) {
    var e = ui.bwEntry;
    var isBook = area === 'ko' || area === 'en';
    var isFocus = area === 'focus';
    var isPassive = area === 'passive';
    var headLabel = isBook ? '읽은책 입력' : (isFocus ? '집중듣기 입력' : '흘려듣기 입력');
    var dateLabel = isBook ? '읽은날짜' : (isFocus ? '집중듣기한 날짜' : '흘려듣기한 날짜');
    var titleTxt = (e.level ? '<span class="bwe-lvchip">[' + R.esc(e.level) + ']</span> ' : '') + R.esc(e.title) +
      (e.series ? ' <span class="bwe-series">(' + R.esc(e.series) + ')</span>' : '');
    var metaBits = [e.author, e.publisher, e.pages ? e.pages + '쪽' : ''].filter(Boolean);
    var meta2 = [];
    if (isBook) {
      if (e.category) meta2.push(R.esc(e.category));
    } else if (isFocus) {
      if (e.category) meta2.push(R.esc(e.category));
      if (e.audioMinutes > 0) meta2.push('🎧 ' + R.fmtMin(e.audioMinutes));
    } else {
      meta2.push(R.esc(e.category || '영상'));
      var tm = bwTypicalMinutes(area, e.title, e.audioMinutes || e.minutes);
      if (tm > 0) meta2.push(R.fmtMin(tm));
    }
    var cover = isBook ? '📖' : (isFocus ? '🎧' : '🎬');
    var totalPages = Number(e.pages) || 0;
    var totalMin = Math.max(0, Math.round(Number(e.minutes) || 0));
    var hrs = Math.floor(totalMin / 60), mins = totalMin % 60;

    var html = '<div class="bwe" data-area="' + area + '">' +
      '<div class="bw-ihead">' +
        '<h3><i class="mk" aria-hidden="true"></i>' + headLabel + '</h3>' +
        '<div class="bw-ihead-acts">' +
          '<button type="button" class="bw-hbtn" data-act="bw-entry-cancel">← 검색</button>' +
          (isPassive ? '<button type="button" class="bw-hbtn' + (e.media === 'audio' ? ' on' : '') + '" data-act="bw-passive-audio" aria-pressed="' + (e.media === 'audio' ? 'true' : 'false') + '">오디오 흘려듣기 입력</button>' : '') +
        '</div>' +
      '</div>' +
      bwSummaryLine(area, e.title) +
      '<div class="bwe-card">' +
        '<div class="bwe-cover" aria-hidden="true">' + cover + '</div>' +
        '<div class="bwe-info">' +
          '<div class="bwe-title">' + titleTxt + '</div>' +
          (metaBits.length ? '<div class="bwe-meta">' + R.esc(metaBits.join(' | ')) + '</div>' : '') +
          (meta2.length ? '<div class="bwe-meta2">' + meta2.join(' | ') + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="bwe-acts-row">' +
        '<button type="button" class="bwe-sbtn" data-act="bw-entry-info">책정보 수정요청</button>' +
        (isBook ? '' : '<button type="button" class="bwe-mbtn" data-act="bw-entry-cancel">이동</button>') +
      '</div>' +
      '<div class="bwe-sec bwe-cover-row">' +
        '<span class="bwe-k">포트폴리오로 보낼 표지:</span>' +
        '<label class="bwe-radio"><input type="radio" name="bwCover" value="series"' + (e.coverMode === 'series' ? ' checked' : '') + '> 시리즈</label>' +
        '<label class="bwe-radio"><input type="radio" name="bwCover" value="single"' + (e.coverMode !== 'series' ? ' checked' : '') + '> 낱권</label>' +
      '</div>';

    if (!isPassive) {
      html += '<div class="bwe-sec bwe-pages">' +
        '<span class="bwe-k">쪽수 : ' + (totalPages ? totalPages + '쪽' : '쪽수 미입력') + '</span> ' +
        '<input type="number" class="bwe-num bwe-pg" id="bweFromPage" inputmode="numeric" min="1" max="9999" value="' + (e.startPage || '') + '" aria-label="시작쪽">' +
        ' ~ ' +
        '<input type="number" class="bwe-num bwe-pg" id="bweToPage" inputmode="numeric" min="1" max="9999" value="' + (e.endPage || '') + '" aria-label="끝쪽"> 쪽' +
        '<p class="bwe-hint">' + (isBook ? '한번에 읽지 못한 책은 쪽수를 기입해주세요' : '한번에 듣지 못한 책은 쪽수를 기입해주세요') + '</p>' +
      '</div>';
    }

    if (!isBook) {
      if (isPassive) html += bwLevelSelectHtml(e.level);
      html += '<div class="bwe-sec bwe-time">' +
        '<div class="bwe-time-row">' +
          '<input type="number" class="bwe-num" id="bweHours" inputmode="numeric" min="0" max="24" value="' + (hrs || '') + '" aria-label="시간"> <span>시간</span> ' +
          '<input type="number" class="bwe-num" id="bweMinutes" inputmode="numeric" min="0" max="59" value="' + (mins || '') + '" aria-label="분"> <span>분</span>' +
        '</div>' +
        '<div class="bwe-qts">' +
          [[1, '1분'], [5, '5분'], [15, '15분'], [30, '30분'], [60, '1시간']].map(function (x) {
            return '<button type="button" class="bwe-qt" data-act="bw-eq" data-n="' + x[0] + '">' + x[1] + '</button>';
          }).join('') +
          '<button type="button" class="bwe-qt reset" data-act="bw-eq-reset">정정</button>' +
          (isFocus && e.audioMinutes > 0 ? '<button type="button" class="bwe-qt all" data-act="bw-eq-all">오디오 전체 ' + R.fmtMin(e.audioMinutes) + ' 채우기</button>' : '') +
        '</div>' +
        (isPassive ? '<p class="bwe-hint">2편(회) 이상 본 경우 총 시간을 입력해 주세요.</p>' : '') +
      '</div>';
    }

    html += '<div class="bwe-sec bwe-rate">' +
        '<span class="bwe-k">평가</span>' +
        '<div class="bwe-faces">' + R.RATES.map(function (r) {
          var on = e.rating === r.v;
          return '<button type="button" class="bwe-face' + (on ? ' on' : '') + '" data-act="bw-rate" data-v="' + r.v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
            '<span class="f">' + r.face + '<b>' + r.v + '</b></span>' +
            '<span class="l">' + r.label + '</span>' +
          '</button>';
        }).join('') + '</div>' +
      '</div>' +
      (isPassive ? bwAreaSelectHtml(e.category || '') : '') +
      '<div class="bwe-sec bwe-date">' +
        '<label class="bwe-k" for="bweDate">' + dateLabel + ' :</label>' +
        '<input type="date" id="bweDate" value="' + R.esc(e.date) + '">' +
        '<span class="bwe-longdate">' + R.esc(bwLongDate(e.date)) + '</span>' +
        '<button type="button" class="bwe-ybtn" data-act="bw-entry-yesterday">어제</button>' +
      '</div>' +
      '<div class="bwe-actions">' +
        '<button type="button" class="bwe-btn cancel" data-act="bw-entry-cancel">취소</button>' +
        (isBook
          ? '<button type="button" class="bwe-btn primary" data-act="bw-entry-save" data-status="done">1권 다 읽음</button>' +
            '<button type="button" class="bwe-btn soft" data-act="bw-entry-save" data-status="done" data-shelf="1">우리집책장<br>+1권 다 읽음</button>' +
            '<button type="button" class="bwe-btn light" data-act="bw-entry-save" data-status="reading">읽는 중</button>'
          : isFocus
            ? '<button type="button" class="bwe-btn primary" data-act="bw-entry-save" data-status="done">1권 다 들음</button>' +
              '<button type="button" class="bwe-btn light" data-act="bw-entry-save" data-status="reading">듣는 중</button>'
            : '<button type="button" class="bwe-btn primary" data-act="bw-entry-save" data-status="done">입력하기</button>') +
      '</div>' +
      (e.editId ? '<p class="bwe-editing tiny muted">기존 기록을 고치는 중이에요 · 저장하면 같은 기록이 바뀌어요</p>' : '') +
      bwDetailHtml(area, e.title);
    return html + '</div>';
  }

  function bwEntrySave(status, plusShelf) {
    var e = ui.bwEntry;
    if (!e) return;
    bwEntrySyncFromDom();
    var area = e.area;
    var isBook = area === 'ko' || area === 'en';
    var isPassive = area === 'passive';
    var st = status === 'reading' ? 'reading' : 'done';
    var date = R.isValidIso(e.date) ? e.date : R.todayStr();
    var title = String(e.title || '').trim();
    if (!title) { toast('책 제목이 비어 있어요'); return; }
    // 1권 다 들음인데 시간을 비워 두었고 오디오 러닝타임을 알면 그 길이로 채워 저장한다
    if (!isBook && st === 'done' && !(Math.round(Number(e.minutes) || 0) > 0) && Number(e.audioMinutes) > 0) {
      e.minutes = Number(e.audioMinutes);
    }
    if (!isBook && !(Math.round(Number(e.minutes) || 0) > 0)) {
      toast('시간을 먼저 적어 주세요 — 분(또는 시간)을 넣어 주세요');
      var mi = $('#bweMinutes');
      if (mi && mi.focus) { try { mi.focus(); } catch (x) { /* 무시 */ } }
      return;
    }
    var msg = '';
    if (isBook) {
      var old = e.editId ? R.state.books.filter(function (b) { return b.id === e.editId; })[0] : null;
      var rec = R.normBook({
        id: e.editId || undefined,
        lang: area === 'en' ? 'en' : 'ko',
        isbn: e.isbn, title: title, series: e.series, author: e.author, publisher: e.publisher,
        pages: e.pages, level: e.level, category: e.category,
        status: st, rating: e.rating, date: date,
        memo: old ? old.memo : (e.memo || ''),
        highlight: old ? !!old.highlight : false,
        startPage: e.startPage, endPage: e.endPage, coverMode: e.coverMode,
        audioMinutes: e.audioMinutes,
        extId: old ? old.extId : '', extSig: old ? old.extSig : ''
      });
      if (old) R.state.books = R.state.books.map(function (b) { return b.id === e.editId ? rec : b; });
      else R.state.books.push(rec);
      if (plusShelf) {
        var sh = R.state.shelf.filter(function (s) { return s.lang === rec.lang && R.titleKey(s.title) === R.titleKey(rec.title); })[0];
        if (!sh) {
          R.state.shelf.push(R.normShelf({
            lang: rec.lang, level: rec.level, category: rec.category || '기타', title: rec.title,
            author: rec.author, pages: rec.pages, isbn: rec.isbn,
            audio: e.audio || e.audioMinutes > 0, audioMinutes: e.audioMinutes
          }));
          msg = '우리집책장에 담고 1권 다 읽음으로 저장했어요';
        } else {
          msg = '1권 다 읽음으로 저장했어요 (책장에 이미 있는 책이에요)';
        }
      } else {
        msg = st === 'reading' ? '읽는 중으로 저장했어요' : '1권 다 읽음으로 저장했어요';
      }
    } else {
      var oldL = e.editId ? R.state.listening.filter(function (l) { return l.id === e.editId; })[0] : null;
      var recL = R.normListening({
        id: e.editId || undefined,
        type: isPassive ? 'passive' : 'focus',
        minutes: e.minutes, title: title, date: date, rating: e.rating,
        memo: oldL ? oldL.memo : '',
        status: st,
        startPage: e.startPage, endPage: e.endPage, coverMode: e.coverMode,
        media: isPassive && e.media === 'audio' ? 'audio' : '',
        extId: oldL ? oldL.extId : '', extSig: oldL ? oldL.extSig : '',
        level: (e.level || (oldL ? oldL.level : '') || ''),
        category: isPassive ? (e.category || '') : (oldL ? oldL.category : ''),
        items: oldL ? oldL.items : null
      });
      if (oldL) R.state.listening = R.state.listening.map(function (l) { return l.id === e.editId ? recL : l; });
      else R.state.listening.push(recL);
      if (isPassive) msg = '흘려듣기 ' + R.fmtMin(recL.minutes) + '을 저장했어요';
      else if (st === 'reading') msg = '듣는 중으로 저장했어요 · ' + R.fmtMin(recL.minutes) + ' 들음';
      else msg = '1권 다 들음 · ' + R.fmtMin(recL.minutes) + '을 저장했어요';
    }
    if (!saveOrWarn()) return;
    ui.bwEntry = null;
    ui.bwQ = title;
    if (!isBook) ui.bwListen.minutes = 0;
    bwState.focusRemote = [];
    bwState.seq += 1;
    render();
    toast(msg);
  }

  // '책정보 수정요청' — 책장 책·읽은 기록이 있으면 그 수정 창을, 없으면 책 추가 창을 연다
  function bwEntryInfo() {
    var e = ui.bwEntry;
    if (!e) return;
    var isBook = e.area === 'ko' || e.area === 'en';
    var shelf = e.shelfId ? R.state.shelf.filter(function (s) { return s.id === e.shelfId; })[0] : bwFindShelf(e.title, e.lang);
    if (shelf) { openSheet('책장 책 수정', shelfFormHtml(shelf), 'shelf-edit:' + shelf.id); return; }
    var book = e.bookId ? R.state.books.filter(function (b) { return b.id === e.bookId; })[0]
      : R.state.books.filter(function (b) { return R.titleKey(b.title) === R.titleKey(e.title) && (!e.lang || b.lang === e.lang); })[0];
    if (book) { openSheet('책 수정', bookFormHtml(book), 'book-edit:' + book.id); return; }
    if (isBook) {
      openSheet('책 추가', bookFormHtml({
        lang: e.area === 'en' ? 'en' : 'ko', title: e.title, series: e.series, author: e.author,
        publisher: e.publisher, pages: e.pages, level: e.level, category: e.category, isbn: e.isbn,
        status: 'done', rating: 0, date: R.todayStr(), memo: '', audioMinutes: e.audioMinutes
      }), 'book-new');
    } else {
      openSheet('책장에 책 추가', shelfFormHtml({
        lang: e.lang === 'en' ? 'en' : 'ko', level: e.level, category: e.category, title: e.title,
        author: e.author, pages: e.pages, isbn: e.isbn, audio: e.audio || e.audioMinutes > 0, audioMinutes: e.audioMinutes
      }), 'shelf-new');
    }
  }

  function bwInputHtml(area) {
    if (bwEntryActive(area)) return bwEntryHtml(area);
    var book = area === 'ko' || area === 'en';
    var isPassive = area === 'passive';
    // 집중듣기도 책으로 듣는 경우가 많아 바코드를 찍어 제목을 찾을 수 있게 한다
    var scan = book || area === 'focus';
    var label = BW_LABEL[area];
    var date = bwDate();
    var head = '<div class="bw-ihead">' +
        '<h3><i class="mk" aria-hidden="true"></i>' + label + ' 입력</h3>' +
        '<div class="bw-ihead-acts">' +
          (isPassive ? '<button type="button" class="bw-hbtn' + (ui.bwPassiveAudio ? ' on' : '') + '" data-act="bw-passive-audio" aria-pressed="' + (ui.bwPassiveAudio ? 'true' : 'false') + '">오디오 흘려듣기 입력</button>' : '') +
          (book
            ? '<button type="button" class="bw-hbtn' + (ui.bwFindOpen ? ' on' : '') + '" data-act="bw-find">읽은책 검색</button>' +
              '<button type="button" class="bw-hbtn" data-act="bw-import">읽은책 가져오기</button>'
            : '<button type="button" class="bw-hbtn' + (ui.bwFindOpen ? ' on' : '') + '" data-act="bw-find">제목 가져오기</button>' +
              '<button type="button" class="bw-hbtn" data-act="bw-goto-list">들은 기록</button>') +
        '</div>' +
      '</div>' +
      bwSummaryLine(area, '');

    var drow = (book || area === 'focus') ? '<div class="bw-daterow">' +
        '<span class="k">' + (book ? '읽은 날' : '들은 날') + '</span>' +
        '<button type="button" class="bw-dchip' + (date === R.todayStr() ? ' on' : '') + '" data-act="bw-date" data-val="today">오늘</button>' +
        '<button type="button" class="bw-dchip' + (date === R.shiftDays(R.todayStr(), -1) ? ' on' : '') + '" data-act="bw-date" data-val="yesterday">어제</button>' +
        '<input type="date" id="bwDate" value="' + R.esc(date) + '" aria-label="' + (book ? '읽은 날짜' : '들은 날짜') + '">' +
        '<span class="bw-dtext">' + R.fmtDate(date) + '</span>' +
      '</div>' : '';

    var ph = book ? 'ISBN·제목·지은이 검색 (예: 9781406394252)'
      : area === 'focus' ? '책·오디오 제목 또는 ISBN (📷 바코드도 돼요)'
        : (ui.bwPassiveAudio ? '오디오 제목 입력' : '책 제목 또는 ISBN 입력');
    var search = '<div class="bw-search">' +
        '<input type="search" id="bwQ" value="' + R.esc(ui.bwQ) + '" placeholder="' + R.esc(ph) + '"' +
          ' aria-label="' + R.esc(ph) + '" autocomplete="off" enterkeyhint="search">' +
        '<button type="button" class="bw-go" data-act="bw-search" aria-label="검색">' + BW_ICON_SEARCH + '</button>' +
        (scan ? '<button type="button" class="bw-scanbtn" data-act="bw-scan" aria-label="바코드 스캔">📷</button>' : '') +
      '</div>';

    // 집중듣기·흘려듣기 검색 화면: 다음 입력에 미리 채워 둘 들린 시간 (시간/분 + 빠른 버튼)
    // 흘려듣기도 제목을 새로 적어 담을 때 시간이 있어야 저장되므로 같은 시간칸을 보여 준다.
    var timeRow = '';
    if (area === 'focus' || area === 'passive') {
      var m = Math.max(0, Math.round(Number(ui.bwListen.minutes) || 0));
      var needTime = !m && !!R.normIsbn(ui.bwQ);
      timeRow = '<div class="bw-timerow' + (needTime ? ' need' : '') + '">' +
          '<span class="k">들린 시간</span>' +
          '<span class="bw-minwrap"><input type="number" id="bwHours" inputmode="numeric" min="0" max="24" value="' + (Math.floor(m / 60) || '') + '" aria-label="시간"><span>시간</span></span>' +
          '<span class="bw-minwrap"><input type="number" id="bwMinutes" inputmode="numeric" min="0" max="59" value="' + (m % 60 || '') + '" aria-label="분"><span>분</span></span>' +
          '<div class="bw-mchips">' +
            [[1, '1분'], [5, '5분'], [15, '15분'], [30, '30분'], [60, '1시간']].map(function (x) {
              return '<button type="button" class="bw-mchip" data-act="bw-tq" data-n="' + x[0] + '">' + x[1] + '</button>';
            }).join('') +
            '<button type="button" class="bw-mchip reset" data-act="bw-tq-reset">정정</button>' +
          '</div>' +
        '</div>';
    }

    return head + drow + search + timeRow +
      bwReadingNowHtml(area) +
      (scan ? bwTipHtml() : '') +
      (book ? '<div class="bw-direct"><button type="button" class="link-btn" data-act="bw-direct">＋ 목록에 없는 책은 직접 추가</button></div>' : '') +
      (ui.bwFindOpen ? bwFindPanelHtml(area) : '') +
      '<div class="bw-results" id="bwResults">' + bwResultsHtml(area) + '</div>' +
      bwTodayHtml(area) +
      bwGoalBanner(area);
  }

  /* ── 입력 화면 가운데: 읽는 중 · 바코드 도움말 · 오늘 입력 내용 · 도전 배너 ── */

  // '읽는 중'인 책을 검색칸 바로 아래에 모아 두고 한 번에 마무리한다
  function bwReadingNowHtml(area) {
    if (area !== 'ko' && area !== 'en') return '';
    var list = R.state.books.filter(function (b) { return b.lang === area && b.status === 'reading'; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (!list.length) return '';
    return '<div class="bw-reading">' +
        '<div class="bw-reading-h"><span class="chip">읽는 중</span>' +
          '<span class="tiny">〈읽는 중〉인 책은 다 읽어야 쪽수·권수에 잡혀요.</span></div>' +
        list.map(function (b) {
          return '<div class="bw-reading-row">' +
            '<div class="bw-row-main">' +
              '<div class="bw-row-t">' +
                (b.level ? '<span class="bw-lv ' + (b.lang === 'en' ? 'en' : 'ko') + '">' + R.esc(b.level) + '</span>' : '') +
                R.esc(b.title) +
                (b.series ? ' <span class="bw-series">(' + R.esc(b.series) + ')</span>' : '') +
              '</div>' +
              '<div class="bw-row-m">' +
                R.esc([b.author, b.publisher, '담은날 ' + bwDateShort(b.date), b.pages ? b.pages + '쪽' : ''].filter(Boolean).join(' | ')) +
              '</div>' +
            '</div>' +
            '<button type="button" class="bw-add" data-act="bw-finish" data-id="' + b.id + '">다 읽었어요</button>' +
          '</div>';
        }).join('') +
      '</div>';
  }

  // 바코드가 안 읽힐 때의 안내 — 책 입력·집중듣기에서 함께 쓴다
  function bwTipHtml() {
    var open = !!ui.bwTipOpen;
    return '<div class="bw-tip' + (open ? ' open' : '') + '">' +
        '<button type="button" class="bw-tip-h" data-act="bw-tip" aria-expanded="' + open + '">' +
          '<span>책에 바코드가 있는데 스마트폰으로 안 찍혀요~</span>' +
          '<i aria-hidden="true">' + (open ? '⌃' : '⌄') + '</i>' +
        '</button>' +
        (open ? '<div class="bw-tip-b">' +
          '<p><b>1.</b> UPC 표시가 있는 경우, 바코드 검색이 안 됩니다. <b>[ISBN]</b> 숫자로 검색해 주세요.</p>' +
          '<p><b>2.</b> 그래도 안 되면 책 뒤쪽 ISBN 13자리를 검색칸에 그대로 적으면 같은 책을 찾아요.</p>' +
          '<p><b>3.</b> 국내 책은 국립중앙도서관 ISBN으로, 영어책은 Google Books·Open Library로 찾아요.</p>' +
        '</div>' : '') +
      '</div>';
  }

  // 오늘 담은 내용을 그 자리에서 확인 ('오늘 입력 내용보기 + My 책등록목록')
  function bwTodayHtml(area) {
    var book = (area === 'ko' || area === 'en');
    var t = R.todayStr();
    var rows = book
      ? R.state.books.filter(function (b) { return b.lang === area && b.date === t; })
      : R.state.listening.filter(function (l) { return l.type === area && l.date === t; });
    var n = rows.length;
    var open = !!ui.bwTodayOpen;
    var body = '';
    if (open) {
      if (!n) {
        body = '<p class="bw-hint">오늘 담은 ' + BW_LABEL[area] + '이 아직 없어요. 위에서 찾아 <b>' + (book ? '오늘 읽기' : '오늘 듣기') + '</b>를 누르면 여기에 쌓여요.</p>';
      } else {
        body = '<div class="bw-today-list">' + rows.map(function (r) {
          if (book) {
            return '<div class="bw-today-row">' +
                '<div class="bw-today-t">' +
                  (r.level ? '<span class="bw-lv ' + (r.lang === 'en' ? 'en' : 'ko') + '">' + R.esc(r.level) + '</span>' : '') +
                  R.esc(r.title || '제목 없음') +
                  (r.status === 'reading' ? ' <span class="bw-reading-tag">읽는중</span>' : '') +
                '</div>' +
                '<div class="bw-today-m">' + R.esc([r.pages ? r.pages + '쪽' : '', r.author].filter(Boolean).join(' | ')) + '</div>' +
              '</div>';
          }
          return '<div class="bw-today-row">' +
              '<div class="bw-today-t">' + R.esc(r.title || '제목 없음') + '</div>' +
              '<div class="bw-today-m">' + R.fmtMin(r.minutes) + '</div>' +
            '</div>';
        }).join('') + '</div>' +
        '<button type="button" class="btn small block" data-act="bw-goto-list">' + (book ? '읽은책목록' : '들은목록') + '에서 전체 보기</button>';
      }
    }
    return '<div class="bw-today">' +
        '<button type="button" class="bw-today-h" data-act="bw-today" aria-expanded="' + open + '">' +
          '<span>오늘 입력 내용보기' + (n ? ' <b>' + n + '건</b>' : '') + ' + My ' + (book ? '책' : '듣기') + '등록목록' + (n ? '<i class="dot" aria-hidden="true"></i>' : '') + '</span>' +
          '<i aria-hidden="true">' + (open ? '⌃' : '⌄') + '</i>' +
        '</button>' +
        body +
      '</div>';
  }

  // 화면 맨 아래 도전 진행 배너 (누르면 도전! 화면으로)
  function bwGoalBanner(area) {
    var S = R.state;
    var prof = R.activeProfile();
    var name = (prof && prof.name) || R.DEFAULT_PROFILE_NAME || '우리 아이';
    var line, sub;
    if (area === 'ko' || area === 'en') {
      var goal = Math.max(1, area === 'ko' ? S.settings.goalKo : S.settings.goalEn);
      var st = R.bookStats();
      var done = area === 'ko' ? st.koBooks : st.enBooks;
      var pct = Math.min(100, Math.round(done / goal * 100));
      line = '도전! ' + BW_LABEL[area] + ' ' + goal.toLocaleString() + '권 읽기';
      sub = done.toLocaleString() + '권 읽음 · ' + pct + '%' + (pct >= 100 ? ' 🎉' : ' 진행중입니다');
    } else {
      var m = R.monthKey(R.todayStr());
      var rows = S.listening.filter(function (l) { return l.type === area && R.monthKey(l.date) === m; });
      line = BW_LABEL[area] + ' 기록';
      sub = '이번 달 ' + rows.length + '건 · ' + R.fmtMinShort(R.sum(rows, function (l) { return l.minutes; }));
    }
    return '<button type="button" class="bw-gbanner" data-act="bw-go-goal">' +
        '<span class="n">' + R.esc(name) + '</span>' +
        '<span class="l">' + R.esc(line) + '</span>' +
        '<span class="s">' + R.esc(sub) + '</span>' +
      '</button>';
  }

  // 입력 화면 맨 위 '오늘 읽기' 한 번으로 담을 수 있는 후보 — 내 기록·책장·책 목록·공용 사전·베스트
  function bwLocal(q) {
    var lang = bwArea();
    var key = String(q || '').trim().toLowerCase();
    var isbn = R.normIsbn(q);
    var all = R.catalogAll().filter(function (e) { return e.lang === lang; });
    if (!key) {
      // 아무것도 안 쳤을 때: 이 영역에서 최근에 읽은 책
      var recent = R.state.books.filter(function (b) { return b.lang === lang; })
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      var seen = {}, out = [];
      recent.forEach(function (b) {
        var k = R.titleKey(b.title);
        if (!k || seen[k] || out.length >= 6) return;
        seen[k] = 1;
        out.push({
          title: b.title, lang: b.lang, isbn: b.isbn, series: b.series, author: b.author,
          publisher: b.publisher, pages: b.pages, level: b.level, category: b.category,
          readCount: 0, lastDate: b.date
        });
      });
      return out;
    }
    var hits = [];
    all.forEach(function (e) {
      var t = String(e.title || '').toLowerCase();
      var tkey = R.titleKey(e.title);
      var score = 0;
      if (isbn && e.isbn === isbn) score = 120;
      else if (tkey === R.titleKey(q)) score = 100;
      else if (tkey.indexOf(R.titleKey(q)) === 0) score = 80;
      else if (t.indexOf(key) >= 0) score = 66;
      else if ([e.author, e.publisher, e.series, e.isbn].join(' ').toLowerCase().indexOf(key) >= 0) score = 40;
      if (!score) return;
      hits.push({ e: e, s: score + Math.min(9, e.readCount || 0) });
    });
    hits.sort(function (a, b) { return b.s - a.s || String(a.e.title).localeCompare(String(b.e.title), 'ko'); });
    return hits.slice(0, 12).map(function (h) {
      var e = h.e;
      return {
        title: e.title, lang: e.lang, isbn: e.isbn, series: e.series, author: e.author,
        publisher: e.publisher, pages: e.pages, level: e.level, category: e.category,
        readCount: e.readCount || 0, lastDate: e.lastDate || '',
        fromShelf: !!e.shelf
      };
    });
  }

  function bwListenLocal(q) {
    var key = String(q || '').trim().toLowerCase();
    var want = bwArea() === 'passive' ? 'passive' : 'focus';
    var seen = {}, out = [];
    R.state.listening.slice().sort(function (a, b) {
      var as = a.type === want ? 0 : 1, bs = b.type === want ? 0 : 1;
      return as - bs || String(b.date).localeCompare(String(a.date));
    })
      .forEach(function (l) {
        var t = String(l.title || '').trim();
        if (!t) return;
        var k = R.titleKey(t);
        if (!k || seen[k]) {
          if (k) seen[k].n += 1;
          return;
        }
        var row = { title: t, minutes: l.minutes || 0, date: l.date, n: 1 };
        seen[k] = row;
        out.push(row);
      });
    // 책장에 담긴 오디오 책 제목도 후보로 (아직 들은 기록이 없어도 바로 담을 수 있게)
    R.state.shelf.forEach(function (s) {
      if (!s.audio || !s.title) return;
      var k = R.titleKey(s.title);
      if (!k || seen[k]) return;
      var row = { title: s.title, minutes: 0, date: '', n: 0, shelf: true, fromShelf: true };
      seen[k] = row;
      out.push(row);
    });
    var list = out.filter(function (r) {
      if (!key) return true;
      return String(r.title).toLowerCase().indexOf(key) >= 0;
    });
    return list.slice(0, key ? 15 : 10);
  }

  function bwMergeItems() {
    var seen = {};
    var out = (bwState.local || []).slice();
    out.forEach(function (e) { var k = R.titleKey(e.title); if (k) seen[k] = 1; });
    (bwState.remote || []).forEach(function (e) {
      var k = R.titleKey(e.title);
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push(e);
    });
    bwState.items = out;
  }

  // 검색 결과에서 고른 단계는 잠시 기억해 둔다 — 화면을 다시 그려도 고른 값이 남아 있게
  function bwLevelKey(e) {
    if (!e) return '';
    var k = R.titleKey(e.title);
    return k ? k + '|' + (e.lang === 'en' ? 'en' : 'ko') : '';
  }
  function bwPickedLevel(e) {
    var k = bwLevelKey(e);
    if (k && bwState.levels[k] != null) return bwState.levels[k];
    return (e && e.level) ? R.normLevel(e.level, e.lang) : '';
  }
  function bwSetPickedLevel(e, val) {
    var k = bwLevelKey(e);
    if (k) bwState.levels[k] = String(val || '');
  }

  function bwResRow(e, i) {
    var meta = [e.author, e.publisher, e.pages ? e.pages + '쪽' : '', e.category].filter(Boolean).join(' | ');
    var bits = [];
    if (e.readCount) bits.push(e.readCount + '번 읽음');
    if (e.fromShelf) bits.push('내 책장');
    if (e.source) bits.push(e.source + '에서 찾음');
    var lang = e.lang === 'en' ? 'en' : 'ko';
    var lv = bwPickedLevel(e);
    // 단계는 여기서 바로 고른다. 비어 있으면 노란 테두리로 '아직 안 골랐다'를 보여 준다
    var lvSel = '<select class="bw-lvsel' + (lv ? '' : ' needs') + '" data-act="bw-lv" data-i="' + i + '"' +
        ' aria-label="' + R.esc(R.LANGS[lang]) + ' 단계">' +
        '<option value=""' + (lv ? '' : ' selected') + '>단계</option>' +
        R.LEVELS[lang].map(function (v) {
          return '<option value="' + R.esc(v) + '"' + (v === lv ? ' selected' : '') + '>' + R.esc(v) + '</option>';
        }).join('') +
      '</select>';
    var am = Number(e.audioMinutes) || R.lookupAudioMinutes(e.title) || 0;
    return '<div class="bw-res">' +
      '<div class="bw-res-main">' +
        '<div class="bw-res-t">' +
          R.esc(e.title) +
          (e.series ? ' <span class="bw-series">(' + R.esc(e.series) + ')</span>' : '') +
        '</div>' +
        (meta ? '<div class="bw-res-m">' + R.esc(meta) + '</div>' : '') +
        (bits.length ? '<div class="bw-res-s">' + R.esc(bits.join(' · ')) + '</div>' : '') +
        (am > 0 ? '<div class="bw-res-s">🎧 ' + R.esc(R.fmtMin(am)) + '</div>' : '') +
      '</div>' +
      '<div class="bw-res-acts">' + lvSel +
        '<button type="button" class="bw-add" data-act="bw-open" data-i="' + i + '">오늘 읽기</button>' +
      '</div>' +
    '</div>';
  }

  // 단계를 모른 채로 담지 않게, 담기 직전에 한 번만 고르게 한다 (모르면 '그냥 담기'도 있다)
  function bwLevelPickHtml() {
    var src = bwPick.src || {};
    var lang = bwPick.lang === 'en' ? 'en' : 'ko';
    return '<div class="bw-lvp">' +
      '<p class="bw-lvp-t">' + R.esc(src.title || '책 제목 없음') + '</p>' +
      '<p class="bw-lvp-h">단계(레벨)를 골라 주세요</p>' +
      '<p class="tiny muted">' + (lang === 'en' ? '영어책은 J1~J10' : '한글책은 JK0~JK10') +
        ' 단계로 담겨요. 모르면 그냥 담아도 돼요 — 나중에 수정할 수 있어요.</p>' +
      '<div class="bw-lvp-grid">' + R.LEVELS[lang].map(function (lv) {
        return '<button type="button" class="bw-lvp-btn" data-act="bw-level-pick" data-val="' + R.esc(lv) + '">' + R.esc(lv) + '</button>';
      }).join('') + '</div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn" data-act="close-sheet">취소</button>' +
        '<button type="button" class="btn primary" data-act="bw-level-pick" data-val="">단계 모름 · 그냥 담기</button>' +
      '</div>' +
    '</div>';
  }

  function bwAskLevel(src, lang) {
    bwPick.src = src || {};
    bwPick.lang = lang === 'en' ? 'en' : 'ko';
    openSheet('단계 고르기', bwLevelPickHtml(), 'bw-level');
  }

  function bwPickLevel(val) {
    var src = bwPick.src || {};
    var lang = bwPick.lang === 'en' ? 'en' : 'ko';
    var level = String(val || '');
    bwPick.src = null;
    var next = Object.assign({}, src, { lang: lang, level: level });
    bwSetPickedLevel(next, level);
    closeSheet();
    bwSaveBook(next);
  }

  function bwListenRow(e, i) {
    var meta = bwTitleMeta(e.title, e.lang || '');
    var bits = [];
    if (e.n) bits.push(e.n + '번 들음');
    if (e.minutes) bits.push('최근 ' + R.fmtMin(e.minutes));
    if (e.date) bits.push(R.fmtDateShort(e.date));
    if (e.category) bits.push(e.category);
    var lv = e.level || meta.level;
    var lvUp = String(lv || '').toUpperCase();
    var jd = /^JD\d{1,2}$/.test(String(e.level || '').toUpperCase()) ? String(e.level).toUpperCase() : '';
    if (lv) {
      var lvTxt = /^JD\d{1,2}$/.test(lvUp) ? '' : R.normLevel(lv, e.lang || meta.lang || 'ko');
      if (lvTxt) bits.push(lvTxt);
    }
    var pg = e.pages || meta.pages;
    if (pg) bits.push(pg + '쪽');
    var au = e.author || meta.author;
    if (au) bits.push(au);
    if (e.fromShelf) bits.push('내 책장');
    if (e.source) bits.push(e.source + '에서 찾음');
    var am = Number(e.audioMinutes) || meta.audioMinutes || R.lookupAudioMinutes(e.title) || 0;
    var icon = e.video ? '🎬' : (e.book ? '📖' : (bwArea() === 'passive' ? '🎵' : '🎧'));
    return '<div class="bw-res' + (e.video ? ' bw-res-video' : '') + '">' +
      '<div class="bw-res-main">' +
        '<div class="bw-res-t"><span class="bw-lv ls" aria-hidden="true">' + icon + '</span>' +
          (jd ? '<span class="bw-jd">[' + jd + ']</span> ' : '') + R.esc(e.title) + '</div>' +
        (bits.length ? '<div class="bw-res-m">' + R.esc(bits.join(' · ')) + '</div>' : '') +
        (am > 0 ? '<div class="bw-res-s">🎧 ' + R.esc(R.fmtMin(am)) + '</div>' : '') +
      '</div>' +
      '<button type="button" class="bw-add" data-act="bw-open" data-i="' + i + '">오늘 듣기</button>' +
    '</div>';
  }

  // 흘려듣기 영상 카탈로그(제목·JD단계·영역)에서 찾는다 — 'Emily' → [JD5] Emily's Wonder Lab
  function bwVideoItems(q) {
    if (!R.videoSearch) return [];
    return R.videoSearch(q, 8).map(function (v) {
      return { title: v.title, level: v.level, category: v.area || '', video: true, lang: 'en', n: 0, minutes: 0 };
    });
  }

  /* 집중듣기는 기록이 '제목'으로 남는다. 바코드를 찍거나 ISBN을 넣으면
     내 기록·책장·책 목록에서 그 책의 제목을 찾아 준다 (없으면 인터넷에 한 번 더 묻는다). */
  function bwFocusBookHits(q, isbn) {
    var key = String(q || '').trim().toLowerCase();
    if (!key) return [];
    var seen = {}, out = [];
    R.catalogAll().forEach(function (e) {
      var title = String(e.title || '').trim();
      if (!title) return;
      var hit = isbn ? (R.normIsbn(e.isbn) === isbn) : (title.toLowerCase().indexOf(key) >= 0);
      if (!hit) return;
      var k = R.titleKey(title);
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push({
        title: title, lang: e.lang, level: e.level, author: e.author, pages: e.pages,
        isbn: R.normIsbn(e.isbn), book: true, n: 0, minutes: 0,
        fromShelf: !!e.shelf, readCount: e.readCount || 0
      });
    });
    out.sort(function (a, b) {
      var ai = isbn && a.isbn === isbn ? 0 : 1, bi = isbn && b.isbn === isbn ? 0 : 1;
      return ai - bi || (b.fromShelf ? 1 : 0) - (a.fromShelf ? 1 : 0) || (b.readCount || 0) - (a.readCount || 0);
    });
    return out.slice(0, 8);
  }

  // 집중듣기 검색 결과 = 전에 들은 제목 + 그 책을 찾은 결과 + 인터넷에서 찾은 책
  // 흘려듣기 검색 결과 = 내 기록 + 영상 카탈로그(제목·JD단계·영역) + 책 목록에서 찾은 것
  function bwFocusItems(q) {
    var key = String(q || '').trim();
    var out = bwListenLocal(key);
    if (!key) return out;
    var isPassive = bwArea() === 'passive';
    var isbn = R.normIsbn(key);
    var seen = {};
    out.forEach(function (r) { var k = R.titleKey(r.title); if (k) seen[k] = 1; });
    var vids = [];
    if (isPassive) {
      bwVideoItems(key).forEach(function (v) {
        var k = R.titleKey(v.title);
        if (!k || seen[k]) return;
        seen[k] = 1;
        vids.push(v);
      });
    }
    var books = bwFocusBookHits(key, isbn).concat((bwState.focusRemote || []).map(function (r) {
      return {
        title: r.title, lang: r.lang, level: '', author: r.author, pages: r.pages,
        isbn: R.normIsbn(r.isbn), source: r.source, book: true, n: 0, minutes: 0
      };
    }));
    var fresh = [];
    books.forEach(function (b) {
      var k = R.titleKey(b.title);
      if (!k || seen[k]) return;
      seen[k] = 1;
      fresh.push(b);
    });
    var list = isbn ? fresh.concat(out) : out.concat(vids, fresh);
    return list.slice(0, 16);
  }

  // 인터넷(Google Books·Open Library·국립중앙도서관)에서 그 책을 한 번 더 찾아본다
  function bwFocusRemote(q) {
    var isbn = R.normIsbn(q);
    var nlKey = R.loadNlCert();
    var gbKey = R.loadGBooksKey();
    var jobs = [];
    var groups = { google: [], openlibrary: [], nl: [], nls: [] };
    function grab(key, url) {
      if (!url) return;
      jobs.push(fetchJson(url).then(function (data) {
        groups[key] = key === 'nl' ? R.parseNlSeoji(data, q)
          : key === 'nls' ? R.parseNlSearch(data, q)
            : key === 'google' ? R.parseGoogleBooks(data)
              : R.parseOpenLibrary(data);
        return groups[key];
      }).catch(function (err) {
        if (key === 'google' && err && /429/.test(String(err.message || ''))) bwState.rateLimited = true;
        return [];
      }));
    }
    if (isbn) {
      grab('openlibrary', R.openLibraryIsbnUrl(isbn));
      grab('google', R.googleBooksIsbnUrl(isbn, gbKey));
      if (nlKey) grab('nl', R.nlSeojiUrl(nlKey, { isbn: isbn }));
    } else {
      grab('openlibrary', R.openLibraryUrl(q));
      grab('google', R.googleBooksUrl(q, gbKey));
      if (nlKey) grab('nls', R.nlSearchUrl(nlKey, q));
    }
    if (!jobs.length) return;
    var seq = ++bwState.seq;
    bwState.loading = true;
    bwRenderResults();
    Promise.all(jobs).then(function () {
      if (seq !== bwState.seq) return;
      bwState.focusRemote = isbn
        ? R.mergeIsbnResults({ google: groups.google, openlibrary: groups.openlibrary, nl: groups.nl }, isbn, 6)
        : R.mergeSearchResults({ google: groups.google, openlibrary: groups.openlibrary, nls: groups.nls }, q, 6);
      bwState.loading = false;
      bwRenderResults();
    }).catch(function () {
      if (seq !== bwState.seq) return;
      bwState.loading = false;
      bwState.err = '인터넷에서 책 정보를 받지 못했어요. 내 기록·책장에서 찾은 것만 보여 드려요.';
      bwRenderResults();
    });
  }

  function bwResultsHtml(area) {
    var book = area === 'ko' || area === 'en';
    var q = String(ui.bwQ || '').trim();
    if (!book) {
      var lq = String(ui.bwQ || '').trim();
      var isPassiveArea = area === 'passive';
      var litems = (isPassiveArea && !lq) ? bwPassiveRecent() : bwFocusItems(lq);
      bwState.items = litems;
      var lout = '';
      var bookHit = litems.filter(function (r) { return r.book; }).length;
      if (isPassiveArea && !lq) {
        if (litems.length) {
          lout += '<div class="bw-rsec-h">※ 최근 흘려듣기 목록</div>' +
            '<div class="bwp-cards">' + litems.slice(0, 12).map(function (r, i) {
              var tm = r.minutes || 0;
              return '<button type="button" class="bwp-card" data-act="bw-open" data-i="' + i + '" aria-label="' + R.esc(r.title) + ' 입력">' +
                '<span class="bwp-thumb" aria-hidden="true">' + (r.media === 'audio' ? '🎧' : '🎬') + '</span>' +
                '<span class="bwp-t">' + R.esc(r.title) + '</span>' +
                '<span class="bwp-m">' + (tm ? R.esc(R.fmtMin(tm)) : '') + (r.n > 1 ? (tm ? ' · ' : '') + r.n + '번' : '') + '</span>' +
                '</button>';
            }).join('') + '</div>';
          lout += '<p class="bw-hint">최근 흘려듣기 카드를 누르면 그 제목으로 입력칸이 열려요.</p>';
        } else {
          lout += '<p class="bw-hint">아직 흘려듣기 기록이 없어요. 위 검색칸에 제목을 적고 <b>오늘 듣기</b>를 눌러 입력해 보세요.</p>';
        }
        if (bwState.err) lout += '<p class="bw-hint">' + R.esc(bwState.err) + '</p>';
        return lout;
      }
      if (litems.length) {
        var vidHit = litems.filter(function (r) { return r.video; }).length;
        var head = !lq ? '자주 듣는 제목'
          : vidHit ? '내 기록·영상 목록에서 찾은 제목 ' + litems.length + '개'
            : bookHit ? '책·내 기록에서 찾은 제목 ' + litems.length + '개'
              : '내 기록·책장에서 찾은 제목 ' + litems.length + '개';
        lout += '<div class="bw-rsec-h">' + head + '</div>' + litems.map(bwListenRow).join('');
      }
      if (bwState.loading) {
        lout += '<div class="bw-loading"><span class="dots"><i></i><i></i><i></i></span>인터넷에서 책 정보를 찾는 중입니다.</div>';
      }
      if (lq) {
        var isbnQ = R.normIsbn(lq);
        if (litems.length) {
          var mNow = Math.max(0, Math.round(Number(ui.bwListen.minutes) || 0));
          lout += '<p class="bw-hint">' + (mNow
            ? '위에서 고른 <b>' + R.fmtMin(mNow) + '</b>으로 담겨요. 다른 시간이면 위에서 바꿔 주세요.'
            : '먼저 위에서 <b>들린 시간</b>을 고르면 제목을 한 번에 담을 수 있어요.') + '</p>';
        } else if (!bwState.loading) {
          lout += '<div class="bw-nobook">' +
            '<p>' + (isbnQ
              ? '“' + R.esc(lq) + '” — 이 ISBN으로는 책을 찾지 못했어요. 제목 일부로 다시 찾아보거나 📷로 한 번 더 찍어 주세요.'
              : '“' + R.esc(lq) + '” — 목록에 없어도 바로 담을 수 있어요.') + '</p>' +
            (isbnQ ? isbnExtLinksHtml(isbnQ) : '') +
            (isbnQ ? '' : '<button type="button" class="bw-add wide" data-act="bw-add" data-i="-1">＋ 이 제목으로 ' + BW_LABEL[area] + ' 기록</button>') +
            (isbnQ && !R.loadNlCert()
              ? '<p class="bw-hint">한글책은 설정 → 🇰🇷 국립중앙도서관 책 정보에 인증키를 넣으면 ISBN만으로도 제목을 찾아요.</p>'
              : '') +
            (isbnQ && bwState.rateLimited && !R.loadGBooksKey()
              ? '<p class="bw-hint">Google Books가 지금 사용량 제한(429)에 걸렸어요. <b>설정 → 📘 Google Books 책 정보</b>에 무료 개인 API 키를 넣으면 ISBN만으로도 찾아요.</p>'
              : '') +
          '</div>';
        }
      } else if (!litems.length) {
        lout += '<p class="bw-hint">아직 들은 기록이 없어요. 위에 제목을 적고 <b>오늘 듣기</b>를 누르면 한 줄로 담기고, 📷로 책 바코드를 찍으면 그 책 제목을 찾아 줘요.</p>';
      }
      if (bwState.err) lout += '<p class="bw-hint">' + R.esc(bwState.err) + '</p>';
      if (lq) {
        lout += '<div class="bw-laddwrap">' +
          '<button type="button" class="bw-add wide bw-ladd" data-act="bw-listen-raw">+ "' + R.esc(lq) + '" 그대로 추가</button>' +
          '<p class="bw-hint">' + (area === 'passive'
            ? '목록에 없는 새 영상도 이 버튼으로 제목·JD 단계·영역·시간·평점을 골라 담을 수 있어요.'
            : '목록에 없는 책·오디오도 이 버튼으로 제목·J 단계·시간·평점을 골라 담을 수 있어요.') + '</p>' +
        '</div>';
      }
      lout += '<p class="bw-hint">' + (bwArea() === 'passive' ? '🎵' : '🎧') + ' 제목은 나중에 학습노트·통계에서 그대로 보여요.</p>';
      return lout;
    }

    if (!q) {
      var recent = bwLocal('');
      bwState.items = recent;
      var out = '';
      if (recent.length) {
        out += '<div class="bw-rsec-h">최근 읽은 책</div>' + recent.map(bwResRow).join('');
      }
      out += '<p class="bw-hint">' + (recent.length ? '한 번 더 읽은 책도 <b>오늘 읽기</b>로 바로 담겨요. ' : '') +
        '📷 책 뒤 바코드를 찍거나 ISBN을 넣고 검색하면 제목·지은이·쪽수까지 채워져요.</p>';
      return out;
    }

    var out2 = '';
    if (bwState.items.length) {
      out2 += '<div class="bw-rsec-h">검색 결과 ' + bwState.items.length + '권</div>' + bwState.items.map(bwResRow).join('');
    }
    if (bwState.loading) {
      out2 += '<div class="bw-loading"><span class="dots"><i></i><i></i><i></i></span>인터넷에서 책 정보를 찾는 중입니다.</div>';
    }
    if (!bwState.items.length && !bwState.loading) {
      var isbnMiss = R.normIsbn(q);
      var missNote = '';
      if (isbnMiss) {
        if (bwState.rateLimited) {
          missNote += R.loadGBooksKey()
            ? '<p class="bw-hint">Google Books가 오늘 <b>호출 한도(429)</b>를 넘었어요. 잠시 뒤 다시 찾아보거나 제목 일부로 찾아보세요.</p>'
            : '<p class="bw-hint">Google Books가 지금 <b>사용량 제한(429)</b>에 걸렸어요. <b>설정·백업 → 📘 Google Books 책 정보</b>에 무료 개인 API 키를 넣으면 바로 찾을 수 있어요.</p>';
        }
        missNote += '<p class="bw-hint">이 ISBN으로 못 찾았어요. 책 <b>제목 일부</b>를 검색칸에 넣어 다시 찾거나, 아래에 제목·쪽수만 한 번 적어 담아 두면 ISBN도 함께 저장돼 다음 스캔부터는 내 기록에서 바로 떠요.</p>';
      }
      out2 += '<div class="bw-nobook">' +
        '<p>“' + R.esc(q) + '” — 내 기록·책장·책 목록에서 찾지 못했어요.</p>' +
        missNote +
        (isbnMiss ? isbnExtLinksHtml(isbnMiss) : '') +
        '<div class="bw-nobook-acts">' +
          '<button type="button" class="bw-add" data-act="bw-search">🔍 인터넷에서 다시 찾기</button>' +
        '</div>' +
        bwFastAddHtml(q) +
      '</div>';
    }
    if (bwState.err) out2 += '<p class="bw-hint">' + R.esc(bwState.err) + '</p>';
    return out2;
  }

  // ISBN으로 0건일 때: 앱 밖(구글·알라딘)에서 그 ISBN을 바로 찾아보는 새 탭 링크
  //  · 책벌레 검색 결과(한글책·영어책·집중듣기·흘려듣기)와 책 추가·책장에 추가 창의 ISBN 안내에서 함께 쓴다
  function isbnExtLinksHtml(isbn) {
    var n = R.normIsbn(isbn);
    if (!n) return '';
    return '<span class="extlinks" role="group" aria-label="이 ISBN을 앱 밖에서 검색">' +
      '<a class="extlink" href="https://www.google.com/search?q=' + encodeURIComponent(n) + '" target="_blank" rel="noopener noreferrer">🌐 구글에서 이 ISBN 검색</a>' +
      '<a class="extlink subtle" href="https://www.aladin.co.kr/search/wsearchresult.aspx?SearchWord=' + encodeURIComponent(n) + '" target="_blank" rel="noopener noreferrer">알라딘 검색</a>' +
    '</span>';
  }

  // 찾는 책이 없을 때 그 자리에서 제목·단계·쪽수만 적어 바로 담는 칸
  function bwFastAddHtml(prefill) {
    var lang = bwArea() === 'en' ? 'en' : 'ko';
    return '<div class="bw-fastadd">' +
      '<div class="bw-fastadd-h">목록에 없어도 제목·단계·쪽수만 적고 바로 담을 수 있어요</div>' +
      '<input type="text" id="bwFastTitle" maxlength="120" value="' + R.esc(prefill || '') + '" placeholder="책 제목" aria-label="책 제목">' +
      '<div class="bw-fastadd-row">' +
        '<select id="bwFastLevel" aria-label="단계"><option value="">단계</option>' +
          R.LEVELS[lang].map(function (v) { return '<option value="' + R.esc(v) + '">' + R.esc(v) + '</option>'; }).join('') +
        '</select>' +
        '<input type="number" id="bwFastPages" inputmode="numeric" min="0" max="9999" placeholder="쪽수" aria-label="쪽수">' +
        '<button type="button" class="bw-add" data-act="bw-fast-add">바로 담기</button>' +
      '</div>' +
    '</div>';
  }

  function bwRenderResults() {
    var box = $('#bwResults');
    if (box) box.innerHTML = bwResultsHtml(bwArea());
  }

  // 한 글자 칠 때마다: 내 기록·책장·책 목록에서만 바로 찾는다 (인터넷은 🔍·Enter 로)
  function bwSearchLocal() {
    var area = bwArea();
    bwState.seq += 1;
    bwState.loading = false;
    bwState.err = '';
    if (area === 'focus' || area === 'passive') {
      bwState.focusRemote = [];
      bwState.items = bwFocusItems(ui.bwQ);
      bwRenderResults();
      return;
    }
    bwState.remote = [];
    bwState.local = bwLocal(ui.bwQ);
    bwMergeItems();
    bwRenderResults();
  }

  // 검색: 내 기록은 바로, 인터넷(Google Books·Open Library·국립중앙도서관)은 눌렀을 때 한 번 더
  function bwSearch() {
    var area = bwArea();
    var q = String(ui.bwQ || '').trim();
    ui.bwLastQ = q;
    ui.bwLastArea = q ? area : '';
    bwState.q = q;
    bwState.err = '';
    bwState.rateLimited = false;
    if (area === 'focus' || area === 'passive') {
      bwState.focusRemote = [];
      bwState.items = bwFocusItems(q);
      bwRenderResults();
      // 집중듣기는 책 제목이 필요하니, 바코드·ISBN이면 인터넷에 한 번 더 묻는다
      if (area === 'focus' && q) bwFocusRemote(q);
      return;
    }
    bwState.local = bwLocal(q);
    bwState.remote = [];
    bwMergeItems();
    if (!q) {
      bwState.loading = false;
      bwRenderResults();
      return;
    }
    var seq = ++bwState.seq;
    bwState.loading = true;
    bwRenderResults();

    var isbn = R.normIsbn(q);
    var nlKey = R.loadNlCert();
    var gbKey = R.loadGBooksKey();
    var jobs = [];
    var groups = { google: [], openlibrary: [], nl: [], nls: [] };
    function grab(key, url) {
      if (!url) return;
      jobs.push(fetchJson(url).then(function (data) {
        groups[key] = key === 'nl' ? R.parseNlSeoji(data, q)
          : key === 'nls' ? R.parseNlSearch(data, q)
            : key === 'google' ? R.parseGoogleBooks(data)
              : R.parseOpenLibrary(data);
        return groups[key];
      }).catch(function (err) {
        if (key === 'google' && err && /429/.test(String(err.message || ''))) bwState.rateLimited = true;
        return [];
      }));
    }
    if (isbn) {
      grab('openlibrary', R.openLibraryIsbnUrl(isbn));
      grab('google', R.googleBooksIsbnUrl(isbn, gbKey));
      if (nlKey) grab('nl', R.nlSeojiUrl(nlKey, { isbn: isbn }));
    } else {
      grab('openlibrary', R.openLibraryUrl(q));
      grab('google', R.googleBooksUrl(q, gbKey));
      if (nlKey) grab('nls', R.nlSearchUrl(nlKey, q));
    }

    if (!jobs.length) {
      bwState.loading = false;
      bwRenderResults();
      return;
    }
    Promise.all(jobs).then(function () {
      if (seq !== bwState.seq) return;
      bwState.remote = isbn
        ? R.mergeIsbnResults({ google: groups.google, openlibrary: groups.openlibrary, nl: groups.nl }, isbn, 8)
        : R.mergeSearchResults({ google: groups.google, openlibrary: groups.openlibrary, nls: groups.nls }, q, 8);
      bwState.loading = false;
      bwMergeItems();
      bwRenderResults();
    }).catch(function () {
      if (seq !== bwState.seq) return;
      bwState.loading = false;
      bwState.err = '인터넷에서 책 정보를 받지 못했어요. 내 기록·책장에서 찾은 것만 보여 드려요.';
      bwRenderResults();
    });
  }

  // 한 번 누르면 그 날짜로 바로 담긴다 (모달 없이!)
  function bwNewBook(src) {
    var area = bwArea();
    var lang = (src && (src.lang === 'ko' || src.lang === 'en')) ? src.lang : (area === 'en' ? 'en' : 'ko');
    var meta = R.matchCatalogMeta(src && src.title, lang) || {};
    var series = (src && src.series) || (meta.entry && meta.entry.series) || '';
    var book = R.normBook({
      lang: lang,
      isbn: (src && src.isbn) || '',
      title: (src && src.title) || String(ui.bwQ || '').trim(),
      series: series,
      author: (src && src.author) || '',
      publisher: (src && src.publisher) || '',
      pages: (src && src.pages) || meta.pages || 0,
      level: (src && src.level) || meta.level || '',
      category: (src && src.category) || meta.category || '',
      audioMinutes: (src && src.audioMinutes) || meta.audioMinutes || R.lookupAudioMinutes((src && src.title) || ui.bwQ || '') || 0,
      status: 'done', rating: 0, date: bwDate(), memo: ''
    });
    if (!book.title) { toast('책 제목이 비어 있어요'); return null; }
    R.state.books.push(book);
    if (!saveOrWarn()) return null;
    if (sharedUrl() && R.sharePref()) contributeBook(book);
    return book;
  }

  function bwSaveBook(src) {
    if (!bwNewBook(src)) return;
    render();
    toast('저장됨! 학습노트에서 불러올 수 있어요');
  }

  function bwSaveListen(title) {
    var area = bwArea();
    var minutes = Math.round(Number(ui.bwListen.minutes) || 0);
    var t = String(title == null ? ui.bwQ : title || '').trim();
    if (!minutes) {
      // 제목을 먼저 골랐어도 시간이 없으면 담기지 않는다 — 어느 칸을 채워야 하는지 보여 준다
      toast('들린 시간(분)을 먼저 골라 주세요');
      var mEl = $('#bwMinutes');
      if (mEl && mEl.focus) { try { mEl.focus(); } catch (e) { /* 무시 */ } }
      var mRow = document.querySelector('.bw-timerow');
      if (mRow && mRow.classList) mRow.classList.add('need');
      return;
    }
    if (!t) { toast('영상·오디오 제목을 적어 주세요'); return; }
    R.state.listening.push(R.normListening({
      type: area === 'passive' ? 'passive' : 'focus',
      minutes: minutes,
      title: t,
      date: bwDate(),
      rating: 0, memo: ''
    }));
    if (!saveOrWarn()) return;
    // 바코드(ISBN)로 찾은 책이면 찾은 제목을 검색칸에 남긴다 — 방금 담은 책을 그대로 보여 준다
    if (String(ui.bwQ || '').trim() !== t) {
      ui.bwQ = t;
      bwState.focusRemote = [];
      bwState.seq += 1;
    }
    render();
    toast('저장됨! 학습노트에서 불러올 수 있어요');
  }

  /* ── 읽은책 검색 · 읽은책 가져오기 ─────────── */

  function bwFindPanelHtml(area) {
    var book = area === 'ko' || area === 'en';
    return '<div class="bw-panel" id="bwFindPanel">' +
      '<div class="bw-panel-h"><b>' + (book ? '내가 읽은 책에서 찾기' : '전에 들은 제목 가져오기') + '</b>' +
        '<button type="button" class="link-btn" data-act="bw-find">닫기</button></div>' +
      '<div class="search-wrap"><input type="search" id="bwFindQ" value="' + R.esc(ui.bwFindQ) + '"' +
        ' placeholder="' + (book ? '제목·지은이로 찾기' : '제목으로 찾기') + '" aria-label="검색"></div>' +
      '<div class="bw-flist" id="bwFindList">' + bwFindRowsHtml(area) + '</div>' +
    '</div>';
  }

  function bwFindRowsHtml(area) {
    var book = area === 'ko' || area === 'en';
    var q = String(ui.bwFindQ || '').trim().toLowerCase();
    var rows = '';
    if (book) {
      var list = R.state.books.filter(function (b) { return b.lang === area; })
        .filter(function (b) {
          if (!q) return true;
          return [b.title, b.series, b.author, b.publisher, b.isbn].join(' ').toLowerCase().indexOf(q) >= 0;
        })
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })
        .slice(0, 12);
      rows = list.map(function (b) {
        return '<div class="bw-frow">' +
          '<div class="bw-fmain">' +
            '<div class="bw-ft">' + (b.level ? '<span class="bw-lv ' + (b.lang === 'en' ? 'en' : 'ko') + '">' + R.esc(b.level) + '</span>' : '') + R.esc(b.title) + '</div>' +
            '<div class="bw-fm">' + R.esc([b.author, b.pages ? b.pages + '쪽' : '', R.fmtDateShort(b.date)].filter(Boolean).join(' | ')) + '</div>' +
          '</div>' +
          '<button type="button" class="bw-add" data-act="bw-again" data-id="' + b.id + '">다시 읽기</button>' +
          '<button type="button" class="bw-ibtn" data-act="edit-book" data-id="' + b.id + '" aria-label="수정">✎</button>' +
        '</div>';
      }).join('');
      if (!list.length) rows = '<p class="bw-hint">' + (q ? '찾는 책이 없어요.' : '아직 읽은 책이 없어요.') + '</p>';
    } else {
      var titles = bwListenLocal(q).slice(0, 15);
      rows = titles.map(function (r) {
        return '<div class="bw-frow">' +
          '<div class="bw-fmain"><div class="bw-ft">' + R.esc(r.title) + '</div>' +
            '<div class="bw-fm">' + R.esc(r.n ? r.n + '번 들음' : '내 책장') + '</div></div>' +
          '<button type="button" class="bw-add" data-act="bw-pick-title" data-val="' + R.esc(r.title) + '">이 제목</button>' +
        '</div>';
      }).join('');
      if (!titles.length) rows = '<p class="bw-hint">가져올 제목이 없어요.</p>';
    }
    return rows;
  }

  function bwImportList() {
    var area = bwArea();
    var lang = bwIsBook() ? area : 'ko';
    var q = String(bwImport.q || '').trim().toLowerCase();
    var list = R.catalogAll().filter(function (e) {
      if (e.lang !== lang) return false;
      if (!e.shelf && !e.shared && !(e.sources || []).length) return false;
      if (q) {
        return [e.title, e.author, e.publisher, e.series, e.level].join(' ').toLowerCase().indexOf(q) >= 0;
      }
      return true;
    }).sort(function (a, b) {
      return (b.shelf ? 1 : 0) - (a.shelf ? 1 : 0) || String(a.title).localeCompare(String(b.title), 'ko');
    }).slice(0, 40);
    bwImport.items = list;
    return list.map(function (e, i) {
      var done = !!bwImport.added[R.titleKey(e.title) + '|' + (e.lang || '')];
      return '<div class="bw-frow">' +
        '<div class="bw-fmain">' +
          '<div class="bw-ft">' + (e.level ? '<span class="bw-lv ' + (e.lang === 'en' ? 'en' : 'ko') + '">' + R.esc(e.level) + '</span>' : '') + R.esc(e.title) + '</div>' +
          '<div class="bw-fm">' + R.esc([e.author, e.publisher, e.pages ? e.pages + '쪽' : '', e.shelf ? '내 책장' : ''].filter(Boolean).join(' | ')) + '</div>' +
        '</div>' +
        (done
          ? '<span class="bw-done">✓ 담음</span>'
          : '<button type="button" class="bw-add" data-act="bw-import-add" data-i="' + i + '">＋ 담기</button>') +
      '</div>';
    }).join('') || '<p class="bw-hint">' + (q ? '찾는 책이 없어요.' : '책장·책 목록에 담긴 책이 없어요.') + '</p>';
  }

  function bwImportSheetHtml() {
    return '<div class="bw-imp">' +
      '<p class="tiny muted">' + (bwIsBook() ? '내 책장·책 목록에서 골라 ' : '내 책장에서 골라 ') +
        R.fmtDateShort(bwDate()) + ' 읽은 기록으로 담아요.</p>' +
      '<div class="search-wrap"><input type="search" id="bwImportQ" value="' + R.esc(bwImport.q) + '"' +
        ' placeholder="제목·지은이 검색" aria-label="가져올 책 검색"></div>' +
      '<div class="bw-flist" id="bwImportList">' + bwImportList() + '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">닫기</button></div>' +
    '</div>';
  }

  function bwOpenImport() {
    bwImport.q = '';
    bwImport.added = {};
    openSheet('읽은책 가져오기', bwImportSheetHtml(), 'bw-import');
  }

  /* ── v71: 목록에서 체크 → 해당 날짜로 새 기록 일괄 입력 ───────────
     들은목록·읽은책목록에서 항목을 체크해 고른 날짜로 '새 기록'을 복제해 넣는다.
     원본 기록의 날짜는 그대로 두고, 새 id 의 기록을 하나 더 만든다. */
  var bwBulk = { area: '', ids: {} };

  function bwBulkInit(area) {
    if (bwBulk.area !== area) { bwBulk.area = area; bwBulk.ids = {}; }
  }
  function bwBulkReset() { bwBulk.area = ''; bwBulk.ids = {}; }
  function bwBulkHas(id) { return !!(id && bwBulk.ids[id]); }
  function bwBulkRecords(area) {
    var out = [];
    if (area === 'ko' || area === 'en') {
      R.state.books.forEach(function (b) { if (b.lang === area && bwBulk.ids[b.id]) out.push(b); });
    } else {
      var type = area === 'passive' ? 'passive' : 'focus';
      R.state.listening.forEach(function (l) { if (l.type === type && bwBulk.ids[l.id]) out.push(l); });
    }
    return out;
  }
  function bwBulkDateValue() {
    return R.isValidIso(ui.bwBulkDate) ? ui.bwBulkDate : R.todayStr();
  }
  function bwSelBoxHtml(id) {
    var on = bwBulkHas(id);
    return '<label class="bw-sel' + (on ? ' on' : '') + '" title="선택">' +
      '<input type="checkbox" data-bwsel="1" data-id="' + R.esc(id) + '"' + (on ? ' checked' : '') + ' aria-label="날짜로 입력할 항목 선택"></label>';
  }
  function bwBulkBarHtml(area) {
    var n = bwBulkRecords(area).length;
    if (!n) return '';
    var today = R.todayStr(), yest = R.shiftDays(today, -1), picked = bwBulkDateValue();
    return '<div class="bw-bulkbar" id="bwBulkBar" role="region" aria-label="선택한 항목을 날짜로 입력">' +
      '<div class="bw-bulk-r1">' +
        '<span class="bw-bulk-n"><b>' + n + '건</b> 선택됨</span>' +
        '<div class="bw-bulk-quick">' +
          '<button type="button" class="bw-bulk-chip' + (picked === today ? ' on' : '') + '" data-act="bw-bulk-date" data-val="' + today + '">오늘</button>' +
          '<button type="button" class="bw-bulk-chip' + (picked === yest ? ' on' : '') + '" data-act="bw-bulk-date" data-val="' + yest + '">어제</button>' +
        '</div>' +
        '<input type="date" id="bwBulkDate" class="bw-bulk-date" value="' + R.esc(picked) + '" aria-label="입력할 날짜">' +
      '</div>' +
      '<div class="bw-bulk-r2">' +
        '<button type="button" class="btn bw-bulk-clear" data-act="bw-bulk-clear">선택 해제</button>' +
        '<button type="button" class="btn primary bw-bulk-go" data-act="bw-bulk-apply">선택한 날짜로 입력</button>' +
      '</div>' +
    '</div>';
  }
  function bwBulkBodyClass() {
    if (document.body && document.body.classList) document.body.classList.toggle('bw-bulk-open', !!$('#bwBulkBar'));
  }
  // 체크가 바뀔 때 — 목록 전체를 다시 그리지 않고 체크 표시·하단 액션 바만 갱신
  function refreshBwBulkUi() {
    var area = bwArea();
    var host = $('#bwBulkHost');
    if (host) host.innerHTML = bwBulkBarHtml(area);
    $$('#bwListWrap .bw-row').forEach(function (row) {
      var inp = row.querySelector('input[data-bwsel]');
      if (!inp) return;
      var on = bwBulkHas(inp.getAttribute('data-id'));
      inp.checked = on;
      var lb = inp.closest ? inp.closest('.bw-sel') : null;
      if (lb) lb.classList.toggle('on', on);
      row.classList.toggle('sel', on);
    });
    bwBulkBodyClass();
  }
  function bwBulkApply() {
    var area = bwArea();
    var date = bwBulkDateValue();
    var picked = bwBulkRecords(area);
    if (!picked.length) { toast('먼저 항목을 체크해 주세요'); return; }
    var isBook = area === 'ko' || area === 'en';
    var made = 0, again = 0;
    picked.forEach(function (src) {
      var key = R.titleKey(src.title);
      if (isBook) {
        var bhad = R.state.books.some(function (b) { return b.lang === src.lang && b.date === date && R.titleKey(b.title) === key; });
        var bcopy = R.normBook(Object.assign({}, src, { id: undefined, date: date, status: 'done', extId: '', extSig: '' }));
        R.state.books.push(bcopy);
        if (bhad) again += 1;
      } else {
        var lhad = R.state.listening.some(function (l) { return l.type === src.type && l.date === date && R.titleKey(l.title) === key; });
        var lcopy = R.normListening(Object.assign({}, src, { id: undefined, date: date, extId: '', extSig: '' }));
        R.state.listening.push(lcopy);
        if (lhad) again += 1;
      }
      made += 1;
    });
    if (!saveOrWarn()) return;
    bwBulk.ids = {};
    ui.bwBulkDate = '';
    // 넣은 날짜가 지금 기간 필터 밖이면 전체로 바꿔 새 기록이 바로 보이게
    if (!bwInRange(date, bwWhenRange())) ui.bwWhen = 'all';
    render();
    toast('✅ ' + date + '에 ' + made + '건 입력했어요!' + (again ? ' (그날 이미 있던 ' + again + '건은 한 번 더 담았어요)' : ''));
  }

  /* ── 읽은책목록 · 들은목록 ───────────────── */

  function bwListHtml(area) {
    return (area === 'ko' || area === 'en') ? bwBookListHtml(area) : bwListenListHtml(area);
  }

  // 읽은책목록 위의 기간 칩 — 오늘 · D-1 · D-2 · D-3 · 1주일 · 직접 고른 기간
  function bwWhenRange() {
    var t = R.todayStr();
    var w = ui.bwWhen || 'all';
    if (w === 'today') return [t, t];
    if (w === 'd1') return [R.shiftDays(t, -1), R.shiftDays(t, -1)];
    if (w === 'd2') return [R.shiftDays(t, -2), R.shiftDays(t, -2)];
    if (w === 'd3') return [R.shiftDays(t, -3), R.shiftDays(t, -3)];
    if (w === 'week') return [R.shiftDays(t, -6), t];
    if (w === 'range') {
      var a = R.isValidIso(ui.bwFrom) ? ui.bwFrom : '';
      var b = R.isValidIso(ui.bwTo) ? ui.bwTo : '';
      if (a && b && a > b) { var tmp = a; a = b; b = tmp; }
      return [a, b];
    }
    return ['', ''];
  }

  function bwInRange(iso, range) {
    var d = String(iso || '');
    if (!range[0] && !range[1]) return true;
    if (range[0] && d < range[0]) return false;
    if (range[1] && d > range[1]) return false;
    return true;
  }

  function bwWhenChips() {
    var w = ui.bwWhen || 'all';
    var items = [['all', '전체'], ['today', '오늘'], ['d1', 'D-1'], ['d2', 'D-2'], ['d3', 'D-3'], ['week', '1주일'], ['range', '기간']];
    return '<div class="bw-when">' +
        items.map(function (it) {
          return '<button type="button" class="bw-dchip' + (w === it[0] ? ' on' : '') + '" data-act="bw-when" data-val="' + it[0] + '">' + it[1] + '</button>';
        }).join('') +
        (w === 'range'
          ? '<span class="bw-range">' +
            '<input type="date" id="bwFrom" value="' + R.esc(R.isValidIso(ui.bwFrom) ? ui.bwFrom : '') + '" aria-label="기간 시작일">' +
            '<span>~</span>' +
            '<input type="date" id="bwTo" value="' + R.esc(R.isValidIso(ui.bwTo) ? ui.bwTo : '') + '" aria-label="기간 끝일">' +
          '</span>'
          : '') +
      '</div>';
  }

  function bwBookPack(lang) {
    var q = String(ui.bwListQ || '').trim().toLowerCase();
    var lv = ui.bwListLevel || '';
    var range = bwWhenRange();
    var all = R.state.books.filter(function (b) { return b.lang === lang; });
    var list = all.filter(function (b) {
      if (lv && b.level !== lv) return false;
      if (!bwInRange(b.date, range)) return false;
      if (!q) return true;
      return [b.title, b.series, b.author, b.publisher, b.isbn, b.level].join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(bookSorter());
    var limit = Math.max(1, ui.bwTake || 20);
    var shown = list.slice(0, limit);
    var rows = shown.length
      ? (shown.map(bwBookRow).join('') +
        (list.length > shown.length
          ? '<div class="bw-more"><button type="button" class="btn" data-act="bw-more">더 보기 (' + (list.length - shown.length) + '권 남음)</button></div>'
          : ''))
      : emptyBox('📚', all.length ? '조건에 맞는 책이 없어요. 검색어나 단계를 바꿔 보세요.'
        : '아직 담긴 ' + R.LANGS[lang] + '이 없어요. <b>입력</b>에서 한 권 담아 보세요.');
    return {
      rows: rows,
      count: list.length === all.length ? '모두 ' + all.length + '권' : list.length + '권 / 전체 ' + all.length + '권'
    };
  }

  function bwBookBar(lang) {
    var lv = ui.bwListLevel || '';
    var levelOpts = '<option value="">단계 전체</option>' + R.LEVELS[lang].map(function (v) {
      return '<option value="' + R.esc(v) + '"' + (v === lv ? ' selected' : '') + '>' + R.esc(v) + '</option>';
    }).join('');
    return bwWhenChips() +
      '<div class="bw-lbar">' +
        '<div class="search-wrap">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input type="search" id="bwListQ" value="' + R.esc(ui.bwListQ) + '" placeholder="제목·지은이·출판사 검색" aria-label="읽은책 검색">' +
        '</div>' +
        '<select id="bwListLevel" aria-label="단계">' + levelOpts + '</select>' +
      '</div>' +
      '<div class="bw-lbar2">' +
        '<label class="bw-chk"><input type="checkbox" id="bwLimit100"' + (ui.bwTake >= 100 ? ' checked' : '') + '> 100개씩보기</label>' +
        '<div class="bw-sorts">' + BW_SORTS.map(function (s) {
          return '<button type="button" class="bw-sort' + (ui.bookSort === s[0] ? ' on' : '') + '"' +
            ' data-act="book-sort" data-val="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</div>' +
      '</div>';
  }

  function bwBookListHtml(lang) {
    bwBulkInit(lang);
    var pack = bwBookPack(lang);
    return bwBookBar(lang) +
      '<div class="bw-count" id="bwListCount">' + pack.count + '</div>' +
      '<div class="bw-list" id="bwListWrap">' + pack.rows + '</div>' +
      '<div id="bwBulkHost">' + bwBulkBarHtml(lang) + '</div>';
  }

  function bwDateShort(iso) {
    if (!R.isValidIso(iso)) return '';
    var p = iso.split('-');
    return p[0].slice(2) + '-' + p[1] + '-' + p[2];
  }

  function bwRateFace(v) {
    var r = R.RATES.filter(function (x) { return x.v === Number(v); })[0];
    if (!r) return '';
    return '<span class="bw-rate" aria-label="별점 ' + Number(v) + '점" title="' + R.esc(r.label) + '">' + r.face + '<b>' + Number(v) + '</b></span>';
  }

  function bwBookRow(b) {
    var hl = b.highlight === true;
    var meta = [b.author, b.publisher].filter(Boolean).join(' | ');
    var reading = b.status === 'reading';
    return '<div class="bw-row' + (bwBulkHas(b.id) ? ' sel' : '') + '">' +
      bwSelBoxHtml(b.id) +
      '<div class="bw-row-main">' +
        '<div class="bw-row-t">' +
          (b.level ? '<span class="bw-lv ' + (b.lang === 'en' ? 'en' : 'ko') + '">' + R.esc(b.level) + '</span>' : '') +
          '<span class="bw-tt' + (hl ? ' marked' : '') + '">' + R.esc(b.title || '제목 없음') + '</span>' +
          (b.series ? ' <span class="bw-series">(' + R.esc(b.series) + ')</span>' : '') +
        '</div>' +
        (meta ? '<div class="bw-row-m">' + R.esc(meta) + '</div>' : '') +
      '</div>' +
      '<div class="bw-row-side">' +
        (reading ? '<span class="bw-reading-tag">읽는중</span>' : '<span class="d">' + R.esc(bwDateShort(b.date)) + '</span>') +
        '<span class="p">' + (b.pages ? b.pages + '쪽' : '&nbsp;') + '</span>' +
        (b.rating ? bwRateFace(b.rating) : '') +
      '</div>' +
      '<div class="bw-row-acts">' +
        '<button type="button" class="bw-ibtn hlbtn' + (hl ? ' on' : '') + '" data-act="bw-hl" data-id="' + b.id + '"' +
          ' aria-pressed="' + hl + '" aria-label="형광펜" title="형광펜">🖍</button>' +
        '<button type="button" class="bw-ibtn" data-act="bw-again" data-id="' + b.id + '" aria-label="다시 읽기" title="다시 읽기">↻</button>' +
        '<button type="button" class="bw-ibtn" data-act="edit-book" data-id="' + b.id + '" aria-label="수정" title="수정">✎</button>' +
      '</div>' +
    '</div>';
  }

  function bwListenPack(area) {
    var type = area === 'passive' ? 'passive' : 'focus';
    // v71: minutes 가 0으로 저장된 기록도 항목 초에서 되살려 보여 준다
    var lm = function (l) { return R.listeningMinutesOf ? R.listeningMinutesOf(l) : (l.minutes || 0); };
    var q = String(ui.bwListQ || '').trim().toLowerCase();
    var range = bwWhenRange();
    var all = R.state.listening.filter(function (l) { return l.type === type; });
    var list = all.filter(function (l) {
      if (!bwInRange(l.date, range)) return false;
      if (!q) return true;
      return [l.title, l.memo, l.date].join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || lm(b) - lm(a); });
    var limit = Math.max(1, ui.bwTake || 20);
    var shown = list.slice(0, limit);
    var total = R.sum(all, lm);
    var rows = shown.length
      ? (shown.map(function (l) {
        var jd = /^JD\d{1,2}$/.test(String(l.level || '').toUpperCase()) ? String(l.level).toUpperCase() : '';
        return '<div class="bw-row' + (bwBulkHas(l.id) ? ' sel' : '') + '">' +
          bwSelBoxHtml(l.id) +
          '<div class="bw-row-main">' +
            '<div class="bw-row-t"><span class="bw-lv ls" aria-hidden="true">' + (l.type === 'passive' ? '🎵' : '🎧') + '</span>' +
              (jd ? '<span class="bw-jd">[' + jd + ']</span> ' : '') +
              '<span class="bw-tt">' + R.esc(l.title || '제목 없음') + '</span></div>' +
            (l.memo ? '<div class="bw-row-m">' + R.esc(l.memo) + '</div>' : '') +
          '</div>' +
          '<div class="bw-row-side">' +
            '<span class="d">' + R.esc(bwDateShort(l.date)) + '</span>' +
            '<span class="p">' + R.esc(R.fmtMin(lm(l))) + '</span>' +
            (l.rating ? bwRateFace(l.rating) : '') +
          '</div>' +
          '<div class="bw-row-acts">' +
            '<button type="button" class="bw-ibtn" data-act="edit-listen" data-id="' + l.id + '" aria-label="수정" title="수정">✎</button>' +
            '<button type="button" class="bw-ibtn" data-act="del-listen" data-id="' + l.id + '" aria-label="삭제">🗑</button>' +
          '</div>' +
        '</div>';
      }).join('') +
        (list.length > shown.length
          ? '<div class="bw-more"><button type="button" class="btn" data-act="bw-more">더 보기 (' + (list.length - shown.length) + '건 남음)</button></div>'
          : ''))
      : emptyBox('🎧', all.length ? '조건에 맞는 기록이 없어요.' : '아직 ' + BW_LABEL[area] + ' 기록이 없어요. <b>입력</b>에서 한 줄 담아 보세요.');
    return {
      rows: rows,
      count: list.length === all.length
        ? '모두 ' + all.length + '건 · ' + R.fmtMinShort(total)
        : list.length + '건 / 전체 ' + all.length + '건'
    };
  }

  function bwListenListHtml(area) {
    bwBulkInit(area);
    var pack = bwListenPack(area);
    return bwWhenChips() +
      '<div class="bw-lbar">' +
        '<div class="search-wrap">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input type="search" id="bwListQ" value="' + R.esc(ui.bwListQ) + '" placeholder="제목·메모 검색" aria-label="들은 기록 검색">' +
        '</div>' +
      '</div>' +
      '<div class="bw-lbar2">' +
        '<label class="bw-chk"><input type="checkbox" id="bwLimit100"' + (ui.bwTake >= 100 ? ' checked' : '') + '> 100개씩보기</label>' +
      '</div>' +
      '<div class="bw-count" id="bwListCount">' + pack.count + '</div>' +
      '<div class="bw-list" id="bwListWrap">' + pack.rows + '</div>' +
      '<div id="bwBulkHost">' + bwBulkBarHtml(area) + '</div>';
  }

  // 목록 안에서만 다시 그린다 (검색어를 칠 때 화면이 통째로 바뀌지 않게)
  function refreshBwList() {
    var wrap = $('#bwListWrap');
    if (!wrap) { render(); return; }
    var area = bwArea();
    var pack = (area === 'ko' || area === 'en') ? bwBookPack(area) : bwListenPack(area);
    wrap.innerHTML = pack.rows;
    var cnt = $('#bwListCount');
    if (cnt) cnt.textContent = pack.count;
  }

  /* ── My기록 ───────────────────────────
     집중듣기 · 영어책 · 한글책 · 흘려듣기 모두 같은 틀을 쓴다:
     학년도 드롭다운 → 3월~2월 월별 막대(우리 목표 기준선과 나란히 비교) → 단계별 표 → 영역별/종류별 표.
     숫자는 모두 이 기기의 기록에서 그때그때 집계한다(개인 기록을 코드에 적어 두지 않는다).
     외부 통계와는 비교하지 않고, 사용자가 직접 적는 '우리 목표 기준선'만 견준다. */

  function bwMyHtml(area) {
    if (area === 'passive') return bwPassiveMyHtml();
    if (area === 'focus') return bwFocusMyHtml();
    return bwBookMyHtml(area === 'en' ? 'en' : 'ko');
  }

  var BW_BASE_KEY = 'readingPortfolio.bwmyBaseline.v1';
  var BW_METRIC_KEY = 'readingPortfolio.bwmyMetric.v1';

  function bwZero12() { var a = []; for (var i = 0; i < 12; i++) a.push(0); return a; }
  function bwSumArr(arr) { return (arr || []).reduce(function (a, b) { return a + b; }, 0); }

  // 탭별로 고른 월별 보기 기준 — 집중듣기는 시간/건수, 영어책·한글책은 쪽수/권수, 흘려듣기는 시간
  function bwMetricsOf(area) {
    if (area === 'focus') return [['time', '시간'], ['count', '건수']];
    if (area === 'en' || area === 'ko') return [['pages', '쪽수'], ['books', '권수']];
    return [['time', '시간']];
  }
  function bwMetricLabel(metric) {
    return metric === 'count' ? '건수' : metric === 'pages' ? '쪽수' : metric === 'books' ? '권수' : '시간';
  }
  function bwMetricUnit(metric) {
    return metric === 'time' ? '분' : metric === 'count' ? '건' : metric === 'pages' ? '쪽' : metric === 'books' ? '권' : '';
  }
  function bwMetricAll() {
    try { var raw = localStorage.getItem(BW_METRIC_KEY); var d = raw ? JSON.parse(raw) : {}; return (d && typeof d === 'object') ? d : {}; } catch (e) { return {}; }
  }
  function bwMetricOf(area) {
    var defs = bwMetricsOf(area);
    var cur = bwMetricAll()[area];
    var ok = defs.some(function (m) { return m[0] === cur; });
    return ok ? cur : defs[0][0];
  }
  function bwMetricSet(area, val) {
    var all = bwMetricAll(); all[area] = val;
    try { localStorage.setItem(BW_METRIC_KEY, JSON.stringify(all)); } catch (e) { /* 못 저장해도 화면은 그대로 */ }
  }

  /* 우리 목표 기준선 — 월마다(3월~2월) 우리가 정한 목표 수치. 탭·보기 기준별로 따로 저장(localStorage).
     단위: 시간은 '분'(막대는 초로 바꿔 그림), 나머지는 쪽·권·건 그대로. */
  function bwBaseAll() {
    try { var raw = localStorage.getItem(BW_BASE_KEY); var d = raw ? JSON.parse(raw) : {}; return (d && typeof d === 'object') ? d : {}; } catch (e) { return {}; }
  }
  function bwBaseFor(area, metric) {
    var t = (bwBaseAll()[area] || {})[metric];
    var out = [];
    for (var i = 0; i < 12; i++) out.push(Math.max(0, Math.round(Number(t && t[i]) || 0)));
    return out;
  }
  function bwBaseSave(area, metric, arr) {
    var all = bwBaseAll();
    if (!all[area] || typeof all[area] !== 'object') all[area] = {};
    all[area][metric] = arr.map(function (v) { return Math.max(0, Math.round(Number(v) || 0)); });
    try { localStorage.setItem(BW_BASE_KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
  }

  function bwMyYearList(rows) {
    var curY = R.academicYearOf(R.todayStr());
    var ys = {}; ys[curY] = 1;
    (rows || []).forEach(function (r) { if (r && R.isValidIso(r.date)) ys[R.academicYearOf(r.date)] = 1; });
    return Object.keys(ys).map(Number).sort(function (a, b) { return b - a; });
  }
  function bwMyYearPick(yList) {
    var curY = R.academicYearOf(R.todayStr());
    var y = Number(ui.bwMyYear) || curY;
    return yList.indexOf(y) >= 0 ? y : curY;
  }
  function bwMyYearSelectHtml(yList, year) {
    return '<label class="bwmy-year"><span>학년도</span>' +
      '<select id="bwMyYear" aria-label="학년도 선택">' +
        yList.map(function (y) {
          return '<option value="' + y + '"' + (y === year ? ' selected' : '') + '>' + y + '학년도 (' + y + '.3 ~ ' + (y + 1) + '.2)</option>';
        }).join('') +
      '</select></label>';
  }

  function bwAyMonths(year) {
    var out = [];
    for (var i = 0; i < 12; i++) {
      var m = ((3 + i - 1) % 12) + 1;
      var y = m >= 3 ? year : year + 1;
      out.push({ ym: y + '-' + (m < 10 ? '0' : '') + m, y: y, m: m, label: m + '월', days: new Date(y, m, 0).getDate() });
    }
    return out;
  }

  // '5h53m' · '42m' · '-' (0이면 -)
  function bwFmtHm(sec) {
    var s = Math.round(Number(sec) || 0);
    if (s <= 0) return '-';
    var m = Math.round(s / 60);
    if (m < 60) return m + 'm';
    var h = Math.floor(m / 60), mm = m % 60;
    return h + 'h' + (mm ? (mm < 10 ? '0' : '') + mm + 'm' : '');
  }

  // 월별 막대 — 내 기록 막대 옆에 '우리 목표 기준선' 막대를 나란히 세운다(기준선을 적은 달만)
  function bwMyChartHtml(months, vals, opt) {
    opt = opt || {};
    var bases = opt.baseVals || null;
    var hasBase = false;
    if (bases) for (var j = 0; j < 12; j++) if ((bases[j] || 0) > 0) hasBase = true;
    var max = Math.max.apply(null, (vals || []).concat(bases || []).concat([1]));
    var fmt = opt.fmt || function (v) { return String(v); };
    var bfmt = opt.baseFmt || fmt;
    return '<div class="bwmy-chart' + (hasBase ? ' has-base' : '') + '" role="img" aria-label="' + R.esc(opt.aria || '월별 막대그래프') + '">' +
      months.map(function (mo, i) {
        var v = Number(vals[i]) || 0;
        var b = bases ? (Number(bases[i]) || 0) : 0;
        var h = v > 0 ? Math.max(4, Math.round(v / max * 100)) : 0;
        var bh = b > 0 ? Math.max(4, Math.round(b / max * 100)) : 0;
        var tip = mo.y + '년 ' + mo.m + '월 · ' + (v > 0 ? fmt(v) : '기록 없음') + (b > 0 ? ' · 목표 ' + bfmt(b) : '');
        return '<div class="bwmy-col' + (v > 0 ? ' on' : '') + (b > 0 ? ' has-base' : '') + '" title="' + R.esc(tip) + '">' +
          '<div class="bwmy-v">' + (v > 0 ? '<span>' + R.esc(fmt(v)) + '</span>' : '') + '</div>' +
          '<div class="bwmy-track">' +
            '<i class="bwmy-act" style="height:' + h + '%"></i>' +
            (hasBase ? (b > 0 ? '<i class="bwmy-base" style="height:' + bh + '%"></i>' : '<i class="bwmy-base none"></i>') : '') +
          '</div>' +
          '<div class="bwmy-m">' + mo.label + '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function bwChartLegendHtml(hasBase) {
    if (!hasBase) return '';
    return '<div class="bwmy-legend"><span><i class="act"></i>내 기록</span><span><i class="base"></i>우리 목표 기준선</span></div>';
  }

  // '우리 목표 기준선' 카드 — 보기 모드에서는 월별 값 칩, 편집 모드에서는 3월~2월 입력칸
  function bwBaseCardHtml(area, metric, months, baseArr) {
    var editing = ui.bwMyBaseEdit === area;
    var unit = bwMetricUnit(metric);
    var setN = (baseArr || []).filter(function (v) { return v > 0; }).length;
    var cells = months.map(function (mo, i) {
      var v = baseArr[i] || 0;
      if (editing) {
        return '<label class="bwmy-bf"><span>' + mo.label + '</span>' +
          '<input type="number" inputmode="numeric" min="0" max="99999" data-bwmy-base="' + i + '" value="' + (v || '') + '" aria-label="' + mo.m + '월 목표 기준선"></label>';
      }
      return '<span class="bwmy-bp' + (v > 0 ? ' on' : '') + '"><b>' + mo.label + '</b> ' + (v > 0 ? R.esc(v.toLocaleString() + unit) : '–') + '</span>';
    }).join('');
    return '<div class="card bwmy-card bwmy-basecard" id="bwMyBaseCard">' +
      '<div class="card-title"><h3>■ 우리 목표 기준선</h3>' +
        (editing
          ? '<span class="bwmy-btns"><button type="button" class="btn small primary" data-act="bwmy-base-save">저장</button>' +
            '<button type="button" class="btn small" data-act="bwmy-base-close">닫기</button></span>'
          : '<button type="button" class="btn small" data-act="bwmy-base-edit">목표 기준선 편집</button>') +
      '</div>' +
      '<p class="tiny muted bwmy-sub">월마다 우리가 정한 목표 수치(지난달 기록·목표 분량 등)를 적어 두면 월별 막대 옆에 나란히 보여 줘요. ' +
        '다른 사람이나 외부 통계와는 비교하지 않아요. · 단위: ' + unit + (setN ? ' · 저장한 달 ' + setN + '개' : ' · 아직 정한 기준선이 없어요') + '</p>' +
      (editing
        ? '<div class="bwmy-basegrid" id="bwMyBaseForm">' + cells + '</div>' +
          '<div class="bwmy-baseacts"><span class="tiny muted">비워 두면 그 달은 기준선 없음</span>' +
            '<button type="button" class="link-btn" data-act="bwmy-base-clear">모두 지우기</button></div>'
        : '<div class="bwmy-basepills">' + cells + '</div>') +
    '</div>';
  }

  function bwPassiveTableHtml(data, rowDefs, byMap, footing, opts) {
    opts = opts || {};
    var fmt = opts.fmt || bwFmtHm;
    var totalHead = opts.totalHead || '계<br>(시간)';
    var months = data.months;
    var years = [];
    months.forEach(function (mo) {
      var last = years[years.length - 1];
      if (!last || last.y !== mo.y) years.push({ y: mo.y, n: 1 }); else last.n += 1;
    });
    function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }
    var head = '<tr><th rowspan="2">' + (footing.label) + '</th>' +
        years.map(function (yy) { return '<th colspan="' + yy.n + '">' + yy.y + '년</th>'; }).join('') +
        '<th rowspan="2">' + totalHead + '</th></tr>' +
      '<tr>' + months.map(function (mo) { return '<th>' + mo.label + '</th>'; }).join('') + '</tr>';
    var body = rowDefs.map(function (rd) {
      var arr = byMap[rd.key] || [];
      var tot = sum(arr);
      return '<tr><th>' + R.esc(rd.label) + '</th>' +
        months.map(function (mo, i) {
          var sec = arr[i] || 0;
          return sec > 0 ? '<td class="n">' + fmt(sec) + '</td>' : '<td class="z">-</td>';
        }).join('') +
        '<td class="sum">' + (tot > 0 ? fmt(tot) : '-') + '</td></tr>';
    }).join('');
    var foot = footing.rows.map(function (fr) {
      return '<tr class="' + (fr.cls || 'sum') + '"><th>' + R.esc(fr.label) + '</th>' +
        fr.cells.map(function (v) { return '<td' + (v.cls ? ' class="' + v.cls + '"' : '') + '>' + v.txt + '</td>'; }).join('') +
        '<td class="sum">' + (fr.total || '-') + '</td></tr>';
    }).join('');
    return '<div class="bw-tblwrap bwmy-tbl"><table><thead>' + head + '</thead><tbody>' + body + foot + '</tbody></table></div>';
  }

  /* ── 흘려듣기 My기록 ─────────────────────────
     학년도(3월~다음 해 2월)의 흘려듣기 시간을 월별 막대 · 단계별(JD10~JD1·JD-) · 영역별 표로 모은다.
     숫자는 모두 이 기기의 들은목록(state.listening 의 passive 기록 — 직접 입력 + 외부 흘려듣기 TV 에서 온 items)에서
     그때그때 집계한다(개인 기록을 코드에 적어 두지 않는다). */

  function bwPassiveData(year) {
    var months = bwAyMonths(year);
    var idxByYm = {};
    months.forEach(function (mo, i) { idxByYm[mo.ym] = i; });
    var levels = ['JD10', 'JD9', 'JD8', 'JD7', 'JD6', 'JD5', 'JD4', 'JD3', 'JD2', 'JD1', 'JD-'];
    var areas = (R.ENJOY_AREAS || []).slice();
    function zero() { var a = []; for (var i = 0; i < 12; i++) a.push(0); return a; }
    var data = { months: months, levels: levels, areas: areas, byLevel: {}, byArea: {}, other: zero(), total: zero(), count: 0 };
    levels.forEach(function (lv) { data.byLevel[lv] = zero(); });
    areas.forEach(function (ar) { data.byArea[ar] = zero(); });
    (R.state.listening || []).forEach(function (l) {
      if (!l || l.type !== 'passive') return;
      var i = idxByYm[R.monthKey(l.date)];
      if (i == null) return;
      data.count += 1;
      var items = (l.items && l.items.length) ? l.items : null;
      var area = (l.category && areas.indexOf(l.category) >= 0) ? l.category : '';
      function add(lv, sec) {
        if (!(sec > 0)) return;
        if (levels.indexOf(lv) < 0) lv = 'JD-';
        data.byLevel[lv][i] += sec;
        data.total[i] += sec;
        if (area) data.byArea[area][i] += sec; else data.other[i] += sec;
      }
      if (items) {
        items.forEach(function (it) {
          var lv = (it.level && it.level !== 'ADD') ? String(it.level).toUpperCase() : 'JD-';
          add(lv, Number(it.seconds) || 0);
        });
      } else {
        var lv2 = (l.level && /^JD\d{1,2}$/.test(l.level)) ? l.level : 'JD-';
        add(lv2, (Number(l.minutes) || 0) * 60);
      }
    });
    return data;
  }

  function bwPassiveMyHtml() {
    var S = R.state;
    var curY = R.academicYearOf(R.todayStr());
    // 학년도 목록 — 지금 학년도 + 들은 기록이 있는 학년도
    var years = {};
    years[curY] = 1;
    (S.listening || []).forEach(function (l) {
      if (l && l.type === 'passive' && R.isValidIso(l.date)) years[R.academicYearOf(l.date)] = 1;
    });
    var yList = Object.keys(years).map(Number).sort(function (a, b) { return b - a; });
    var year = Number(ui.bwMyYear) || curY;
    if (yList.indexOf(year) < 0) year = curY;
    var data = bwPassiveData(year);
    var months = data.months;
    function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }
    var grandSec = sum(data.total);
    var grandMin = Math.round(grandSec / 60);

    var yearSel = bwMyYearSelectHtml(yList, year);
    var totalDays = months.reduce(function (a, mo) { return a + mo.days; }, 0);

    var baseRaw = bwBaseFor('passive', 'time');
    var baseSec = baseRaw.map(function (v) { return v * 60; });
    var hasBase = baseRaw.some(function (v) { return v > 0; });

    // 1) 월별 막대
    var chartCard = '<div class="card bwmy-card bwmy-chartcard">' +
        '<div class="card-title"><h3>■ 흘려듣기 시간</h3>' + yearSel + '</div>' +
        '<p class="tiny muted bwmy-sub">' + year + '학년도(' + year + '.3 ~ ' + (year + 1) + '.2) · 모두 ' + data.count + '건 · ' + R.fmtMinShort(grandMin) + '</p>' +
        (grandSec > 0 ? bwMyChartHtml(months, data.total, { fmt: bwFmtHm, baseVals: hasBase ? baseSec : null, aria: '월별 흘려듣기 시간 막대그래프' }) + bwChartLegendHtml(hasBase) : emptyBox('🎵', '이 학년도에는 아직 흘려듣기 기록이 없어요. <b>입력</b>에서 영상·시간을 담으면 여기에 쌓여요.')) +
      '</div>';

    // 1-2) 우리 목표 기준선
    var baseCard = bwBaseCardHtml('passive', 'time', months, baseRaw);

    // 2) 단계별 보기
    var levelFoot = [
      { label: '총시간', cls: 'sum', cells: data.total.map(function (s) { return { txt: bwFmtHm(s), cls: s > 0 ? 'n' : 'z' }; }), total: bwFmtHm(grandSec) },
      { label: '일평균 시간', cls: 'avg', cells: data.total.map(function (s, i) { return { txt: s > 0 ? R.fmtMinShort(Math.round(s / 60 / months[i].days)) : '-', cls: s > 0 ? 'n' : 'z' }; }), total: grandSec > 0 ? R.fmtMinShort(Math.round(grandMin / totalDays)) : '-' }
    ];
    var levelRows = data.levels.map(function (lv) { return { key: lv, label: lv }; });
    var levelCard = (grandSec > 0 || data.count)
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ 흘려듣기 단계별 보기</h3><span class="hint">단위: 시간</span></div>' +
          bwPassiveTableHtml(data, levelRows, data.byLevel, { label: '단계', rows: levelFoot }) +
          '<p class="tiny muted bwmy-sub">외부 흘려듣기 TV 에서 온 기록은 영상마다의 단계(JD3~JD6)·시간을, 직접 적은 기록은 적은 단계(없으면 JD-)를 셉니다.</p>' +
        '</div>'
      : '';

    // 3) 영역별 보기
    var areaRows = data.areas.map(function (ar) { return { key: ar, label: ar }; });
    var hasOther = sum(data.other) > 0;
    if (hasOther) areaRows.push({ key: '__other', label: '미분류' });
    var areaMap = {};
    data.areas.forEach(function (ar) { areaMap[ar] = data.byArea[ar]; });
    areaMap['__other'] = data.other;
    var areaFoot = [{ label: '계', cls: 'sum', cells: data.total.map(function (s) { return { txt: bwFmtHm(s), cls: s > 0 ? 'n' : 'z' }; }), total: bwFmtHm(grandSec) }];
    var areaCard = (grandSec > 0 || data.count)
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ 흘려듣기 영역별 보기</h3><span class="hint">단위: 시간</span></div>' +
          bwPassiveTableHtml(data, areaRows, areaMap, { label: '영역', rows: areaFoot }) +
          '<p class="tiny muted bwmy-sub">영역은 흘려듣기 입력칸에서 책·영상에 맞게 고를 수 있어요. 안 고른 기록은 미분류로 보여요.</p>' +
        '</div>'
      : '';

    return '<div class="bw-my bw-my-passive">' + chartCard + baseCard + levelCard + areaCard + '</div>';
  }

  /* ── 집중듣기 My기록 ─────────────────────────
     학년도(3월~다음 해 2월)의 집중듣기 시간·건수를 월별 막대 · 단계별(J10~J1·미지정) · 종류별 표로 모은다. */

  function bwFocusMyData(year) {
    var months = bwAyMonths(year);
    var idxByYm = {};
    months.forEach(function (mo, i) { idxByYm[mo.ym] = i; });
    var levels = R.LEVELS.en.slice().reverse();   // J10 ~ J1
    var data = {
      months: months, levels: levels, byLevelSec: {}, byLevelCnt: {},
      cats: [], byCatSec: {}, byCatCnt: {}, sec: bwZero12(), cnt: bwZero12(),
      count: 0, hasNoLevel: false
    };
    levels.forEach(function (lv) { data.byLevelSec[lv] = bwZero12(); data.byLevelCnt[lv] = bwZero12(); });
    data.byLevelSec.__none = bwZero12(); data.byLevelCnt.__none = bwZero12();
    var catOrder = R.CATEGORIES || [];
    var catSeen = {};
    var metaCache = {};
    function metaOf(title) {
      var k = R.titleKey(title);
      if (!(k in metaCache)) metaCache[k] = bwTitleMeta(title, 'en');
      return metaCache[k];
    }
    (R.state.listening || []).forEach(function (l) {
      if (!l || l.type !== 'focus') return;
      var i = idxByYm[R.monthKey(l.date)];
      if (i == null) return;
      var meta = metaOf(l.title);
      var sec = Math.max(0, Math.round((Number(l.minutes) || 0) * 60));
      var lv = (l.level && levels.indexOf(l.level) >= 0) ? l.level : '';
      if (!lv && meta.level && levels.indexOf(meta.level) >= 0) lv = meta.level;
      if (!lv) { lv = '__none'; data.hasNoLevel = true; }
      var cat = String(l.category || meta.category || '').trim();
      if (!cat || catOrder.indexOf(cat) < 0) cat = '__nocat';
      if (!catSeen[cat]) {
        catSeen[cat] = 1;
        if (cat !== '__nocat') data.cats.push(cat);
      }
      if (!data.byCatSec[cat]) { data.byCatSec[cat] = bwZero12(); data.byCatCnt[cat] = bwZero12(); }
      data.count += 1;
      data.sec[i] += sec; data.cnt[i] += 1;
      data.byLevelSec[lv][i] += sec; data.byLevelCnt[lv][i] += 1;
      data.byCatSec[cat][i] += sec; data.byCatCnt[cat][i] += 1;
    });
    data.cats.sort(function (a, b) { return catOrder.indexOf(a) - catOrder.indexOf(b); });
    data.hasNoCat = !!catSeen.__nocat;
    if (data.hasNoCat) data.cats.push('__nocat');
    return data;
  }

  function bwFocusMyHtml() {
    var rows = (R.state.listening || []).filter(function (l) { return l && l.type === 'focus'; });
    var yList = bwMyYearList(rows);
    var year = bwMyYearPick(yList);
    var data = bwFocusMyData(year);
    var metric = bwMetricOf('focus');
    var isTime = metric !== 'count';
    var unit = isTime ? '시간' : '건수';
    var vals = isTime ? data.sec : data.cnt;
    var baseRaw = bwBaseFor('focus', metric);   // 시간은 분, 건수는 건
    var baseVals = isTime ? baseRaw.map(function (v) { return v * 60; }) : baseRaw;
    var hasBase = baseRaw.some(function (v) { return v > 0; });
    var total = bwSumArr(vals);
    var totalDays = data.months.reduce(function (a, mo) { return a + mo.days; }, 0);
    var fmtCell = isTime ? bwFmtHm : function (v) { return Math.round(v).toLocaleString(); };
    var fmtTop = isTime ? bwFmtHm : function (v) { return Math.round(v).toLocaleString() + '건'; };
    var avgTxt = function (v, days) {
      var d = Math.max(1, days);
      return isTime ? R.fmtMinShort(Math.round(v / 60 / d)) : (Math.round(v / d * 10) / 10).toLocaleString() + '건';
    };
    var yearSel = bwMyYearSelectHtml(yList, year);
    var metricSeg = '<div class="seg-wrap bwmy-seg">' + segRadios('bwMyMetricFocus', 'bwmy-metric', bwMetricsOf('focus'), metric) + '</div>';

    var chartCard = '<div class="card bwmy-card bwmy-chartcard">' +
      '<div class="card-title"><h3>■ 집중듣기 ' + unit + '</h3>' + yearSel + '</div>' +
      '<p class="tiny muted bwmy-sub">' + year + '학년도(' + year + '.3 ~ ' + (year + 1) + '.2) · 모두 ' + data.count + '건 · ' + (total > 0 ? fmtTop(total) : '0') + '</p>' +
      metricSeg +
      (data.count > 0
        ? bwMyChartHtml(data.months, vals, { fmt: fmtTop, baseVals: hasBase ? baseVals : null, aria: '월별 집중듣기 ' + unit + ' 막대그래프' }) + bwChartLegendHtml(hasBase)
        : emptyBox('🎧', '이 학년도에는 아직 집중듣기 기록이 없어요. <b>입력</b>에서 책·오디오를 담으면 여기에 쌓여요.')) +
    '</div>';

    var foot = [
      { label: isTime ? '총시간' : '계', cls: 'sum', cells: vals.map(function (v) { return { txt: v > 0 ? fmtCell(v) : '-', cls: v > 0 ? 'n' : 'z' }; }), total: total > 0 ? fmtCell(total) : '-' },
      { label: isTime ? '일평균 시간' : '일평균 건수', cls: 'avg', cells: vals.map(function (v, i) { return { txt: v > 0 ? avgTxt(v, data.months[i].days) : '-', cls: v > 0 ? 'n' : 'z' }; }), total: total > 0 ? avgTxt(total, totalDays) : '-' }
    ];
    var lvMap = isTime ? data.byLevelSec : data.byLevelCnt;
    var lvRows = data.levels.map(function (lv) { return { key: lv, label: lv }; });
    if (data.hasNoLevel) lvRows.push({ key: '__none', label: '미지정' });
    var levelCard = data.count
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ 집중듣기 단계별 보기</h3><span class="hint">단위: ' + (isTime ? '시간' : '건') + '</span></div>' +
          bwPassiveTableHtml(data, lvRows, lvMap, { label: '단계', rows: foot }, { fmt: fmtCell, totalHead: '계<br>(' + (isTime ? '시간' : '건') + ')' }) +
          '<p class="tiny muted bwmy-sub">기록에 단계가 없으면 책 목록·책장에서 찾은 그 책의 영어 단계(J1~J10)로 셉니다. 단계를 모르면 미지정으로 모아요.</p>' +
        '</div>'
      : '';

    var catRows = data.cats.map(function (c) { return { key: c, label: c === '__nocat' ? '미분류' : c }; });
    var catCard = data.count
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ 집중듣기 종류별 보기</h3><span class="hint">단위: ' + (isTime ? '시간' : '건') + '</span></div>' +
          bwPassiveTableHtml(data, catRows, isTime ? data.byCatSec : data.byCatCnt, { label: '종류', rows: foot }, { fmt: fmtCell, totalHead: '계<br>(' + (isTime ? '시간' : '건') + ')' }) +
          '<p class="tiny muted bwmy-sub">종류는 기록에 적은 책 종류(창작·과학·리더스북 등)로 그때그때 모아요. 적지 않은 기록은 미분류로 보여요.</p>' +
        '</div>'
      : '';

    return '<div class="bw-my bw-my-focus">' + chartCard + bwBaseCardHtml('focus', metric, data.months, baseRaw) + levelCard + catCard + '</div>';
  }

  /* ── 영어책 · 한글책 My기록 ─────────────────────────
     학년도(3월~다음 해 2월)의 쪽수·권수를 월별 막대 · 단계별(영어 J10~J1 / 한글 JK10~JK0) · 종류별 표로 모은다. */

  function bwBookMyData(year, lang) {
    var months = bwAyMonths(year);
    var idxByYm = {};
    months.forEach(function (mo, i) { idxByYm[mo.ym] = i; });
    var levels = R.LEVELS[lang].slice().reverse();
    var data = {
      months: months, levels: levels, byLevelPages: {}, byLevelBooks: {},
      cats: [], byCatPages: {}, byCatBooks: {}, pages: bwZero12(), books: bwZero12(),
      count: 0, hasNoLevel: false, hasNoCat: false
    };
    levels.forEach(function (lv) { data.byLevelPages[lv] = bwZero12(); data.byLevelBooks[lv] = bwZero12(); });
    data.byLevelPages.__none = bwZero12(); data.byLevelBooks.__none = bwZero12();
    var catOrder = R.CATEGORIES || [];
    var catSeen = {};
    (R.state.books || []).forEach(function (b) {
      if (!b || b.lang !== lang || b.status !== 'done') return;
      var i = idxByYm[R.monthKey(b.date)];
      if (i == null) return;
      var pg = Math.max(0, Math.round(Number(b.pages) || 0));
      var lv = (b.level && levels.indexOf(b.level) >= 0) ? b.level : '__none';
      if (lv === '__none') data.hasNoLevel = true;
      var cat = String(b.category || '').trim();
      if (!cat || catOrder.indexOf(cat) < 0) cat = '__nocat';
      if (!catSeen[cat]) {
        catSeen[cat] = 1;
        if (cat !== '__nocat') data.cats.push(cat);
      }
      if (!data.byCatPages[cat]) { data.byCatPages[cat] = bwZero12(); data.byCatBooks[cat] = bwZero12(); }
      data.count += 1;
      data.pages[i] += pg; data.books[i] += 1;
      data.byLevelPages[lv][i] += pg; data.byLevelBooks[lv][i] += 1;
      data.byCatPages[cat][i] += pg; data.byCatBooks[cat][i] += 1;
    });
    data.cats.sort(function (a, b) { return catOrder.indexOf(a) - catOrder.indexOf(b); });
    data.hasNoCat = !!catSeen.__nocat;
    if (data.hasNoCat) data.cats.push('__nocat');
    return data;
  }

  function bwBookMyHtml(lang) {
    var area = lang === 'en' ? 'en' : 'ko';
    var label = lang === 'en' ? '영어책' : '한글책';
    var rows = (R.state.books || []).filter(function (b) { return b && b.lang === lang && b.status === 'done'; });
    var yList = bwMyYearList(rows);
    var year = bwMyYearPick(yList);
    var data = bwBookMyData(year, lang);
    var metric = bwMetricOf(area);   // pages | books
    var isPages = metric !== 'books';
    var unit = isPages ? '쪽수' : '권수';
    var unitShort = isPages ? '쪽' : '권';
    var vals = isPages ? data.pages : data.books;
    var baseRaw = bwBaseFor(area, metric);
    var hasBase = baseRaw.some(function (v) { return v > 0; });
    var total = bwSumArr(vals);
    var totalDays = data.months.reduce(function (a, mo) { return a + mo.days; }, 0);
    var fmtCell = function (v) { return Math.round(v).toLocaleString(); };
    var fmtTop = function (v) { return Math.round(v).toLocaleString() + unitShort; };
    var avgTxt = function (v, days) {
      var d = Math.max(1, days);
      var a = v / d;
      return (a >= 10 ? Math.round(a).toLocaleString() : (Math.round(a * 10) / 10).toLocaleString()) + unitShort;
    };
    var yearSel = bwMyYearSelectHtml(yList, year);
    var metricSeg = '<div class="seg-wrap bwmy-seg">' + segRadios('bwMyMetric' + area, 'bwmy-metric', bwMetricsOf(area), metric) + '</div>';
    var levelRange = lang === 'en' ? 'J1~J10' : 'JK0~JK10';

    var chartCard = '<div class="card bwmy-card bwmy-chartcard">' +
      '<div class="card-title"><h3>■ ' + label + ' ' + unit + '</h3>' + yearSel + '</div>' +
      '<p class="tiny muted bwmy-sub">' + year + '학년도(' + year + '.3 ~ ' + (year + 1) + '.2) · 모두 ' + data.count + '권 · ' + (total > 0 ? fmtTop(total) : '0' + unitShort) + '</p>' +
      metricSeg +
      (data.count > 0
        ? bwMyChartHtml(data.months, vals, { fmt: fmtTop, baseVals: hasBase ? baseRaw : null, aria: '월별 ' + label + ' ' + unit + ' 막대그래프' }) + bwChartLegendHtml(hasBase)
        : emptyBox(lang === 'en' ? '📘' : '📗', '이 학년도에는 아직 ' + label + ' 기록이 없어요. <b>입력</b>에서 한 권 담으면 여기에 쌓여요.')) +
    '</div>';

    var foot = [
      { label: '계', cls: 'sum', cells: vals.map(function (v) { return { txt: v > 0 ? fmtCell(v) : '-', cls: v > 0 ? 'n' : 'z' }; }), total: total > 0 ? fmtCell(total) : '-' },
      { label: isPages ? '일평균 쪽수' : '일평균 권수', cls: 'avg', cells: vals.map(function (v, i) { return { txt: v > 0 ? avgTxt(v, data.months[i].days) : '-', cls: v > 0 ? 'n' : 'z' }; }), total: total > 0 ? avgTxt(total, totalDays) : '-' }
    ];
    var lvMap = isPages ? data.byLevelPages : data.byLevelBooks;
    var lvRows = data.levels.map(function (lv) { return { key: lv, label: lv }; });
    if (data.hasNoLevel) lvRows.push({ key: '__none', label: '미지정' });
    var levelCard = data.count
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ ' + label + ' 단계별 보기</h3><span class="hint">단위: ' + unitShort + '</span></div>' +
          bwPassiveTableHtml(data, lvRows, lvMap, { label: '단계', rows: foot }, { fmt: fmtCell, totalHead: '계<br>(' + unitShort + ')' }) +
          '<p class="tiny muted bwmy-sub">완료한 책만 셉니다. 단계 범위는 ' + levelRange + ' 이고, 단계를 비워 두고 담은 책은 미지정으로 모아요.</p>' +
        '</div>'
      : '';

    var catRows = data.cats.map(function (c) { return { key: c, label: c === '__nocat' ? '미분류' : c }; });
    var catCard = data.count
      ? '<div class="card bwmy-card">' +
          '<div class="card-title"><h3>■ ' + label + ' 종류별 보기</h3><span class="hint">단위: ' + unitShort + '</span></div>' +
          bwPassiveTableHtml(data, catRows, isPages ? data.byCatPages : data.byCatBooks, { label: '종류', rows: foot }, { fmt: fmtCell, totalHead: '계<br>(' + unitShort + ')' }) +
          '<p class="tiny muted bwmy-sub">종류는 책을 담을 때 고른 갈래(창작·과학·리더스북 등)를 그때그때 모은 거예요. 안 고른 책은 미분류로 보여요.</p>' +
        '</div>'
      : '';

    return '<div class="bw-my bw-my-book" data-lang="' + lang + '">' + chartCard + bwBaseCardHtml(area, metric, data.months, baseRaw) + levelCard + catCard + '</div>';
  }

  /* ── 도전! ─────────────────────────── */

  function bwGoalHtml(area) {
    var S = R.state;
    var st = R.bookStats();
    var lang = area === 'en' ? 'en' : 'ko';
    return '<div class="bw-goals">' +
      bwGoalHead(lang) +
      bwGoalCard('ko', '한글책', st.koBooks, Math.max(1, S.settings.goalKo), st.koPages) +
      bwGoalCard('en', '영어책', st.enBooks, Math.max(1, S.settings.goalEn), st.enPages) +
      bwGoalTable(lang) +
      '<p class="bw-hint">목표 권수는 <b>설정·백업</b>에서 바꿀 수 있어요. 위 표는 ' + R.LANGS[lang] + ' 읽은 책 전체를 단계·영역으로 나눠 센 거예요.</p>' +
    '</div>';
  }

  function bwDotDate(iso) {
    if (!R.isValidIso(iso)) return '';
    var p = iso.split('-');
    return "'" + p[0].slice(2) + '.' + Number(p[1]) + '.' + Number(p[2]);
  }

  function bwDaysBetween(a, b) {
    var d1 = Date.parse(a + 'T00:00:00');
    var d2 = Date.parse(b + 'T00:00:00');
    if (isNaN(d1) || isNaN(d2)) return 0;
    return Math.round((d2 - d1) / 86400000);
  }

  // '도전! 한글책' 맨 위 — 목표·기간·남은 날짜·진행률
  function bwGoalHead(lang) {
    var S = R.state;
    var st = R.bookStats();
    var goal = Math.max(1, lang === 'ko' ? S.settings.goalKo : S.settings.goalEn);
    var done = lang === 'ko' ? st.koBooks : st.enBooks;
    var rg = R.academicYearRange(R.academicYearOf(R.todayStr()));
    var totalDays = bwDaysBetween(rg.from, rg.to) + 1;
    var left = Math.max(0, bwDaysBetween(R.todayStr(), rg.to));
    var pct = Math.min(999, Math.round(done / goal * 1000) / 10);
    return '<div class="card bw-ghead">' +
        '<div class="g1">도전! ' + R.LANGS[lang] + ' ' + goal.toLocaleString() + '권 읽기</div>' +
        '<div class="g2">' + bwDotDate(rg.from) + ' ~ ' + bwDotDate(rg.to) +
          ' <span class="muted">(총' + totalDays + '일/' + left + '일 남음)</span></div>' +
        '<div class="g3">' + done.toLocaleString() + '권 읽음 <b>(' + pct + '%)</b></div>' +
        '<p class="g4">스스로 세운 목표 달성하자! ' + (pct >= 100 ? '🎉 이미 채웠어요' : '남은 ' + Math.max(0, goal - done).toLocaleString() + '권') + '</p>' +
      '</div>';
  }

  // '도전! 읽기 분석' — 단계 × 영역 표
  function bwGoalTable(lang) {
    var cats = R.CATEGORIES;
    var done = R.state.books.filter(function (b) { return b.lang === lang && b.status === 'done'; });
    if (!done.length) {
      return '<div class="card"><div class="card-title"><h3>도전! ' + R.LANGS[lang] + ' 읽기 분석</h3></div>' +
        '<p class="bw-hint">아직 ' + R.LANGS[lang] + ' 읽은 기록이 없어요. <b>입력</b>에서 한 권 담으면 여기에 단계·영역이 쌓여요.</p></div>';
    }
    var order = R.LEVELS[lang].slice().reverse();
    var levels = order.filter(function (lv) { return done.some(function (b) { return b.level === lv; }); });
    var noLv = done.filter(function (b) { return order.indexOf(b.level) < 0; });
    var total = done.length;
    var catTotals = {};
    cats.forEach(function (c) { catTotals[c] = done.filter(function (b) { return b.category === c; }).length; });
    function cell(n, colTotal) {
      if (!n) return '<td class="z">-</td>';
      var p = colTotal ? Math.round(n / colTotal * 100) : 0;
      return '<td class="n"><b>' + n + '</b><i>' + p + '%</i></td>';
    }
    function row(label, list) {
      return '<tr><th>' + R.esc(label) + '</th>' + cell(list.length, total) +
        cats.map(function (c) {
          return cell(list.filter(function (b) { return b.category === c; }).length, catTotals[c]);
        }).join('') +
        '</tr>';
    }
    var body = levels.map(function (lv) {
      return row(lv, done.filter(function (b) { return b.level === lv; }));
    }).join('');
    if (noLv.length) body += row('단계없음', noLv);
    var legend = cats.filter(function (c) { return catTotals[c]; }).map(function (c) {
      return '<b>' + R.esc(c) + '</b> ' + catTotals[c] + '권(' + Math.round(catTotals[c] / total * 100) + '%)';
    }).join(' · ');
    return '<div class="card bw-gtable">' +
        '<div class="card-title"><h3>■ 도전! ' + R.LANGS[lang] + ' 읽기 분석</h3><span class="hint">(단위:권수)</span></div>' +
        '<div class="bw-tblwrap"><table>' +
          '<thead><tr><th>단계</th><th>계(권)</th>' +
            cats.map(function (c) { return '<th>' + R.esc(c) + '</th>'; }).join('') +
          '</tr></thead>' +
          '<tbody>' + body +
            '<tr class="sum"><th>계</th>' + cell(total, total) +
              cats.map(function (c) { return cell(catTotals[c], catTotals[c]); }).join('') +
            '</tr>' +
          '</tbody>' +
        '</table></div>' +
        '<p class="bw-glegend">※ 총 ' + total + '권 : ' + legend + '</p>' +
      '</div>';
  }

  /* ── My보물 (쪽수 1만점마다 보물 · 상장 인쇄) ──────── */

  var BW_TREASURE_ICONS = ['🧰', '💎', '🏆', '🛡️', '🗝️', '👑', '🧪', '📜', '🔮', '🎖️'];

  function bwTreasureHtml() {
    var S = R.state;
    var done = S.books.filter(function (b) { return b.status === 'done'; });
    var pages = R.sum(done, function (b) { return b.pages; });
    var got = Math.floor(pages / 10000);
    var rest = got * 10000 + 10000 - pages;
    var cells = BW_TREASURE_ICONS.map(function (ico, i) {
      var on = pages >= (i + 1) * 10000;
      var lb = (i * 10 + 1) + '~' + (i + 1) * 10 + '만점';
      return '<div class="bw-tre' + (on ? ' on' : '') + '">' +
          '<span class="ico" aria-hidden="true">' + (on ? ico : '🔒') + '</span>' +
          '<span class="lb">' + lb + '</span>' +
        '</div>';
    }).join('');
    return '<div class="bw-treasure">' +
        '<div class="bw-ihead"><h3><i class="mk" aria-hidden="true"></i>My 보물</h3>' +
          '<span class="tiny muted">읽은 쪽수 1만점마다 보물 하나</span></div>' +
        '<div class="card bw-tre-card">' +
          '<div class="bw-tre-top">' +
            '<div class="big">' + pages.toLocaleString() + '<span>점</span></div>' +
            '<div class="sub">모은 보물 <b>' + got + '개</b></div>' +
          '</div>' +
          '<div class="bw-tre-bar"><i style="width:' + Math.round((pages % 10000) / 100) + '%"></i></div>' +
          '<p class="bw-hint">' + (rest > 0 ? '다음 보물까지 <b>' + rest.toLocaleString() + '점</b> 남았어요.' : '딱 맞춰 채웠어요!') + '</p>' +
          (got
            ? '<button type="button" class="btn block" data-act="bw-cert" data-n="' + (got * 10000) + '">🏅 ' + got + '만점 상장 인쇄</button>'
            : '') +
        '</div>' +
        '<div class="bw-tre-grid">' + cells + '</div>' +
        '<p class="bw-hint">보물은 읽은 책의 쪽수로 채워져요. 쪽수가 비어 있는 책은 <b>수정</b>에서 채우면 보물이 더 빨리 늘어요.</p>' +
      '</div>';
  }

  // 상장 — 인쇄 창으로 띄울 종이 한 장을 만들어 body 에 붙였다가 지운다
  function bwPrintCert(points) {
    var prof = R.activeProfile();
    var name = (prof && prof.name) || R.DEFAULT_PROFILE_NAME || '우리 아이';
    var man = Math.max(1, Math.round((Number(points) || 10000) / 10000));
    var d = new Date();
    var host = document.createElement('div');
    host.className = 'cert-host';
    host.innerHTML = '<div class="cert">' +
        '<div class="cert-in">' +
          '<div class="cert-t">상 장</div>' +
          '<div class="cert-ico" aria-hidden="true">🧰</div>' +
          '<table class="cert-meta"><tr><th>이 름</th><td>' + R.esc(name) + '</td></tr>' +
            '<tr><th>기 록</th><td>책벌레 ' + man + '만점</td></tr>' +
            '<tr><th>날 짜</th><td>' + d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일</td></tr>' +
          '</table>' +
          '<p class="cert-body">위의 어린이는 책벌레 ' + man + '만점에 도달하여<br>위의 상장을 드립니다.</p>' +
          '<div class="cert-sign">독서·학습 포트폴리오</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(host);
    document.body.classList.add('printing-cert');
    var done = function () {
      document.body.classList.remove('printing-cert');
      if (host.parentNode) host.parentNode.removeChild(host);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () {
      try { window.print(); } catch (e) { /* 인쇄 창을 못 열어도 상장은 화면에 남지 않게 지운다 */ }
      setTimeout(done, 1500);
    }, 100);
    toast('상장을 인쇄 창으로 띄웠어요');
  }

  function bwGoalCard(lang, label, count, goal, pages) {
    var pct = count / goal;
    var done = pct >= 1;
    var rest = Math.max(0, goal - count);
    var ym = R.monthKey(R.todayStr());
    var mN = R.state.books.filter(function (b) {
      return b.lang === lang && b.status === 'done' && R.monthKey(b.date) === ym;
    }).length;
    var days = Number(R.todayStr().slice(8)) || 1;
    var pace = mN / days;
    var pctText = Math.max(done ? 100 : Math.min(99, Math.round(pct * 100)), count ? 1 : 0);
    return '<div class="card bw-goal ' + lang + '">' +
      '<div class="bw-goal-top">' +
        '<div class="bw-goal-text">' +
          '<span class="pill ' + lang + '">도전!</span>' +
          '<h3 class="bw-goal-title">도전! ' + label + ' ' + goal.toLocaleString() + '권 읽기 ' +
            (done ? '완주했어요 🎉' : '진행중입니다') + '</h3>' +
          '<p class="bw-goal-sub">' + count.toLocaleString() + '권 읽음 · ' + (done ? '목표를 채웠어요' : rest.toLocaleString() + '권 남음') + '</p>' +
        '</div>' +
        treeSVG(pct, lang) +
      '</div>' +
      '<div class="bw-goal-bar"><i style="width:' + pctText + '%"></i><b>' + pctText + '%</b></div>' +
      '<div class="bw-goal-foot">' +
        '<span>이번 달 ' + mN + '권</span>' +
        '<span>' + (pace > 0 ? '하루 ' + (Math.round(pace * 10) / 10) + '권 페이스' : '오늘 한 권부터') + '</span>' +
        '<span>' + pages.toLocaleString() + '쪽 읽음</span>' +
      '</div>' +
    '</div>';
  }

  function selectHtml(id, options, value, label) {
    return '<select id="' + id + '" aria-label="' + label + '">' + options.map(function (o) {
      return '<option value="' + R.esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + R.esc(o[1]) + '</option>';
    }).join('') + '</select>';
  }

  function statCard(lang, label, count, goal, pct, pages, reading) {
    var p = R.clamp(pct, 0, 1);
    var rest = Math.max(0, goal - count);
    return '<div class="stat-card">' +
      '<div class="top">' +
        '<span class="pill ' + (lang === 'en' ? 'en' : 'ko') + '">도전! ' + label + ' ' + goal.toLocaleString() + '권</span>' +
        '<span class="tiny muted">' + (pct >= 1 ? '🎉 목표 달성!' : Math.round(pct * 100) + '%') + '</span>' +
      '</div>' +
      '<div class="tree-wrap">' +
        treeSVG(p, lang) +
        '<div class="tree-stats">' +
          '<div class="big">' + count.toLocaleString() + '<span>권 완료</span></div>' +
          '<div class="sub">' + pages.toLocaleString() + '쪽 읽음</div>' +
          '<div class="rest">' + (rest > 0 ? '앞으로 ' + rest.toLocaleString() + '권 남았어요' : '목표를 채웠어요 🌳') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="progress ' + (lang === 'en' ? 'en' : '') + '"><i style="width:' + Math.min(100, Math.round(p * 100)) + '%"></i></div>' +
      '<div class="mini-stats">' +
        '<div class="mini-stat"><div class="k">읽는 중</div><div class="v">' + reading + '권</div></div>' +
        '<div class="mini-stat"><div class="k">완료</div><div class="v">' + count + '권</div></div>' +
        '<div class="mini-stat"><div class="k">남은 목표</div><div class="v">' + rest + '권</div></div>' +
      '</div>' +
    '</div>';
  }

  /* ══ 📚 책 목록 — 베스트 · 위클리 · 🎯 한글책 5×5 빙고판 ══════════
     · 📚 베스트 : 내 기록·책장·공용 사전·한글책 베스트 387권. 도서관 소장 칩으로 거르고 ＋ 빙고로 담는다.
     · 📝 위클리 : 이번 주 한글책을 직접 담는 목록 (저작권 보호를 위해 이 기기에만 저장).
     · 🎯 빙고판 : 한글책 25칸(5×5). 안 읽은 칸은 회색, 누르면 컬러(읽음). 한 줄이 다 칠해지면 빙고!
                   A4 인쇄·PDF 저장용 시트를 따로 그린다. 영책 빙고는 일단 보류(자리만 둠).
     위클리·빙고판·도서관 칩은 프로필마다 이 기기의 localStorage 에만 저장한다(백업 파일·시트로 안 감). */

  var listState = { items: [] };

  var KR_LIBS = R.KR_LIBS;
  var BINGO_DEFAULT_LIBS = ['화명', '덕천', '부산'];
  var BINGO_PRINT_MODES = [['live', '읽은 칸만 컬러'], ['all', '전체 컬러'], ['mono', '흑백 색칠용']];
  var WL_LEVELS = [['', '단계 선택 안 함'], ['JK5', 'JK5'], ['JK6', 'JK6'], ['JK7', 'JK7'], ['기타', '기타']];
  // 5×5 빙고 12줄 — 가로 5 · 세로 5 · 대각선 2
  var BINGO_LINES = (function () {
    var L = [], r, c, row, col;
    for (r = 0; r < 5; r++) { row = []; for (c = 0; c < 5; c++) row.push(r * 5 + c); L.push(row); }
    for (c = 0; c < 5; c++) { col = []; for (r = 0; r < 5; r++) col.push(r * 5 + c); L.push(col); }
    L.push([0, 6, 12, 18, 24]);
    L.push([4, 8, 12, 16, 20]);
    return L;
  })();

  /* ── 위클리·빙고판 저장소 (프로필마다 이 기기에만) ───────── */

  var bingoMemo = { pid: '', data: null };
  var wlDraft = { title: '', author: '', level: '', week: '', bulk: '' };

  function wlResetDraft() { wlDraft = { title: '', author: '', level: '', week: '', bulk: '' }; }

  function bingoStoreKey(pid) { return 'readingPortfolio.krBingo.v1.' + pid; }

  function bingoStr(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 120); }

  function bingoBlankStore() {
    return {
      v: 1,
      sub: 'best',                              // 책 목록 서브 탭: best · weekly · bingo
      libFilter: [],                            // 베스트 탭 도서관 칩 (긴 이름 배열 · 비면 전체)
      bingoLibs: BINGO_DEFAULT_LIBS.slice(),    // 자동 채우기에 쓸 도서관
      printMode: 'live',                        // 인쇄 색상: live · all · mono
      weekly: [],                               // [{id,title,author,level,week,at}]
      sel: [],                                  // ＋ 빙고로 담아 둔 책 [{key,title,author,level,isbn,libs,src}]
      read: {},                                 // 읽음 표시 { titleKey: 'YYYY-MM-DD' }
      board: null                               // {mode:'auto'|'pick', libs:[], at, cells:[25 × cell|null]}
    };
  }

  function bingoNormLevel(v) {
    var s = bingoStr(v, 8).toUpperCase();
    if (s === 'JK5' || s === 'JK6' || s === 'JK7') return s;
    if (s === '기타') return '기타';
    return '';
  }

  function bingoNormCell(c) {
    if (!c) return null;
    var title = bingoStr(c.title, 160);
    if (!title) return null;
    return {
      key: R.titleKey(title),
      title: title,
      author: bingoStr(c.author, 60),
      level: bingoNormLevel(c.level),
      isbn: R.normIsbn(c.isbn || ''),
      libs: String(c.libs || '').replace(/[^화덕부구금만]/g, ''),
      src: c.src === 'weekly' ? 'weekly' : 'best'
    };
  }

  function bingoNormStore(raw) {
    var d = bingoBlankStore();
    if (!raw || typeof raw !== 'object') return d;
    d.sub = (raw.sub === 'weekly' || raw.sub === 'bingo') ? raw.sub : 'best';
    if (Array.isArray(raw.libFilter)) {
      d.libFilter = raw.libFilter.filter(function (n) { return !!R.krLibChar(n); })
        .filter(function (n, i, a) { return a.indexOf(n) === i; });
    }
    if (Array.isArray(raw.bingoLibs)) {
      d.bingoLibs = raw.bingoLibs.filter(function (n) { return !!R.krLibChar(n); })
        .filter(function (n, i, a) { return a.indexOf(n) === i; });
    }
    if (raw.printMode === 'all' || raw.printMode === 'mono' || raw.printMode === 'live') d.printMode = raw.printMode;
    if (Array.isArray(raw.weekly)) {
      d.weekly = raw.weekly.map(function (w) {
        var title = bingoStr(w && w.title, 120);
        if (!title) return null;
        return {
          id: String((w && w.id) || R.uid('wl')),
          title: title,
          author: bingoStr(w && w.author, 60),
          level: bingoNormLevel(w && w.level),
          week: bingoStr(w && w.week, 40),
          at: String((w && w.at) || '')
        };
      }).filter(Boolean).slice(0, 300);
    }
    if (Array.isArray(raw.sel)) {
      var seen = {};
      d.sel = raw.sel.map(bingoNormCell).filter(function (b) {
        if (!b || seen[b.key]) return false;
        seen[b.key] = 1;
        return true;
      }).slice(0, 60);
    }
    if (raw.read && typeof raw.read === 'object') {
      Object.keys(raw.read).forEach(function (k) { if (raw.read[k]) d.read[k] = String(raw.read[k]); });
    }
    if (raw.board && Array.isArray(raw.board.cells)) {
      var cells = raw.board.cells.slice(0, 25).map(bingoNormCell);
      while (cells.length < 25) cells.push(null);
      d.board = {
        mode: raw.board.mode === 'pick' ? 'pick' : 'auto',
        libs: Array.isArray(raw.board.libs) ? raw.board.libs.filter(function (n) { return !!R.krLibChar(n); }) : [],
        at: String(raw.board.at || ''),
        cells: cells
      };
    }
    return d;
  }

  // 지금 프로필의 빙고 저장소 (프로필을 바꾸면 그 프로필 것으로 새로 읽는다)
  function bingoStore() {
    var prof = R.activeProfile() || {};
    var pid = String(prof.id || 'p_default');
    if (bingoMemo.pid === pid && bingoMemo.data) return bingoMemo.data;
    var raw = null;
    try {
      var s = localStorage.getItem(bingoStoreKey(pid));
      if (s) raw = JSON.parse(s);
    } catch (e) { raw = null; }
    bingoMemo = { pid: pid, data: bingoNormStore(raw) };
    return bingoMemo.data;
  }

  function bingoSave() {
    var st = bingoStore();
    try {
      localStorage.setItem(bingoStoreKey(bingoMemo.pid), JSON.stringify(st));
      return true;
    } catch (e) {
      toast('저장 공간이 부족해 빙고판을 저장하지 못했어요');
      return false;
    }
  }

  function bingoDropStore(pid) {
    if (!pid) return;
    try { localStorage.removeItem(bingoStoreKey(pid)); } catch (e) { /* 무시 */ }
    if (bingoMemo.pid === pid) bingoMemo = { pid: '', data: null };
  }

  /* ── 빙고판 작은 도우미 ─────────────────── */

  function bingoShuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function bingoInits(names) {
    return (names || []).map(function (n) { return R.krLibChar(n); }).filter(Boolean);
  }

  // libs 문자열('화덕부')에 고른 도서관이 하나라도 들어 있나
  function bingoHeldBy(libsStr, inits) {
    var s = String(libsStr || '');
    for (var i = 0; i < inits.length; i++) if (s.indexOf(inits[i]) >= 0) return true;
    return false;
  }

  function bingoIsRead(st, key) { return !!(st && key && st.read && st.read[key]); }

  // 내 책벌레 기록에서 다 읽은 한글책 (상태가 '읽는중'이 아닌 것) — 제목 키
  function bingoDoneKeys() {
    var out = {};
    var books = (R.state && R.state.books) || [];
    books.forEach(function (b) {
      if (b && b.lang !== 'en' && b.title && b.status !== 'reading') out[R.titleKey(b.title)] = 1;
    });
    return out;
  }

  // 보드 칸에 지금 읽음 상태를 입혀 돌려준다
  function bingoDecor(st) {
    if (!st || !st.board || !st.board.cells) return [];
    return st.board.cells.map(function (c) {
      if (!c) return null;
      return {
        key: c.key, title: c.title, author: c.author, level: c.level, isbn: c.isbn, libs: c.libs, src: c.src,
        read: bingoIsRead(st, c.key)
      };
    });
  }

  // 완성 줄·읽은 칸 세기 (cells 는 read 가 붙은 25칸 배열)
  function bingoStats(cells) {
    var readCount = 0, lines = [], lineSet = {};
    var list = (cells || []).slice(0, 25);
    list.forEach(function (c) { if (c && c.read) readCount++; });
    BINGO_LINES.forEach(function (ix, li) {
      var ok = true;
      for (var i = 0; i < ix.length; i++) {
        var c = list[ix[i]];
        if (!c || !c.read) { ok = false; break; }
      }
      if (ok) { lines.push(li); ix.forEach(function (i) { lineSet[i] = 1; }); }
    });
    return { readCount: readCount, lines: lines, lineSet: lineSet, total: 25 };
  }

  function bingoSelHas(st, key) {
    return !!st && st.sel.some(function (b) { return b.key === key; });
  }

  // 책 모양(카탈로그 항목 · 위클리 책)을 빙고 칸 모양으로
  function bingoBookOf(item) {
    var title = bingoStr(item && item.title, 160);
    if (!title) return null;
    var kb = R.krBestFind(title);
    return bingoNormCell({
      title: title,
      author: item.author || (kb && kb.author) || '',
      level: (item.lang === 'en' ? '' : item.level) || (kb && kb.level) || '',
      isbn: item.isbn || (kb && kb.isbn) || '',
      libs: item.libs || R.krBestLibs(title),
      src: item.src === 'weekly' ? 'weekly' : 'best'
    });
  }

  function bingoCellOfEntry(e) {
    return bingoNormCell({ title: e.title, author: e.author, level: e.level, isbn: e.isbn, libs: e.libs, src: 'best' });
  }

  function bingoDateOf(iso) {
    var d = new Date(iso);
    return (d && !isNaN(d.getTime())) ? R.toDateStr(d) : R.todayStr();
  }

  // ＋ 빙고 담기 / 빼기 — 직접 고른 책 판이면 빈칸에도 바로 넣는다
  function bingoAddSel(item) {
    var st = bingoStore();
    var b = bingoBookOf(item);
    if (!b) return { ok: false };
    if (bingoSelHas(st, b.key)) return { ok: true, already: true, count: st.sel.length };
    if (st.sel.length >= 25) return { ok: false, full: true, count: st.sel.length };
    st.sel.push(b);
    if (st.board && st.board.mode === 'pick' && !st.board.cells.some(function (c) { return c && c.key === b.key; })) {
      var at = -1;
      for (var i = 0; i < st.board.cells.length; i++) { if (!st.board.cells[i]) { at = i; break; } }
      if (at >= 0) st.board.cells[at] = b;
    }
    bingoSave();
    return { ok: true, on: true, count: st.sel.length };
  }

  function bingoDelSel(key) {
    var st = bingoStore();
    var before = st.sel.length;
    st.sel = st.sel.filter(function (b) { return b.key !== key; });
    if (st.board && st.board.mode === 'pick') {
      st.board.cells = st.board.cells.map(function (c) { return c && c.key === key ? null : c; });
    }
    bingoSave();
    return before !== st.sel.length;
  }

  /* ── 🎲 자동 채우기 — 고른 도서관의 안 읽은 한글책 25권 ── */

  function bingoAutoFill() {
    var st = bingoStore();
    var ini = bingoInits(st.bingoLibs);
    if (!ini.length) { toast('빙고에 넣을 도서관을 하나 이상 골라 주세요'); return; }
    var done = bingoDoneKeys();
    function unread(k) { return !bingoIsRead(st, k) && !done[k]; }
    var prev = {};
    if (st.board && st.board.cells) st.board.cells.forEach(function (c) { if (c) prev[c.key] = 1; });

    // ① 위클리에서 아직 안 읽은 책 — 담은 순서대로 최대 8권
    var weekly = [], wkeys = {};
    st.weekly.forEach(function (w) {
      if (weekly.length >= 8) return;
      var cell = bingoBookOf({ src: 'weekly', title: w.title, author: w.author, level: w.level });
      if (!cell || !unread(cell.key) || wkeys[cell.key]) return;
      wkeys[cell.key] = 1;
      weekly.push(cell);
    });

    var need = 25 - weekly.length;

    // ② 베스트 — 고른 도서관에 소장된 안 읽은 책을 JK5 · JK6 · JK7 · 기타에서 번갈아
    var groups = { JK5: [], JK6: [], JK7: [], '': [] };
    R.krBestEntries().forEach(function (e) {
      if (!unread(e.key) || wkeys[e.key]) return;
      if (!bingoHeldBy(e.libs, ini)) return;
      (groups[e.level] || groups['']).push(e);
    });
    function round(freshOnly) {
      var lists = ['JK5', 'JK6', 'JK7', ''].map(function (lv) {
        var arr = groups[lv].filter(function (e) { return !freshOnly || !prev[e.key]; });
        return bingoShuffle(arr.slice());
      });
      var out = [], guard = 0, added = true;
      while (out.length < need && guard < 100 && added) {
        guard++;
        added = false;
        for (var i = 0; i < lists.length && out.length < need; i++) {
          var e = lists[i].shift();
          if (!e) continue;
          if (out.some(function (x) { return x.key === e.key; })) continue;
          out.push(bingoCellOfEntry(e));
          added = true;
        }
      }
      return out;
    }
    var picked = round(true);
    if (picked.length < need) {
      round(false).forEach(function (c) {
        if (picked.length >= need) return;
        if (picked.some(function (x) { return x.key === c.key; })) return;
        picked.push(c);
      });
    }

    var cells = bingoShuffle(weekly.concat(picked));
    var blank = 0;
    while (cells.length < 25) { cells.push(null); blank++; }
    st.board = { mode: 'auto', libs: st.bingoLibs.slice(), at: new Date().toISOString(), cells: cells.slice(0, 25) };
    bingoSave();
    render();
    if (blank) toast('🎲 안 읽은 책 ' + (25 - blank) + '권을 채웠어요 · 고른 도서관에 빌릴 수 있는 안 읽은 책이 모자라 빈칸이 ' + blank + '칸 있어요');
    else toast('🎲 안 읽은 책 25권으로 빙고판을 새로 채웠어요' + (weekly.length ? ' (위클리 ' + weekly.length + '권 포함)' : ''));
  }

  /* ── ✋ 직접 고른 책 — ＋ 빙고로 담은 책으로 판 채우기 ── */

  function bingoPickBoard() {
    var st = bingoStore();
    if (!st.sel.length) { toast('베스트·위클리에서 ＋ 빙고를 눌러 책을 먼저 담아 주세요'); return; }
    var cells = st.sel.slice(0, 25);
    var blank = 25 - cells.length;
    while (cells.length < 25) cells.push(null);
    st.board = { mode: 'pick', libs: st.bingoLibs.slice(), at: new Date().toISOString(), cells: cells };
    bingoSave();
    render();
    toast('✋ 직접 고른 책 ' + (25 - blank) + '권을 빙고판에 올렸어요' + (blank ? ' · 빈칸 ' + blank + '칸은 더 담거나 빈칸 자동 채우기로 채울 수 있어요' : ''));
  }

  // 직접 고른 책 판의 빈칸을 고른 도서관의 안 읽은 책으로 채운다
  function bingoFillEmpty() {
    var st = bingoStore();
    var b = st.board;
    if (!b) return;
    var empties = 0;
    b.cells.forEach(function (c) { if (!c) empties++; });
    if (!empties) { toast('빈칸이 없어요'); return; }
    var ini = bingoInits(st.bingoLibs);
    if (!ini.length) { toast('빙고에 넣을 도서관을 하나 이상 골라 주세요'); return; }
    var done = bingoDoneKeys(), have = {};
    b.cells.forEach(function (c) { if (c) have[c.key] = 1; });
    var byLv = { JK5: [], JK6: [], JK7: [], '': [] };
    R.krBestEntries().forEach(function (e) {
      if (have[e.key] || done[e.key] || bingoIsRead(st, e.key)) return;
      if (!bingoHeldBy(e.libs, ini)) return;
      (byLv[e.level] || byLv['']).push(e);
    });
    var lists = ['JK5', 'JK6', 'JK7', ''].map(function (lv) { return bingoShuffle(byLv[lv].slice()); });
    var picked = [], guard = 0, added = true;
    while (picked.length < empties && guard < 100 && added) {
      guard++;
      added = false;
      for (var i = 0; i < lists.length && picked.length < empties; i++) {
        var e = lists[i].shift();
        if (e) { picked.push(e); added = true; }
      }
    }
    var pi = 0;
    for (var k = 0; k < 25; k++) {
      if (b.cells[k]) continue;
      var e2 = picked[pi++];
      if (!e2) break;
      b.cells[k] = bingoCellOfEntry(e2);
    }
    bingoSave();
    render();
    toast('➕ 빈칸 ' + Math.min(empties, picked.length) + '칸을 안 읽은 책으로 채웠어요' + (picked.length < empties ? ' · 모자란 ' + (empties - picked.length) + '칸은 빈칸으로 남았어요' : ''));
  }

  function bingoClearBoard() {
    var st = bingoStore();
    if (!st.board) return;
    if (!confirm('빙고판을 비울까요? (읽음 표시는 그대로 남아요)')) return;
    st.board = null;
    bingoSave();
    render();
    toast('빙고판을 비웠어요');
  }

  // 내 책벌레 기록에서 이미 다 읽은 책을 빙고판에 컬러로 표시
  function bingoSyncRead() {
    var st = bingoStore();
    var b = st.board;
    if (!b) return;
    var done = bingoDoneKeys();
    var added = 0;
    b.cells.forEach(function (c) {
      if (c && done[c.key] && !bingoIsRead(st, c.key)) { st.read[c.key] = R.todayStr(); added++; }
    });
    if (!added) { toast('내 기록에서 새로 찾은 읽은 책은 없어요'); return; }
    bingoSave();
    render();
    toast('내 기록에서 읽은 책 ' + added + '권을 컬러로 칠했어요');
  }

  // 칸 누르기: 회색 ↔ 컬러(읽음). 그 칸만 바로 바꿔 색이 부드럽게 번지게 한다
  function bingoToggle(i) {
    var st = bingoStore();
    var b = st.board;
    if (!b || !b.cells[i]) {
      toast('빈칸이에요 · 📚 베스트나 📝 위클리에서 ＋ 빙고를 눌러 이 칸을 채워 보세요');
      return;
    }
    var key = b.cells[i].key;
    var was = bingoIsRead(st, key);
    var before = bingoStats(bingoDecor(st));
    if (was) delete st.read[key]; else st.read[key] = R.todayStr();
    var after = bingoStats(bingoDecor(st));
    bingoSave();

    var el = $('.bgc[data-bgcell="' + i + '"]');
    if (el) {
      el.classList.toggle('read', !was);
      el.setAttribute('aria-pressed', was ? 'false' : 'true');
      $$('.bgc[data-bgcell]').forEach(function (c) {
        var ix = Number(c.getAttribute('data-bgcell'));
        c.classList.toggle('win', !!after.lineSet[ix]);
      });
    }
    bingoPaintStats(after);
    if (!was && after.lines.length > before.lines.length) toast('🎉 빙고 ' + after.lines.length + '줄 완성! 멋져요!');
    else if (was && after.lines.length < before.lines.length) toast('한 줄이 풀렸어요');
  }

  function bingoStatsHtml(stt) {
    var n = stt.lines.length;
    return '완성 <b>' + n + '줄</b> · <b>' + stt.readCount + '/25권</b>' +
      (n ? ' <span class="bg-bingo-badge">🎉 빙고!</span>' : '');
  }

  // 칸을 켜고 끌 때 통계·배지·바깥 버튼(내 기록 동기화)만 다시 그린다
  function bingoPaintStats(stt) {
    var box = $('#bgStats');
    if (box) box.innerHTML = bingoStatsHtml(stt || bingoStats(bingoDecor(bingoStore())));
    refreshListSubBadges();
    var st = bingoStore();
    var done = bingoDoneKeys(), n = 0;
    if (st.board && st.board.cells) {
      st.board.cells.forEach(function (c) { if (c && done[c.key] && !bingoIsRead(st, c.key)) n++; });
    }
    var sb = $('#bgSyncBtn');
    if (sb) {
      sb.disabled = !n;
      sb.innerHTML = '🔄 내 기록에서 읽은 책 표시' + (n ? ' (+' + n + ')' : '');
    }
  }

  function bingoSubBadge() {
    var st = bingoStore();
    if (st.board && st.board.cells.some(Boolean)) return bingoStats(bingoDecor(st)).readCount + '/25';
    return st.sel.length ? '＋' + st.sel.length : '';
  }

  function refreshListSubBadges() {
    var st = bingoStore();
    var wEl = $('#listSubWeeklyN');
    if (wEl) wEl.textContent = st.weekly.length ? st.weekly.length + '권' : '';
    var bEl = $('#listSubBingoN');
    if (bEl) bEl.textContent = bingoSubBadge();
  }

  /* ── 화면 그리기: 도서관 배지 ── */

  function libBadgeHtml(libsStr, hiInits) {
    if (!libsStr) return '';
    var hi = hiInits || [];
    var out = '';
    for (var i = 0; i < KR_LIBS.length; i++) {
      var ch = KR_LIBS[i][1];
      if (String(libsStr).indexOf(ch) < 0) continue;
      out += '<span class="libb' + (hi.indexOf(ch) >= 0 ? ' on' : '') + '" title="' + KR_LIBS[i][0] + '도서관 소장">' + ch + '</span>';
    }
    return out ? '<span class="libbs" aria-label="소장 도서관">' + out + '</span>' : '';
  }

  function libFullText(libsStr) {
    var names = [];
    for (var i = 0; i < KR_LIBS.length; i++) {
      if (String(libsStr || '').indexOf(KR_LIBS[i][1]) >= 0) names.push(KR_LIBS[i][0]);
    }
    return names.join('·');
  }

  /* ── 화면 그리기: 5×5 빙고판 ── */

  function bingoColorClass(c) {
    if (!c) return '';
    if (c.src === 'weekly') return 'c-weekly';
    if (c.level === 'JK5') return 'c-jk5';
    if (c.level === 'JK6') return 'c-jk6';
    if (c.level === 'JK7') return 'c-jk7';
    return 'c-etc';
  }

  function bingoCellHtml(c, i, lineSet) {
    if (!c) {
      return '<button type="button" class="bgc bgc-empty" data-act="bingo-empty" data-bgcell="' + i + '" aria-label="빈칸 — 베스트·위클리에서 ＋ 빙고를 눌러 채워요">' +
        '<span class="bgc-plus" aria-hidden="true">＋</span><span class="bgc-empty-t">빈칸</span></button>';
    }
    var cls = 'bgc ' + bingoColorClass(c) + (c.read ? ' read' : '') + (lineSet && lineSet[i] ? ' win' : '');
    var libsTxt = libFullText(c.libs);
    var bottom = c.libs ? c.libs : (c.src === 'weekly' ? '위클리' : '');
    var lv = c.level || (c.src === 'weekly' ? '위클리' : '기타');
    var aria = c.title + ' — ' + (c.read ? '읽음' : '안 읽음') + (libsTxt ? ' · ' + libsTxt + '도서관' : '') + ' · 눌러서 읽음 표시';
    return '<button type="button" class="' + cls + '" data-act="bingo-toggle" data-i="' + i + '" data-bgcell="' + i + '" aria-pressed="' + (c.read ? 'true' : 'false') + '" aria-label="' + R.esc(aria) + '">' +
      '<span class="bgc-top"><span class="bgc-lv">' + R.esc(lv) + '</span><span class="bgc-check" aria-hidden="true">✓</span></span>' +
      '<span class="bgc-title">' + R.esc(c.title) + '</span>' +
      (c.author ? '<span class="bgc-by">' + R.esc(c.author) + '</span>' : '') +
      '<span class="bgc-libs">' + R.esc(bottom) + '</span>' +
    '</button>';
  }

  function bingoGridHtml(st) {
    var cells = bingoDecor(st);
    var stt = bingoStats(cells);
    var out = '';
    for (var i = 0; i < 25; i++) out += bingoCellHtml(cells[i], i, stt.lineSet);
    return '<div class="bg-grid" role="group" aria-label="한글책 빙고판 5×5 (25칸)">' + out + '</div>';
  }

  function bingoLibChipsHtml(st) {
    return KR_LIBS.map(function (p) {
      var on = st.bingoLibs.indexOf(p[0]) >= 0;
      return '<button type="button" class="bg-chip' + (on ? ' on' : '') + '" data-act="bingo-lib" data-val="' + p[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + p[0] + '</button>';
    }).join('');
  }

  function bingoSubHtml() {
    var st = bingoStore();
    var b = st.board;
    var cells = bingoDecor(st);
    var stt = bingoStats(cells);
    var hasBoard = !!(b && b.cells.some(Boolean));
    var blank = hasBoard ? cells.filter(function (c) { return !c; }).length : 0;
    var done = bingoDoneKeys();
    var newSync = 0;
    if (hasBoard) cells.forEach(function (c) { if (c && done[c.key] && !c.read) newSync++; });
    var libsSel = st.bingoLibs.length ? st.bingoLibs.join('·') : '도서관 미선택';
    var printMode = st.printMode || 'live';
    var usedLibs = hasBoard && b.libs && b.libs.length ? b.libs : st.bingoLibs;

    var head = '<div class="card bg-head">' +
      '<div class="card-title"><h3>🎯 한글책 빙고판</h3>' +
        '<span class="bg-defer" title="영어책 빙고는 나중에 따로 만들 예정이에요 — 지금은 한글책만">영책 빙고 (준비 중 · 보류)</span></div>' +
      '<p class="bg-lead">5×5 · 25칸 · <b>한글책 전용</b> — 도서관에서 빌릴 수 있는 안 읽은 책으로 채워요. 칸을 누르면 <b>회색 → 컬러</b>(읽음)로 바뀌고, 가로·세로·대각선 한 줄이 모두 컬러면 <b>빙고</b>!</p>' +
      '<div class="bg-lbl">빙고에 넣을 도서관 <span class="tiny muted">(여러 개 고를 수 있어요 · 기본 화명·덕천·부산)</span></div>' +
      '<div class="bg-chips">' + bingoLibChipsHtml(st) + '</div>' +
      '<div class="bg-actions">' +
        '<button type="button" class="btn small primary" data-act="bingo-auto">🎲 ' + (hasBoard && b.mode === 'auto' ? '다시 섞기' : '자동 채우기') + '</button>' +
        '<button type="button" class="btn small" data-act="bingo-pick">✋ 직접 고른 책 <b>' + st.sel.length + '/25</b></button>' +
        (hasBoard && b.mode === 'pick' && blank ? '<button type="button" class="btn small" data-act="bingo-fillempty">➕ 빈칸 자동 채우기 (' + blank + ')</button>' : '') +
        (hasBoard ? '<button type="button" class="btn small ghost" data-act="bingo-clear">🧹 판 비우기</button>' : '') +
      '</div>' +
      '<p class="tiny muted bg-mode-hint">' + (hasBoard
        ? (b.mode === 'pick'
          ? '✋ <b>직접 고른 책</b> 판 — 베스트·위클리에서 <b>＋ 빙고</b>를 누른 책이 빈칸에 차례로 들어와요. 빈칸 ' + blank + '칸.'
          : '🎲 <b>자동 채우기</b> 판 — 다시 누르면 안 읽은 책으로 새로 섞어요.' + (blank ? ' 빈칸 ' + blank + '칸은 고른 도서관에 안 읽은 책이 모자라 생겼어요.' : ''))
        : '아직 판이 없어요. <b>🎲 자동 채우기</b>로 25권을 채우거나, 베스트·위클리에서 <b>＋ 빙고</b>를 눌러 직접 고르세요.') + '</p>' +
    '</div>';

    if (!hasBoard) {
      return head +
        '<div class="card bg-emptycard">' + emptyBox('🎯',
          '빙고판이 아직 비어 있어요.<br>위의 <b>🎲 자동 채우기</b>를 누르면 <b>' + R.esc(libsSel) + '</b> 도서관에서 빌릴 수 있는 안 읽은 한글책 25권이 5×5로 채워져요.<br>또는 <b>📚 베스트</b>·<b>📝 위클리</b>에서 <b>＋ 빙고</b>로 직접 골라 <b>✋ 직접 고른 책</b>을 누르세요.') + '</div>';
    }

    var toolbar = '<div class="card bg-tool">' +
      '<div class="bg-stats" id="bgStats" aria-live="polite">' + bingoStatsHtml(stt) + '</div>' +
      '<div class="bg-meta tiny muted">' + (b.at ? R.fmtDateShort(bingoDateOf(b.at)) + ' 만든 판 · ' : '') + '도서관 ' + R.esc((usedLibs && usedLibs.length ? usedLibs : []).join('·') || '전체') + ' · ' + (b.mode === 'pick' ? '✋ 직접 고른 책' : '🎲 자동') + '</div>' +
      '<div class="bg-actions">' +
        '<button type="button" class="btn small" id="bgSyncBtn" data-act="bingo-sync"' + (newSync ? '' : ' disabled') + '>🔄 내 기록에서 읽은 책 표시' + (newSync ? ' (+' + newSync + ')' : '') + '</button>' +
      '</div>' +
      '<div class="bg-print-row">' +
        '<span class="bg-print-lbl">🖨️ 인쇄 색상</span>' +
        '<div class="bg-pmodes" role="group" aria-label="인쇄 색상">' +
          BINGO_PRINT_MODES.map(function (m) {
            return '<button type="button" class="bg-pmode' + (printMode === m[0] ? ' on' : '') + '" data-act="bingo-printmode" data-val="' + m[0] + '" aria-pressed="' + (printMode === m[0] ? 'true' : 'false') + '">' + m[1] + '</button>';
          }).join('') +
        '</div>' +
        '<button type="button" class="btn small primary bg-printbtn" data-act="bingo-print">🖨️ 인쇄 · PDF 저장</button>' +
      '</div>' +
      '<p class="tiny muted bg-print-hint">' + ({
        live: '읽은 칸만 컬러, 안 읽은 칸은 회색 그대로 — 지금 화면 그대로 A4 한 장에 나와요.',
        all: '25칸을 모두 컬러로 — 단계별 색을 한눈에 보는 판이에요. 읽은 칸에는 ✓가 붙어요.',
        mono: '전부 흰 바탕 검은 테두리 — 읽을 때마다 직접 색칠하는 흑백 판이에요.'
      }[printMode] || '') + '</p>' +
    '</div>';

    var legend = '<div class="bg-legend tiny">' +
      '<span class="bg-lg"><i class="bgc-dot c-jk5"></i>JK5</span>' +
      '<span class="bg-lg"><i class="bgc-dot c-jk6"></i>JK6</span>' +
      '<span class="bg-lg"><i class="bgc-dot c-jk7"></i>JK7</span>' +
      '<span class="bg-lg"><i class="bgc-dot c-weekly"></i>위클리</span>' +
      '<span class="bg-lg"><i class="bgc-dot c-etc"></i>기타</span>' +
      '<span class="bg-lg"><span class="bgc-dot chk">✓</span>읽음</span>' +
    '</div>';

    return head + toolbar +
      '<div class="bg-board-wrap">' + legend + bingoGridHtml(st) +
      '<p class="tiny muted bg-foot-note">칸을 누르면 <b>읽음</b>(컬러)으로 켜지고 다시 누르면 꺼져요. 완성된 줄은 금색 테두리로 빛나요.<br>도서관 초성: 화=화명 · 덕=덕천 · 부=부산 · 구=구포 · 금=금곡 · 만=만덕 — 소장 정보는 2026-12-11 소장 검색 기준, 대출 가능 여부는 도서관에서 확인하세요.</p></div>';
  }

  /* ── 🖨️ A4 인쇄 시트 (화면이 아닌 종이에만 보인다) ── */

  function bingoPrintSheetHtml(st) {
    var b = st.board;
    var cells = bingoDecor(st);
    var stt = bingoStats(cells);
    var mode = st.printMode === 'all' || st.printMode === 'mono' ? st.printMode : 'live';
    var libs = (b.libs && b.libs.length ? b.libs : st.bingoLibs) || [];
    var libsTxt = libs.join(' · ') || '전체 도서관';
    var p = bingoDateOf(b.at).split('-');
    var dateTxt = Number(p[0]) + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
    var html = '';
    for (var i = 0; i < 25; i++) {
      var c = cells[i];
      if (!c) { html += '<div class="bgs-cell empty"><span class="bgs-lv"> </span></div>'; continue; }
      var cls = 'bgs-cell ' + bingoColorClass(c) + (c.read ? ' read' : '') + (stt.lineSet[i] && mode !== 'mono' ? ' win' : '');
      var bottom = c.libs ? c.libs : (c.src === 'weekly' ? '위클리' : '');
      html += '<div class="' + cls + '">' +
        '<div class="bgs-top"><span class="bgs-lv">' + R.esc(c.level || (c.src === 'weekly' ? '위클리' : '기타')) + '</span>' +
          (c.read ? '<span class="bgs-check">✓</span>' : '') + '</div>' +
        '<div class="bgs-title">' + R.esc(c.title) + '</div>' +
        (c.author ? '<div class="bgs-by">' + R.esc(c.author) + '</div>' : '') +
        '<div class="bgs-libs">' + R.esc(bottom) + '</div>' +
      '</div>';
    }
    return '<div class="bg-sheet mode-' + mode + '">' +
      '<div class="bgs-head">' +
        '<div class="bgs-head-l"><div class="bgs-kicker">독서 빙고</div><h1>한글책 빙고판</h1>' +
          '<div class="bgs-sub">5×5 · 25칸 · ' + R.esc(libsTxt) + ' 도서관</div></div>' +
        '<div class="bgs-head-r"><div class="bgs-date">' + dateTxt + '</div>' +
          '<div class="bgs-stat">' + (mode === 'mono'
            ? '완성 ___줄 · ___/25권'
            : '완성 ' + stt.lines.length + '줄 · ' + stt.readCount + '/25권') + '</div>' +
          '<div class="bgs-name">이름 <span class="bgs-line"></span></div></div>' +
      '</div>' +
      '<div class="bgs-grid">' + html + '</div>' +
      '<div class="bgs-foot">' + (mode === 'mono'
        ? '한 권 읽을 때마다 칸에 색칠하고 ✓ 해 보세요. 가로 · 세로 · 대각선 한 줄이 모두 칠해지면 빙고!'
        : '한 줄(가로 · 세로 · 대각선) 5칸이 모두 칠해지면 빙고! · 읽은 칸은 ✓') +
        '<br><span class="bgs-leg">도서관 초성: 화=화명 · 덕=덕천 · 부=부산 · 구=구포 · 금=금곡 · 만=만덕 · 위클리=이번 주 책</span></div>' +
    '</div>';
  }

  function bingoPrint() {
    var st = bingoStore();
    var b = st.board;
    if (!b || !b.cells.some(Boolean)) { toast('먼저 빙고판을 채워 주세요'); return; }
    var host = document.createElement('div');
    host.className = 'bingo-host';
    host.innerHTML = bingoPrintSheetHtml(st);
    document.body.appendChild(host);
    document.body.classList.add('printing-bingo');
    var done = function () {
      document.body.classList.remove('printing-bingo');
      if (host.parentNode) host.parentNode.removeChild(host);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () {
      try { window.print(); } catch (e) { /* 인쇄 창을 못 열어도 종이 시트는 남지 않게 지운다 */ }
      setTimeout(done, 1500);
    }, 100);
    toast('🖨️ 빙고판을 인쇄 창으로 띄웠어요 · PDF로 저장도 돼요');
  }

  /* ── 📝 위클리 (이번 주 한글책 · 이 기기에만) ── */

  function wlById(st, id) {
    return st.weekly.filter(function (w) { return w.id === id; })[0] || null;
  }

  function wlAddBook(st, o) {
    var title = bingoStr(o && o.title, 120);
    if (!title) return { ok: false, empty: true };
    var key = R.titleKey(title);
    if (st.weekly.some(function (w) { return R.titleKey(w.title) === key; })) return { ok: false, dup: true };
    if (st.weekly.length >= 300) return { ok: false, full: true };
    var kb = R.krBestFind(title);
    var author = bingoStr(o.author, 60) || (kb && kb.author) || '';
    var level = bingoNormLevel(o.level) || (kb && bingoNormLevel(kb.level)) || '';
    st.weekly.push({
      id: R.uid('wl'), title: title, author: author, level: level,
      week: bingoStr(o.week, 40), at: new Date().toISOString()
    });
    return { ok: true, added: true };
  }

  function wlAddFromForm() {
    var st = bingoStore();
    var res = wlAddBook(st, { title: wlDraft.title, author: wlDraft.author, level: wlDraft.level, week: wlDraft.week });
    if (res.empty) {
      toast('책 제목을 적어 주세요');
      var el = $('#wlTitle');
      if (el) el.focus();
      return;
    }
    if (res.dup) { toast('이미 위클리에 있는 책이에요'); return; }
    if (!res.ok) { toast('위클리는 300권까지 담을 수 있어요'); return; }
    bingoSave();
    wlDraft = { title: '', author: '', level: wlDraft.level, week: wlDraft.week, bulk: wlDraft.bulk };
    render();
    toast('📝 위클리에 담았어요 · ＋ 빙고로 빙고판에도 올릴 수 있어요');
  }

  // 여러 줄 붙여넣기 — 한 줄에 한 권: 제목 / 지은이 / 단계 (단계는 JK5·JK6·JK7·기타)
  function wlParseBulk(text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var s = String(line || '').replace(/^\s*(?:[-•*·]|\d+[.)])\s*/, '').trim();
      if (!s) return;
      var parts = s.split(/\s*[\/|\t]\s*|\s{2,}/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!parts.length) return;
      var title = parts[0], author = '', level = '', week = '';
      for (var i = 1; i < parts.length; i++) {
        var p = parts[i];
        if (/^(?:jk\s*\d{1,2}|기타)$/i.test(p)) { level = bingoNormLevel(p.replace(/\s+/g, '')); continue; }
        if (!author) { author = p; continue; }
        if (!week) week = p;
      }
      out.push({ title: title, author: author, level: level, week: week });
    });
    return out;
  }

  function wlBulkAdd() {
    var st = bingoStore();
    var rows = wlParseBulk(wlDraft.bulk);
    if (!rows.length) { toast('붙여넣은 줄이 없어요. 한 줄에 한 권씩 적어 주세요'); return; }
    var added = 0, dup = 0, full = 0;
    rows.forEach(function (r) {
      var res = wlAddBook(st, r);
      if (res.ok) added++;
      else if (res.dup) dup++;
      else if (res.full) full++;
    });
    if (added) { bingoSave(); wlDraft.bulk = ''; }
    render();
    toast(added
      ? '📝 위클리에 ' + added + '권 담았어요' + (dup ? ' (이미 있던 ' + dup + '권 건너뜀)' : '') + (full ? ' (300권에서 멈춤)' : '')
      : (dup ? '붙여넣은 ' + dup + '권은 모두 이미 위클리에 있어요' : '담을 책이 없어요'));
  }

  function wlToggleRead(id) {
    var st = bingoStore();
    var w = wlById(st, id);
    if (!w) return;
    var key = R.titleKey(w.title);
    var was = bingoIsRead(st, key);
    if (was) delete st.read[key]; else st.read[key] = R.todayStr();
    bingoSave();
    render();
    toast(was ? '읽음 표시를 풀었어요' : '✔ 읽음으로 표시했어요 · 빙고판에 있으면 컬러로 칠해져요');
  }

  function wlWish(id) {
    var st = bingoStore();
    var w = wlById(st, id);
    if (!w) return;
    var kb = R.krBestFind(w.title);
    var res = R.toggleWish({
      lang: 'ko', title: w.title, author: w.author, publisher: (kb && kb.publisher) || '',
      level: (w.level && w.level !== '기타') ? w.level : ((kb && kb.level) || ''), isbn: (kb && kb.isbn) || ''
    });
    saveOrWarn();
    render();
    toast(res.on ? '🛒 찜에 담았어요 · 도서관 갈 때 모아 볼 수 있어요' : '찜을 풀었어요');
  }

  function wlBingoToggle(id) {
    var st = bingoStore();
    var w = wlById(st, id);
    if (!w) return;
    var key = R.titleKey(w.title);
    if (bingoSelHas(st, key)) {
      bingoDelSel(key);
      render();
      toast('빙고 담기에서 뺐어요');
      return;
    }
    var res = bingoAddSel({ src: 'weekly', title: w.title, author: w.author, level: w.level });
    if (res.full) { toast('빙고는 25권까지 담아요 · 빙고판에서 먼저 빼 주세요'); return; }
    render();
    toast('🎯 빙고에 담았어요 (' + st.sel.length + '/25)' +
      (st.board && st.board.mode === 'pick' ? ' · 빙고판 빈칸에 들어갔어요' : ' · 🎯 빙고판에서 ✋ 직접 고른 책을 누르면 올라가요'));
  }

  function wlDelete(id) {
    var st = bingoStore();
    var w = wlById(st, id);
    if (!w) return;
    if (!confirm('"' + w.title + '"을(를) 위클리에서 뺄까요?')) return;
    st.weekly = st.weekly.filter(function (x) { return x.id !== id; });
    bingoSave();
    render();
    toast('위클리에서 뺐어요');
  }

  function wlRowHtml(st, w) {
    var key = R.titleKey(w.title);
    var read = bingoIsRead(st, key);
    var inSel = bingoSelHas(st, key);
    var wished = R.isWished({ title: w.title, lang: 'ko' });
    var libs = R.krBestLibs(w.title);
    var kb = R.krBestFind(w.title);
    var lv = w.level || (kb && bingoNormLevel(kb.level)) || '';
    var badges = [];
    if (read) badges.push('<span class="ac-badge read">✔ 읽음</span>');
    if (wished) badges.push('<span class="ac-badge wish">🛒 찜</span>');
    if (inSel) badges.push('<span class="ac-badge bingo">🎯 빙고</span>');
    var meta = [w.author, w.week].filter(Boolean).join(' · ');
    return '<article class="wl-item' + (read ? ' read' : '') + (inSel ? ' sel' : '') + '">' +
      '<div class="line1"><h4>' + R.esc(w.title) + '</h4>' +
        (badges.length ? '<div class="list-badges">' + badges.join('') + '</div>' : '') + '</div>' +
      (meta ? '<div class="meta">' + R.esc(meta) + '</div>' : '') +
      '<div class="foot">' +
        '<div class="tags">' + (lv ? '<span class="tag lv">' + R.esc(lv) + '</span>' : '') + libBadgeHtml(libs, []) + '</div>' +
        '<div class="list-acts">' +
          '<button type="button" class="btn small' + (read ? ' primary' : '') + '" data-act="wl-read" data-id="' + R.esc(w.id) + '" aria-pressed="' + (read ? 'true' : 'false') + '">' + (read ? '✔ 읽음' : '읽음 표시') + '</button>' +
          '<button type="button" class="btn small wish-btn' + (wished ? ' on' : '') + '" data-act="wl-wish" data-id="' + R.esc(w.id) + '" aria-pressed="' + (wished ? 'true' : 'false') + '">' + (wished ? '🛒 찜함' : '🛒 찜') + '</button>' +
          '<button type="button" class="btn small bingo-btn' + (inSel ? ' on' : '') + '" data-act="wl-bingo" data-id="' + R.esc(w.id) + '" aria-pressed="' + (inSel ? 'true' : 'false') + '">' + (inSel ? '🎯 담김' : '＋ 빙고') + '</button>' +
          '<button type="button" class="btn small ghost" data-act="wl-del" data-id="' + R.esc(w.id) + '" aria-label="' + R.esc(w.title) + ' 위클리에서 빼기">🗑</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function weeklySubHtml() {
    var st = bingoStore();
    var list = st.weekly;
    var readN = list.filter(function (w) { return bingoIsRead(st, R.titleKey(w.title)); }).length;

    var addCard = '<div class="card wl-addcard">' +
      '<div class="card-title"><h3>＋ 위클리 한글책 담기</h3><span class="hint">이 기기에만 저장 · 읽음·빙고 연동</span></div>' +
      '<div class="wl-form">' +
        '<div class="field wl-f-title"><label for="wlTitle">책 제목 <span class="help">(필수)</span></label>' +
          '<input type="text" id="wlTitle" maxlength="120" autocomplete="off" placeholder="예) 마당을 나온 암탉" value="' + R.esc(wlDraft.title) + '"></div>' +
        '<div class="field wl-f-author"><label for="wlAuthor">지은이 <span class="help">(선택)</span></label>' +
          '<input type="text" id="wlAuthor" maxlength="60" autocomplete="off" placeholder="예) 황선미" value="' + R.esc(wlDraft.author) + '"></div>' +
        '<div class="field wl-f-level"><label for="wlLevel">단계</label><select id="wlLevel">' +
          WL_LEVELS.map(function (o) { return '<option value="' + o[0] + '"' + (wlDraft.level === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field wl-f-week"><label for="wlWeek">주차·메모 <span class="help">(선택)</span></label>' +
          '<input type="text" id="wlWeek" maxlength="40" autocomplete="off" placeholder="예) 1월 1주" value="' + R.esc(wlDraft.week) + '"></div>' +
        '<button type="button" class="btn primary wl-addbtn" data-act="wl-add">＋ 위클리에 담기</button>' +
      '</div>' +
    '</div>';

    var bulkCard = '<div class="card wl-bulkcard">' +
      '<div class="card-title"><h3>📋 여러 줄 붙여넣기로 한꺼번에 담기</h3><span class="hint">한 줄에 한 권</span></div>' +
      '<textarea id="wlBulk" rows="3" maxlength="6000" spellcheck="false" placeholder="한 줄에 한 권 — 제목 / 지은이 / 단계&#10;예) 마당을 나온 암탉 / 황선미 / JK5&#10;예) 사금파리 한 조각 / 서정오 / JK6&#10;예) 제목만 적어도 돼요">' + R.esc(wlDraft.bulk) + '</textarea>' +
      '<div class="wl-bulk-foot"><span class="tiny muted">구분은 <b>/</b> · <b>|</b> · 탭 — 순서는 제목 / 지은이 / 단계(JK5·JK6·JK7·기타). 단계를 비우면 베스트 목록에서 찾아 채워요.</span>' +
        '<button type="button" class="btn primary small" data-act="wl-bulk-add">📋 여러 줄 담기</button></div>' +
    '</div>';

    var body;
    if (!list.length) {
      body = '<div class="card wl-listcard">' + emptyBox('📝',
        '위클리 목록이 아직 비어 있어요.<br><b>저작권 보호를 위해 위클리 목록은 기기에만 저장돼요.</b> 위에 한 줄씩 넣거나 여러 줄 붙여넣기로 담아 보세요!<br><span class="tiny muted">이번 주에 읽으려는 한글책을 제목만 적어도 돼요. (단계 JK5·JK6·JK7 …)</span>') + '</div>';
    } else {
      body = '<div class="card wl-listcard">' +
        '<div class="card-title"><h3>📝 이번 주 위클리 한글책</h3><span class="hint">' + list.length + '권 · 읽음 ' + readN + '권</span></div>' +
        '<div class="wl-list">' + list.map(function (w) { return wlRowHtml(st, w); }).join('') + '</div>' +
      '</div>';
    }
    return addCard + bulkCard + body +
      '<p class="tiny muted wl-note">위클리 목록은 저작권 보호를 위해 공개 저장소에 올리지 않고 <b>이 기기(프로필별)</b>에만 저장돼요. 브라우저 기록을 지우면 함께 사라지니 주의해 주세요.</p>';
  }

  /* ── 목록에 보여 줄 책 고르기 — 내 기록·책장·가져온 목록·공용 사전·한글책 베스트 387권 ── */

  function listFiltered() {
    var f = ui.listFilter;
    var st = bingoStore();
    var inits = bingoInits(st.libFilter);
    var q = f.q.trim().toLowerCase();
    var out = R.catalogAll().filter(function (e) {
      if (f.lang && e.lang !== f.lang) return false;
      if (f.level && e.level !== f.level) return false;
      if (f.wish && !R.isWished(e)) return false;
      if (inits.length && !bingoHeldBy(e.libs, inits)) return false;
      if (q) {
        var hay = [e.title, e.author, e.publisher, e.isbn, e.level, e.category].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    // 찜만 보기에서는 카탈로그에서 빠진 찜(예: 가져온 목록을 지운 기기)도 보여 준다
    if (f.wish) {
      var have = {};
      out.forEach(function (e) { have[R.titleKey(e.title) + '|' + e.lang] = 1; });
      R.wishItems().forEach(function (w) {
        if (have[R.titleKey(w.title) + '|' + w.lang]) return;
        out.push({
          key: R.titleKey(w.title), title: w.title, lang: w.lang, isbn: w.isbn,
          series: '', author: w.author, publisher: w.publisher, pages: 0, level: w.level,
          category: '', readCount: 0, reading: false, shelf: false, shared: false, lastDate: '', sources: ['wish'], libs: ''
        });
      });
    }
    var order = f.lang ? R.LEVELS[f.lang] : R.LEVELS.ko.concat(R.LEVELS.en);
    out.sort(function (a, b) {
      var ai = order.indexOf(a.level), bi = order.indexOf(b.level);
      if (ai < 0) ai = f.lang === 'en' ? 99 : 98;
      if (bi < 0) bi = f.lang === 'en' ? 99 : 98;
      return ai - bi || String(a.title).localeCompare(String(b.title), 'ko');
    });
    return out;
  }

  function listCardHtml(e, i) {
    var personal = e.readCount > 0 || e.reading || e.shelf;
    var wished = R.isWished(e);
    var st = bingoStore();
    var inits = bingoInits(st.libFilter);
    var ko = e.lang !== 'en';
    var libs = ko ? (e.libs || '') : '';
    var inSel = ko && bingoSelHas(st, R.titleKey(e.title));
    var badges = [];
    if (e.readCount > 0) badges.push('<span class="ac-badge read">' + e.readCount + '번 읽음</span>');
    if (e.reading) badges.push('<span class="ac-badge reading">읽는 중</span>');
    if (e.shelf) badges.push('<span class="ac-badge shelf">내 책장</span>');
    if (!personal && e.shared) badges.push('<span class="ac-badge shared">🌐 공용</span>');
    if (!personal && !e.shared && (e.sources || []).indexOf('krbest') >= 0) {
      badges.push('<span class="ac-badge krbest">📚 베스트</span>');
    }
    var meta = [e.author, e.publisher].filter(Boolean).join(' · ');
    var isbn = e.isbn ? 'ISBN ' + e.isbn : '';
    if (e.audioMinutes > 0) badges.push('<span class="ac-badge audio" title="오디오북 러닝타임">🎧 ' + R.fmtMin(e.audioMinutes) + '</span>');
    return '<article class="book-item list-item' + (wished ? ' wished' : '') + '">' +
      '<div class="line1">' +
        '<h4>' + R.esc(e.title) + '</h4>' +
        (badges.length ? '<div class="list-badges">' + badges.join('') + '</div>' : '') +
      '</div>' +
      (meta ? '<div class="meta">' + R.esc(meta) + '</div>' : '') +
      '<div class="foot">' +
        '<div class="tags">' + langPill(e.lang) + levelTag(e.level) + catTag(e.category) +
          libBadgeHtml(libs, inits) + (isbn ? '<span class="tag">' + isbn + '</span>' : '') + '</div>' +
        '<div class="list-acts">' +
          '<button type="button" class="btn small wish-btn' + (wished ? ' on' : '') + '" data-act="list-wish" data-i="' + i + '" aria-pressed="' + (wished ? 'true' : 'false') + '">' + (wished ? '🛒 찜함' : '🛒 찜') + '</button>' +
          '<button type="button" class="btn small primary" data-act="list-read" data-i="' + i + '">읽은 책 기록</button>' +
          '<button type="button" class="btn small ghost" data-act="list-shelf" data-i="' + i + '">책장</button>' +
          (ko ? '<button type="button" class="btn small bingo-btn' + (inSel ? ' on' : '') + '" data-act="list-bingo" data-i="' + i + '" aria-pressed="' + (inSel ? 'true' : 'false') + '">' + (inSel ? '🎯 담김' : '＋ 빙고') + '</button>' : '') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function listBodyHtml() {
    var all = listFiltered();
    listState.items = all;
    var shown = all.slice(0, ui.listLimit);
    var st = bingoStore();
    var selN = st.sel.length;
    var selBar = selN
      ? '<div class="list-selbar"><span>🎯 빙고에 담은 책 <b>' + selN + '/25</b></span>' +
        '<button type="button" class="btn small primary" data-act="list-sub" data-val="bingo">🎯 빙고판 보기 →</button></div>'
      : '';
    var libNote = st.libFilter.length ? ' · 도서관 ' + R.esc(st.libFilter.join('·')) + ' 소장' : '';
    var head = selBar + '<div class="spread" style="margin:14px 2px 0">' +
      '<h3 style="font-size:15px">' + (ui.listFilter.wish ? '🛒 찜한 책' : '단계 순 전체 목록') + '</h3>' +
      '<span class="tiny muted">' + (shown.length < all.length ? shown.length + '권 / 모두 ' + all.length + '권' : '모두 ' + all.length + '권') + libNote + '</span>' +
      '</div>';
    if (!all.length) {
      return head + emptyBox('🛒', ui.listFilter.wish
        ? '아직 찜한 책이 없어요. 아래 책 목록에서 <b>🛒 찜</b>을 눌러 두면 도서관 갈 때 여기서 모아 볼 수 있어요.'
        : '조건에 맞는 책이 없어요. 검색어나 필터를 바꿔 보세요.' + (st.libFilter.length ? '<br><span class="tiny muted">고른 도서관 소장 책이 없으면 도서관 칩을 줄이거나 <b>전체</b>를 눌러 보세요.</span>' : ''));
    }
    var html = head + '<div class="book-list">' + shown.map(function (e, i) { return listCardHtml(e, i); }).join('') + '</div>';
    if (shown.length < all.length) {
      html += '<div class="list-more"><button type="button" class="btn" data-act="list-more">더 보기 (' + (all.length - shown.length) + '권 남음)</button></div>';
    }
    return html;
  }

  function refreshList() {
    var wrap = $('#listWrap');
    if (!wrap) { render(); return; }
    wrap.innerHTML = listBodyHtml();
    var chip = $('#listWishChip');
    if (chip) chip.innerHTML = '🛒 찜 <b>' + R.wishCount() + '</b>';
    var total = $('#listTotal');
    if (total) total.textContent = String(R.catalogAll().length);
    refreshListSubBadges();
  }

  /* ── 📚 책 목록 — 베스트 탭 ── */

  function listSubsHtml() {
    var st = bingoStore();
    var sub = st.sub === 'weekly' || st.sub === 'bingo' ? st.sub : 'best';
    var tabs = [
      ['best', '📚 베스트', '', '한글책 베스트 387권과 내 책 목록'],
      ['weekly', '📝 위클리', st.weekly.length ? st.weekly.length + '권' : '', '이번 주 한글책 위클리 (이 기기에만)'],
      ['bingo', '🎯 빙고판', bingoSubBadge(), '한글책 5×5 빙고판 · 인쇄']
    ];
    return '<div class="list-subs" role="tablist" aria-label="책 목록 보기">' +
      tabs.map(function (t) {
        var on = sub === t[0];
        var idAttr = t[0] === 'weekly' ? ' id="listSubWeeklyN"' : (t[0] === 'bingo' ? ' id="listSubBingoN"' : '');
        return '<button type="button" role="tab" class="list-subtab' + (on ? ' on' : '') + '" aria-selected="' + (on ? 'true' : 'false') + '" data-act="list-sub" data-val="' + t[0] + '" title="' + t[3] + '">' +
          t[1] + '<span class="lsn"' + idAttr + '>' + R.esc(t[2]) + '</span></button>';
      }).join('') +
    '</div>';
  }

  function bestTabHtml() {
    var f = ui.listFilter;
    var info = R.krBestInfo();
    var st = bingoStore();
    var levels = f.lang ? R.LEVELS[f.lang] : R.LEVELS.ko.concat(R.LEVELS.en);
    var libsSel = st.libFilter;
    var libChips = '<div class="lib-chips" role="group" aria-label="도서관 소장 필터 (여러 개 선택)">' +
      '<button type="button" class="lib-chip' + (!libsSel.length ? ' on' : '') + '" data-act="lib-filter" data-val="" aria-pressed="' + (!libsSel.length ? 'true' : 'false') + '">전체</button>' +
      KR_LIBS.map(function (p) {
        var on = libsSel.indexOf(p[0]) >= 0;
        return '<button type="button" class="lib-chip' + (on ? ' on' : '') + '" data-act="lib-filter" data-val="' + p[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + p[0] + ' <b>' + (info.byLib[p[0]] || 0) + '</b></button>';
      }).join('') +
    '</div>';
    return '<div class="card">' +
        '<div class="filters">' +
          '<div class="full search-wrap">' +
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input type="search" id="listSearch" placeholder="제목·지은이·출판사·ISBN 검색" value="' + R.esc(f.q) + '" aria-label="책 목록 검색">' +
          '</div>' +
          selectHtml('listLang', [['', '언어 전체'], ['ko', '한글책'], ['en', '영어책']], f.lang, '언어') +
          selectHtml('listLevel', [['', '단계 전체']].concat(levels.map(function (lv) { return [lv, lv]; })), f.level, '단계') +
        '</div>' +
        '<div class="list-filter-row">' +
          '<button type="button" class="filter-chip' + (f.wish ? ' on' : '') + '" id="listWishChip" data-act="list-wish-only" aria-pressed="' + (f.wish ? 'true' : 'false') + '">🛒 찜 <b>' + R.wishCount() + '</b></button>' +
          '<button type="button" class="filter-chip" data-act="list-reset">필터 지우기</button>' +
          '<span class="tiny muted">기본 목록 <b id="listTotal">' + R.catalogAll().length + '</b>권 · 한글책 베스트 ' + info.count + '권(ISBN ' + info.isbn + '권) 포함</span>' +
        '</div>' +
        '<div class="lib-filter-block">' +
          '<div class="lib-filter-lbl tiny muted">🏛️ 도서관에서 빌릴 수 있는 책만 보기 <span>(한글책 베스트 ' + info.count + '권 중 ' + info.held + '권 소장 · 2026-12-11 기준 · 여러 개 고르기 가능)</span></div>' +
          libChips +
        '</div>' +
      '</div>' +
      '<div id="listWrap">' + listBodyHtml() + '</div>';
  }

  function viewList() {
    var st = bingoStore();
    var sub = st.sub === 'weekly' || st.sub === 'bingo' ? st.sub : 'best';
    var html = '<div class="page-head">' +
        '<div><h2>📚 책 목록</h2><p>읽고 싶은 책은 <b>🛒 찜</b>해 두고, <b>베스트</b>·<b>위클리</b>·<b>🎯 빙고판</b>에서 5×5 한글책 빙고를 채워요.</p></div>' +
      '</div>' +
      listSubsHtml() +
      '<div id="listSubBody">' +
        (sub === 'weekly' ? weeklySubHtml() : (sub === 'bingo' ? bingoSubHtml() : bestTabHtml())) +
      '</div>';
    return html;
  }

  // 책 추가·책장 창에 같이 들어가는 ISBN 칸 — 바코드를 찍거나 직접 적어 찾는다
  function isbnFieldHtml(prefix, value) {
    var id = prefix + 'Isbn';
    return '<div class="field isbn-field">' +
      '<label for="' + id + '">ISBN <span class="help">(바코드를 찍으면 제목·쪽수를 찾아 채워요)</span></label>' +
      '<div class="isbn-row">' +
        '<input type="text" id="' + id + '" name="isbn" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="24" value="' + R.esc(value || '') + '" placeholder="978... 스캔 또는 직접 입력">' +
        '<button type="button" class="btn small scan-btn" data-act="scan-isbn">📷 바코드</button>' +
        '<button type="button" class="btn small" data-act="isbn-lookup">ISBN 찾기</button>' +
      '</div>' +
      '<p class="tiny muted isbn-hint" id="' + prefix + 'IsbnHint">책 뒤쪽 바코드를 찍거나 ISBN을 적고 <b>ISBN 찾기</b>를 누르면 제목·지은이·쪽수를 찾아 채워요.</p>' +
    '</div>';
  }

  function bookFormHtml(book) {
    var b = book || { lang: 'ko', title: '', series: '', author: '', publisher: '', pages: '', level: '', category: '', status: 'done', rating: 0, date: R.todayStr(), memo: '' };    var S = R.state;
    return '<div class="form-grid">' +
      '<div class="field">' +
        '<span class="field-label">어떤 책인가요?</span>' +
        '<div class="seg">' +
          '<label><input type="radio" name="lang" value="ko"' + (b.lang === 'ko' ? ' checked' : '') + '><span>한글책</span></label>' +
          '<label><input type="radio" name="lang" value="en"' + (b.lang === 'en' ? ' checked' : '') + '><span>영어책</span></label>' +
        '</div>' +
      '</div>' +
      isbnFieldHtml('bk', b.isbn) +
      '<div class="field ac-field"><label for="bkTitle">책 제목 <span class="help">(필수)</span></label>' +
        '<div class="ac-wrap">' +
          '<input type="text" id="bkTitle" name="title" required maxlength="120" autocomplete="off" value="' + R.esc(b.title) + '" placeholder="예: 구름을 먹은 고양이">' +
          '<div class="ac-list" id="bkAc" role="listbox" aria-label="전에 읽은 책 제안" hidden></div>' +
        '</div>' +
        '<div class="net-bar">' +
          '<button type="button" class="btn small net-btn" data-act="net-search">🔍 인터넷에서 책 찾기</button>' +
          '<span class="tiny muted">제목으로 지은이·출판사·쪽수까지 찾아 채워요</span>' +
        '</div>' +
        '<div class="net-results" id="netResults" hidden></div>' +
        '<p class="tiny muted ac-hint" id="bkAcHint">제목을 치면 전에 읽은 책·책장에서 단계·쪽수를 찾아 채워 드려요.</p></div>' +
      '<div class="two">' +
        '<div class="field"><label for="bkSeries">시리즈</label><input type="text" id="bkSeries" name="series" list="dlSeries" maxlength="80" value="' + R.esc(b.series) + '"></div>' +
        '<div class="field"><label for="bkLevel">단계</label><select id="bkLevel" name="level"><option value="">선택 안 함</option>' + levelOptions(b.lang, b.level) + '</select></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="bkAuthor">지은이</label><input type="text" id="bkAuthor" name="author" list="dlAuthor" maxlength="60" value="' + R.esc(b.author) + '"></div>' +
        '<div class="field"><label for="bkPublisher">출판사</label><input type="text" id="bkPublisher" name="publisher" list="dlPublisher" maxlength="60" value="' + R.esc(b.publisher) + '"></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="bkPages">쪽수</label><input type="number" id="bkPages" name="pages" inputmode="numeric" min="0" max="9999" value="' + (b.pages || '') + '" placeholder="0"></div>' +
        '<div class="field"><label for="bkCat">영역</label><select id="bkCat" name="category"><option value="">선택 안 함</option>' +
          R.CATEGORIES.map(function (c) { return '<option value="' + c + '"' + (c === b.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="bkStatus">상태</label><select id="bkStatus" name="status">' +
          '<option value="done"' + (b.status === 'done' ? ' selected' : '') + '>완료</option>' +
          '<option value="reading"' + (b.status === 'reading' ? ' selected' : '') + '>읽는중</option>' +
        '</select></div>' +
        '<div class="field"><label for="bkDate">읽은 날짜</label><input type="date" id="bkDate" name="date" value="' + R.esc(b.date) + '"></div>' +
      '</div>' +
      '<div class="field"><span class="field-label">별점</span>' +
        '<div class="rate-row">' + R.RATES.map(function (r) {
          return '<label class="rate-opt"><input type="radio" name="rating" value="' + r.v + '"' + (b.rating === r.v ? ' checked' : '') + '><span><span class="face">' + r.face + '</span>' + r.label + '</span></label>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="field"><label for="bkMemo">메모</label><textarea id="bkMemo" name="memo" maxlength="1000" placeholder="느낀 점, 다음에 읽을 책, 아이 반응 등">' + R.esc(b.memo) + '</textarea></div>' +
      shareFieldHtml() +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn" data-act="close-sheet">취소</button>' +
        '<button type="submit" class="btn primary">' + (book ? '수정 저장' : '기록 추가') + '</button>' +
      '</div>' +
      datalist('dlSeries', R.state.books.map(function (x) { return x.series; })) +
      datalist('dlAuthor', R.state.books.map(function (x) { return x.author; })) +
      datalist('dlPublisher', R.state.books.map(function (x) { return x.publisher; })) +
    '</div>';
  }

  /* ── 책 제목 자동완성 ─────────────────── */

  function setFieldValue(sel, val) {
    if (!sel) return;
    var el = $(sel);
    if (el) el.value = val == null ? '' : val;
  }

  // 지금 창에서 고른 책 종류(한글책 · 영어책)
  function currentLang() {
    var en = $('#sheetForm input[name="lang"][value="en"]');
    if (en && en.checked) return 'en';
    var ko = $('#sheetForm input[name="lang"][value="ko"]');
    if (ko && ko.checked) return 'ko';
    return '';
  }

  /* 인터넷 검색 결과·ISBN으로 책 정보를 채울 때, 같은 책이 내 기록(책벌레)·책장·가져온 목록·
     공용 책 사전에 이미 있으면 거기 있던 단계·영역·쪽수를 비어 있는 칸에만 함께 채운다.
     사용자가 직접 적었거나 이미 채워진 칸은 건드리지 않는다. */
  function fillMetaFromCatalog(title, lang, ids, record) {
    var got = [];
    var m = R.matchCatalogMeta(title, lang || currentLang());
    if (!m) return got;
    function take(sel, val, label) {
      if (!sel || !val) return;
      var el = $(sel);
      if (!el || String(el.value || '').trim()) return;
      el.value = String(val);
      got.push(label);
      if (typeof record === 'function') record(sel, String(val), label);
    }
    take(ids.level, m.level, '단계');
    take(ids.cat, m.category, '영역');
    take(ids.pages, m.pages, '쪽수');
    return got;
  }

  function hideBookSuggest() {
    var box = $(fieldIds().box);
    if (box) { box.hidden = true; box.innerHTML = ''; }
    acState = { items: [], index: -1 };
  }

  function bookSuggestHtml(q) {
    var items = R.searchCatalog(q, 6);
    acState.items = items;
    acState.index = -1;
    if (!items.length) return '';
    return items.map(function (e, i) {
      var badges = [];
      if (e.readCount > 0) badges.push('<span class="ac-badge read">이미 ' + e.readCount + '번 읽음</span>');
      if (e.reading) badges.push('<span class="ac-badge reading">읽는 중</span>');
      if (e.shelf) badges.push('<span class="ac-badge shelf">내 책장</span>');
      // 내 기록에 없는 책을 공용 책 사전에서 찾았을 때만 조용히 표시한다
      if (e.shared && !e.readCount && !e.reading && !e.shelf) {
        badges.push('<span class="ac-badge shared" title="공용 책 사전에서 찾은 책 정보예요">🌐 공용</span>');
      }
      // 기본으로 넣어 둔 한글책 베스트 목록에서 찾았을 때
      if (!e.readCount && !e.reading && !e.shelf && !e.shared && (e.sources || []).indexOf('krbest') >= 0) {
        badges.push('<span class="ac-badge krbest" title="한글책 베스트 초3·4·5 목록에서 찾은 책이에요">📚 베스트</span>');
      }
      // 오디오북 러닝타임을 아는 책 (내 기록·책장·기본 오디오 목록)
      var am = R.lookupAudioMinutes(e.title) || e.audioMinutes || 0;
      if (am > 0) badges.push('<span class="ac-badge audio" title="오디오북 러닝타임">🎧 ' + R.fmtMin(am) + '</span>');
      var meta = [R.LANGS[e.lang], e.level, e.pages ? e.pages + '쪽' : '', e.author].filter(Boolean).join(' · ');
      return '<button type="button" class="ac-item" role="option" data-act="ac-pick" data-i="' + i + '">' +
        '<span class="ac-title">' + R.esc(e.title) + '</span>' +
        '<span class="ac-meta">' + R.esc(meta) + '</span>' +
        (badges.length ? '<span class="ac-badges">' + badges.join('') + '</span>' : '') +
      '</button>';
    }).join('');
  }

  function showBookSuggest(q) {
    var box = $(fieldIds().box);
    if (!box) return;
    var html = bookSuggestHtml(q);
    if (!html) { hideBookSuggest(); return; }
    box.innerHTML = html;
    box.hidden = false;
  }

  function markAc() {
    var box = $(fieldIds().box);
    if (!box) return;
    $$('.ac-item', box).forEach(function (el, i) {
      el.classList.toggle('on', i === acState.index);
    });
  }

  function fillFromCatalog(e) {
    if (!e) return;
    var ids = fieldIds();
    var shelf = isShelfSheet();
    setFieldValue(ids.title, e.title);
    var radio = $('#sheetForm input[name="lang"][value="' + e.lang + '"]');
    if (radio) radio.checked = true;
    if (ids.level && !shelf) {
      var lv = $(ids.level);
      if (lv) lv.innerHTML = '<option value="">선택 안 함</option>' + levelOptions(e.lang, e.level || '');
    } else {
      // 책장은 단계를 직접 고르므로, 지금 고른 단계는 그대로 둔다
      var slv = $('#shLevel');
      if (slv) {
        var keep = R.normLevel(slv.value, e.lang);
        slv.innerHTML = '<option value="">선택 안 함</option>' + levelOptions(e.lang, keep);
      }
    }
    setFieldValue(ids.series, e.series);
    setFieldValue(ids.author, e.author);
    setFieldValue(ids.publisher, e.publisher);
    setFieldValue(ids.pages, e.pages || '');
    if (ids.isbn && e.isbn) {
      var isbnEl = $(ids.isbn);
      if (isbnEl && !String(isbnEl.value || '').trim()) isbnEl.value = R.normIsbn(e.isbn);
    }
    var cat = ids.cat ? $(ids.cat) : null;
    if (cat && e.category) cat.value = e.category;
    var hint = $(ids.hint);
    if (hint) {
      var bits = [];
      if (e.readCount) bits.push('이전에 ' + e.readCount + '번 읽은 책');
      if (e.reading) bits.push('읽는 중인 책');
      if (e.shelf) bits.push('내 책장에 있음');
      hint.textContent = (shelf ? '책 정보를 채웠어요 · 단계는 직접 골라 주세요' : '책 정보를 채웠어요') +
        (bits.length ? ' · ' + bits.join(' · ') : '') +
        (e.level ? ' · ' + e.level : '') + (e.pages ? ' · ' + e.pages + '쪽' : '');
    }
    toast('책 정보를 채웠어요');
  }

  /* ── 인터넷에서 책 찾기 ─────────────── */

  function netReset() {
    netState = { items: [], query: '', loading: false, seq: 0 };
    var box = $('#netResults');
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }

  function fetchJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, ms || 9000);
      fetch(url, ctrl ? { signal: ctrl.signal } : {}).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function (data) {
        if (done) return;
        done = true; clearTimeout(timer); resolve(data);
      }).catch(function (err) {
        if (done) return;
        done = true; clearTimeout(timer); reject(err);
      });
    });
  }

  /* 한글책 검색 주소(앱스 스크립트)는 CORS를 막는 경우가 있어, 안 되면 JSONP로 한 번 더 시도한다 */
  var jsonpSeq = 0;
  var proxyMode = 'json';

  function fetchJsonp(url, ms) {
    return new Promise(function (resolve, reject) {
      var name = '__rpBookJsonp' + (++jsonpSeq);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(new Error('timeout')); }, ms || 9000);
      function finish(err, data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script && script.parentNode) script.parentNode.removeChild(script);
        if (err) reject(err); else resolve(data);
      }
      window[name] = function (data) { finish(null, data); };
      script.onerror = function () { finish(new Error('jsonp')); };
      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + name;
      document.head.appendChild(script);
    });
  }

  function fetchProxy(url, ms) {
    if (proxyMode === 'jsonp') return fetchJsonp(url, ms);
    return fetchJson(url, ms).catch(function () {
      return fetchJsonp(url, ms).then(function (data) {
        proxyMode = 'jsonp';
        return data;
      });
    });
  }

  /* ── 🎧 오디오북 러닝타임 찾기 (iTunes Search API + 내장 기본 목록) ─────
     iTunes Search API 는 CORS 를 허용(access-control-allow-origin: *)하지만
     오디오북 결과에 trackTimeMillis 가 들어오지 않는 경우가 많아(2026-12-20 확인),
     결과에 길이(trackTimeMillis 또는 설명의 Listening Length/Runtime)가 있을 때만 쓰고
     없으면 앱에 넣어 둔 영어책 오디오 목록(assets/catalog-en-audio.js)에서 찾는다. */
  function audioSearchUrl(title, author) {
    var term = [title, author].filter(Boolean).join(' ').trim();
    return 'https://itunes.apple.com/search?media=audiobook&entity=audiobook&limit=5&country=US&term=' + encodeURIComponent(term);
  }

  function pickItunesAudiobook(results, title, author) {
    if (!results || !results.length) return null;
    var k = R.titleKey(title);
    var an = R.titleKey(author || '');
    var best = null, bestS = -1;
    results.forEach(function (r) {
      var name = String(r.collectionName || r.trackName || '');
      var nk = R.titleKey(name);
      var s = 0;
      if (nk === k) s += 5;
      else if (k && nk.indexOf(k) >= 0) s += 3;
      else if (nk && k && k.indexOf(nk) >= 0) s += 2;
      if (an && R.titleKey(r.artistName || '').indexOf(an) >= 0) s += 2;
      if (/unabridged/i.test(name)) s += 1;
      if (s > bestS) { bestS = s; best = r; }
    });
    return bestS > 0 ? best : results[0];
  }

  function itunesBookMinutes(r) {
    if (!r) return 0;
    var ms = Number(r.trackTimeMillis);
    if (ms > 0) return Math.round(ms / 60000);
    var text = String(r.description || '') + '\n' + String(r.collectionName || '');
    var mm = text.match(/(?:listening length|runtime|length)\s*[:\-]?\s*(?:(\d+(?:\.\d+)?)\s*(?:hours?|hrs?))?\s*(?:and\s*)?(?:(\d+)\s*(?:mins?|minutes?))?/i);
    if (mm && (mm[1] || mm[2])) return Math.round(Number(mm[1] || 0) * 60 + Number(mm[2] || 0));
    return 0;
  }

  function audioFindClick() {
    var tEl = $('#shTitle'), aEl = $('#shAuthor');
    var hEl = $('#shAudioH'), mEl = $('#shAudioM'), hintEl = $('#shAudioHint'), cb = $('#shAudio');
    var title = tEl ? String(tEl.value || '').trim() : '';
    if (!title) { toast('책 제목을 먼저 적어 주세요'); if (tEl && tEl.focus) { try { tEl.focus(); } catch (e) {} } return; }
    var author = aEl ? String(aEl.value || '').trim() : '';
    function applyMin(min, from) {
      if (!(min > 0)) return;
      if (hEl) hEl.value = Math.floor(min / 60) || '';
      if (mEl) mEl.value = min % 60 || '';
      if (cb) cb.checked = true;
      if (hintEl) hintEl.textContent = from + ' · 🎧 ' + R.fmtMin(min);
    }
    var local = R.enAudioFind(title);
    if (hintEl) hintEl.textContent = '🎧 오디오북 러닝타임을 찾는 중…';
    if (local) applyMin(local.minutes, '내장 목록에서 찾음');
    var url = audioSearchUrl(title, author);
    fetchJson(url, 8000).catch(function () { return fetchJsonp(url, 8000); })
      .then(function (data) {
        var hit = pickItunesAudiobook((data && data.results) || [], title, author);
        var min = hit ? itunesBookMinutes(hit) : 0;
        if (min > 0) {
          applyMin(min, 'iTunes에서 찾음');
          if (hintEl) hintEl.textContent = 'iTunes 오디오북: ' + hit.collectionName + ' · 🎧 ' + R.fmtMin(min);
          toast('오디오북 러닝타임을 채웠어요 · ' + R.fmtMin(min));
        } else if (local) {
          if (hintEl) hintEl.textContent = '내장 목록에서 찾음 · 🎧 ' + R.fmtMin(local.minutes) +
            (hit ? ' (iTunes: ' + hit.collectionName + ' — 길이 정보 없음)' : '');
          toast('오디오북 러닝타임을 채웠어요 · ' + R.fmtMin(local.minutes));
        } else if (hit) {
          if (hintEl) hintEl.textContent = 'iTunes 오디오북 “' + hit.collectionName + '”을 찾았지만 길이 정보가 없어요. 직접 적어 주세요.';
          toast('오디오북은 찾았지만 길이 정보가 없어요');
        } else {
          if (hintEl) hintEl.textContent = '오디오북을 찾지 못했어요. 제목을 조금 다르게 적거나 직접 입력해 주세요.';
          toast('오디오북 러닝타임을 찾지 못했어요');
        }
      }).catch(function () {
        if (hintEl) hintEl.textContent = local ? ('내장 목록에서 찾음 · 🎧 ' + R.fmtMin(local.minutes))
          : '인터넷에서 찾지 못했어요. 직접 입력해 주세요.';
      });
  }

  function netShowLoading(q) {    var box = $('#netResults');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="net-note">🔎 <b>' + R.esc(q) + '</b> 찾는 중…</div>';
  }

  function netShowMessage(msg) {
    var box = $('#netResults');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="net-note warn">' + msg + '</div>' +
      '<div class="row" style="margin-top:8px">' +
        '<button type="button" class="btn small" data-act="net-search">다시 찾기</button>' +
        '<button type="button" class="link-btn" data-act="net-close">닫기</button>' +
      '</div>';
  }

  function netRender(items, proxy, failed, rateLimited, nlKey, gbKey) {
    var box = $('#netResults');
    if (!box) return;
    var rows = items.map(function (it, i) {
      var bits = [];
      if (it.author) bits.push(it.author);
      if (it.publisher) bits.push(it.publisher);
      bits.push(it.pages ? it.pages + '쪽' : '쪽수 미확인');
      if (it.year) bits.push(it.year);
      return '<button type="button" class="net-item" data-act="net-pick" data-i="' + i + '">' +
        '<span class="net-item-top">' +
          '<span class="net-title">' + R.esc(it.title) + '</span>' +
          (it.lang ? '<span class="net-lang">' + R.LANGS[it.lang] + '</span>' : '') +
          '<span class="net-src">' + R.esc(it.source) + '</span>' +
        '</span>' +
        '<span class="net-meta">' + R.esc(bits.join(' · ')) + '</span>' +
      '</button>';
    }).join('');
    box.hidden = false;
    box.innerHTML = '<div class="net-head"><span class="tiny muted">' + items.length +
        '권 찾았어요 · 누르면 빈 칸을 채워요</span>' +
        '<button type="button" class="link-btn" data-act="net-close">닫기</button></div>' +
      '<div class="net-list">' + rows + '</div>' +
      (rateLimited
        ? (nlKey
            ? '<p class="tiny muted net-foot">Google Books가 잠시 사용량 제한에 걸려 이번엔 빠졌어요. 국립중앙도서관·Open Library에서 찾은 결과는 그대로 보여 드려요.</p>'
            : '<p class="tiny muted net-foot">Google Books가 잠시 사용량 제한에 걸렸어요. 한글책은 <b>설정·백업 → 국립중앙도서관 책 정보</b>에 인증키를 넣으면 Google Books와 상관없이 찾을 수 있어요.</p>') +
          (!gbKey ? '<p class="tiny muted net-foot">영어책은 <b>설정·백업 → 📘 Google Books 책 정보</b>에 무료 개인 API 키를 넣으면 Google Books를 다시 쓸 수 있어요.</p>' : '')
        : (failed ? '<p class="tiny muted net-foot">일부 검색처에서 답이 없었어요. 결과가 부족하면 다시 찾아보세요.</p>' : '') +
          (!nlKey ? '<p class="tiny muted net-foot">한글책은 <b>설정·백업 → 국립중앙도서관 책 정보</b>에 인증키를 넣으면 Google Books와 상관없이 제목·지은이·출판사·쪽수까지 찾을 수 있어요.</p>' : ''));
  }

  var NET_HANGUL = /[\uAC00-\uD7A3]/;

  function netSearch() {
    var titleEl = $(fieldIds().title);
    var q = titleEl ? String(titleEl.value || '').replace(/\s+/g, ' ').trim() : '';
    if (!q) {
      toast('찾을 책 제목을 먼저 적어 주세요');
      if (titleEl) titleEl.focus();
      return;
    }
    var box = $('#netResults');
    if (!box) return;
    var proxy = R.state.settings.bookSearchProxyUrl;
    var nlKey = R.loadNlCert();
    var gbKey = R.loadGBooksKey();
    var seq = ++netState.seq;
    netState.loading = true;
    netState.items = [];
    netState.query = q;
    netShowLoading(q);
    var failed = 0;
    var rateLimited = false;
    var groups = { google: [], openlibrary: [], naver: [], nl: [], nls: [] };

    // 검색처마다 응답 모양이 달라 받은 자리에서 앱 모양으로 바꿔 둔다
    function grab(kind, url) {
      if (!url) return Promise.resolve([]);
      var call = kind === 'naver' ? fetchProxy(url) : fetchJson(url);
      return call.then(function (data) {
        groups[kind] = kind === 'google' ? R.parseGoogleBooks(data)
          : kind === 'openlibrary' ? R.parseOpenLibrary(data)
            : kind === 'nl' ? R.parseNlSeoji(data, q)
              : kind === 'nls' ? R.parseNlSearch(data, q)
                : R.parseNaverProxy(data);
        return groups[kind];
      }).catch(function (err) {
        failed += 1;
        if (err && /429/.test(String(err.message || ''))) rateLimited = true;
        return [];
      });
    }

    function showEmpty() {
      var tip = '';
      if (rateLimited) {
        // Google Books만 막혔을 뿐인데 '검색이 통째로 고장났다'고 오해하지 않도록 나눠 쓴다
        tip = nlKey
          ? 'Google Books만 잠시 사용량 제한에 걸렸어요. 국립중앙도서관에서도 찾아봤지만 이 제목은 없었어요. 잠시 뒤 다시 찾아보세요.'
          : 'Google Books가 잠시 막혔고 국립중앙도서관 인증키도 아직 없어서 한글책은 찾지 못했어요. <b>설정·백업 → 국립중앙도서관 책 정보</b>에 인증키를 넣으면 Google Books와 상관없이 찾을 수 있어요.';
        if (!gbKey) tip += '<br><b>설정·백업 → 📘 Google Books 책 정보</b>에 무료 개인 API 키를 넣으면 Google Books도 다시 쓸 수 있어요.';
      } else if (failed) {
        tip = '인터넷 연결을 확인하거나 직접 입력해 주세요.';
      }
      netShowMessage('찾은 책이 없어요. 다른 제목으로 찾아보거나 직접 입력해 주세요.' +
        (tip ? '<br><span class="tiny">' + tip + '</span>' : ''));
    }

    function showItems(list) {
      netState.loading = false;
      netState.items = list;
      netRender(list, proxy, failed, rateLimited, nlKey, gbKey);
    }

    // 한글 제목에 인증키가 있으면 서지정보와 소장검색에 함께 물어본다.
    // 서지정보는 제목을 앞에서부터 찾아서, 제목 가운데에 낱말이 있는 책
    // ('초등학교 때 수학 꽉 잡는 법 : 아이들의 수학 비밀노트')은 소장검색에만 나온다.
    var useNl = !!(nlKey && NET_HANGUL.test(q));
    var jobs = [grab('google', R.googleBooksUrl(q, gbKey)), grab('openlibrary', R.openLibraryUrl(q))];
    if (proxy) jobs.push(grab('naver', R.proxySearchUrl(proxy, q)));
    if (useNl) {
      jobs.push(grab('nl', R.nlSeojiUrl(nlKey, { title: q })));
      jobs.push(grab('nls', R.nlSearchUrl(nlKey, q)));
    }

    Promise.all(jobs).then(function () {
      if (seq !== netState.seq) return;
      // 두 곳 결과를 합치면 권수가 늘어나므로, 도서관까지 물어봤을 때는 조금 더 보여 준다
      var items = R.mergeSearchResults(groups, q, useNl ? 12 : 10);
      netState.loading = false;
      if (items.length) { showItems(items); return; }
      showEmpty();
    }).catch(function () {
      if (seq !== netState.seq) return;
      netState.loading = false;
      netShowMessage('인터넷 연결을 확인하거나 직접 입력해 주세요.');
    });
  }

  function setBookLang(lang) {
    var radio = $('#sheetForm input[name="lang"][value="' + lang + '"]');
    if (radio) radio.checked = true;
    var lv = $('#bkLevel') || $('#shLevel');
    if (lv) {
      var keep = R.normLevel(lv.value, lang);
      lv.innerHTML = '<option value="">선택 안 함</option>' + levelOptions(lang, keep);
    }
  }

  // 네이버 책은 쪽수를 주지 않아서, ISBN으로 Google Books를 한 번 더 물어본다
  function fillPagesByIsbn(isbn) {
    if (!isbn) return;
    fetchJson(R.googleBooksIsbnUrl(isbn))
      .then(function (data) {
        var list = R.parseGoogleBooks(data);
        var pg = list.length ? list[0].pages : 0;
        var ids = fieldIds();
        var el = $(ids.pages);
        if (pg && el && !String(el.value || '').trim()) {
          el.value = pg;
          var hint = $(ids.hint);
          if (hint) hint.textContent = hint.textContent + ' · 쪽수 ' + pg + '쪽을 찾았어요';
        }
      }).catch(function () {});
  }

  /* ── 📷 바코드 스캔 · ISBN 찾기 ───────────
     책 뒤쪽 ISBN 바코드를 찍으면 ISBN 칸을 바로 채우고, 내 기록 → 인터넷 순으로
     책 정보를 찾아 제목·지은이·쪽수를 채운다. 못 찾아도 ISBN은 칸에 그대로 두어
     제목만 직접 적어 저장하면 다음부터 그 ISBN으로 바로 불러온다. */

  var SCAN_CDN = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
  // 사진 바코드 읽기 보강용 ZXing(TRY_HARDER) — 사진을 찍었을 때만 필요할 때 불러온다
  var ZXING_CDN = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
  var zxingState = { promise: null };
  // 라이브(카메라 영상) ZXing 디코더 — 한 번 만든 reader 와 캔버스를 돌려 쓴다
  var zxLiveState = { reader: null, canvas: null };
  var ISBN_HINT_DEFAULT = '책 뒤쪽 바코드를 찍거나 ISBN을 적고 <b>ISBN 찾기</b>를 누르면 제목·지은이·쪽수를 찾아 채워요.';

  var isbnState = { seq: 0, busy: false, lastIsbn: '', lastFilled: {} };
  var scanState = {
    open: false, tier: '', stream: null, detector: null, loop: 0, zxTick: 0,
    facing: 'environment',   // 언제나 후면(기본) 카메라 — 전면으로 바꾸는 단추는 두지 않는다
    html5: null, libPromise: null, starting: false,
    cameras: [],        // Html5Qrcode.getCameras() 로 받은 [{id, label}]
    cameraId: '',       // 지금 열려 있는 카메라 deviceId (getCameras 로 열었을 때)
    torch: false,       // 🔦 손전등 켜짐 여부
    torchOk: '',        // '' 아직 모름 · 'yes' 지원 · 'no' 지원 안 함
    target: '',         // 'bw' 이면 책벌레 입력 화면으로, 'note' 면 학습노트 카드 검색칸으로 결과를 보낸다
    noteCat: ''         // 'note' 일 때 결과를 보낼 학습노트 카드의 data-cat
  };

  function isbnInputEl() { return $(fieldIds().isbn); }

  function isbnFieldValue() {
    var el = isbnInputEl();
    return el ? String(el.value || '') : '';
  }

  function isbnHint(msg, tone) {
    var el = $(fieldIds().isbnHint);
    if (!el) return;
    el.innerHTML = msg || ISBN_HINT_DEFAULT;
    el.className = 'tiny muted isbn-hint' + (tone ? ' isbn-' + tone : '');
  }

  function scanMsg(text, tone) {
    var el = $('#scanMsg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'scan-msg' + (tone ? ' ' + tone : '');
  }

  function scanFlash(text) {
    var stage = $('#scanStage');
    if (!stage) return;
    stage.classList.add('found');
    scanMsg(text || '찾았어요!', 'ok');
  }

  // 바코드에서 읽은 값 → ISBN(10·13자리). UPC-A(12자리)는 ISBN이 아니라 건너뛴다
  function isbnFromCode(v) {
    var digits = String(v == null ? '' : v).replace(/[^0-9Xx]/g, '');
    return R.normIsbn(digits);
  }

  function pickScannedIsbn(codes) {
    var list = codes || [];
    for (var i = 0; i < list.length; i++) {
      var raw = list[i] && typeof list[i] === 'object' ? list[i].rawValue : list[i];
      var n = isbnFromCode(raw);
      if (n) return n;
    }
    return '';
  }

  function scanLoopNext(fn, ms) {
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn);
    return setTimeout(fn, ms || 250);
  }

  function scanLoopStop() {
    if (!scanState.loop) return;
    // 네이티브 루프는 rAF id, ZXing 루프는 setTimeout id — 둘 다 안전하게 끈다
    try { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(scanState.loop); } catch (e) { /* 무시 */ }
    try { clearTimeout(scanState.loop); } catch (e) { /* 무시 */ }
    scanState.loop = 0;
  }

  function scanStopCamera() {
    scanLoopStop();
    if (scanState.stream) {
      try {
        scanState.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      } catch (e) { /* 무시 */ }
      scanState.stream = null;
    }
    var video = $('#scanVideo');
    if (video) {
      try { video.pause(); } catch (e) {}
      try { video.srcObject = null; } catch (e) {}
    }
  }

  function scanResetStage() {
    var stage = $('#scanStage');
    if (stage) stage.classList.remove('found');
    var video = $('#scanVideo');
    if (video) { video.hidden = true; }
    var box = $('#scanReader');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    scanTorchReset();
  }

  /* ── 🔦 플래시(손전등) ─────────────────────────
     html5-qrcode 는 #scanReader 안에 <video> 를 만들고, 네이티브 경로는 #scanVideo 를 쓴다.
     후면 카메라에서만 켤 수 있어 지원 여부를 확인해 지원되면 단추를 보여 준다. */
  function scanVideoTrack() {
    if (scanState.stream) {
      try {
        var own = scanState.stream.getVideoTracks();
        if (own && own.length) return own[0];
      } catch (e) { /* 무시 */ }
    }
    var box = $('#scanReader');
    var video = (box && box.querySelector) ? box.querySelector('video') : null;
    if (!video) video = $('#scanVideo');
    var stream = video && video.srcObject;
    if (!stream || typeof stream.getVideoTracks !== 'function') return null;
    var tracks = stream.getVideoTracks();
    return tracks && tracks.length ? tracks[0] : null;
  }

  function scanTorchBtn() { return $('#scanTorch'); }

  // 트랙이 어느 쪽을 보고 있는지 — 'environment'(후면)/'user'(전면)/''(모름)
  function scanTrackFacing() {
    var track = scanVideoTrack();
    if (!track || typeof track.getSettings !== 'function') return '';
    try {
      var s = track.getSettings();
      return (s && s.facingMode) || '';
    } catch (e) { return ''; }
  }

  // 기기가 torch 를 지원하는지 — 라이브러리(getRunningTrackCapabilities) → 트랙(getCapabilities) 순
  function scanTorchCaps() {
    var caps = null;
    var qr = scanState.html5;
    if (scanState.tier === 'html5' && qr && typeof qr.getRunningTrackCapabilities === 'function') {
      try { caps = qr.getRunningTrackCapabilities(); } catch (e) { caps = null; }
    }
    if (!caps) {
      var track = scanVideoTrack();
      if (track && typeof track.getCapabilities === 'function') {
        try { caps = track.getCapabilities(); } catch (e) { caps = null; }
      }
    }
    return caps && typeof caps === 'object' ? caps : null;
  }

  function scanTorchRefresh() {
    var running = scanState.tier === 'native' || scanState.tier === 'zxing' || scanState.tier === 'html5';
    var caps = running ? scanTorchCaps() : null;
    var knows = !!(caps && ('torch' in caps));
    if (knows) scanState.torchOk = caps.torch ? 'yes' : 'no';
    if (!running) { scanState.torch = false; scanState.torchOk = ''; }
    var show;
    if (!running || scanState.torchOk === 'no') show = false;
    else if (scanState.torchOk === 'yes') show = true;
    // 지원 여부를 알려 주지 않는 브라우저(아이폰 Safari) — 전면이 아니면 보여 주고 누를 때 시도한다
    else show = scanTrackFacing() !== 'user';
    var btn = scanTorchBtn();
    if (btn) {
      btn.hidden = !show;
      btn.textContent = scanState.torch ? '💡 플래시 끄기' : '🔦 플래시';
      if (btn.classList) btn.classList.toggle('on', !!scanState.torch);
    }
    return show;
  }

  function scanTorchSet(on) {
    var want = !!on;
    var qr = scanState.html5;
    var track = scanVideoTrack();
    var apply = null;
    if (scanState.tier === 'html5' && qr && typeof qr.applyVideoConstraints === 'function') {
      apply = function () { return qr.applyVideoConstraints({ advanced: [{ torch: want }] }); };
    } else if (track && typeof track.applyConstraints === 'function') {
      apply = function () { return track.applyConstraints({ advanced: [{ torch: want }] }); };
    }
    if (!apply) return Promise.reject(new Error('torch'));
    return Promise.resolve().then(apply).then(function () {
      scanState.torch = want;
      scanState.torchOk = 'yes';
      scanTorchRefresh();
      return true;
    }, function (err) {
      scanState.torch = false;
      if (want) {
        scanState.torchOk = 'no';
        scanMsg('이 기기·브라우저에서는 플래시를 켤 수 없어요. 밝은 곳에서 비춰 주세요.', 'warn');
      }
      scanTorchRefresh();
      throw err;
    });
  }

  function toggleScannerTorch() {
    if (!scanState.open) return Promise.resolve(false);
    return scanTorchSet(!scanState.torch).catch(function () { return false; });
  }

  // 스캔을 닫거나 카메라를 다시 열 때 플래시 상태를 되돌린다
  function scanTorchReset() {
    if (scanState.torch) {
      try {
        var qr = scanState.html5;
        var track = scanVideoTrack();
        var p = null;
        if (scanState.tier === 'html5' && qr && typeof qr.applyVideoConstraints === 'function') {
          p = qr.applyVideoConstraints({ advanced: [{ torch: false }] });
        } else if (track && typeof track.applyConstraints === 'function') {
          p = track.applyConstraints({ advanced: [{ torch: false }] });
        }
        if (p && p.catch) p.catch(function () {});
      } catch (e) { /* 무시 */ }
    }
    scanState.torch = false;
    scanState.torchOk = '';
    var btn = scanTorchBtn();
    if (btn) {
      btn.hidden = true;
      btn.textContent = '🔦 플래시';
      if (btn.classList) btn.classList.remove('on');
    }
  }

  function closeScanner() {
    scanState.open = false;
    scanTorchReset();   // 카메라를 끄기 전에 손전등부터 끈다
    scanLoopStop();
    scanStopCamera();
    zxLiveState.reader = null;
    zxLiveState.canvas = null;
    scanState.zxTick = 0;
    var qr = scanState.html5;
    scanState.html5 = null;
    if (qr) {
      try {
        var p = qr.stop ? qr.stop() : null;
        if (p && p.then) p.then(function () { try { qr.clear(); } catch (e) {} }).catch(function () { try { qr.clear(); } catch (e) {} });
        else { try { qr.clear(); } catch (e) {} }
      } catch (e) { /* 무시 */ }
    }
    var bd = $('#scanBackdrop');
    if (bd) bd.hidden = true;
    scanResetStage();
    scanState.tier = '';
    scanState.starting = false;
    scanState.target = '';
    scanState.noteCat = '';
    scanMsg('');
  }

  // 라이브러리·브라우저가 Error가 아닌 문자열을 던지는 경우도 있어 한 줄로 맞춘다
  function errText(err) {
    if (!err) return '';
    return String((err.name || err.message) || err);
  }

  function cameraBlocked(err) {
    return /NotAllowed|Permission|Denied|Security/i.test(errText(err));
  }

  function cameraAvailable() {
    return typeof navigator !== 'undefined' && !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function';
  }

  var PHOTO_TIP = '아래 📷 사진 찍어 스캔을 누르면 카메라 없이도 바코드를 읽을 수 있어요.';

  function scanFail(err) {
    scanTorchReset();
    scanStopCamera();
    var name = errText(err);
    var denied = cameraBlocked(err);
    var missing = /NotFound|DevicesNotFound|SourceUnavailable/i.test(name);
    var insecure = /secure|https/i.test(name);
    scanMsg(denied
      ? '카메라 권한이 꺼져 있어요. 주소창의 ⓐ/🔒 를 눌러 카메라를 허용한 뒤 다시 열어 주세요. ' + PHOTO_TIP
      : missing || insecure
        ? '이 브라우저에서는 카메라를 바로 열 수 없어요. ' + PHOTO_TIP
        : '카메라를 열지 못했어요. ' + PHOTO_TIP, 'warn');
    scanState.tier = '';
    scanTorchRefresh();
  }

  /* html5-qrcode 로 카메라를 한 번 열어 본다.
     cameraIdOrConfig 는 카메라 deviceId 문자열이거나 { facingMode: 'environment' | { exact: … } } 객체.
     문자열은 라이브러리에서 { deviceId: { exact: … } } 로 쓰인다 — facingMode 로 쓰려면 객체로 넘겨야 한다.
     ({ facingMode: { ideal: … } } 는 2.3.8 의 createVideoConstraints 가 던진다) */
  function html5Try(cameraIdOrConfig) {
    var box = $('#scanReader');
    if (!box || typeof window.Html5Qrcode === 'undefined') return Promise.reject(new Error('sdk'));
    box.innerHTML = '';
    box.hidden = false;
    var reader;
    try {
      reader = new window.Html5Qrcode('scanReader', { verbose: false });
    } catch (e) {
      return Promise.reject(new Error('sdk'));
    }
    scanState.html5 = reader;
    /* 상자(qrbox)는 그리지 않는다 — 화면에는 우리 .scan-frame 하나만 남는다.
       책 ISBN(EAN-13·EAN-8·UPC-A·UPC-E)에 집중하고, 좌우 반전(flip) 시도는 끈다. */
    var config = {
      fps: 10,
      aspectRatio: 1.5,
      disableFlip: true
    };
    var HF = window.Html5QrcodeSupportedFormats || {};
    var hFive = [HF.EAN_13, HF.EAN_8, HF.UPC_A, HF.UPC_E].filter(function (f) { return typeof f === 'number'; });
    if (hFive.length) config.formatsToSupport = hFive;
    var started;
    try {
      started = reader.start(cameraIdOrConfig, config, function (text) {
        var isbn = isbnFromCode(text);
        if (isbn) scanFound(isbn);
      }, function () { /* 아직 안 읽힘 */ });
    } catch (e) {
      scanState.html5 = null;
      return Promise.reject(e);
    }
    return Promise.resolve(started).catch(function (err) {
      if (scanState.html5 === reader) scanState.html5 = null;
      try { reader.clear(); } catch (e) { /* 무시 */ }
      throw err;
    });
  }

  // 카메라 목록 — 아이폰은 [전면, 후면] 순서로 오고, 권한을 허용해야 이름이 붙는다
  function scanLoadCameras() {
    if (typeof window.Html5Qrcode === 'undefined' || typeof window.Html5Qrcode.getCameras !== 'function') {
      return Promise.resolve(scanState.cameras || []);
    }
    return Promise.resolve()
      .then(function () { return window.Html5Qrcode.getCameras(); })
      .then(function (list) {
        var cams = (list || []).filter(function (c) { return c && c.id; })
          .map(function (c) { return { id: c.id, label: String(c.label || '') }; });
        if (cams.length) scanState.cameras = cams;
        return scanState.cameras || [];
      })
      .catch(function () { return scanState.cameras || []; });
  }

  var SCAN_BACK_LABEL = /(back|rear|environment|world|후면|뒷면|뒤쪽)/i;
  var SCAN_FRONT_LABEL = /(front|user|facetime|selfie|전면|앞면|셀카)/i;

  /* 후면(기본) 카메라 고르기 —
     ① 이름에 back/rear/environment/후면이 든 카메라 ② 목록의 마지막(아이폰은 후면이 마지막)
     ③ 전면이 아닌 카메라 ④ 그래도 없으면 마지막 카메라 */
  function pickBackCamera(cams) {
    var list = cams || [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (SCAN_BACK_LABEL.test(list[i].label || '')) return list[i];
    }
    for (i = list.length - 1; i >= 0; i--) {
      if (!SCAN_FRONT_LABEL.test(list[i].label || '')) return list[i];
    }
    return list.length ? list[list.length - 1] : null;
  }

  // 열렸는데 전면이면(트랙 설정 facingMode=user) 후면 deviceId 로 한 번 더 열어 본다
  function scanEnsureBack() {
    if (scanTrackFacing() !== 'user') return Promise.resolve(false);
    return scanLoadCameras().then(function (cams) {
      var pick = pickBackCamera(cams);
      if (!pick || !pick.id || SCAN_FRONT_LABEL.test(pick.label || '')) return false;
      return scanStopHtml5().then(function () { return html5Try(pick.id); }).then(function () {
        scanState.cameraId = pick.id;
        return true;
      }, function (err) {
        return Promise.reject(err);
      });
    });
  }

  // 돌고 있는 html5 스캔을 멈추고 화면을 비운다 (사진 스캔은 카메라 스캔과 함께 못 돌린다)
  function scanStopHtml5() {
    var qr = scanState.html5;
    scanState.html5 = null;
    if (!qr) return Promise.resolve(false);
    var stopped = null;
    try { stopped = qr.stop ? qr.stop() : null; } catch (e) { stopped = null; }
    return Promise.resolve(stopped === undefined ? null : stopped).then(function () {
      try { qr.clear(); } catch (e) { /* 무시 */ }
      return true;
    }, function () {
      try { qr.clear(); } catch (e) { /* 무시 */ }
      return false;
    });
  }

  /* 카메라 영상만 #scanVideo 로 연다 — BarcodeDetector(안드로이드 크롬) 와 ZXing(아이폰 Safari) 라이브 스캔이 함께 쓴다.
     바코드가 화면에 작게 보여도 읽히도록 가능한 한 높은 해상도(1920×1080)를 요청한다. */
  function startVideoStream() {
    var video = $('#scanVideo');
    var box = $('#scanReader');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    if (video) video.hidden = false;
    // 후면(기본) 카메라로만 연다 — exact 로 먼저, 후면이 없는 기기(데스크톱)면 느슨하게
    var grab = function (facing, withSize) {
      var v = { facingMode: facing };
      if (withSize) { v.width = { ideal: 1920 }; v.height = { ideal: 1080 }; }
      return navigator.mediaDevices.getUserMedia({ audio: false, video: v });
    };
    return grab({ exact: scanState.facing }, true).catch(function (err) {
      if (cameraBlocked(err)) throw err;
      return grab({ ideal: scanState.facing }, true);
    }).catch(function (err) {
      if (cameraBlocked(err)) throw err;
      return grab(scanState.facing, false);
    }).then(function (stream) {
      // 기다리는 사이 사용자가 창을 닫았으면 카메라를 켜 둔 채 버리지 않는다
      if (!scanState.open) {
        try { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) { /* 무시 */ }
        return null;
      }
      scanState.stream = stream;
      if (!video) throw new Error('video');
      try {
        var tr = stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
        var st = tr && tr.getSettings ? tr.getSettings() : null;
        if (st && st.deviceId) scanState.cameraId = st.deviceId;
      } catch (e) { /* 무시 */ }
      video.srcObject = stream;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.muted = true;
      var p = video.play ? video.play() : null;
      return p && p.catch ? p.catch(function () {}) : null;
    });
  }

  function startNativeScan() {
    scanState.tier = 'native';
    scanMsg('카메라를 여는 중…');
    return startVideoStream().then(function () {
      if (!scanState.open || scanState.tier !== 'native') return false;
      var fmts = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
      try { scanState.detector = new window.BarcodeDetector({ formats: fmts }); }
      catch (e) {
        try { scanState.detector = new window.BarcodeDetector(); } catch (e2) { throw new Error('detector'); }
      }
      scanMsg('');   // 안내 문구는 .scan-tip 에만 보여 준다(같은 문장이 두 번 보이지 않게)
      scanTorchRefresh();
      scanNativeLoop();
      return true;
    }).catch(function (err) {
      if (!scanState.open || scanState.tier !== 'native') return false;
      // BarcodeDetector가 실제로는 동작하지 않는 브라우저면 ZXing 라이브 스캔으로 한 번 더
      if (String((err && err.message) || '') === 'detector') {
        scanStopCamera();
        return startZxingScan();
      }
      scanFail(err);
      return false;
    });
  }

  function scanNativeLoop() {
    if (!scanState.open || scanState.tier !== 'native') return;
    var video = $('#scanVideo');
    if (!video || !scanState.detector) return;
    scanState.detector.detect(video).then(function (codes) {
      if (!scanState.open || scanState.tier !== 'native') return;
      var isbn = pickScannedIsbn(codes);
      if (isbn) { scanFound(isbn); return; }
      scanState.loop = scanLoopNext(scanNativeLoop, 220);
    }).catch(function () {
      if (!scanState.open || scanState.tier !== 'native') return;
      scanState.loop = scanLoopNext(scanNativeLoop, 450);
    });
  }

  /* ── 아이폰 Safari 등 BarcodeDetector 가 없는 브라우저의 라이브 스캔 ─────
     <video> 프레임을 250~300ms 마다 오프스크린 캔버스로 떠서 @zxing/library 의
     MultiFormatReader(TRY_HARDER · EAN_13/EAN_8/UPC_A/UPC_E)로 바로 읽는다.
     한 장면을 여러 모양으로 번갈아 시도한다(6박자, 약 0.26초 간격):
       ① 영상 전체(최대 1024px) — 네모 밖·가장자리에 걸친 바코드
       ② 안내 네모 안 영역 → 1280px 확대 + 언샤프 마스크 — 뿌옇게 보이는 작은 바코드
       ③ 같은 영역 → 1100px + 회색조/하이패스 대비 보정 — 빛반사·테이프 반사
       ④ 보이는 영역의 가운데 가로 띠 → 1024px + 언샤프 마스크 — 네모가 조금 빗나간 경우
       ⑤ 안내 네모를 8~15% 넓힌 영역 → 1100px + 언샤프 마스크 — 바코드가 네모 가장자리에 걸친 경우
       ⑥ 가운데 가로 띠 → 1280px + 하이패스 — 빛반사가 있는 넓은 장면
     ZXing 을 못 불러오면 html5-qrcode 로 넘어간다(상자는 그리지 않아 .scan-frame 하나만 남는다). */
  var ZX_LIVE_MS = 260;

  // object-fit: cover 로 화면에 보이는 원본 영상 영역(가운데)을 원본 픽셀 좌표로 돌려준다
  function scanVisibleSourceRect(video, stage) {
    var vw = video.videoWidth || 0, vh = video.videoHeight || 0;
    if (!vw || !vh) return { x: 0, y: 0, w: 0, h: 0 };
    var sw = stage ? (stage.clientWidth || 0) : 0, sh = stage ? (stage.clientHeight || 0) : 0;
    if (!sw || !sh) return { x: 0, y: 0, w: vw, h: vh, scale: 1 };
    var scale = Math.max(sw / vw, sh / vh);
    var visW = Math.min(vw, sw / scale), visH = Math.min(vh, sh / scale);
    return { x: (vw - visW) / 2, y: (vh - visH) / 2, w: visW, h: visH, scale: scale };
  }

  // 화면의 .scan-frame 네모가 원본 영상의 어느 영역인지 계산한다
  function scanFrameSourceRect(video, stage) {
    var vis = scanVisibleSourceRect(video, stage);
    if (!vis.w || !stage || !stage.getBoundingClientRect) return vis;
    var fr = stage.querySelector('.scan-frame');
    if (!fr || !fr.getBoundingClientRect) return vis;
    var sr = stage.getBoundingClientRect();
    var r = fr.getBoundingClientRect();
    if (!sr.width || !sr.height || !r.width || !r.height) return vis;
    var k = 1 / (vis.scale || 1);
    return { x: vis.x + (r.left - sr.left) * k, y: vis.y + (r.top - sr.top) * k, w: r.width * k, h: r.height * k };
  }

  // 영상의 영역(sx,sy,sw,sh: 원본 픽셀)을 outW 폭으로 그려 → (r>0: 회색조/하이패스, sharp>0: 3×3 언샤프 마스크) → 캔버스
  function barcPrepVideoFrame(video, sx, sy, sw, sh, outW, r, gain, sharp) {
    var W0 = video.videoWidth, H0 = video.videoHeight;
    if (!W0 || !H0) return null;
    sx = Math.max(0, Math.min(W0 - 1, sx)); sy = Math.max(0, Math.min(H0 - 1, sy));
    sw = Math.max(8, Math.min(W0 - sx, sw)); sh = Math.max(8, Math.min(H0 - sy, sh));
    var outH = Math.max(1, Math.round(sh * outW / sw));
    var c = zxLiveState.canvas || (zxLiveState.canvas = document.createElement('canvas'));
    c.width = outW; c.height = outH;
    var ctx = c.getContext('2d', { willReadFrequently: true }) || c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
    if (!r && !sharp) return c;
    var id = ctx.getImageData(0, 0, outW, outH);
    var gray = barcGray(id.data, outW, outH);
    var out;
    if (r) {
      out = barcHighpass(gray, outW, outH, r, gain);
    } else {
      out = new Uint8ClampedArray(outW * outH);
      for (var j = 0; j < outW * outH; j++) out[j] = gray[j];
    }
    if (sharp) {
      // 흐릿하게 보이는 막대 경계를 살린다 — 원본 + k×(원본 − 3×3 평균)
      var bm = barcBoxMean(out, outW, outH, 1);
      for (var q = 0; q < outW * outH; q++) out[q] = out[q] + sharp * (out[q] - bm[q]);
    }
    for (var i = 0, p = 0; i < outW * outH; i++, p += 4) {
      id.data[p] = id.data[p + 1] = id.data[p + 2] = out[i];
      id.data[p + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }

  function zxLiveReader(Z) {
    if (zxLiveState.reader) return zxLiveState.reader;
    var hints = new Map();
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [
      Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E
    ]);
    var reader = new Z.MultiFormatReader();
    reader.setHints(hints);
    zxLiveState.reader = reader;
    return reader;
  }

  function zxLiveDecode(canvas, Z) {
    if (!canvas || !Z) return '';
    try {
      var reader = zxLiveReader(Z);
      var src = new Z.HTMLCanvasElementLuminanceSource(canvas);
      var bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(src));
      var res = reader.decodeWithState(bmp);
      return res && res.getText ? String(res.getText()) : '';
    } catch (e) { return ''; }
  }

  // 한 번에 시도할 프레임 하나를 고른다 (tick % 6 으로 모양을 바꾼다)
  function zxLiveFrame(video, stage, tick) {
    var vw = video.videoWidth, vh = video.videoHeight;
    var phase = ((tick % 6) + 6) % 6;
    var fr, vis, bh;
    if (phase === 0) {
      // ① 영상 전체 — 네모 밖이나 가장자리에 걸친 바코드도 찾는다
      var outW = Math.min(1024, vw < 900 ? Math.round(vw * 1.5) : vw);
      return barcPrepVideoFrame(video, 0, 0, vw, vh, outW, 0, 1, 0);
    }
    if (phase === 1 || phase === 2 || phase === 4) {
      fr = scanFrameSourceRect(video, stage);
      if (!fr || fr.w <= 8 || fr.h <= 8) return null;
      if (phase === 1) return barcPrepVideoFrame(video, fr.x, fr.y, fr.w, fr.h, 1280, 0, 1, 0.4);
      if (phase === 2) return barcPrepVideoFrame(video, fr.x, fr.y, fr.w, fr.h, 1100, 25, 1.5, 0);
      // ⑤ 네모 가장자리에 걸친 바코드까지 — 좌우 8% · 위아래 15% 넓게
      var px = fr.w * 0.08, py = fr.h * 0.15;
      return barcPrepVideoFrame(video, fr.x - px, fr.y - py, fr.w + px * 2, fr.h + py * 2, 1100, 0, 1, 0.4);
    }
    vis = scanVisibleSourceRect(video, stage);
    if (!vis || vis.w <= 8 || vis.h <= 8) return null;
    bh = vis.h * 0.6;
    if (phase === 3) return barcPrepVideoFrame(video, vis.x, vis.y + (vis.h - bh) / 2, vis.w, bh, 1024, 0, 1, 0.4);
    return barcPrepVideoFrame(video, vis.x, vis.y + (vis.h - bh) / 2, vis.w, bh, 1280, 25, 1.7, 0);
  }

  function zxLiveLoop() {
    if (!scanState.open || scanState.tier !== 'zxing') return;
    var video = $('#scanVideo');
    var Z = window.ZXing;
    if (!video || !Z) { scanState.loop = setTimeout(zxLiveLoop, 300); return; }
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      scanState.loop = setTimeout(zxLiveLoop, 180);
      return;
    }
    var tick = scanState.zxTick || 0;
    scanState.zxTick = tick + 1;
    var text = '';
    try {
      var cv = zxLiveFrame(video, $('#scanStage'), tick);
      if (cv) text = zxLiveDecode(cv, Z);
    } catch (e) { text = ''; }
    if (!scanState.open || scanState.tier !== 'zxing') return;
    var isbn = isbnFromCode(text);
    if (isbn) { scanFound(isbn); return; }
    scanState.loop = setTimeout(zxLiveLoop, ZX_LIVE_MS);
  }

  // 후면(기본)이 아닌 카메라가 열렸을 때만 — enumerateDevices 로 후면 deviceId 를 찾아 다시 연다
  function scanEnsureBackStream() {
    if (scanTrackFacing() !== 'user') return Promise.resolve(false);
    var md = navigator.mediaDevices;
    if (!md || typeof md.enumerateDevices !== 'function') return Promise.resolve(false);
    return md.enumerateDevices().then(function (list) {
      var cams = (list || []).filter(function (d) { return d && d.kind === 'videoinput' && d.deviceId; })
        .map(function (d) { return { id: d.deviceId, label: String(d.label || '') }; });
      var pick = pickBackCamera(cams);
      if (!pick || !pick.id || SCAN_FRONT_LABEL.test(pick.label || '')) return false;
      var cur = '';
      try {
        var tr = scanVideoTrack();
        var st = tr && tr.getSettings ? tr.getSettings() : null;
        cur = (st && st.deviceId) || '';
      } catch (e) { cur = ''; }
      if (cur && cur === pick.id) return false;
      var old = scanState.stream;
      return md.getUserMedia({ audio: false, video: { deviceId: { exact: pick.id }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (stream) {
        scanState.stream = stream;
        scanState.cameraId = pick.id;
        if (old) { try { old.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {} }
        var video = $('#scanVideo');
        if (video) {
          video.srcObject = stream;
          video.setAttribute('playsinline', '');
          video.setAttribute('webkit-playsinline', '');
          video.muted = true;
          var p = video.play ? video.play() : null;
          if (p && p.catch) p.catch(function () {});
        }
        return true;
      }, function () { return false; });
    }).catch(function () { return false; });
  }

  function startZxingScan() {
    scanState.tier = 'zxing';
    scanState.zxTick = 0;
    scanMsg('카메라를 여는 중… 권한을 물으면 허용을 눌러 주세요');
    // ZXing 은 미리 받아 두되, 실패하면 null → html5-qrcode 로 넘어간다
    var libP = loadZxingLib().catch(function () { return null; });
    return startVideoStream().then(function () {
      return libP;
    }).then(function (Z) {
      if (!scanState.open || scanState.tier !== 'zxing') return false;
      if (!Z) {
        scanStopCamera();
        return startHtml5Scan();
      }
      return scanEnsureBackStream().then(function () {
        if (!scanState.open || scanState.tier !== 'zxing') return false;
        // 안내 문구는 .scan-tip 에만 둔다 — #scanMsg 는 비워 같은 문장이 두 번 보이지 않게
        scanMsg('');
        scanTorchRefresh();
        scanState.loop = setTimeout(zxLiveLoop, 80);
        return true;
      });
    }).catch(function (err) {
      scanFail(err);
      return false;
    });
  }

  function loadScriptOnce(url) {
    if (!scanState.libPromise) {
      scanState.libPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.onload = function () { resolve(true); };
        s.onerror = function () { reject(new Error('cdn')); };
        document.head.appendChild(s);
      });
    }
    return scanState.libPromise;
  }

  function startHtml5Scan() {
    scanState.tier = 'html5';
    var video = $('#scanVideo');
    if (video) video.hidden = true;
    if (typeof window.Html5Qrcode === 'undefined') {
      scanMsg('바코드 읽기 도구를 불러오는 중…');
      return loadScriptOnce(SCAN_CDN).then(function () {
        if (typeof window.Html5Qrcode === 'undefined') throw new Error('sdk');
        return runHtml5Scan();
      }).catch(function (err) {
        scanState.libPromise = null;   // 다음에 다시 시도할 수 있게
        scanFail(err && err.message === 'cdn' ? new Error('sdk') : err);
      });
    }
    return runHtml5Scan();
  }

  function runHtml5Scan() {
    scanMsg('카메라를 여는 중…');
    /* 후면(기본) 카메라로만 연다.
       ① { facingMode: { exact: 'environment' } } — 아이폰 Safari 에서 확실히 후면
          (문자열 'environment' 는 라이브러리가 deviceId 로 읽어 실패하고, 그 폴백이 전면 카메라였다)
       ② getCameras() 에서 back/rear/environment/후면 이름이거나 마지막 카메라의 deviceId
       ③ 후면이 없는 기기(데스크톱 웹캠)에서는 느슨한 facingMode */
    scanState.cameraId = '';
    return html5Try({ facingMode: { exact: scanState.facing } }).catch(function (err) {
      if (cameraBlocked(err)) throw err;      // 권한 거부면 다른 카메라로도 안 되니 바로 안내
      return scanLoadCameras().then(function (cams) {
        var pick = pickBackCamera(cams);
        if (!pick || !pick.id) throw err;
        return html5Try(pick.id).then(function () {
          scanState.cameraId = pick.id;
        }, function (err2) {
          if (cameraBlocked(err2)) throw err2;
          return html5Try({ facingMode: scanState.facing });
        });
      });
    }).then(function () {
      return scanEnsureBack();   // 열린 화면이 전면이면 후면으로 한 번 더
    }).then(function () {
      scanMsg('');   // 안내 문구는 .scan-tip 에만
      scanTorchRefresh();
      return true;
    }, function (err) {
      scanFail(err);
      return false;
    });
  }

  function openScanner() {
    var bd = $('#scanBackdrop');
    if (!bd) return;
    scanState.open = true;
    scanState.starting = true;
    scanResetStage();
    bd.hidden = false;
    // 카메라를 못 쓰는 브라우저(인앱 브라우저 등)여도 사진으로는 찍을 수 있게 창을 열어 둔다
    if (!cameraAvailable()) {
      scanState.tier = 'file';
      scanMsg('이 브라우저에서는 카메라를 바로 열 수 없어요. ' + PHOTO_TIP, 'warn');
      scanTorchReset();
      return;
    }
    scanMsg('카메라를 여는 중… 권한을 물으면 허용을 눌러 주세요');
    var native = typeof window !== 'undefined' && 'BarcodeDetector' in window && typeof window.BarcodeDetector === 'function';
    if (native) startNativeScan();
    else startZxingScan();
  }

  /* ── 📷 사진에서 바코드 읽기 (여러 번 쪼개고 다듬어 다시 찾기) ──
     사진 한 장에 바코드가 작게 찍혔거나 테이프·빛반사·그림자가 있어도 읽히도록:
     ① 원본·축소본  ② 가운데·좌우 중간·위아래 띠  ③ 3×3 격자 타일(슬라이딩) 로 쪼개서
     ②③에는 지역 평균을 빼는 하이패스(대비 강조)를 입혀 회색조로 바꾸고 ZXing(TRY_HARDER)으로 읽는다.
     EAN-13(978/979)을 먼저 보고, 10·13자리 ISBN이 나오면 바로 돌려준다. */

  function loadZxingLib() {
    if (typeof window !== 'undefined' && window.ZXing) return Promise.resolve(window.ZXing);
    if (!zxingState.promise) {
      zxingState.promise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = ZXING_CDN;
        s.async = true;
        s.onload = function () { resolve(window.ZXing || null); };
        s.onerror = function () { reject(new Error('cdn')); };
        document.head.appendChild(s);
      });
    }
    return zxingState.promise.catch(function (e) { zxingState.promise = null; throw e; });
  }

  function barcGray(data, w, h) {
    var out = new Float32Array(w * h);
    var p = 0;
    for (var i = 0; i < w * h; i++, p += 4) {
      out[i] = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
    }
    return out;
  }

  // 박스 블러 평균(적분 영상) — 반경 r 안의 밝기 평균
  function barcBoxMean(src, w, h, r) {
    var W = w + 1;
    var sum = new Float64Array(W * (h + 1));
    var x, y;
    for (y = 0; y < h; y++) {
      var row = 0;
      for (x = 0; x < w; x++) {
        row += src[y * w + x];
        sum[(y + 1) * W + (x + 1)] = sum[y * W + (x + 1)] + row;
      }
    }
    var out = new Float32Array(w * h);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
        var a = sum[(y1 + 1) * W + (x1 + 1)] - sum[y0 * W + (x1 + 1)] - sum[(y1 + 1) * W + x0] + sum[y0 * W + x0];
        out[y * w + x] = a / ((y1 - y0 + 1) * (x1 - x0 + 1));
      }
    }
    return out;
  }

  // 지역 평균 빼기(하이패스) — 빛반사·그림자·종이색 차이를 지우고 막대 대비를 살린다
  function barcHighpass(gray, w, h, r, gain) {
    var m = barcBoxMean(gray, w, h, r);
    var out = new Uint8ClampedArray(w * h);
    for (var i = 0; i < w * h; i++) out[i] = 128 + (gray[i] - m[i]) * gain;
    return out;
  }

  // 사진의 영역(sx,sy,sw,sh: 원본 픽셀)을 outW 폭으로 그려 → 하이패스(대비 강조) → 캔버스
  function barcPrepCanvas(img, sx, sy, sw, sh, outW, r, gain) {
    var W0 = img.naturalWidth || img.width, H0 = img.naturalHeight || img.height;
    sx = Math.max(0, Math.min(W0 - 1, sx)); sy = Math.max(0, Math.min(H0 - 1, sy));
    sw = Math.max(8, Math.min(W0 - sx, sw)); sh = Math.max(8, Math.min(H0 - sy, sh));
    var outH = Math.max(1, Math.round(sh * outW / sw));
    var c = document.createElement('canvas');
    c.width = outW; c.height = outH;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    if (!r) return c;
    var id = ctx.getImageData(0, 0, outW, outH);
    var gray = barcGray(id.data, outW, outH);
    var hp = barcHighpass(gray, outW, outH, r, gain);
    for (var i = 0, p = 0; i < outW * outH; i++, p += 4) {
      id.data[p] = id.data[p + 1] = id.data[p + 2] = hp[i];
      id.data[p + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }

  function barcDecodeCanvas(canvas, Z) {
    if (!canvas || !Z) return '';
    try {
      var hints = new Map();
      hints.set(Z.DecodeHintType.TRY_HARDER, true);
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
      var reader = new Z.MultiFormatReader();
      reader.setHints(hints);
      var src = new Z.HTMLCanvasElementLuminanceSource(canvas);
      var bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(src));
      var res = reader.decodeWithState(bmp);
      return res && res.getText ? String(res.getText()) : '';
    } catch (e) { return ''; }
  }

  // 사진 사진에서 시도할 영역 목록 — 전체(축소) → 가운데·좌우·띠 → 3×3 타일 → 2×2 판
  function barcPhotoPasses() {
    var list = [
      { x: 0, y: 0, w: 1, h: 1, r: 0, gain: 1 },              // 원본(축소본)
      { x: 0.2, y: 0.2, w: 0.6, h: 0.6, r: 25, gain: 1.5 },   // 가운데
      { x: 0, y: 0.25, w: 0.6, h: 0.5, r: 25, gain: 1.5 },     // 왼쪽 가운데
      { x: 0.4, y: 0.25, w: 0.6, h: 0.5, r: 25, gain: 1.5 },   // 오른쪽 가운데
      { x: 0.05, y: 0.25, w: 0.9, h: 0.5, r: 41, gain: 2.0 },  // 가운데 가로 띠
      { x: 0.05, y: 0.45, w: 0.9, h: 0.5, r: 25, gain: 1.5 }   // 아래쪽 가로 띠
    ];
    var gy, gx;
    for (gy = 0; gy < 3; gy++) {
      for (gx = 0; gx < 3; gx++) {
        list.push({ x: gx / 3, y: gy / 3, w: 1 / 3, h: 1 / 3, r: 25, gain: 1.5 });
      }
    }
    for (gy = 0; gy < 2; gy++) {
      for (gx = 0; gx < 2; gx++) {
        list.push({ x: gx * 0.5, y: gy * 0.5, w: 0.5, h: 0.5, r: 41, gain: 2.0 });
      }
    }
    return list;
  }

  // 사진에서 단계별로 바코드를 찾는다 — 찾은 ISBN(문자열) 또는 '' 을 돌려준다
  function scanPhotoDeep(file) {
    var loadImg = new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
    return loadImg.then(function (got) {
      var img = got.img;
      var W0 = img.naturalWidth || img.width, H0 = img.naturalHeight || img.height;
      var passes = barcPhotoPasses();
      var idx = 0;
      // ① 브라우저 BarcodeDetector 가 있으면 먼저 (안드로이드 크롬 등) — 없으면 건너뜀
      var detTry = Promise.resolve('');
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window && typeof window.BarcodeDetector === 'function') {
        try {
          var det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
          var c0 = barcPrepCanvas(img, 0, 0, W0, H0, Math.min(1400, Math.max(800, W0)), 0, 1);
          detTry = Promise.resolve(det.detect(c0)).then(function (codes) {
            var list = codes || [];
            for (var i = 0; i < list.length; i++) {
              var n = isbnFromCode(list[i] && list[i].rawValue);
              if (n) return n;
            }
            return '';
          }).catch(function () { return ''; });
        } catch (e) { detTry = Promise.resolve(''); }
      }
      return detTry.then(function (hit) {
        if (hit) return hit;
        return loadZxingLib().then(function (Z) {
          if (!Z) return '';
          return new Promise(function (resolve) {
            function step() {
              if (idx >= passes.length) { resolve(''); return; }
              var p = passes[idx];
              idx += 1;
              if (idx > 1) scanMsg('사진에서 바코드를 찾는 중… (' + idx + '/' + passes.length + ')');
              var sw = p.w * W0, sh = p.h * H0;
              var longSide = Math.max(sw, sh);
              var outLong = longSide < 900 ? Math.min(1300, Math.round(longSide * 2)) : 1100;
              var outW = Math.max(240, Math.round(outLong * (sw >= sh ? 1 : sw / sh)));
              var cv, text = '';
              try {
                cv = barcPrepCanvas(img, p.x * W0, p.y * H0, sw, sh, outW, p.r, p.gain);
                text = barcDecodeCanvas(cv, Z);
              } catch (e) { text = ''; }
              var n = isbnFromCode(text);
              if (n) { resolve(n); return; }
              setTimeout(step, 0);   // 화면의 '찾는 중…' 글씨가 바뀌도록 잠깐 쉰다
            }
            step();
          });
        }, function () { return ''; });   // ZXing 을 못 불러오면 여기서는 포기
      }).then(function (isbn) {
        try { URL.revokeObjectURL(got.url); } catch (e) { /* 무시 */ }
        return isbn || '';
      });
    }, function () { return ''; });
  }

  /* 인앱 브라우저·카메라 권한 거부에서도 되는 길 — 찍어 둔 사진에서 바코드를 읽는다.
     Html5Qrcode.scanFile 로 먼저 읽고(깨끗한 사진), 못 읽으면 여러 영역·대비 강조로 다시 읽는다. */
  function scanPhoto(file) {
    if (!file) return Promise.resolve(false);
    scanMsg('사진에서 바코드를 찾는 중…');
    scanTorchReset();
    scanStopCamera();
    return scanStopHtml5().then(function () {
      if (typeof window.Html5Qrcode !== 'undefined') return true;
      scanMsg('바코드 읽기 도구를 불러오는 중…');
      return loadScriptOnce(SCAN_CDN);
    }).then(function () {
      if (typeof window.Html5Qrcode === 'undefined') throw new Error('sdk');
      var box = $('#scanFileReader');
      if (!box) throw new Error('sdk');
      box.innerHTML = '';
      var reader;
      try {
        reader = new window.Html5Qrcode('scanFileReader', { verbose: false });
      } catch (e) {
        throw new Error('sdk');
      }
      if (!reader || typeof reader.scanFile !== 'function') throw new Error('sdk');
      var done = function () { try { reader.clear(); } catch (e) { /* 무시 */ } };
      return Promise.resolve(reader.scanFile(file, false)).then(function (text) {
        done();
        return text;
      }, function (err) {
        done();
        throw err;
      });
    }).then(function (text) {
      var isbn = isbnFromCode(text);
      if (isbn) { scanFound(isbn); return true; }
      // 깨끗한 사진에서 못 읽었어요 → 여러 영역으로 쪼개 대비를 살려 다시 찾는다
      scanMsg('사진에서 바코드를 찾는 중… 조금만 기다려 주세요');
      return scanPhotoDeep(file).then(function (deepIsbn) {
        if (deepIsbn) { scanFound(deepIsbn); return true; }
        scanMsg('사진에서 ISBN 바코드를 찾지 못했어요. 바코드를 가까이·크게 찍고, 빛반사·테이프 반사는 피해서 한 번 더 찍어 주세요. 책 뒤 ISBN 13자리를 직접 쳐도 돼요.', 'warn');
        return false;
      });
    }, function (err) {
      if (typeof window.Html5Qrcode === 'undefined') scanState.libPromise = null;  // 다음에 다시 받아 온다
      var msg = /sdk|cannot load|cdn/i.test(errText(err))
        ? '바코드 읽기 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'
        : '사진에서 바코드를 읽지 못했어요. 바코드가 크게 보이게 다시 찍어 주세요.';
      // 도구를 못 불러와도 사진을 쪼개 다시 찾아 본다
      return scanPhotoDeep(file).then(function (deepIsbn) {
        if (deepIsbn) { scanFound(deepIsbn); return true; }
        scanMsg(msg + ' 빛반사·테이프 반사는 피해서 다시 찍어 보세요. ISBN 13자리를 직접 쳐도 돼요.', 'warn');
        return false;
      });
    });
  }

  function scanFound(isbn) {
    // 책벌레 입력 화면의 📷 — 스캔한 ISBN 을 검색칸에 넣고 바로 찾아 준다
    if (scanState.target === 'bw') {
      scanState.target = '';
      ui.bwQ = isbn;
      scanFlash('ISBN ' + isbn + ' 을(를) 읽었어요');
      setTimeout(closeScanner, 220);
      render();
      bwSearch();
      return;
    }
    // 학습노트 카드 검색창의 📷 — 그 카드의 검색칸에 ISBN을 넣고 바로 찾아 보여 준다
    if (scanState.target === 'note') {
      var ncat = scanState.noteCat || '';
      scanState.target = '';
      scanState.noteCat = '';
      scanFlash('ISBN ' + isbn + ' 을(를) 읽었어요');
      setTimeout(closeScanner, 220);
      var ncard = document.querySelector('.note-card[data-cat="' + ncat + '"]');
      if (ncard) {
        var nbox = $('.note-findbox', ncard);
        var nin = $('.note-find-in', nbox);
        if (nbox && nin) {
          nbox.hidden = false;
          nin.value = isbn;
          noteFindRender(nin);
          noteFindReveal(nbox);
        }
      }
      return;
    }
    var el = isbnInputEl();
    if (el) el.value = isbn;
    scanFlash('ISBN ' + isbn + ' 을(를) 읽었어요');
    setTimeout(closeScanner, 220);
    isbnHint('ISBN ' + isbn + ' 을(를) 읽었어요. 책 정보를 찾는 중…');
    lookupIsbn(isbn);
  }

  // ISBN으로 찾은 책 정보를 빈 칸에만 채운다 (직접 적은 값은 그대로 둔다)
  function applyIsbnItem(item, note) {
    if (!item) return { filled: [] };
    var ids = fieldIds();
    var filled = [];

    // 이 창에서 전에 다른 ISBN으로 채워 둔 칸은 비운다 (사용자가 고쳐 쓴 칸은 건드리지 않는다)
    var thisIsbn = R.normIsbn(item.isbn) || R.normIsbn(isbnFieldValue());
    if (isbnState.lastIsbn && thisIsbn && isbnState.lastIsbn !== thisIsbn) {
      Object.keys(isbnState.lastFilled).forEach(function (sel) {
        var el = $(sel);
        if (el && String(el.value) === String(isbnState.lastFilled[sel])) el.value = '';
      });
    }
    isbnState.lastIsbn = thisIsbn;
    var nowFilled = {};
    var fromCatalog = [];

    function fillIfEmpty(sel, val, label, byCatalog) {
      if (!sel || val == null || val === '') return false;
      var el = $(sel);
      if (!el) return false;
      if (!String(el.value || '').trim()) {
        el.value = val;
        nowFilled[sel] = val;
        filled.push(label);
        if (byCatalog) fromCatalog.push(label);
        return true;
      }
      return false;
    }
    fillIfEmpty(ids.title, item.title, '제목');
    fillIfEmpty(ids.author, item.author, '지은이');
    fillIfEmpty(ids.publisher, item.publisher, '출판사');
    fillIfEmpty(ids.pages, item.pages ? String(item.pages) : '', '쪽수');

    // 구분(한글책/영어책): 사용자가 직접 고른 적이 없고 ISBN 앞자리로 알 수 있을 때만 바꾼다
    var form = $('#sheetForm');
    var touched = !!(form && form.getAttribute && form.getAttribute('data-lang-touched') === '1');
    var isbn = R.normIsbn(item.isbn) || R.normIsbn(isbnFieldValue());
    var lang = (item.lang === 'ko' || item.lang === 'en') ? item.lang : R.isbnLang(isbn);
    if (!touched && (lang === 'ko' || lang === 'en')) {
      var radio = $('#sheetForm input[name="lang"][value="' + lang + '"]');
      if (radio && !radio.checked) { setBookLang(lang); filled.push(R.LANGS[lang]); }
    }

    var cat = ids.cat ? $(ids.cat) : null;
    if (cat && !cat.value && item.category) { cat.value = item.category; filled.push('영역'); }
    var formLang = currentLang() || lang;
    var lv = ids.level ? $(ids.level) : null;
    var lvNow = item.level ? (R.normLevel(item.level, formLang) || item.level) : '';
    if (lv && !lv.value && lvNow) { lv.value = lvNow; filled.push('단계'); }

    // 같은 책이 내 기록(책벌레)·책장·가져온 목록·공용 책 사전에 있으면 단계·영역·쪽수를 함께 채운다
    var meta = R.matchCatalogMeta(item.title, formLang);
    if (meta) {
      if (meta.level) fillIfEmpty(ids.level, meta.level, '단계', true);
      if (meta.category) fillIfEmpty(ids.cat, meta.category, '영역', true);
      if (meta.pages) fillIfEmpty(ids.pages, String(meta.pages), '쪽수', true);
    }

    if (!item.pages && isbn && typeof fillPagesByIsbn === 'function') fillPagesByIsbn(isbn);

    var head = filled.length ? 'ISBN으로 ' + filled.join('·') + ' 칸을 채웠어요' : '이미 적은 칸은 그대로 두었어요';
    if (fromCatalog.length) head += ' · 기존 자료에서 ' + fromCatalog.join('·') + '도 함께 채웠어요';
    isbnState.lastFilled = nowFilled;
    isbnHint(head + (note ? ' · ' + note : '') + ' · 이 ISBN으로 저장됩니다', 'ok');
    toast(filled.length ? '책 정보를 채웠어요' : '이미 적은 정보를 그대로 두었어요');
    return { filled: filled };
  }

  // 내장 목록(한글책 베스트)·내 기록에서 ISBN을 찾았을 때, 쪽수처럼 빈 칸만 국립중앙도서관 서지정보로 보완한다.
  // 인증키가 없거나 연결이 느려도, 이미 채운 제목·지은이·출판사·단계는 그대로 쓸 수 있다.
  function supplementIsbnInfo(isbn, item) {
    if (!isbn || !item) return Promise.resolve(false);
    if (item.pages && item.publisher) return Promise.resolve(false);
    var nlKey = R.loadNlCert();
    if (!nlKey) return Promise.resolve(false);
    return fetchJson(R.nlSeojiUrl(nlKey, { isbn: isbn })).then(function (data) {
      var items = R.parseNlSeoji(data) || [];
      var found = items.filter(function (it) { return R.normIsbn(it.isbn) === isbn; })[0] || items[0];
      if (!found) return false;
      applyIsbnItem({
        title: item.title,
        author: item.author || found.author,
        publisher: item.publisher || found.publisher,
        pages: item.pages || found.pages,
        level: item.level, category: item.category,
        isbn: isbn, lang: item.lang
      }, '국립중앙도서관에서 빠진 칸을 채웠어요');
      return true;
    }).catch(function () { return false; });
  }

  // ISBN으로 책 정보 찾기: 내 기록·책장·목록·공용 사전 → Google Books · Open Library → 한글책 연결
  function lookupIsbn(value) {
    var typed = value == null ? isbnFieldValue() : value;
    var isbn = R.normIsbn(typed);
    var input = isbnInputEl();
    if (!isbn) {
      toast('ISBN은 10자리나 13자리 숫자예요');
      if (input) input.focus();
      isbnHint('ISBN 10자리(끝이 X일 수 있어요) 또는 13자리 숫자를 적어 주세요.', 'warn');
      return Promise.resolve({ ok: false, reason: 'invalid' });
    }
    if (input) input.value = isbn;

    var local = R.findIsbnInCatalog(isbn);
    if (local) {
      var srcs = local.sources || [];
      var personal = srcs.indexOf('book') >= 0 || srcs.indexOf('shelf') >= 0 || srcs.indexOf('catalog') >= 0;
      var note = personal ? '내 기록에서 찾았어요'
        : (srcs.indexOf('shared') >= 0 ? '공용 책 사전'
          : (srcs.indexOf('krbest') >= 0 ? '한글책 베스트 목록' : '내 책 정보'));
      applyIsbnItem(local, note);
      // 쪽수처럼 빠진 칸은 국립중앙도서관 인증키가 있을 때만 조용히 더 채운다
      supplementIsbnInfo(isbn, local);
      return Promise.resolve({ ok: true, source: 'local', item: local });
    }

    var seq = ++isbnState.seq;
    isbnState.busy = true;
    isbnHint('ISBN ' + isbn + ' 으로 인터넷에서 찾는 중…');
    var proxy = R.state.settings.bookSearchProxyUrl;
    var nlKey = R.loadNlCert();
    var gbKey = R.loadGBooksKey();
    var failedJobs = 0;
    var googleLimited = false;
    var groups = { google: [], openlibrary: [], naver: [], nl: [] };
    // 받은 자리에서 검색처별 응답을 앱 모양으로 바꾼다. 한 번도 응답 못 받은 횟수는 failedJobs 에 센다
    function grab(kind, call) {
      return call().then(function (data) {
        groups[kind] = kind === 'google' ? R.parseGoogleBooks(data)
          : kind === 'openlibrary' ? R.parseOpenLibrary(data)
            : kind === 'nl' ? R.parseNlSeoji(data)
              : R.parseNaverProxy(data);
        return groups[kind];
      }).catch(function (err) {
        failedJobs += 1;
        if (kind === 'google' && err && /429/.test(String(err.message || ''))) googleLimited = true;
        return [];
      });
    }
    var jobs = [
      grab('google', function () { return fetchJson(R.googleBooksIsbnUrl(isbn, gbKey)); }),
      grab('openlibrary', function () { return fetchJson(R.openLibraryIsbnUrl(isbn)); })
    ];
    if (proxy) jobs.push(grab('naver', function () { return fetchProxy(R.proxySearchUrl(proxy, isbn)); }));
    // 한글책 ISBN: 국립중앙도서관 서지정보를 함께 물어본다 (없는 ISBN이면 조용히 빈 결과)
    if (nlKey) jobs.push(grab('nl', function () { return fetchJson(R.nlSeojiUrl(nlKey, { isbn: isbn })); }));

    return Promise.all(jobs).then(function () {
      if (seq !== isbnState.seq) return { ok: false, reason: 'stale' };
      isbnState.busy = false;
      var items = R.mergeIsbnResults(groups, isbn, 6);
      var found = items.filter(function (it) { return it.isbn === isbn; })[0] || items[0];
      if (!found) {
        // 못 찾아도 스캔한 ISBN은 칸에 그대로 둔다
        if (input) input.value = isbn;
        var offline = failedJobs >= jobs.length;
        if (offline) {
          isbnHint('인터넷에 연결하지 못했어요 — 이 ISBN 그대로 제목·쪽수만 직접 적어 저장하시면 다음부터 바로 불러와요!' + isbnExtLinksHtml(isbn), 'warn');
          toast('인터넷 연결을 확인해 주세요 · ISBN은 그대로 두었어요');
        } else {
          var gbNote = '';
          if (googleLimited) {
            gbNote = !gbKey
              ? ' Google Books가 지금 <b>사용량 제한(429)</b>에 걸렸어요. <b>설정·백업 → 📘 Google Books 책 정보</b>에 무료 개인 API 키를 넣으면 풀려요.'
              : ' Google Books가 오늘 <b>호출 한도(429)</b>를 넘었어요. 잠시 뒤나 내일 다시 찾아보세요.';
          }
          isbnHint('인터넷에서 못 찾았어요 — 책 <b>제목 일부</b>를 제목 칸에 넣고 다시 찾거나, 이 ISBN 그대로 제목·쪽수만 한 번 직접 적어 저장하시면 다음 스캔부터 바로 불러와요!' + gbNote + isbnExtLinksHtml(isbn), 'warn');
          toast('인터넷에서 못 찾았어요 · ISBN은 그대로 두었어요');
        }
        return { ok: false, reason: offline ? 'offline' : 'empty', isbn: isbn };
      }
      applyIsbnItem(found, '인터넷(' + found.source + ')에서 찾았어요');
      return { ok: true, source: found.source, item: found };
    }).catch(function () {
      isbnState.busy = false;
      if (input) input.value = isbn;
      isbnHint('인터넷에 연결하지 못했어요 — 이 ISBN 그대로 제목·쪽수만 직접 적어 저장하시면 다음부터 바로 불러와요!', 'warn');
      toast('인터넷 연결을 확인해 주세요 · ISBN은 그대로 두었어요');
      return { ok: false, reason: 'offline', isbn: isbn };
    });
  }

  function netPick(i) {
    var it = netState.items[Number(i)];
    if (!it) return;
    var ids = fieldIds();
    var shelf = isShelfSheet();
    var lang = (it.lang === 'ko' || it.lang === 'en') ? it.lang : '';
    setFieldValue(ids.title, it.title);
    if (it.author) setFieldValue(ids.author, it.author);
    if (it.publisher) setFieldValue(ids.publisher, it.publisher);
    if (lang) setBookLang(lang);
    if (it.pages) setFieldValue(ids.pages, it.pages);
    if (ids.isbn && R.normIsbn(it.isbn)) {
      var isbnEl = $(ids.isbn);
      if (isbnEl && !String(isbnEl.value || '').trim()) isbnEl.value = R.normIsbn(it.isbn);
    }
    // 인터넷 검색처는 단계·영역을 모르므로, 같은 책이 내 기록에 이미 있으면 거기서 채운다
    var got = fillMetaFromCatalog(it.title, lang || currentLang(), ids);
    var hint = $(ids.hint);
    if (hint) {
      hint.textContent = '인터넷에서 채웠어요 · ' + it.source +
        (it.pages ? ' · ' + it.pages + '쪽' : ' · 쪽수는 직접 확인해 주세요') +
        (got.length ? ' · 기존 자료에서 ' + got.join('·') + '도 함께 채웠어요' : '') +
        (shelf && got.indexOf('단계') < 0 ? ' · 단계는 직접 골라 주세요' : '');
    }
    if (!it.pages && it.isbn) fillPagesByIsbn(it.isbn);
    toast(it.pages ? '책 정보를 채웠어요' : '책 정보를 채웠어요 · 쪽수를 확인해 주세요');
  }

  /* ══ 구글 시트 동기화 ═══════════════════
     서버 없이 구글 앱스 스크립트 하나로 폰·PC 기록을 맞춘다.
     주소와 암호는 이 기기 브라우저(SYNC_KEY)에만 있고, 시트에는 기록만 간다. */

  var syncState = { busy: false, applying: false, status: 'off', lastError: '', lastSyncAt: null, timer: 0 };
  var SYNC_DEBOUNCE = 800;

  function syncCfg() { return R.loadSyncConfig(); }

  function fmtSyncTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
    var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    if (d.toDateString() === now.toDateString()) return '오늘 ' + hh + ':' + mm;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hh + ':' + mm;
  }

  function syncStatusText() {
    var c = syncCfg();
    if (!R.isSyncReady(c)) return '연결 안 됨';
    if (syncState.busy) return '동기화 중…';
    if (syncState.status === 'error') return '오프라인/오류';
    var t = syncState.lastSyncAt || c.lastSyncAt;
    return '연결됨' + (t ? ' · 마지막 동기화 ' + fmtSyncTime(t) : '');
  }

  function updateSyncBadge() {
    var el = $('#syncBadge');
    if (!el) return;
    var c = syncCfg();
    if (!R.isSyncReady(c)) { el.hidden = true; el.textContent = ''; return; }
    var cls = syncState.busy ? 'busy' : (syncState.status === 'error' ? 'error' : 'on');
    el.hidden = false;
    el.className = 'sync-badge ' + cls;
    el.textContent = '☁️ ' + (syncState.busy ? '동기화 중' : (syncState.status === 'error' ? '시트 오류' : '시트 연결'));
    el.title = syncStatusText();
  }

  function refreshSyncPanel() {
    var st = $('#syncStatus');
    if (st) {
      var c = syncCfg();
      st.className = 'sync-status ' + (!R.isSyncReady(c) ? 'off' : syncState.busy ? 'busy' : syncState.status === 'error' ? 'error' : 'on');
      st.textContent = syncStatusText();
    }
    var hint = $('#syncPinHint');
    if (hint) hint.hidden = !syncCfg().pin;
    updateSyncBadge();
  }

  function syncStart() {
    syncState.busy = true;
    refreshSyncPanel();
  }

  function syncEnd() {
    syncState.busy = false;
    refreshSyncPanel();
  }

  function syncMarkOk() {
    syncState.status = 'ok';
    syncState.lastError = '';
    syncState.lastSyncAt = new Date().toISOString();
    var c = syncCfg();
    c.lastSyncAt = syncState.lastSyncAt;
    R.saveSyncConfig(c);
    refreshSyncPanel();
  }

  function syncFail(code, message, silent) {
    syncState.status = 'error';
    syncState.lastError = message || '';
    refreshSyncPanel();
    var out = $('#syncResult');
    if (out && !silent) {
      var msg = code === 'pin' ? '동기화 암호가 맞지 않아요. 앱스 스크립트의 SYNC_PIN 과 똑같이 적어 주세요.'
        : code === 'setup' ? '앱스 스크립트의 SYNC_PIN 에 먼저 암호를 적어 주세요.'
          : (message || '시트와 연결하지 못했어요.');
      out.innerHTML = '⚠️ ' + R.esc(msg);
    }
    if (!silent) toast(code === 'pin' ? '동기화 암호가 맞지 않아요' : (code === 'setup' ? '앱스 스크립트 암호를 먼저 정해 주세요' : '동기화하지 못했어요'));
  }

  function syncGetJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, ms || 15000);
      fetch(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (res) { return res.text(); })
        .then(function (text) {
          if (done) return;
          done = true; clearTimeout(timer);
          try { resolve(JSON.parse(String(text || '').replace(/^\)\]\}'\n/, ''))); }
          catch (e) { reject(new Error('json')); }
        })
        .catch(function (err) {
          if (done) return;
          done = true; clearTimeout(timer); reject(err);
        });
    });
  }

  // 앱스 스크립트가 CORS를 막으면 JSONP로 한 번 더
  function syncJsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = '__rpSyncJsonp' + (++jsonpSeq);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(new Error('timeout')); }, 15000);
      function finish(err, data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script && script.parentNode) script.parentNode.removeChild(script);
        if (err) reject(err); else resolve(data);
      }
      window[name] = function (data) { finish(null, data); };
      script.onerror = function () { finish(new Error('jsonp')); };
      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + name;
      document.head.appendChild(script);
    });
  }

  // text/plain 으로 보내면 사전 요청(preflight)이 없어 앱스 스크립트로 바로 간다
  function syncPost(body) {
    var c = syncCfg();
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body };
    return fetch(c.url, opts).then(function (res) {
      return res.text();
    }).then(function (text) {
      try { return JSON.parse(String(text || '')); }
      catch (e) { return { ok: true, unreadable: true }; }
    }).catch(function (err) {
      // 응답을 읽지 못하는 경우(no-cors)라도 시트에는 저장됐을 수 있어 한 번 더 보낸다.
      // 같은 내용을 통째로 덮어쓰는 방식이라 두 번 저장돼도 결과는 같다.
      var opts2 = { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body };
      return fetch(c.url, opts2).then(function () {
        return { ok: true, unreadable: true };
      }).catch(function () { throw err; });
    });
  }

  function syncPull(silent) {
    var c = syncCfg();
    if (!R.isSyncReady(c)) return Promise.resolve(false);
    var url = R.buildPullUrl(c.url, c.pin, Date.now());
    syncStart();
    return syncGetJson(url).catch(function () { return syncJsonp(url); }).then(function (raw) {
      syncEnd();
      var res = R.parseSyncResponse(raw);
      if (!res.ok) {
        syncFail(res.code, res.message, silent);
        return false;
      }
      syncMarkOk();
      if (res.empty) {
        // 시트가 아직 비어 있으면 이 기기 기록을 올려 둔다
        if (R.hasRecords(R.buildSyncPayload())) {
          if (!silent) toast('연결됐어요. 이 기기 기록을 시트에 올려 둘게요');
          syncPush(true);
        } else if (!silent) toast('연결됐어요. 시트가 아직 비어 있어요');
        return true;
      }
      var which = R.syncDecision(res.data);
      if (which === R.syncSource.remote) {
        syncState.applying = true;
        var applied = R.applySyncPayload(res.data, res.updatedAt);
        syncState.applying = false;
        if (!applied.ok) { syncFail('shape', applied.message, silent); return false; }
        render();
        toast('구글 시트에서 최신 기록을 불러왔어요');
        return true;
      }
      if (which === R.syncSource.local) {
        if (syncCfg().autoSync) syncPush(true);
        else if (!silent) toast('연결됐어요. 이 기기 기록이 더 최신이라 시트는 그대로 두었어요');
        return true;
      }
      if (!silent) toast('연결됐어요');
      return true;
    }).catch(function () {
      syncEnd();
      syncFail('', '시트에 연결하지 못했어요. 주소와 배포 설정(액세스: 모든 사용자)을 확인해 주세요.', silent);
      return false;
    });
  }

  function syncPush(silent) {
    var c = syncCfg();
    if (!R.isSyncReady(c)) return Promise.resolve(false);
    var body = R.buildPushBody(c.pin, R.buildSyncPayload());
    var out = $('#syncResult');
    if (out && !silent) out.textContent = '시트로 보내는 중…';
    syncStart();
    return syncPost(body).then(function (raw) {
      syncEnd();
      var res = R.parseSyncResponse(raw);
      if (!res.ok) {
        syncFail(res.code, res.message, silent);
        return false;
      }
      var wasUnreadable = !!(raw && raw.unreadable);
      syncMarkOk();
      if (out && !silent) {
        out.innerHTML = wasUnreadable
          ? '✅ 보냈어요 · 답을 읽지 못했지만 시트에는 저장됐을 거예요. 잠시 뒤 화면을 다시 열어 확인해 주세요.'
          : '✅ 시트에 저장했어요 · ' + (res.counts ? '책 ' + res.counts.books + ' · 듣기 ' + res.counts.listening + ' · 학습 ' + res.counts.study + '건' : '');
      }
      if (!silent) toast('구글 시트로 보냈어요');
      return true;
    }).catch(function () {
      syncEnd();
      syncFail('', '시트로 보내지 못했어요. 인터넷 연결을 확인해 주세요.', silent);
      return false;
    });
  }

  // 기록이 바뀌면 잠깐 모았다가 한 번만 보낸다
  function scheduleSyncPush() {
    if (syncState.applying) return;
    var c = syncCfg();
    if (!R.isSyncReady(c) || !c.autoSync) return;
    if (syncState.timer) clearTimeout(syncState.timer);
    syncState.timer = setTimeout(function () {
      syncState.timer = 0;
      syncPush(true);
    }, SYNC_DEBOUNCE);
  }

  function syncConnect() {
    var c = syncCfg();
    if (!R.isSyncReady(c)) {
      toast('웹 앱 주소와 동기화 암호를 먼저 적어 주세요');
      var u = $('#syncUrl');
      if (u) u.focus();
      return;
    }
    var out = $('#syncResult');
    if (out) out.textContent = '연결 확인 중…';
    syncPull(false);
  }

  function syncDisconnect() {
    if (!confirm('이 기기에서 시트 동기화를 끊을까요? 시트에 저장된 기록은 그대로 남아 있어요.')) return;
    R.clearSyncConfig();
    syncState.status = 'off';
    syncState.lastSyncAt = null;
    syncState.lastError = '';
    render();
    toast('동기화 연결을 해제했어요');
  }

  /* ══ 🌐 공용 책 사전 ═════════════════════
     모두가 함께 채우는 책 정보(종류·제목·지은이·쪽수·단계·영역).
     보내는 것은 책 정보 여섯 칸뿐이고(날짜·메모·별점·이름 없음), 받은 목록은 이 기기에
     담아 두었다가 제목 자동완성에 쓴다. 주소도 이 기기에만 저장한다. */

  var sharedState = { busy: false, status: 'off', error: '', count: 0, fetchedAt: '' };

  function sharedUrl() { return R.sharedCatalogUrl(); }

  function fmtSharedTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
    var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    if (d.toDateString() === now.toDateString()) return '오늘 ' + hh + ':' + mm;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hh + ':' + mm;
  }

  function sharedStatusText() {
    if (!sharedUrl()) return '연결 안 됨';
    if (sharedState.busy) return '받는 중…';
    if (sharedState.status === 'error') return '오류';
    var info = R.sharedCatalogInfo();
    var n = sharedState.count || info.count;
    var t = sharedState.fetchedAt || info.fetchedAt;
    return (n ? '연결됨 · ' + n.toLocaleString() + '권' : '연결됨 (아직 비어 있음)') +
      (t ? ' · ' + fmtSharedTime(t) : '');
  }

  function refreshSharedPanel() {
    var st = $('#sharedStatus');
    if (st) {
      var cls = !sharedUrl() ? 'off' : sharedState.busy ? 'busy' : sharedState.status === 'error' ? 'error' : 'on';
      st.className = 'sync-status ' + cls;
      st.textContent = sharedStatusText();
    }
    updateSyncBadge();
  }

  function sharedGetJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, ms || 15000);
      fetch(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (res) { return res.text(); })
        .then(function (text) {
          if (done) return;
          done = true; clearTimeout(timer);
          try { resolve(JSON.parse(String(text || '').replace(/^\)\]\}'\n/, ''))); }
          catch (e) { reject(new Error('json')); }
        })
        .catch(function (err) {
          if (done) return;
          done = true; clearTimeout(timer); reject(err);
        });
    });
  }

  // 공용 사전 목록 받기 — 앱을 열 때와 설정의 [지금 새로고침]에서 부른다
  function refreshSharedCatalog(silent) {
    var url = sharedUrl();
    if (!url) { sharedState.status = 'off'; refreshSharedPanel(); return Promise.resolve(false); }
    if (sharedState.busy) return Promise.resolve(false);
    var listUrl = R.sharedListUrl(url, '');
    if (!listUrl) return Promise.resolve(false);
    sharedState.busy = true;
    refreshSharedPanel();
    return sharedGetJson(listUrl).catch(function () { return sharedJsonp(listUrl); }).then(function (raw) {
      sharedState.busy = false;
      var res = R.parseSharedCatalogResponse(raw);
      if (!res.ok) {
        sharedState.status = 'error';
        sharedState.error = res.message || '공용 책 사전을 읽지 못했어요.';
        refreshSharedPanel();
        if (!silent) toast(sharedState.error);
        return false;
      }
      R.saveSharedCatalog(res.items, new Date().toISOString());
      sharedState.status = 'ok';
      sharedState.error = '';
      sharedState.count = res.items.length;
      sharedState.fetchedAt = new Date().toISOString();
      refreshSharedPanel();
      if (!silent) {
        toast(res.items.length
          ? '공용 책 사전 ' + res.items.length.toLocaleString() + '권을 새로 받았어요'
          : '연결됐어요. 아직 공용 책 사전이 비어 있어요' + (res.hint ? ' · ' + res.hint : ''));
      }
      return true;
    }).catch(function () {
      sharedState.busy = false;
      sharedState.status = 'error';
      sharedState.error = '공용 책 사전에 연결하지 못했어요. 주소와 배포 설정(액세스: 모든 사용자)을 확인해 주세요.';
      refreshSharedPanel();
      if (!silent) toast(sharedState.error);
      return false;
    });
  }

  // 앱스 스크립트가 CORS를 막으면 JSONP로 한 번 더
  function sharedJsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = '__rpSharedJsonp' + (++jsonpSeq);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(new Error('timeout')); }, 15000);
      function finish(err, data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script && script.parentNode) script.parentNode.removeChild(script);
        if (err) reject(err); else resolve(data);
      }
      window[name] = function (data) { finish(null, data); };
      script.onerror = function () { finish(new Error('jsonp')); };
      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + name;
      document.head.appendChild(script);
    });
  }

  // 책 정보 나누기 — 저장을 막지 않도록 조용히 보내고, 실패해도 기록은 그대로 남긴다
  function contributeBook(item) {
    var url = sharedUrl();
    if (!url || !item || !String(item.title || '').trim()) return;
    var body = R.buildContributeBody(item);
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body };
    try {
      fetch(url, opts).then(function (res) { return res.text(); }).then(function (text) {
        try {
          var j = JSON.parse(String(text || ''));
          if (j && j.ok === false) console.warn('공용 책 사전 저장 실패', j.error || j.code);
        } catch (e) { /* 답을 못 읽어도 저장됐을 수 있다 */ }
      }).catch(function () {
        // 응답을 읽지 못하는 경우(no-cors)에도 시트에는 들어갔을 수 있어 한 번 더 보낸다.
        // 같은 책이면 비어 있던 칸만 채우므로 두 번 보내도 결과는 같다.
        try { fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }); } catch (e2) { /* 무시 */ }
      });
    } catch (e) { /* 인터넷이 없어도 기록 저장은 계속된다 */ }
  }

  // 두 창(책 추가·책장에 추가)에 들어가는 체크박스
  function shareFieldHtml() {
    if (!sharedUrl()) {
      return '<p class="tiny muted share-hint">🌐 <b>설정·백업 → 공용 책 사전</b>을 연결하면 이 책의 제목·지은이·쪽수·단계·영역을 이웃과 나눌 수 있어요.</p>';
    }
    return '<label class="switch-row share-row">' +
      '<input type="checkbox" id="shareCatalog" name="shareCatalog"' + (R.sharePref() ? ' checked' : '') + '>' +
      '<span>🌐 공용 책 사전에 책 정보 나누기 <span class="tiny muted">(제목·지은이·쪽수·단계·영역만 · 읽은 날짜·메모·이름은 올리지 않아요)</span></span>' +
    '</label>';
  }

  function sharedCardHtml() {
    var url = sharedUrl();
    var info = R.sharedCatalogInfo();
    var cls = !url ? 'off' : sharedState.busy ? 'busy' : sharedState.status === 'error' ? 'error' : 'on';
    return '<div class="card shared-card">' +
        '<div class="card-title"><h3>🌐 공용 책 사전 <span class="tiny muted">(모두가 함께 채우는 책 정보)</span></h3>' +
          '<span class="sync-status ' + cls + '" id="sharedStatus">' + R.esc(sharedStatusText()) + '</span></div>' +
        '<p class="desc tiny muted">책의 <b>종류·제목·지은이·쪽수·단계·영역</b>만 함께 나누고 받아요. 읽은 날짜·별점·메모·아이 이름 같은 기록은 <b>올리지도 받지도 않아요</b>. 내 책벌레·책장에 이미 있는 책은 내가 적은 정보가 늘 먼저예요.</p>' +
        '<form data-form="shared-settings" novalidate>' +
          '<div class="field"><label for="sharedUrl">공용 책 사전 웹 앱 주소</label>' +
            '<input type="url" id="sharedUrl" name="sharedUrl" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="' + R.esc(url) + '">' +
          '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px">' +
            '<button type="submit" class="btn small primary">저장</button>' +
            '<button type="button" class="btn small" data-act="shared-refresh">지금 새로고침</button>' +
            (url ? '<button type="button" class="link-btn danger" data-act="shared-clear">받은 목록 지우기</button>' : '') +
          '</div>' +
          '<div class="tiny muted" id="sharedResult" style="margin-top:8px">' +
            (url && info.count ? '이 기기에 담아 둔 책 ' + info.count.toLocaleString() + '권 · 마지막 받기 ' + R.esc(fmtSharedTime(info.fetchedAt)) : '') +
          '</div>' +
        '</form>' +
        '<details class="net-help">' +
          '<summary>공용 책 사전 만드는 법 (3단계)</summary>' +
          '<ol>' +
            '<li>새 구글 시트를 만들고 이름을 <b>공용 책 사전</b>으로 바꿉니다. 받은 <b>공용책사전_초기목록.csv</b>를 열어 전체 복사해 <b>A1</b>에 붙여 넣으면 책 목록이 한 번에 들어가요.</li>' +
            '<li>시트에서 <b>확장 프로그램 → Apps Script</b>를 누르고 <b>공용책사전_코드.txt</b> 내용을 전부 붙여 넣어 저장합니다.</li>' +
            '<li><b>배포 → 새 배포</b>에서 유형 <b>웹 앱</b>, 실행 <b>나</b>, 액세스 <b>모든 사용자</b>로 배포하고 나온 주소(<b>…/exec</b>)를 위 칸에 붙여 넣고 <b>저장</b>을 누르면 끝!</li>' +
          '</ol>' +
          '<p class="tiny muted" style="margin-top:6px">주소는 이 기기 브라우저에만 저장되고 백업 파일·시트 동기화에는 들어가지 않아요. 코드를 고쳤다면 배포 관리에서 <b>새 버전</b>으로 다시 배포해야 반영됩니다.</p>' +
        '</details>' +
      '</div>';
  }

  /* ══ 듣기 기록 ═══════════════════════ */

  function listenStats(iso) {
    var ls = R.state.listening;
    var today = ls.filter(function (l) { return l.date === iso; });
    var month = ls.filter(function (l) { return R.monthKey(l.date) === R.monthKey(iso); });
    return {
      todayMin: R.sum(today, function (l) { return l.minutes; }),
      todayCount: today.length,
      monthMin: R.sum(month, function (l) { return l.minutes; }),
      focusMin: R.sum(month, function (l) { return l.type === 'focus' ? l.minutes : 0; }),
      passiveMin: R.sum(month, function (l) { return l.type === 'passive' ? l.minutes : 0; })
    };
  }

  function viewListening() {
    var d = ui.listenDraft;
    var st = listenStats(d.date);
    var total = Math.max(1, st.focusMin + st.passiveMin);

    var groups = R.groupBy(R.state.listening.slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    }), function (l) { return l.date; });
    var dates = Object.keys(groups).sort().reverse();

    return '' +
      '<div class="page-head"><div><h2>듣기 기록</h2><p>집중듣기·흘려듣기 시간을 버튼으로 빠르게 더하세요.</p></div></div>' +

      '<form class="card" data-form="listen-quick" id="listenForm" novalidate>' +
        '<div class="seg-wrap" style="justify-content:center">' +
          '<div class="seg">' +
            '<label><input type="radio" name="type" value="focus"' + (d.type === 'focus' ? ' checked' : '') + '><span>🎧 집중듣기</span></label>' +
            '<label><input type="radio" name="type" value="passive"' + (d.type === 'passive' ? ' checked' : '') + '><span>🎵 흘려듣기</span></label>' +
          '</div>' +
        '</div>' +

        '<div class="time-display"><span class="num" id="listenMinutes">' + d.minutes + '</span><span class="unit">분</span></div>' +

        '<div class="quick-times">' +
          [1, 5, 15].map(function (n) { return '<button type="button" class="btn add" data-act="add-time" data-n="' + n + '">+' + n + '분</button>'; }).join('') +
          [30, 60].map(function (n) { return '<button type="button" class="btn add" data-act="add-time" data-n="' + n + '">+' + (n === 60 ? '1시간' : n + '분') + '</button>'; }).join('') +
          '<button type="button" class="btn reset" data-act="reset-time">초기화</button>' +
        '</div>' +

        '<div style="height:14px"></div>' +

        '<div class="form-grid">' +
          '<div class="field"><label for="lsTitle">무엇을 들었나요?</label>' +
            '<input type="text" id="lsTitle" name="title" maxlength="120" placeholder="예: The Little Blue Bird 음원" value="">' +
          '</div>' +
          '<div class="field"><span class="field-label">날짜</span>' +
            '<div class="row">' +
              '<button type="button" class="btn small' + (d.date === R.todayStr() ? ' primary' : '') + '" data-act="listen-date" data-val="today">오늘</button>' +
              '<button type="button" class="btn small' + (d.date === R.shiftDays(R.todayStr(), -1) ? ' primary' : '') + '" data-act="listen-date" data-val="yesterday">어제</button>' +
              '<input type="date" id="lsDate" name="date" value="' + R.esc(d.date) + '" style="flex:1;min-width:140px">' +
            '</div>' +
          '</div>' +
          '<div class="field"><span class="field-label">어땠나요?</span>' +
            '<div class="rate-row">' + R.RATES.map(function (r) {
              return '<label class="rate-opt"><input type="radio" name="rating" value="' + r.v + '"' + (d.rating === r.v ? ' checked' : '') + '><span><span class="face">' + r.face + '</span>' + r.label + '</span></label>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="field"><label for="lsMemo">메모</label><textarea id="lsMemo" name="memo" maxlength="500" placeholder="몇 번 반복했는지, 반응 등"></textarea></div>' +
        '</div>' +

        '<button type="submit" class="btn primary block" style="margin-top:14px">듣기 기록 저장</button>' +

        '<div class="mini-stats">' +
          '<div class="mini-stat"><div class="k">선택한 날</div><div class="v">' + R.fmtMin(st.todayMin) + '</div></div>' +
          '<div class="mini-stat"><div class="k">이번 달</div><div class="v">' + R.fmtMin(st.monthMin) + '</div></div>' +
          '<div class="mini-stat"><div class="k">집중듣기</div><div class="v">' + R.fmtMin(st.focusMin) + '</div></div>' +
          '<div class="mini-stat"><div class="k">흘려듣기</div><div class="v">' + R.fmtMin(st.passiveMin) + '</div></div>' +
        '</div>' +
        '<div class="bars">' +
          '<div class="bar-row"><span class="name">집중듣기</span><div class="track"><i style="width:' + Math.round(st.focusMin / total * 100) + '%;background:#D9704F"></i></div><span class="val">' + R.fmtMinShort(st.focusMin) + '</span></div>' +
          '<div class="bar-row"><span class="name">흘려듣기</span><div class="track"><i style="width:' + Math.round(st.passiveMin / total * 100) + '%;background:#7FA88B"></i></div><span class="val">' + R.fmtMinShort(st.passiveMin) + '</span></div>' +
        '</div>' +
      '</form>' +

      '<div class="card">' +
        '<div class="card-title"><h3>최근 기록</h3><span class="hint">' + R.state.listening.length + '건</span></div>' +
        (dates.length ? dates.map(function (date) {
          var items = groups[date];
          var totalMin = R.sum(items, function (l) { return l.minutes; });
          return '<div class="log-group">' +
            '<h4>📅 ' + R.fmtDate(date) + ' <span class="muted tiny">' + R.fmtMin(totalMin) + '</span></h4>' +
            '<div class="log-list">' + items.map(function (l) {
              return '<div class="log-row">' +
                '<div style="min-width:0">' +
                  '<div class="t">' + (l.type === 'focus' ? '🎧' : '🎵') + ' ' + R.esc(l.title || '제목 없음') + '</div>' +
                  '<div class="m">' + (l.memo ? R.esc(l.memo) : '') + '</div>' +
                '</div>' +
                '<div class="row" style="gap:2px;flex:0 0 auto">' +
                  '<span class="r">' + R.fmtMinShort(l.minutes) + '</span>' +
                  '<button class="icon-btn" data-act="edit-listen" data-id="' + l.id + '" aria-label="수정">✎</button>' +
                  '<button class="icon-btn" data-act="del-listen" data-id="' + l.id + '" aria-label="삭제">🗑</button>' +
                '</div>' +
              '</div>';
            }).join('') + '</div></div>';
        }).join('') : emptyBox('🎧', '아직 듣기 기록이 없어요. 위 버튼으로 시간을 더하고 저장해 보세요.')) +
      '</div>';
  }

  function listenFormHtml(l) {
    var v = l || { type: 'focus', minutes: 20, title: '', date: R.todayStr(), rating: 0, memo: '' };
    return '<div class="form-grid">' +
      '<div class="field"><span class="field-label">종류</span><div class="seg">' +
        '<label><input type="radio" name="type" value="focus"' + (v.type === 'focus' ? ' checked' : '') + '><span>🎧 집중듣기</span></label>' +
        '<label><input type="radio" name="type" value="passive"' + (v.type === 'passive' ? ' checked' : '') + '><span>🎵 흘려듣기</span></label>' +
      '</div></div>' +
      '<div class="two">' +
        '<div class="field"><label for="mdMinutes">시간(분)</label><input type="number" id="mdMinutes" name="minutes" inputmode="numeric" min="1" max="1440" value="' + (v.minutes || '') + '" required></div>' +
        '<div class="field"><label for="mdDate">날짜</label><input type="date" id="mdDate" name="date" value="' + R.esc(v.date) + '"></div>' +
      '</div>' +
      '<div class="field"><label for="mdTitle">제목</label><input type="text" id="mdTitle" name="title" maxlength="120" value="' + R.esc(v.title) + '"></div>' +
      '<div class="field"><label for="mdArea">영역 (흘려듣기)</label><select id="mdArea" name="category"><option value="">선택 안 함</option>' +
        (R.ENJOY_AREAS || []).map(function (a) { return '<option value="' + R.esc(a) + '"' + (v.category === a ? ' selected' : '') + '>' + R.esc(a) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="field"><span class="field-label">평가</span><div class="rate-row">' + R.RATES.map(function (r) {
        return '<label class="rate-opt"><input type="radio" name="rating" value="' + r.v + '"' + (v.rating === r.v ? ' checked' : '') + '><span><span class="face">' + r.face + '</span>' + r.label + '</span></label>';
      }).join('') + '</div></div>' +
      '<div class="field"><label for="mdMemo">메모</label><textarea id="mdMemo" name="memo" maxlength="500">' + R.esc(v.memo) + '</textarea></div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">저장</button></div>' +
    '</div>';
  }

  /* ══ 학습노트 ════════════════════════ */

  var STUDY_PANES = [
    ['write', '학습노트 쓰기'], ['quest', '🎮 퀘스트·타이머'], ['view', '학습노트 보기'], ['plan', '학습계획'],
    ['result', '결과분석'], ['analysis', '포트폴리오 분석'], ['cats', '항목 관리']
  ];

  function viewStudy() {
    var pane = ui.studyPane;
    if (!STUDY_PANES.some(function (p) { return p[0] === pane; })) pane = 'write';
    var tabs = '<div class="pf-tabs" role="tablist" aria-label="학습노트 메뉴">' +
      STUDY_PANES.map(function (p) {
        var on = pane === p[0];
        return '<button type="button" role="tab" class="pf-tab' + (on ? ' on' : '') + '" aria-selected="' + on +
          '" data-act="note-pane" data-val="' + p[0] + '">' + p[1] + '</button>';
      }).join('') + '</div>';

    if (pane === 'write') {
      return '' +
        '<div class="page-head"><div><h2>학습노트</h2><p>책벌레에 담은 책·듣기를 불러와 사진과 글자 모양까지 그날의 학습노트로 남겨요.</p></div>' +
        '<button type="button" class="btn small qt-go-quest" data-act="note-pane" data-val="quest">🎮 퀘스트·타이머로 공부하기</button></div>' +
        tabs + studyWriteView();
    }
    if (pane === 'quest') {
      return '' +
        '<div class="page-head"><div><h2>🎮 오늘의 퀘스트</h2><p>오늘의 퀘스트를 고르고 타이머로 공부하면 학습노트에 저절로 기록돼요. 완료하면 보물상자가 열려요!</p></div>' +
        '<div class="row qt-head-btns"><button type="button" class="btn small" data-act="qt-shop-edit">🛒 상점 편집</button>' +
        '<button type="button" class="btn small" data-act="qt-settings-open">⚙ 보상 설정</button></div></div>' +
        tabs + viewQuest();
    }
    if (pane === 'plan') return '<div class="page-head"><div><h2>📅 학습계획</h2><p>기간과 항목을 정하고 요일별 목표 시간을 적어 계획을 세워요.</p></div></div>' + tabs + viewPlan();
    if (pane === 'result') return '<div class="page-head"><div><h2>📈 학습계획 결과분석</h2><p>계획 기간의 실제 기록을 모아 항목별 달성률을 봐요.</p></div></div>' + tabs + viewPlanResult();
    if (pane === 'analysis') return '<div class="page-head"><div><h2>📊 포트폴리오 분석</h2><p>영역별·월간·일 평균·그래프·책 단계별로 학습 기록을 살펴봐요.</p></div></div>' + tabs + viewPortfolio();
    if (pane === 'cats') return '<div class="page-head"><div><h2>⚙ 항목 관리</h2><p>학습노트·학습계획·분석에 쓰는 항목을 직접 바꿀 수 있어요.</p></div></div>' + tabs + viewCatManager();

    var seg = '<div class="seg period">' +
      [['day', '일'], ['week', '주'], ['month', '월'], ['year', '년']].map(function (m) {
        return '<label><input type="radio" name="studyMode" value="' + m[0] + '"' +
          (ui.studyMode === m[0] ? ' checked' : '') + ' data-act="study-mode"><span>' + m[1] + '</span></label>';
      }).join('') + '</div>';

    var desc = ui.studyMode === 'week'
      ? '월요일부터 일요일까지 한 주의 공부·독서를 모아 봐요.'
      : ui.studyMode === 'month'
        ? '한 달의 공부 시간과 읽은 책·쪽수를 봐요.'
        : ui.studyMode === 'year'
          ? '3월부터 다음 해 2월까지, 학년도 전체를 봐요.'
          : '달력에서 하루를 눌러 그날의 독서·듣기·공부를 한눈에 봐요.';

    return '' +
      '<div class="page-head"><div><h2>학습노트</h2><p>' + desc + '</p></div>' + seg + '</div>' +
      tabs +
      (ui.studyMode === 'week' ? studyWeekView()
        : ui.studyMode === 'month' ? studyMonthView()
          : ui.studyMode === 'year' ? studyYearView()
            : studyDayView());
  }

  /* ══ 🎮 퀘스트 · 집중 타이머 · 보물상자 · 캠스터디 ════════════════════════
     학습노트 안의 '🎮 퀘스트·타이머' 탭. 퀘스트(공부·습관)를 고르고 ▶ 시작 → ■ 완료 → 🎁 상자,
     경과 시간(1분 이상)은 그날 학습노트(study)에 자동 저장되고, 보상은 쿠폰 보관함·통장에 쌓인다.
     👀 캠스터디는 선택 토글 — 영상은 기기 밖으로 나가지 않고 브라우저 안에서만 자리 여부를 살핀다. */

  var QT_CHECK_STUDY = ['틀린 문제를 다시 확인했어요', '한 줄씩 꼼꼼하게 끝까지 했어요'];
  var QT_CHECK_HABIT = ['스스로 알아서 척척 해냈어요', '다음에도 이렇게 할래요'];
  var CAM_AWAY_MS = 10000;    // 10초 넘게 자리에 없으면 타이머 자동 일시정지
  var CAM_UNKNOWN_RESET = true;

  var qt = {
    timer: null,     // { date, cat, questId, targetMin, startedAt, accumMs, running, pausedByCam }
    tickId: null,
    finish: null,    // 완료 시트에 담긴 내용 { source, date, cat, questId, minutes, elapsedMs, targetMin, targetMet, canComplete, label, habit, photos }
    reward: null     // 보물상자 모달 상태 { big, busy, revealed, timerId }
  };

  var qtCam = {
    on: false, stream: null, video: null, canvas: null, ctx: null,
    timerId: null, detector: null, mode: 'heuristic',
    status: 'off',   // off · starting · present · checking · away · denied · unsupported
    absent: false, absentSince: 0, prevData: null
  };

  function qtFmtClock(ms) {
    var s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return (h > 0 ? h + ':' + p2(m) : p2(m)) + ':' + p2(ss);
  }

  function qtFmtDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
      (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' +
      (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }

  function qtQuestLabel(item) {
    if (!item) return '';
    return item.label || R.catLabelOf(item.cat) || '';
  }

  function qtFindQuest(iso, id) {
    var day = R.questDay(iso);
    return day.quests.filter(function (x) { return x.id === id; })[0] || null;
  }

  function qtPendingChests() {
    var Q = R.questState();
    return (Q.chests || 0) + (Q.bigChests || 0);
  }

  /* ── 화면: 통장 · 스트릭 ── */

  function qtWalletHtml(iso) {
    var Q = R.questState();
    var usable = R.questGameMinutes(iso);
    var locked = R.questGameMinutesLocked(iso);
    var mode = Q.timeMode === 'now' ? 'now' : 'carry';
    var couponN = R.questUsableCoupons().length;
    var pending = qtPendingChests();
    var streakNow = R.questStreakNow(iso);
    var best = Q.streak.best || 0;
    var next = R.questNextMilestone(streakNow);
    var msBadges = R.QUEST_STREAK_MILESTONES.map(function (m) {
      var on = !!Q.streak.reached[String(m.days)];
      return '<div class="qt-ms' + (on ? ' on' : '') + '" title="' + R.esc(m.title) + '">' +
        '<span class="qt-ms-b">' + m.badge + '</span><span class="qt-ms-d">' + m.days + '일</span>' +
        '<span class="qt-ms-r">상자+' + m.bigChests + ' · 코인+' + m.coins + '</span></div>';
    }).join('');
    var streakPct = 0, streakTxt = '';
    if (next) {
      streakPct = Math.min(100, Math.round(streakNow / next.days * 100));
      streakTxt = next.badge + ' ' + next.days + '일 연속 보상까지 <b>' + Math.max(0, next.days - streakNow) + '일</b> 남았어요';
    } else {
      streakPct = 100;
      streakTxt = '모든 연속 달성 보상을 받았어요! 👑';
    }
    var modeBtns = R.QUEST_TIME_MODES.map(function (mm) {
      return '<button type="button" class="pf-chip' + (mode === mm[0] ? ' on' : '') + '" data-act="qt-time-mode" data-val="' + mm[0] + '">' + (mm[0] === 'carry' ? '📅 ' : '⚡ ') + mm[1] + '</button>';
    }).join('');
    return '<section class="card qt-wallet" id="qtWallet">' +
      '<div class="qt-wallet-grid">' +
        '<div class="qt-w-cell qt-w-time"><span class="qt-w-ico">🎮</span>' +
          '<div><b class="qt-w-num">' + usable + '</b><span class="qt-w-unit">분</span>' +
          '<small>지금 쓸 수 있는 게임시간</small></div></div>' +
        '<div class="qt-w-cell"><span class="qt-w-ico">🪙</span>' +
          '<div><b class="qt-w-num">' + (Q.bank.coins || 0) + '</b><span class="qt-w-unit">개</span><small>코인</small></div></div>' +
        '<div class="qt-w-cell"><span class="qt-w-ico">🎟️</span>' +
          '<div><b class="qt-w-num">' + couponN + '</b><span class="qt-w-unit">장</span><small>사용 가능 쿠폰</small></div></div>' +
      '</div>' +
      (mode === 'carry'
        ? '<div class="qt-locked"' + (locked ? ' on' : '') + '>⏳ 오늘 모은 게임시간 <b>' + locked + '분</b> — 내일부터 쓸 수 있어요</div>'
        : '') +
      '<div class="qt-mode-row"><span class="tiny muted">게임시간 쓰기 모드</span><div class="pf-chips">' + modeBtns + '</div></div>' +
      '<div class="qt-w-acts">' +
        '<button type="button" class="btn qt-btn-spend" data-act="qt-spend-open"' + (usable > 0 ? '' : ' disabled') + '>🎮 게임시간 쓰기</button>' +
        (pending ? '<button type="button" class="btn primary qt-btn-chests" data-act="qt-chests-open">🎁 열어 둔 보물상자 ' + pending + '개 열기</button>' : '') +
      '</div>' +
      '<div class="qt-streak">' +
        '<div class="qt-streak-head"><b>🔥 연속 ' + streakNow + '일 달성</b>' +
          '<span class="tiny muted">최고 ' + best + '일 · ' + (streakNow > 0 ? '오늘도 퀘스트를 깨면 이어져요!' : '오늘 퀘스트를 깨면 1일째부터!') + '</span></div>' +
        '<div class="qt-ms-row">' + msBadges + '</div>' +
        '<div class="qt-streak-prog"><i style="width:' + streakPct + '%"></i></div>' +
        '<div class="tiny muted qt-streak-txt">' + streakTxt + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ── 화면: 타이머 · 캠스터디 ── */

  function qtCamPanelHtml() {
    if (!qtCam.on) return '';
    return '<div class="qt-cam" id="qtCamPanel">' +
      '<div class="qt-cam-stage"><div class="qt-cam-holder" id="qtCamHolder"></div><span class="qt-cam-live">● LIVE</span></div>' +
      '<div class="qt-cam-info">' +
        '<p class="qt-cam-status" id="qtCamStatus">👀 자리 지키는 중 · 자리 있음 ✓</p>' +
        '<div class="qt-cam-banner" id="qtCamBanner" hidden>잠깐! 자리에 없어요 👀 돌아오면 이어서 재개해요</div>' +
        '<p class="tiny muted">📍 영상은 이 기기 안에서만 보고 어디로도 보내지 않아요.</p>' +
        '<p class="tiny muted">아이패드 사파리에서는 다른 앱으로 넘어가면 카메라가 멈추므로, 종이 문제집·책 읽을 때만 켜 주세요.</p>' +
      '</div>' +
    '</div>';
  }

  function qtTimerSubText(ms, t) {
    if (!t || !(t.targetMin > 0)) return '자유 공부 중 · 1분 이상이면 기록할 수 있어요';
    if (ms >= t.targetMin * 60000) return '🎉 목표 ' + t.targetMin + '분 달성! 완료 및 기록을 눌러 보물상자를 받아요';
    var leftMin = Math.ceil((t.targetMin * 60000 - ms) / 60000);
    return '목표 ' + t.targetMin + '분까지 ' + leftMin + '분 남았어요';
  }

  function qtTimerCardHtml(iso) {
    var t = qt.timer;
    var camOn = qtCam.on;
    var toggle = '<button type="button" class="qt-cam-toggle' + (camOn ? ' on' : '') + '" data-act="qt-cam-toggle" aria-pressed="' + (camOn ? 'true' : 'false') + '">' +
      '<span class="qt-sw" aria-hidden="true"></span>👀 캠스터디 ' + (camOn ? 'ON' : 'OFF') + '</button>';
    if (!t) {
      var chips = R.planCatItems().filter(function (it) { return !it.legacy; }).map(function (it) {
        return '<button type="button" class="qt-start-chip" data-act="qt-start" data-cat="' + R.esc(it.id) + '">' +
          '<i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</button>';
      }).join('');
      return '<section class="card qt-timer" id="qtTimerCard">' +
        '<div class="qt-timer-head"><h3>⏱ 집중 타이머</h3>' + toggle + '</div>' +
        qtCamPanelHtml() +
        '<p class="qt-timer-hint">무엇을 공부할까요? <b>과목을 누르면 바로 시작</b>돼요. (1분 이상 공부하면 학습노트에 저절로 기록!)</p>' +
        '<div class="qt-start-chips">' + chips + '</div>' +
      '</section>';
    }
    var q = t.questId ? qtFindQuest(t.date, t.questId) : null;
    var title = q ? qtQuestLabel(q) : R.catLabelOf(t.cat);
    var ms = qtElapsedMs();
    var pct = t.targetMin > 0 ? Math.min(100, Math.round(ms / (t.targetMin * 60000) * 100)) : 0;
    var met = t.targetMin > 0 && ms >= t.targetMin * 60000;
    return '<section class="card qt-timer qt-running' + (met ? ' qt-met' : '') + (qtCam.status === 'away' ? ' qt-away' : '') + '" id="qtTimerCard">' +
      '<div class="qt-timer-head"><h3>⏱ ' + R.esc(title) + (t.targetMin > 0 ? ' <small>목표 ' + t.targetMin + '분</small>' : '') + '</h3>' + toggle + '</div>' +
      qtCamPanelHtml() +
      '<div class="qt-clock-wrap' + (met ? ' qt-met' : '') + '" id="qtClockWrap">' +
        '<div class="qt-clock" id="qtClock">' + qtFmtClock(ms) + '</div>' +
        (t.targetMin > 0 ? '<div class="qt-prog"><i id="qtProgFill" style="width:' + pct + '%"></i></div>' : '') +
        '<div class="qt-clock-sub" id="qtClockSub">' + R.esc(qtTimerSubText(ms, t)) + '</div>' +
      '</div>' +
      '<div class="qt-timer-btns">' +
        '<button type="button" class="btn qt-btn-pause" id="qtPauseBtn" data-act="qt-pause"' + (t.pausedByCam ? ' disabled' : '') + '>' + (t.running ? '⏸ 일시정지' : (t.pausedByCam ? '👀 자리 비움 · 돌아오면 자동 재개' : '▶ 이어서 하기')) + '</button>' +
        '<button type="button" class="btn primary qt-btn-done" data-act="qt-finish">■ 완료 및 기록</button>' +
      '</div>' +
      '<button type="button" class="link-btn qt-discard" data-act="qt-discard">그만두기 (기록 안 함)</button>' +
    '</section>';
  }

  /* ── 화면: 오늘의 퀘스트 ── */

  function qtQuestRowHtml(iso, q) {
    var label = qtQuestLabel(q);
    var color = q.habit ? '#D9A441' : (R.STUDY_COLORS[R.catIdOf(q.cat)] || '#A79B8F');
    // 오늘 학습노트에 이미 기록된 시간(타이머 기록·외부 학습 앱 기록 모두) — 목표를 채웠으면 바로 완료 받기 가능
    var rec = 0;
    if (!q.habit) {
      var rby = R.recordMinutesByCatDay(iso, iso);
      rec = (rby[iso] && rby[iso][R.catIdOf(q.cat)]) || 0;
    }
    var meta = q.habit ? '습관 퀘스트' : ('목표 ' + q.targetMin + '분' + (q.done && q.minutes ? ' · 실제 ' + q.minutes + '분' : (rec > 0 ? ' · 오늘 기록 ' + rec + '분' : '')));
    var ico = q.habit ? '<span class="qt-q-emoji">☀️</span>' : '<i class="qt-q-dot" style="background:' + color + '"></i>';
    var running = qt.timer && qt.timer.questId === q.id;
    var canClaim = !q.habit && !q.done && !running && rec >= q.targetMin;
    var right;
    if (q.done) {
      right = '<span class="qt-grade' + (q.perfect ? ' perfect' : '') + '">' + (q.perfect ? '💎 퍼펙트' : '✅ 완료') + '</span>';
    } else if (running) {
      right = '<span class="qt-grade run">⏱ 진행 중</span>';
    } else if (q.habit) {
      right = '<button type="button" class="btn small qt-go" data-act="qt-habit-done" data-id="' + R.esc(q.id) + '">✅ 다 했어요</button>';
    } else if (canClaim) {
      right = '<button type="button" class="btn small primary qt-go" data-act="qt-claim-quest" data-id="' + R.esc(q.id) + '">🎁 오늘 기록으로 완료</button>';
    } else {
      right = '<button type="button" class="btn small primary qt-go" data-act="qt-start" data-cat="' + R.esc(R.catIdOf(q.cat)) + '" data-quest="' + R.esc(q.id) + '">▶ 시작</button>';
    }
    return '<div class="qt-quest' + (q.done ? ' done' : '') + (q.habit ? ' habit' : '') + (running ? ' running' : '') + '">' +
      '<div class="qt-q-main">' + ico +
        '<div class="qt-q-body"><b>' + R.esc(label) + '</b><span class="qt-q-meta">' + R.esc(meta) + '</span></div>' +
      '</div>' +
      '<div class="qt-q-acts">' + right +
        (q.done ? '' : '<button type="button" class="icon-btn qt-q-del" data-act="qt-quest-del" data-id="' + R.esc(q.id) + '" aria-label="퀘스트 빼기">✕</button>') +
      '</div>' +
    '</div>';
  }

  function qtQuestsCardHtml(iso) {
    iso = R.isValidIso(iso) ? iso : R.todayStr();
    var day = R.questDay(iso);
    var list = day.quests || [];
    var done = list.filter(function (q) { return q.done; }).length;
    var perfect = list.filter(function (q) { return q.done && q.perfect; }).length;
    var rows = list.map(function (q) { return qtQuestRowHtml(iso, q); }).join('');
    var cats = R.planCatItems().filter(function (it) { return !it.legacy; });
    var selCat = (ui.questAddCat && cats.some(function (c) { return c.id === ui.questAddCat; })) ? ui.questAddCat : (cats[0] ? cats[0].id : '');
    var minChips = R.QUEST_TARGET_PRESETS.map(function (m) {
      return '<button type="button" class="pf-chip' + (ui.questAddMin === m ? ' on' : '') + '" data-act="qt-add-min" data-val="' + m + '">' + m + '분</button>';
    }).join('');
    var habitChips = R.QUEST_HABIT_PRESETS.map(function (p) {
      return '<button type="button" class="pf-chip" data-act="qt-habit-add" data-label="' + R.esc(p) + '">＋ ' + R.esc(p) + '</button>';
    }).join('');
    return '<section class="card qt-quests" id="qtQuestsCard">' +
      '<div class="card-title"><h3>📋 오늘의 퀘스트</h3><span class="hint">' + done + '/' + list.length + ' 완료' + (perfect ? ' · 💎 퍼펙트 ' + perfect : '') + '</span></div>' +
      '<p class="qt-simple-tip">⚡ <b>▶ 시작 → ■ 완료 → 🎁 상자</b> · 3번만 누르면 끝나요!</p>' +
      (list.length
        ? '<div class="qt-quest-list">' + rows + '</div>'
        : '<div class="empty qt-empty"><span class="emoji">🎯</span><p>오늘 깰 퀘스트를 골라 보세요.<br>아래 <b>✨ 기본 고정 퀘스트 불러오기</b>를 누르면 바로 채워져요.</p></div>') +
      '<div class="qt-routine-box">' +
        '<button type="button" class="btn primary block qt-routine-btn" data-act="qt-routine-apply">✨ 기본 고정 퀘스트 불러오기 (기본 루틴 4개)</button>' +
        '<p class="tiny muted qt-routine-list">🎧 흘려듣기 (25분) · 🎧 집중듣기 (20분) · 📖 영어·한글책 읽기 (20분) · 🧮 수학 연산·문제집 (20분)</p>' +
      '</div>' +
      '<div class="qt-add-row">' +
        '<div class="qt-add-h">📚 공부 퀘스트 추가</div>' +
        '<div class="qt-add-form">' +
          '<select id="qtAddCat" aria-label="공부 항목">' + cats.map(function (c) {
            return '<option value="' + R.esc(c.id) + '"' + (c.id === selCat ? ' selected' : '') + '>' + R.esc(c.label) + '</option>';
          }).join('') + '</select>' +
          '<div class="pf-chips">' + minChips + '</div>' +
          '<button type="button" class="btn small" data-act="qt-add-study">＋ 추가</button>' +
        '</div>' +
      '</div>' +
      '<div class="qt-add-row">' +
        '<div class="qt-add-h">☀️ 습관 퀘스트 추가 <span class="tiny muted">스스로 일어나기·시간 지키기처럼 공부 말고도!</span></div>' +
        '<div class="pf-chips">' + habitChips + '</div>' +
        '<div class="qt-add-form">' +
          '<input type="text" id="qtHabitInput" maxlength="40" placeholder="예: ⏰ 7시 50분에 책상에 앉기" value="' + R.esc(ui.questHabit || '') + '">' +
          '<button type="button" class="btn small" data-act="qt-habit-add-custom">＋ 추가</button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ── 화면: 쿠폰 보관함 · 책걸이 상장 · 상점 · 기록 ── */

  function qtCouponsCardHtml(iso) {
    var usable = R.questUsableCoupons();
    var used = R.questUsedCoupons();
    var rows = usable.map(function (c) {
      var locked = c.kind === 'time' && !R.questTimeUsable(c, iso);
      var amt = c.kind === 'time' ? '<span class="qt-cp-amt">' + c.amount + '분</span>' : '';
      return '<div class="qt-coupon' + (locked ? ' locked' : '') + '">' +
        '<span class="qt-cp-emoji">' + R.esc(c.emoji) + '</span>' +
        '<div class="qt-cp-body"><b>' + R.esc(c.label) + '</b>' + amt +
          '<span class="qt-cp-meta">' + (locked ? '⏳ 오늘 모음 · 내일부터 사용' : (c.gotDay ? '받은 날 ' + R.fmtDateShort(c.gotDay) : '받은 쿠폰')) + '</span></div>' +
        '<button type="button" class="btn small' + (locked ? '' : ' primary') + '" data-act="qt-coupon-use" data-id="' + R.esc(c.id) + '"' + (locked ? ' disabled' : '') + '>사용하기</button>' +
      '</div>';
    }).join('');
    var usedRows = used.slice(0, 30).map(function (c) {
      return '<div class="qt-coupon used">' +
        '<span class="qt-cp-emoji">' + R.esc(c.emoji) + '</span>' +
        '<div class="qt-cp-body"><b>' + R.esc(c.label) + '</b>' + (c.kind === 'time' ? '<span class="qt-cp-amt">' + c.amount + '분</span>' : '') +
          '<span class="qt-cp-meta">✅ 사용 완료 · ' + qtFmtDateTime(c.usedAt) + (c.note ? ' · ' + R.esc(c.note) : '') + '</span></div>' +
        '<span class="qt-cp-done">사용함</span>' +
      '</div>';
    }).join('');
    return '<section class="card qt-coupons" id="qtCouponsCard">' +
      '<div class="card-title"><h3>🎒 내 쿠폰 보관함</h3><span class="hint">사용 가능 ' + usable.length + '장 · 사용 완료 ' + used.length + '장</span></div>' +
      (usable.length
        ? '<div class="qt-coupon-list">' + rows + '</div>'
        : '<div class="empty qt-empty small"><span class="emoji">🎒</span><p>아직 사용할 수 있는 쿠폰이 없어요.<br>보물상자를 열면 여기에 차곡차곡 쌓여요!</p></div>') +
      (used.length ? '<details class="qt-used-box"><summary>✅ 사용 완료 기록 (' + used.length + ')</summary><div class="qt-coupon-list used-list">' + usedRows + '</div></details>' : '') +
    '</section>';
  }

  function qtCertCardHtml(c) {
    return '<div class="qt-cert-card">' +
      '<div class="qt-cert-top"><span class="qt-cert-ico">🏆</span>' +
        '<div class="qt-cert-info"><b>' + R.esc(c.title) + '</b>' +
          '<span class="tiny muted">' + R.esc(c.kind) + ' · ' + R.fmtDate(c.date) + (c.recipient ? ' · ' + R.esc(c.recipient) : '') + '</span>' +
        '</div></div>' +
      (c.message ? '<p class="qt-cert-msg">' + R.esc(c.message) + '</p>' : '') +
      '<div class="qt-cert-acts">' +
        '<button type="button" class="btn small" data-act="qt-cert-print" data-id="' + R.esc(c.id) + '">🖨️ 인쇄</button>' +
        '<button type="button" class="btn small" data-act="qt-cert-image" data-id="' + R.esc(c.id) + '">🖼️ 이미지 저장</button>' +
        '<button type="button" class="btn small ghost" data-act="qt-cert-del" data-id="' + R.esc(c.id) + '">삭제</button>' +
      '</div>' +
    '</div>';
  }

  function qtCertsCardHtml() {
    var certs = R.questState().certificates || [];
    return '<section class="card qt-certs" id="qtCertsCard">' +
      '<div class="card-title"><h3>🏆 책걸이 상장 &amp; 상장함</h3><span class="hint">' + certs.length + '장</span></div>' +
      '<p class="qt-cert-intro">문제집·책 한 권을 끝까지 완주했어요? <b>🏆 책걸이 상장</b>을 발급해 상장함에 모아 보세요. <b>특별 보물상자 +' + R.QUEST_CERT_BIG_CHEST + ' · 코인 +' + R.QUEST_CERT_COIN + '</b>도 받아요!</p>' +
      '<button type="button" class="btn primary block qt-cert-btn" data-act="qt-cert-open">🏆 책걸이 상장 발급</button>' +
      (certs.length ? '<div class="qt-cert-list">' + certs.map(qtCertCardHtml).join('') + '</div>' : '<p class="tiny muted qt-empty-line">아직 발급한 상장이 없어요.</p>') +
    '</section>';
  }

  function qtShopCardHtml() {
    var Q = R.questState();
    var coins = Q.bank.coins || 0;
    var rows = (Q.shop || []).map(function (s) {
      var can = coins >= s.cost;
      return '<div class="qt-shop-item">' +
        '<span class="qt-shop-emoji">' + R.esc(s.emoji) + '</span>' +
        '<div class="qt-shop-body"><b>' + R.esc(s.label) + '</b><span class="qt-shop-meta">' + (s.kind === 'ticket' ? '교환권' : '게임 ' + s.amount + '분') + '</span></div>' +
        '<button type="button" class="btn small' + (can ? ' primary' : '') + '" data-act="qt-shop-buy" data-id="' + R.esc(s.id) + '"' + (can ? '' : ' disabled') + '>🪙 ' + s.cost + '</button>' +
      '</div>';
    }).join('');
    return '<section class="card qt-shop" id="qtShopCard">' +
      '<div class="card-title"><h3>🛒 보상 상점 <span class="tiny muted">코인으로 교환</span></h3>' +
        '<span class="qt-coin-chip">🪙 ' + coins + '</span></div>' +
      (rows || '<p class="tiny muted">상점 물건이 없어요. <b>상점 편집</b>에서 추가해 보세요.</p>') +
    '</section>';
  }

  function qtHistoryCardHtml() {
    var hist = (R.questState().bank.history || []).slice(-15).reverse();
    if (!hist.length) return '';
    var rows = hist.map(function (h) {
      var minus = h.amount < 0 || h.kind === 'time-use' || h.kind === 'coupon-use' || h.kind === 'coin-spend';
      var amt = h.amount ? (minus ? '−' : '+') + Math.abs(h.amount) : '';
      return '<div class="qt-hist-row"><span class="qt-hist-at">' + qtFmtDateTime(h.at) + '</span>' +
        '<span class="qt-hist-label">' + R.esc(h.label) + '</span>' +
        '<span class="qt-hist-amt' + (minus ? ' minus' : '') + '">' + amt + '</span></div>';
    }).join('');
    return '<section class="card qt-history"><div class="card-title"><h3>🧾 통장 기록</h3><span class="hint">최근 ' + hist.length + '건</span></div>' + rows + '</section>';
  }

  function viewQuest() {
    var iso = R.todayStr();
    return '<div class="qt-wrap" id="qtWrap">' +
      qtWalletHtml(iso) +
      qtTimerCardHtml(iso) +
      qtQuestsCardHtml(iso) +
      qtCouponsCardHtml(iso) +
      qtCertsCardHtml() +
      qtShopCardHtml() +
      qtHistoryCardHtml() +
    '</div>';
  }

  /* ── 타이머 동작 ── */

  function qtElapsedMs() {
    var t = qt.timer;
    if (!t) return 0;
    return (t.accumMs || 0) + (t.running ? (Date.now() - t.startedAt) : 0);
  }

  function qtStartTick() {
    if (qt.tickId) clearInterval(qt.tickId);
    qt.tickId = setInterval(function () { qtUpdateTimerDom(); }, 500);
  }

  function qtStopTimer() {
    if (qt.tickId) { clearInterval(qt.tickId); qt.tickId = null; }
    qt.timer = null;
  }

  function qtStart(cat, questId) {
    if (qt.timer) {
      toast('이미 타이머가 돌고 있어요. 먼저 완료하거나 그만두기를 눌러 주세요');
      return;
    }
    if (!R.isValidStudyCat(cat) || R.isNoTimeCat(cat)) { toast('공부할 과목을 골라 주세요'); return; }
    var iso = R.todayStr();
    var qid = questId || '';
    var target = 0;
    if (qid) {
      var q = qtFindQuest(iso, qid);
      if (!q) qid = '';
      else if (q.done) { toast('이미 끝낸 퀘스트예요'); return; }
      else target = q.targetMin || 0;
    }
    qt.timer = { date: iso, cat: R.catIdOf(cat), questId: qid, targetMin: target, startedAt: Date.now(), accumMs: 0, running: true, pausedByCam: false };
    qtStartTick();
    render();
    toast('▶ ' + R.catLabelOf(cat) + ' 공부 시작! 집중해 봐요');
  }

  function qtPauseTimer(byCam) {
    var t = qt.timer;
    if (!t) return;
    if (t.running) {
      t.accumMs = (t.accumMs || 0) + (Date.now() - t.startedAt);
      t.running = false;
    }
    if (byCam) t.pausedByCam = true;
    if (qt.tickId) { clearInterval(qt.tickId); qt.tickId = null; }
    qtUpdateTimerDom();
  }

  function qtUpdateTimerDom() {
    if (!qt.timer) return;
    var clock = $('#qtClock');
    if (!clock) return;
    var t = qt.timer;
    var ms = qtElapsedMs();
    clock.textContent = qtFmtClock(ms);
    var pct = t.targetMin > 0 ? Math.min(100, Math.round(ms / (t.targetMin * 60000) * 100)) : 0;
    var fill = $('#qtProgFill'); if (fill) fill.style.width = pct + '%';
    var met = t.targetMin > 0 && ms >= t.targetMin * 60000;
    var sub = $('#qtClockSub'); if (sub) sub.textContent = qtTimerSubText(ms, t);
    var wrap = $('#qtClockWrap'); if (wrap) wrap.classList.toggle('qt-met', met);
    var card = $('#qtTimerCard'); if (card) { card.classList.toggle('qt-met', met); card.classList.toggle('qt-away', qtCam.status === 'away'); }
    var pb = $('#qtPauseBtn');
    if (pb) {
      pb.textContent = t.running ? '⏸ 일시정지' : (t.pausedByCam ? '👀 자리 비움 · 돌아오면 자동 재개' : '▶ 이어서 하기');
      pb.disabled = !!t.pausedByCam;
    }
  }

  function qtOpenFinishSheet(source, questId) {
    var iso = R.todayStr();
    if (source === 'timer') {
      var t = qt.timer;
      if (!t) return;
      var msNow = qtElapsedMs();
      if (msNow < 60000) { toast('⏱ 1분 이상 공부해야 기록할 수 있어요. 조금 더 해 볼까요?'); qtUpdateTimerDom(); return; }
      if (t.running) qtPauseTimer(false);
      var ms = qtElapsedMs();
      var minutes = Math.max(1, Math.round(ms / 60000));
      var q = t.questId ? qtFindQuest(t.date, t.questId) : null;
      var targetMin = q ? q.targetMin : 0;
      var targetMet = !!q && ms >= targetMin * 60000;
      qt.finish = {
        source: 'timer', date: t.date, cat: t.cat, questId: q ? t.questId : '', minutes: minutes, elapsedMs: ms,
        targetMin: targetMin, targetMet: targetMet, canComplete: targetMet,
        label: q ? qtQuestLabel(q) : R.catLabelOf(t.cat), habit: false, photos: []
      };
      openSheet('⏱ 공부 완료! 기록 남기기', qtFinishSheetHtml(), 'quest-finish-sheet');
      return;
    }
    if (source === 'habit') {
      var hq = qtFindQuest(iso, questId);
      if (!hq) return;
      if (hq.done) { toast('이미 끝낸 퀘스트예요'); return; }
      qt.finish = {
        source: 'habit', date: iso, cat: '', questId: questId, minutes: 0, elapsedMs: 0,
        targetMin: 0, targetMet: true, canComplete: true, label: hq.label, habit: true, photos: []
      };
      openSheet('☀️ 습관 퀘스트 완료!', qtFinishSheetHtml(), 'quest-finish-sheet');
      return;
    }
    if (source === 'record') {   // 외부 학습 앱·학습노트에 이미 기록된 오늘 시간으로 퀘스트 완료 받기
      var rq = qtFindQuest(iso, questId);
      if (!rq) return;
      if (rq.done) { toast('이미 끝낸 퀘스트예요'); return; }
      if (rq.habit) return;
      var rby2 = R.recordMinutesByCatDay(iso, iso);
      var rmin = (rby2[iso] && rby2[iso][R.catIdOf(rq.cat)]) || 0;
      if (rmin < rq.targetMin) {
        toast('오늘 기록이 ' + rmin + '분이라 아직 목표 ' + rq.targetMin + '분을 못 채웠어요');
        return;
      }
      qt.finish = {
        source: 'record', date: iso, cat: R.catIdOf(rq.cat), questId: questId, minutes: rmin, elapsedMs: rmin * 60000,
        targetMin: rq.targetMin, targetMet: true, canComplete: true, label: qtQuestLabel(rq), habit: false, photos: []
      };
      openSheet('🎁 오늘 기록으로 퀘스트 완료', qtFinishSheetHtml(), 'quest-finish-sheet');
    }
  }

  function qtPhotosHtml() {
    var ph = (qt.finish && qt.finish.photos) || [];
    return ph.map(function (src, i) {
      return '<span class="qt-photo"><img src="' + R.esc(src) + '" alt=""><button type="button" data-act="qt-photo-del" data-i="' + i + '" aria-label="사진 빼기">✕</button></span>';
    }).join('');
  }

  function qtAddPhotos(input) {
    if (!qt.finish) { input.value = ''; return; }
    var files = Array.prototype.slice.call(input.files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) { toast('사진 파일을 골라 주세요'); input.value = ''; return; }
    var room = Math.max(0, 4 - qt.finish.photos.length);
    if (!room) { toast('사진은 4장까지 넣을 수 있어요'); input.value = ''; return; }
    files = files.slice(0, room);
    var done = 0, failed = 0, total = files.length;
    files.forEach(function (file) {
      noteShrink(file).then(function (src) {
        if (!src) failed += 1;
        else { if (qt.finish) qt.finish.photos.push(src); done += 1; }
        if (done + failed === total) {
          input.value = '';
          var strip = $('#qtPhotos');
          if (strip) strip.innerHTML = qtPhotosHtml();
          toast(done ? '사진 ' + done + '장을 넣었어요' : '사진을 넣지 못했어요');
        }
      }).catch(function () {
        failed += 1;
        if (done + failed === total) { input.value = ''; }
      });
    });
  }

  function qtFinishSheetHtml() {
    var f = qt.finish;
    if (!f) return '';
    var isTimer = f.source === 'timer';
    var checks = (f.habit ? QT_CHECK_HABIT : QT_CHECK_STUDY).map(function (c) {
      return '<label class="qt-check-line"><input type="checkbox" class="qt-check"> ' + R.esc(c) + '</label>';
    }).join('');
    var subText = isTimer
      ? ('공부한 시간 ' + qtFmtClock(f.elapsedMs) + ' · <b>' + f.minutes + '분</b>을 오늘 학습노트에 자동 저장해요')
      : (f.source === 'record'
        ? ('오늘 학습노트에 이미 기록된 <b>' + f.minutes + '분</b>으로 완료해요 (노트에는 다시 안 더해요)')
        : '습관 퀘스트 · 다 했으면 완료!');
    var head = '<div class="qt-finish-head">' +
      '<span class="qt-finish-emoji">' + (f.habit ? '☀️' : (f.source === 'record' ? '🎁' : '⏱')) + '</span>' +
      '<div><b>' + R.esc(f.label || '') + '</b>' +
        '<div class="tiny muted">' + subText + '</div></div>' +
    '</div>';
    var fields = '';
    if (isTimer) {
      fields = '<div class="field"><label for="qtPages">푼 쪽수 (선택)</label><input type="number" id="qtPages" name="pages" inputmode="numeric" min="0" max="9999" placeholder="예: 8"></div>' +
        '<div class="field"><label for="qtMemo">메모 (선택)</label><textarea id="qtMemo" name="memo" maxlength="300" placeholder="예: 분수 문제 3장 · 오답 2개 정리"></textarea></div>' +
        '<div class="field"><span class="field-label">사진 인증 (선택)</span>' +
          '<div class="qt-photos" id="qtPhotos">' + qtPhotosHtml() + '</div>' +
          '<button type="button" class="btn small" data-act="qt-photo-pick">📷 사진 넣기</button>' +
          '<input type="file" id="qtPhotoInput" accept="image/*" multiple hidden>' +
        '</div>';
    }
    var perfectInfo = '<div class="qt-perfect-box">' +
      '<div class="qt-perfect-h">💎 퍼펙트 클리어 <small>둘 다 체크하면 보너스 코인 +' + R.QUEST_PERFECT_COIN + ' · 꼼꼼 보너스 게임 쿠폰 +' + R.QUEST_PERFECT_MIN + '분</small></div>' +
      checks +
    '</div>';
    var acts = '';
    if (f.canComplete) {
      acts = '<div class="sheet-actions qt-finish-actions">' +
        '<button type="button" class="btn qt-btn-basic" data-act="qt-finish-commit" data-perfect="0">' + (f.habit ? '✅ 다 했어요' : '✅ 기본 클리어') + '</button>' +
        '<button type="button" class="btn primary" data-act="qt-finish-commit" data-perfect="1">💎 퍼펙트 클리어</button>' +
      '</div>';
    } else if (isTimer) {
      var remain = f.questId && f.targetMin > 0 ? Math.max(0, Math.ceil((f.targetMin * 60000 - f.elapsedMs) / 60000)) : 0;
      var pmsg = f.questId
        ? '아직 목표 ' + f.targetMin + '분까지 ' + remain + '분 남았어요. 지금 마치면 공부 기록만 저장되고 퀘스트는 아직 못 깨요.'
        : '퀘스트 없이 자유 공부로 기록해요. 완료하면 보물상자도 1개 받아요!';
      acts = '<p class="qt-warn">' + pmsg + '</p>' +
        '<div class="sheet-actions qt-finish-actions">' +
          '<button type="button" class="btn primary" data-act="qt-finish-commit" data-perfect="0">' + (f.questId ? '기록만 하고 마치기' : '💾 기록하고 마치기 (🎁 상자 +1)') + '</button>' +
        '</div>';
    }
    return '<div class="qt-finish">' + head + fields + (f.canComplete ? perfectInfo : '') + acts + '</div>';
  }

  function qtMergeNoteCache(iso, cat, minutes, memo, photos) {
    var box = noteCache[iso];
    if (!box) return;
    var c = box.cats[cat] || (box.cats[cat] = noteEmptyCat());
    c.minutes = (Number(c.minutes) || 0) + minutes;
    c.html = (c.html || '') + '<div class="nrow">⏱ ' + R.esc(memo || ('타이머로 공부 ' + minutes + '분')) + '</div>';
    (photos || []).forEach(function (p) { c.photos.push(p); });
    box.dirty = true;
  }

  function qtFinishCommit(btn) {
    var f = qt.finish;
    if (!f) return;
    var perfect = btn.getAttribute('data-perfect') === '1';
    if (perfect) {
      var checks = $$('.qt-check', $('#sheetBody'));
      var allOk = checks.length > 0 && checks.every(function (c) { return c.checked; });
      if (!allOk) { toast('💎 꼼꼼 체크를 모두 확인해야 퍼펙트 클리어예요'); return; }
    }
    var iso = f.date || R.todayStr();
    var source = f.source, questId = f.questId, cat = f.cat, minutes = f.minutes, habit = f.habit, label = f.label;
    if (source === 'timer') {
      var pagesEl = $('#qtPages'), memoEl = $('#qtMemo');
      var pages = Math.max(0, Math.round(Number(pagesEl && pagesEl.value) || 0));
      var memo = String((memoEl && memoEl.value) || '').trim().slice(0, 300);
      var photos = R.normPhotoList((f.photos || []).slice());
      var parts = [];
      if (pages) parts.push(pages + '쪽');
      if (memo) parts.push(memo);
      var composed = parts.join(' · ');
      // ① 경과 시간을 그날 학습노트(studyLogs)에 자동 저장 — Today/Weekly 결과분석·달성률에 바로 반영
      R.state.study.push(R.normStudy({ date: iso, category: cat, minutes: minutes, memo: composed, photos: photos }));
      qtMergeNoteCache(iso, cat, minutes, composed, photos);
    }
    // ② 퀘스트 완료 · 보물상자
    var doneRes = null;
    if (questId) {
      doneRes = R.questMarkDone(iso, questId, { perfect: perfect, minutes: minutes });
      if (!doneRes.ok) { toast(doneRes.message || '퀘스트를 완료하지 못했어요'); return; }
    } else {
      R.questGrantChests({ chests: 1 });
      R.questPushHistory({ kind: 'note', label: '⏱ 타이머 완료 · ' + label + ' ' + minutes + '분', amount: 1 });
    }
    if (source === 'timer') qtStopTimer();
    qt.finish = null;
    saveOrWarn();
    closeSheet();
    render();
    if (doneRes) {
      var bits = [];
      if (doneRes.perfect) bits.push('💎 보너스 코인 +' + doneRes.bonus.coins + ' · 꼼꼼 게임 쿠폰 +' + doneRes.bonus.minutes + '분');
      if (doneRes.milestone) bits.push('🔥 ' + doneRes.milestone.days + '일 연속 달성! 특별 상자 +' + doneRes.milestone.bigChests + ' · 코인 +' + doneRes.milestone.coins);
      toast((habit ? '☀️ 습관 퀘스트 완료!' : '🎉 퀘스트 완료!') + (bits.length ? ' ' + bits.join(' · ') : ''));
    } else {
      toast('⏱ ' + minutes + '분 공부 기록을 학습노트에 저장했어요');
    }
    qtRewardModalOpen();
  }

  /* ── 🎁 보물상자 모달 ── */

  function qtRewardModalOpen() {
    var Q = R.questState();
    if (!((Q.chests || 0) > 0 || (Q.bigChests || 0) > 0)) return false;
    var modal = $('#qtReward');
    if (!modal) return false;
    var big = (Q.bigChests || 0) > 0;
    qt.reward = { big: big, busy: false, revealed: false, timerId: 0 };
    var k = $('#qtRewardKicker'), ti = $('#qtRewardTitle'), chest = $('#qtChest');
    if (k) k.textContent = big ? '👑 특별 보물상자' : '🎁 보물상자';
    if (ti) ti.textContent = big ? '특별 보물상자가 도착했어요!' : '보물상자가 도착했어요!';
    if (chest) {
      chest.className = 'qt-chest' + (big ? ' big' : '');
      chest.innerHTML = '<span class="qt-chest-emoji">' + (big ? '💎' : '🎁') + '</span>';
    }
    var rev = $('#qtRewardReveal'); if (rev) { rev.hidden = true; rev.className = 'qt-reward-reveal'; }
    var doneBtn = $('#qtRewardDone'); if (doneBtn) doneBtn.hidden = true;
    var openBtn = $('#qtRewardOpen'); if (openBtn) openBtn.hidden = true;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    qt.reward.timerId = setTimeout(function () { qtChestReveal(); }, 700);
    return true;
  }

  function qtChestReveal() {
    var rw = qt.reward;
    if (!rw || rw.busy || rw.revealed) return;
    rw.busy = true;
    var chest = $('#qtChest');
    if (chest) chest.classList.add('shake');
    setTimeout(function () {
      if (!qt.reward) return;
      var res = R.questOpenChest({ big: qt.reward.big });
      if (!res || !res.ok) { qtRewardClose(false); return; }
      qtShowReveal(res);
    }, 850);
  }

  function qtShowReveal(res) {
    if (qt.reward) { qt.reward.busy = false; qt.reward.revealed = true; }
    saveOrWarn();
    var chest = $('#qtChest');
    if (chest) { chest.classList.remove('shake'); chest.classList.add('open'); }
    var emo = $('#qtRewardEmoji'), lbl = $('#qtRewardLabel'), sub = $('#qtRewardSub'), rev = $('#qtRewardReveal');
    if (emo) emo.textContent = res.reward.emoji || '🎁';
    if (lbl) {
      if (res.kind === 'coin') lbl.textContent = res.reward.label + (res.mult > 1 ? ' ×' + res.mult : '');
      else lbl.textContent = res.coupon ? res.coupon.label : res.reward.label;
    }
    if (sub) {
      var s = '';
      if (res.big) s += '👑 특별 보물상자 · ';
      if (res.doubled) s += '🔥 2배권 적용! ';
      if (res.kind === 'coin') s += '🪙 코인 +' + res.amount + '개가 통장에 들어왔어요!';
      else if (res.kind === 'ticket') s += '🎒 내 쿠폰 보관함에 ' + res.amount + '장 저장했어요!';
      else s += '🎒 내 쿠폰 보관함에 저장했어요! (게임 +' + res.amount + '분)';
      sub.textContent = s;
    }
    if (rev) { rev.hidden = false; rev.className = 'qt-reward-reveal pop'; }
    var openBtn = $('#qtRewardOpen'); if (openBtn) openBtn.hidden = true;
    var doneBtn = $('#qtRewardDone');
    if (doneBtn) {
      doneBtn.hidden = false;
      var remain = qtPendingChests();
      doneBtn.textContent = remain > 0 ? '좋아! 받기 · 상자 ' + remain + '개 더 있어요' : '좋아! 받기 🎉';
    }
    render();
  }

  function qtRewardClose(reopenNext) {
    var modal = $('#qtReward');
    if (modal) modal.hidden = true;
    document.body.style.overflow = '';
    if (qt.reward && qt.reward.timerId) clearTimeout(qt.reward.timerId);
    qt.reward = null;
    render();
    if (reopenNext !== false && qtPendingChests() > 0) qtRewardModalOpen();
  }

  /* ── 👀 캠스터디 (자리 지킴이 카메라) ── */

  function qtCamStart() {
    if (qtCam.on) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      qtCam.status = 'unsupported';
      toast('이 브라우저에서는 카메라를 쓸 수 없어요. 일반 타이머로 그대로 공부할 수 있어요');
      render();
      return;
    }
    qtCam.status = 'starting';
    render();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false })
      .then(function (stream) {
        qtCam.stream = stream;
        try {
          var v = document.createElement('video');
          v.setAttribute('playsinline', '');
          v.setAttribute('webkit-playsinline', '');
          v.playsInline = true;
          v.muted = true;
          v.autoplay = true;
          v.srcObject = stream;
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
          qtCam.video = v;
        } catch (e) { qtCam.video = null; }
        try {
          qtCam.canvas = document.createElement('canvas');
          qtCam.canvas.width = 64;
          qtCam.canvas.height = 48;
          qtCam.ctx = qtCam.canvas.getContext('2d', { willReadFrequently: true });
        } catch (e) { qtCam.ctx = null; }
        qtCam.on = true;
        qtCam.absent = false; qtCam.absentSince = 0; qtCam.prevData = null;
        qtCam.detector = null; qtCam.mode = 'heuristic';
        if (typeof window.FaceDetector === 'function') {
          try { qtCam.detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 2 }); qtCam.mode = 'face'; }
          catch (e) { qtCam.detector = null; qtCam.mode = 'heuristic'; }
        }
        qtCam.status = 'present';
        qtCam.timerId = setInterval(qtCamCheck, 1000);
        render();
        toast('👀 캠스터디를 켰어요 · 자리를 비우면 타이머가 잠시 멈춰요');
      })
      .catch(function () {
        qtCam.status = 'denied';
        qtCam.on = false;
        toast('카메라 권한을 허용해야 캠스터디를 켤 수 있어요. 일반 타이머로 그대로 공부할 수 있어요');
        render();
      });
  }

  function qtCamStop() {
    if (qt.timer && qt.timer.pausedByCam) qt.timer.pausedByCam = false;   // 캠을 끄면 자리 비움으로 잠긴 일시정지를 풀어 준다
    if (qtCam.timerId) { clearInterval(qtCam.timerId); qtCam.timerId = null; }
    if (qtCam.stream) { try { qtCam.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
    qtCam.on = false; qtCam.stream = null; qtCam.video = null; qtCam.detector = null;
    qtCam.status = 'off'; qtCam.absent = false; qtCam.absentSince = 0; qtCam.prevData = null;
  }

  function qtCamCheck() {
    if (!qtCam.on || !qtCam.video) return;
    var v = qtCam.video;
    if (!v.videoWidth) return;
    if (qtCam.detector) {
      try {
        qtCam.detector.detect(v).then(function (faces) {
          var found = faces && faces.length > 0;
          qtCamSample(found ? 'present' : 'absent');
        }).catch(function () {
          qtCam.mode = 'heuristic'; qtCam.detector = null; qtCamHeuristic();
        });
        return;
      } catch (e) { qtCam.mode = 'heuristic'; qtCam.detector = null; }
    }
    qtCamHeuristic();
  }

  // 얼굴 감지 API가 없는 브라우저(iOS Safari 등)용: 화면 가운데 영역의 피부톤 비율 + 움직임으로 자리 여부를 본다
  function qtCamHeuristic() {
    var v = qtCam.video, ctx = qtCam.ctx, cv = qtCam.canvas;
    if (!v || !ctx || !cv) return;
    var result = 'unknown';
    try {
      var sw = v.videoWidth, sh = v.videoHeight;
      var cw = cv.width, ch = cv.height;
      ctx.drawImage(v, sw * 0.18, sh * 0.12, sw * 0.64, sh * 0.76, 0, 0, cw, ch);
      var data = ctx.getImageData(0, 0, cw, ch).data;
      var total = cw * ch;
      var skin = 0;
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i], g = data[i + 1], b = data[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (r > 95 && g > 40 && b > 20 && (mx - mn) > 15 && Math.abs(r - g) > 12 && r > g && r > b) skin++;
      }
      var skinRatio = skin / total;
      var motion = 0;
      if (qtCam.prevData) {
        var diff = 0, pd = qtCam.prevData, n = 0;
        for (var j = 0; j < data.length; j += 16) {
          diff += Math.abs(data[j] - pd[j]) + Math.abs(data[j + 1] - pd[j + 1]) + Math.abs(data[j + 2] - pd[j + 2]);
          n += 1;
        }
        motion = n ? diff / n : 0;
      }
      try { qtCam.prevData = new Uint8ClampedArray(data); } catch (e2) { qtCam.prevData = null; }
      if (skinRatio >= 0.03 || motion >= 8) result = 'present';
      else if (skinRatio < 0.01 && motion < 2.5) result = 'absent';
      else result = 'unknown';
    } catch (e) { result = 'unknown'; }
    qtCamSample(result);
  }

  function qtCamSample(result, nowIn) {
    if (!qtCam.on) return;
    var now = (typeof nowIn === 'number') ? nowIn : Date.now();
    if (result === 'present') {
      qtCam.absentSince = 0;
      if (qtCam.absent) {
        qtCam.absent = false;
        if (qt.timer && qt.timer.pausedByCam) {
          qt.timer.pausedByCam = false;
          if (!qt.timer.running) { qt.timer.startedAt = Date.now(); qt.timer.running = true; qtStartTick(); }
          toast('다시 자리에 앉았어요! 이어서 재개할게요 ▶');
        }
        qtCam.status = 'present';
      } else if (qtCam.status !== 'present') {
        qtCam.status = 'present';
      }
      qtCamDom();
      qtUpdateTimerDom();
      return;
    }
    if (result === 'absent') {
      if (qtCam.absent) return;
      if (!qtCam.absentSince) qtCam.absentSince = now;
      if (now - qtCam.absentSince >= CAM_AWAY_MS) {
        qtCam.absent = true;
        qtCam.status = 'away';
        if (qt.timer && qt.timer.running) {
          qtPauseTimer(true);
          toast('잠깐! 자리에 없어요 👀 돌아오면 이어서 재개해요');
        }
      } else if (qtCam.status !== 'away') {
        qtCam.status = 'checking';
      }
      qtCamDom();
      qtUpdateTimerDom();
      return;
    }
    // unknown — 확실치 않으면 '없음'으로 몰지 않는다
    if (!qtCam.absent && CAM_UNKNOWN_RESET) qtCam.absentSince = 0;
  }

  function qtCamDom() {
    var s = $('#qtCamStatus'), b = $('#qtCamBanner'), card = $('#qtTimerCard');
    if (s) {
      s.textContent = qtCam.status === 'away' ? '🚫 자리에 없어요 — 타이머를 잠시 멈췄어요'
        : qtCam.status === 'checking' ? '👀 혹시 자리를 비웠나 살펴보는 중…'
        : qtCam.status === 'starting' ? '📷 카메라를 켜는 중…'
        : qtCam.status === 'denied' ? '⚠️ 카메라 권한이 없어요. 일반 타이머로 그대로 쓸 수 있어요'
        : qtCam.status === 'unsupported' ? '⚠️ 이 브라우저는 카메라를 쓸 수 없어요. 일반 타이머로 그대로 쓸 수 있어요'
        : '👀 자리 지키는 중 · 자리 있음 ✓';
    }
    if (b) b.hidden = qtCam.status !== 'away';
    if (card) card.classList.toggle('qt-away', qtCam.status === 'away');
  }

  function qtAfterRender() {
    var holder = $('#qtCamHolder');
    if (holder && qtCam.on && qtCam.video) {
      if (qtCam.video.parentNode !== holder) {
        holder.innerHTML = '';
        holder.appendChild(qtCam.video);
      }
      try { var p = qtCam.video.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
    qtUpdateTimerDom();
    qtCamDom();
  }

  /* ── 보상 설정 · 상점 편집 · 상장 발급 시트 ── */

  function qtRewardRowHtml(r) {
    r = r || {};
    var kind = r.kind || 'time';
    return '<div class="qt-edit-row">' +
      '<input type="text" class="qe-emoji" value="' + R.esc(r.emoji || '🎁') + '" maxlength="4" aria-label="아이콘">' +
      '<input type="text" class="qe-label" value="' + R.esc(r.label || '') + '" maxlength="40" placeholder="보상 이름" aria-label="보상 이름">' +
      '<select class="qe-kind" aria-label="종류">' +
        '<option value="time"' + (kind === 'time' ? ' selected' : '') + '>게임시간(분)</option>' +
        '<option value="coin"' + (kind === 'coin' ? ' selected' : '') + '>코인</option>' +
        '<option value="ticket"' + (kind === 'ticket' ? ' selected' : '') + '>교환권</option>' +
      '</select>' +
      '<input type="number" class="qe-amount" value="' + (r.amount || 10) + '" min="1" max="1440" aria-label="양">' +
      '<input type="number" class="qe-weight" value="' + (r.weight == null ? 10 : r.weight) + '" min="0" max="1000" aria-label="확률 가중치">' +
      '<button type="button" class="icon-btn" data-act="qt-row-del" aria-label="이 줄 지우기">✕</button>' +
    '</div>';
  }

  function qtRewardEditorHtml() {
    var list = R.questState().rewards || [];
    return '<div class="qt-edit-wrap">' +
      '<p class="tiny muted">보물상자에서 이 보상들이 <b>가중치(weight) 비율</b>로 뽑혀요. 예: 24와 16이면 60% : 40%. 가중치 0이면 안 나와요. 게임시간·교환권은 <b>내 쿠폰 보관함</b>에, 코인은 통장에 들어가요.</p>' +
      '<div class="qt-edit-head"><span>아이콘</span><span>보상 이름</span><span>종류</span><span>양</span><span>가중치</span><span></span></div>' +
      '<div class="qt-edit-rows" id="qtRewardRows">' + list.map(qtRewardRowHtml).join('') + '</div>' +
      '<button type="button" class="btn small" data-act="qt-reward-addrow">＋ 보상 추가</button>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">저장</button></div>' +
    '</div>';
  }

  function qtShopRowHtml(s) {
    s = s || {};
    var kind = s.kind || 'time';
    return '<div class="qt-edit-row shop">' +
      '<input type="text" class="qe-emoji" value="' + R.esc(s.emoji || '🎁') + '" maxlength="4" aria-label="아이콘">' +
      '<input type="text" class="qe-label" value="' + R.esc(s.label || '') + '" maxlength="40" placeholder="물건 이름" aria-label="물건 이름">' +
      '<select class="qe-kind" aria-label="종류">' +
        '<option value="time"' + (kind === 'time' ? ' selected' : '') + '>게임시간(분)</option>' +
        '<option value="ticket"' + (kind === 'ticket' ? ' selected' : '') + '>교환권</option>' +
      '</select>' +
      '<input type="number" class="qe-amount" value="' + (s.amount || 10) + '" min="1" max="1440" aria-label="양">' +
      '<input type="number" class="qe-cost" value="' + (s.cost == null ? 10 : s.cost) + '" min="1" max="9999" aria-label="코인 가격">' +
      '<button type="button" class="icon-btn" data-act="qt-row-del" aria-label="이 줄 지우기">✕</button>' +
    '</div>';
  }

  function qtShopEditorHtml() {
    var list = R.questState().shop || [];
    return '<div class="qt-edit-wrap">' +
      '<p class="tiny muted">코인으로 바꾸는 물건이에요. <b>코인 가격</b>과 받을 내용(게임시간·교환권)을 정해 주세요.</p>' +
      '<div class="qt-edit-head shop"><span>아이콘</span><span>물건 이름</span><span>종류</span><span>양</span><span>코인</span><span></span></div>' +
      '<div class="qt-edit-rows" id="qtShopRows">' + list.map(qtShopRowHtml).join('') + '</div>' +
      '<button type="button" class="btn small" data-act="qt-shop-addrow">＋ 물건 추가</button>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">저장</button></div>' +
    '</div>';
  }

  function qtSpendSheetHtml() {
    var iso = R.todayStr();
    var usable = R.questGameMinutes(iso);
    var locked = R.questGameMinutesLocked(iso);
    var quick = [5, 10, 15, 20, 30, 60].filter(function (m) { return m <= usable; });
    return '<div class="qt-spend-sheet">' +
      '<div class="qt-spend-sum">지금 쓸 수 있는 게임시간 <b>' + usable + '분</b>' +
        (locked ? ' <span class="tiny muted">(오늘 모은 ' + locked + '분은 내일부터!)</span>' : '') + '</div>' +
      '<div class="field"><label for="qtSpendMin">몇 분 쓸까요?</label>' +
        '<div class="pf-chips">' + quick.map(function (m) { return '<button type="button" class="pf-chip" data-act="qt-spend-quick" data-m="' + m + '">' + m + '분</button>'; }).join('') + '</div>' +
        '<input type="number" id="qtSpendMin" name="minutes" inputmode="numeric" min="1" max="' + Math.max(1, usable) + '" placeholder="직접 적기">' +
      '</div>' +
      '<div class="field"><label for="qtSpendNote">무엇에 쓸까요? (선택)</label><input type="text" id="qtSpendNote" name="note" maxlength="40" placeholder="예: 주말 게임 30분"></div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">🎮 쓰기</button></div>' +
    '</div>';
  }

  function qtCertFormHtml() {
    var iso = R.todayStr();
    return '<div class="qt-cert-form">' +
      '<p class="tiny muted">책·문제집 한 권을 끝까지 해냈어요! 상장을 발급하면 상장함에 모이고, <b>특별 보물상자 +' + R.QUEST_CERT_BIG_CHEST + ' · 코인 +' + R.QUEST_CERT_COIN + '</b>을 받아요.</p>' +
      '<div class="field"><label for="qtCertKind">종류</label><select id="qtCertKind" name="kind">' +
        '<option value="문제집">문제집</option><option value="책">책</option><option value="큰 목표">큰 목표</option></select></div>' +
      '<div class="field"><label for="qtCertTitle">책·문제집 이름</label><input type="text" id="qtCertTitle" name="title" maxlength="60" placeholder="예: 기적의 계산법 5권"></div>' +
      '<div class="field"><label for="qtCertRecipient">받는 사람 (선택)</label><input type="text" id="qtCertRecipient" name="recipient" maxlength="20" placeholder="상장에 넣을 이름"></div>' +
      '<div class="field"><label for="qtCertDate">날짜</label><input type="date" id="qtCertDate" name="date" value="' + iso + '"></div>' +
      '<div class="field"><label for="qtCertMsg">메시지</label><textarea id="qtCertMsg" name="message" maxlength="200">' + R.esc(R.QUEST_DEFAULT_CERT_MSG) + '</textarea></div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">🏆 상장 발급하기</button></div>' +
    '</div>';
  }

  function qtCertPrintHtml(c) {
    return '<div class="cert"><div class="cert-in">' +
      '<div class="cert-t">상 장</div>' +
      '<div class="cert-ico" aria-hidden="true">🏆</div>' +
      '<div class="cert-kind">' + R.esc(c.kind || '문제집') + ' 완주 기념</div>' +
      '<div class="cert-book">' + R.esc(c.title) + '</div>' +
      '<table class="cert-meta">' +
        (c.recipient ? '<tr><th>이 름</th><td>' + R.esc(c.recipient) + '</td></tr>' : '') +
        '<tr><th>날 짜</th><td>' + R.fmtDate(c.date) + '</td></tr>' +
      '</table>' +
      '<p class="cert-body">' + R.esc(c.message || '') + '</p>' +
      '<div class="cert-sign">독서·학습 포트폴리오</div>' +
    '</div></div>';
  }

  function qtCertPrint(id) {
    var c = (R.questState().certificates || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var host = document.createElement('div');
    host.className = 'cert-host';
    host.innerHTML = qtCertPrintHtml(c);
    document.body.appendChild(host);
    document.body.classList.add('printing-cert');
    var done = function () {
      document.body.classList.remove('printing-cert');
      if (host.parentNode) host.parentNode.removeChild(host);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () {
      try { window.print(); } catch (e) {}
      setTimeout(done, 1500);
    }, 100);
    toast('🏆 상장을 인쇄 창으로 띄웠어요');
  }

  function qtFitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  function qtWrapText(ctx, text, maxW) {
    var out = [];
    String(text || '').split(/\n/).forEach(function (para) {
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var test = line + para[i];
        if (ctx.measureText(test).width > maxW && line) { out.push(line); line = para[i]; }
        else line = test;
      }
      out.push(line);
    });
    return out.filter(function (s) { return s !== ''; });
  }

  function qtCertCanvas(c) {
    var W = 1200, H = 850;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    if (!x) return null;
    var FONT = '"Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    x.fillStyle = '#FFFDF6'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#C9A64A'; x.lineWidth = 16; x.strokeRect(34, 34, W - 68, H - 68);
    x.strokeStyle = '#8A6A2F'; x.lineWidth = 3; x.strokeRect(62, 62, W - 124, H - 124);
    x.textAlign = 'center';
    x.fillStyle = '#8A6A2F';
    x.font = '56px ' + FONT;
    x.fillText('🏆', W / 2, 178);
    x.fillStyle = '#3B2F1E';
    x.font = 'bold 78px ' + FONT;
    x.fillText('상  장', W / 2, 272);
    x.fillStyle = '#7A6233';
    x.font = 'bold 26px ' + FONT;
    x.fillText((c.kind || '문제집') + ' 완주 기념', W / 2, 322);
    x.fillStyle = '#2E2417';
    x.font = 'bold 52px ' + FONT;
    x.fillText(qtFitText(x, c.title, 1000), W / 2, 424);
    x.font = '30px ' + FONT;
    x.fillStyle = '#4A3B24';
    var y = 508;
    if (c.recipient) { x.fillText('받는 사람 · ' + c.recipient, W / 2, y); y += 50; }
    x.fillText(R.fmtDate(c.date), W / 2, y);
    x.fillStyle = '#3B2F1E';
    x.font = '36px ' + FONT;
    var lines = qtWrapText(x, c.message || '', 960).slice(0, 3);
    var my = 640;
    lines.forEach(function (ln) { x.fillText(ln, W / 2, my); my += 52; });
    x.font = '24px ' + FONT;
    x.fillStyle = '#7A6A52';
    x.fillText('독서·학습 포트폴리오', W / 2, H - 86);
    return cv;
  }

  function qtCertImage(id) {
    var c = (R.questState().certificates || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    try {
      var cv = qtCertCanvas(c);
      if (!cv) { toast('이 브라우저에서는 이미지 저장이 안 돼요. 인쇄를 이용해 주세요'); return; }
      var url = cv.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = '상장_' + String(c.title || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 30) + '.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 500);
      toast('🖼️ 상장 이미지를 저장했어요');
    } catch (e) {
      toast('이미지를 저장하지 못했어요. 인쇄를 이용해 주세요');
    }
  }

  function catLegendHtml() {
    return '<div class="legend">' +
      '<span><i style="background:#D9704F"></i>한글책</span>' +
      '<span><i style="background:#4E8C6E"></i>영어·듣기</span>' +
      '<span><i style="background:#5A7FA8"></i>수학</span>' +
      '<span><i style="background:#B9863F"></i>교과</span>' +
      '<span><i style="background:#3D7A80"></i>코딩·AI</span>' +
      '<span><i style="background:#8E6FA8"></i>연산</span>' +
      '<span><i style="background:#8A6A4F"></i>한자</span>' +
      '<span><i style="background:#A79B8F"></i>메모</span>' +
    '</div>';
  }

  // 결과분석 표에 쓰는 항목 — 켜 둔 항목 중 시간을 재는 것 (그날 기록이 있는 꺼진 항목도 함께)
  function resultCatItems(byDay) {
    var cats = R.planCatItems();
    var seen = {};
    cats.forEach(function (it) { seen[it.id] = 1; });
    Object.keys(byDay || {}).forEach(function (iso) {
      Object.keys(byDay[iso] || {}).forEach(function (id) {
        if (seen[id]) return;
        var it = R.catById(id);
        if (it) { cats = cats.concat([it]); seen[id] = 1; }
      });
    });
    return cats;
  }

  function todayResultHtml(iso) {
    var byDay = R.recordMinutesByCatDay(iso, iso);
    var dmap = byDay[iso] || {};
    var cats = resultCatItems(byDay);
    var plan = R.planOnDate(iso);
    var rows = cats.map(function (it) {
      var actual = dmap[it.id] || 0;
      var planned = plan && plan.cells[iso] ? (plan.cells[iso][it.id] || 0) : 0;
      if (!actual && !planned) return '';
      var pct = planned > 0 ? Math.round(actual / planned * 100) + '%' : '–';
      return '<tr><th scope="row" class="ps-l"><i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</th>' +
        '<td' + (planned ? '' : ' class="z"') + '>' + (planned ? planDurationText(planned) : '–') + '</td>' +
        '<td' + (actual ? '' : ' class="z"') + '>' + (actual ? planDurationText(actual) : '–') + '</td>' +
        '<td class="ps-pct">' + (planned ? pct : '–') + '</td></tr>';
    }).join('');
    return '<div class="res-block"><h4>Today 결과분석 <span class="tiny muted">' + R.fmtDateShort(iso) + ' (' + R.weekdayName(iso) + ')</span></h4>' +
      '<div class="table-scroll"><table class="matrix plan-table"><thead><tr><th scope="col">구분</th><th scope="col">계획</th><th scope="col">진행시간</th><th scope="col">달성률</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="4" class="z">이 날은 진행 기록이 없어요</td></tr>') + '</tbody></table></div></div>';
  }

  function weekResultHtml(w) {
    var byDay = R.recordMinutesByCatDay(w.start, w.end);
    var cats = resultCatItems(byDay);
    var days = w.days.map(function (d) { return d.iso; });
    var anyPlan = false;
    function planOf(iso, catId) {
      var pl = R.planOnDate(iso);
      if (!pl || !pl.cells[iso]) return 0;
      return pl.cells[iso][catId] || 0;
    }
    var rows = cats.map(function (it) {
      var daily = days.map(function (iso) { return (byDay[iso] && byDay[iso][it.id]) || 0; });
      var actual = daily.reduce(function (a, b) { return a + b; }, 0);
      var planned = days.reduce(function (a, iso) { return a + planOf(iso, it.id); }, 0);
      if (!actual && !planned) return '';
      if (planned) anyPlan = true;
      return { it: it, daily: daily, actual: actual, planned: planned };
    }).filter(Boolean);
    if (!rows.length) return '';
    // 계획이 있는 날이 있으면 계획·달성률 칸을 함께 보여 준다
    anyPlan = false;
    rows.forEach(function (r) { if (r.planned) anyPlan = true; });
    var pct = function (r) { return r.planned > 0 ? Math.round(r.actual / r.planned * 100) + '%' : '–'; };
    var head = '<thead><tr><th scope="col" class="ps-l">구분</th>' +
      days.map(function (iso) { return '<th scope="col">' + R.fmtDateShort(iso) + '<small>(' + R.weekdayName(iso) + ')</small></th>'; }).join('') +
      '<th scope="col">주간 합계</th><th scope="col">일평균</th>' + (anyPlan ? '<th scope="col">계획</th><th scope="col">달성률</th>' : '') + '</tr></thead>';
    var body = rows.map(function (r) {
      var avg = Math.floor(r.actual / (days.length || 1));
      return '<tr><th scope="row" class="ps-l"><i style="background:' + r.it.color + '"></i>' + R.esc(r.it.label) + '</th>' +
        r.daily.map(function (v) { return '<td' + (v ? '' : ' class="z"') + '>' + (v ? planDurationText(v) : '–') + '</td>'; }).join('') +
        '<td>' + (r.actual ? planDurationText(r.actual) : '–') + '</td><td>' + (r.actual ? (avg ? avg + 'm' : '0m') : '–') + '</td>' +
        (anyPlan ? '<td' + (r.planned ? '' : ' class="z"') + '>' + (r.planned ? planDurationText(r.planned) : '–') + '</td><td class="ps-pct">' + pct(r) + '</td>' : '') + '</tr>';
    }).join('');
    return '<div class="res-block"><h4>Weekly 결과분석 <span class="tiny muted">' + R.fmtDateShort(w.start) + ' ~ ' + R.fmtDateShort(w.end) + '</span></h4>' +
      '<div class="table-scroll"><table class="matrix plan-table wk-table">' + head + '<tbody>' + body + '</tbody></table></div></div>';
  }

  function studyDayView() {
    var ym = R.monthKey(ui.studyDate);
    var day = R.daySummary(ui.studyDate);

    return '<div class="card">' +
        monthNavHtml(ym, 'cal') +
        calendarHtml(ym, ui.studyDate) +
        catLegendHtml() +
      '</div>' +

      '<div class="card">' +
        '<div class="day-head">' +
          '<h3>' + R.fmtDate(ui.studyDate) + '</h3>' +
          (ui.studyDate !== R.todayStr() ? '<button class="link-btn" data-act="cal-today">오늘로</button>' : '<span class="tiny muted">오늘</span>') +
        '</div>' +
        '<div class="sum-grid" style="margin-top:12px">' +
          '<div class="sum-box"><div class="k">영어 합계</div><div class="v">' + R.fmtMinShort(day.englishStudy) + '</div></div>' +
          '<div class="sum-box"><div class="k">그 밖의 학습</div><div class="v">' + R.fmtMinShort(day.other) + '</div></div>' +
          '<div class="sum-box"><div class="k">읽은 책</div><div class="v">' + day.books.length + '<small>권</small></div></div>' +
          '<div class="sum-box"><div class="k">듣기</div><div class="v">' + R.fmtMinShort(day.listenTotal) + '</div></div>' +
        '</div>' +
        englishBlockHtml(day.englishCats, { listen: day.listenTotal }) +
        todayResultHtml(ui.studyDate) +

        (day.books.length ? '<div class="log-group"><h4>📚 읽은 책</h4><div class="log-list">' + day.books.map(function (b) {
          return '<div class="log-row"><div style="min-width:0"><div class="t"><button type="button" class="link-title" data-act="edit-book" data-id="' + b.id + '">' + R.esc(b.title) + '</button></div>' +
            '<div class="m">' + R.LANGS[b.lang] + (b.level ? ' · ' + R.esc(b.level) : '') + (b.pages ? ' · ' + b.pages + '쪽' : '') + (b.category ? ' · ' + R.esc(b.category) : '') + '</div></div>' +
            '<span class="r">' + (b.status === 'done' ? '완료' : '읽는중') + '</span></div>';
        }).join('') + '</div></div>' : '') +

        (day.listening.length ? '<div class="log-group"><h4>🎧 듣기</h4><div class="log-list">' + day.listening.map(function (l) {
          return '<div class="log-row"><div style="min-width:0"><div class="t">' + (l.type === 'focus' ? '집중듣기' : '흘려듣기') + ' · ' + R.esc(l.title || '제목 없음') + '</div>' +
            (l.memo ? '<div class="m">' + R.esc(l.memo) + '</div>' : '') + '</div><span class="r">' + R.fmtMinShort(l.minutes) + '</span></div>';
        }).join('') + '</div></div>' : '') +

        (day.study.length ? '<div class="log-group"><h4>✏️ 학습 기록</h4><div class="log-list">' + day.study.map(function (s) {
          return '<div class="log-row"><div style="min-width:0"><div class="t"><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + (R.STUDY_COLORS[s.category] || '#A79B8F') + ';margin-right:6px"></span>' + R.esc(s.category) + (s.score !== '' && s.score != null ? ' <span class="log-score">⭐' + R.esc(String(s.score)) + '</span>' : '') + '</div>' +
            (s.memo ? '<div class="m">' + R.esc(s.memo) + '</div>' : '') + '</div>' +
            '<div class="row" style="gap:2px;flex:0 0 auto"><span class="r">' + (s.minutes ? R.fmtMinShort(s.minutes) : '메모') + '</span>' +
            '<button class="icon-btn" data-act="edit-study" data-id="' + s.id + '" aria-label="수정">✎</button>' +
            '<button class="icon-btn" data-act="del-study" data-id="' + s.id + '" aria-label="삭제">🗑</button></div></div>';
        }).join('') + '</div></div>' : '') +

        (!day.books.length && !day.listening.length && !day.study.length ? emptyBox('🌤', '이 날은 아직 기록이 없어요. 아래 버튼으로 학습 기록을 더해 보세요.') : '') +

        '<div class="row" style="gap:8px;margin-top:14px">' +
          '<button class="btn primary" style="flex:1;min-width:140px" data-act="batch-study">📝 한 번에 입력</button>' +
          '<button class="btn" style="flex:1;min-width:140px" data-act="new-study">＋ 하나씩 추가</button>' +
        '</div>' +
      '</div>';
  }

  function studyMonthView() {
    var ym = ui.monthCursor;
    var m = R.monthSummary(ym);
    var maxCat = m.categories.length ? m.categories[0].minutes : 1;
    var englishPct = m.totalAll ? Math.round(m.english / m.totalAll * 100) : 0;

    return '<div class="card">' +
        monthNavHtml(ym, 'month') +
        calendarHtml(ym, '') +
        catLegendHtml() +
        '<div class="tiny muted" style="margin-top:6px">날짜를 누르면 그날 기록으로 넘어가요. 숫자는 그날 기록한 시간이에요.</div>' +
        '<div class="sum-grid" style="margin-top:12px">' +
          '<div class="sum-box"><div class="k">총 기록 시간</div><div class="v">' + R.fmtMinShort(m.totalAll) + '</div></div>' +
          '<div class="sum-box"><div class="k">기록한 날</div><div class="v">' + m.daysPracticed + '<small>일</small></div></div>' +
          '<div class="sum-box"><div class="k">하루 평균</div><div class="v">' + R.fmtMinShort(m.avgPerDay) + '</div></div>' +
          '<div class="sum-box"><div class="k">영어 비중</div><div class="v">' + englishPct + '<small>%</small></div></div>' +
        '</div>' +
        '<div class="mini-stats">' +
          '<div class="mini-stat"><div class="k">공부 기록</div><div class="v">' + R.fmtMinShort(m.totalStudy) + '</div></div>' +
          '<div class="mini-stat"><div class="k">듣기</div><div class="v">' + R.fmtMinShort(m.totalListen) + '</div></div>' +
          '<div class="mini-stat"><div class="k">읽은 책</div><div class="v">' + m.booksDone + '권</div></div>' +
          '<div class="mini-stat"><div class="k">읽은 쪽수</div><div class="v">' + m.pagesDone.toLocaleString() + '쪽</div></div>' +
        '</div>' +
        '<div class="progress" style="margin-top:14px"><i style="width:' + englishPct + '%;background:#5E8C74"></i></div>' +
        '<div class="tiny muted" style="margin-top:6px">영어 합계 ' + R.fmtMinShort(m.englishStudy) + ' · 듣기 ' + R.fmtMinShort(m.totalListen) + ' · 그 밖의 학습 ' + R.fmtMinShort(Math.max(0, m.totalStudy - m.englishStudy)) + '</div>' +
        '<button class="btn primary block" style="margin-top:12px" data-act="batch-study">📝 한 번에 입력</button>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>영어 기록</h3><span class="hint">합계 · 5종 각각</span></div>' +
        englishBlockHtml(m.englishCats, { listen: m.totalListen, showDays: true }) +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>영역별 기록</h3><span class="hint">영어 제외 · 일수 · 시간</span></div>' +
        (m.categories.length ? '<div class="cat-bars">' + m.categories.map(function (c) {
          return '<div class="cat-bar">' +
            '<span class="name"><i style="background:' + (R.STUDY_COLORS[c.category] || '#A79B8F') + '"></i>' + R.esc(c.category) + '</span>' +
            '<div class="track"><i style="width:' + Math.max(3, Math.round(c.minutes / maxCat * 100)) + '%;background:' + (R.STUDY_COLORS[c.category] || '#A79B8F') + '"></i></div>' +
            '<span class="val">' + c.days + '일 · ' + R.fmtMinShort(c.minutes) + '</span>' +
          '</div>';
        }).join('') + '</div>' : emptyBox('📝', '이번 달 학습 기록이 아직 없어요.')) +
      '</div>' +

      levelCardHtml(m.levels, '이번 달 단계별 독서', '완료한 책 기준');
  }

  function studyWeekView() {
    var w = R.weekSummary(ui.weekStart || ui.studyDate);
    ui.weekStart = w.start;
    var isThisWeek = w.start === R.weekStart(R.todayStr());
    var maxDay = Math.max.apply(null, w.days.map(function (d) { return d.minutes; }).concat([1]));
    var englishPct = w.totalAll ? Math.round(w.english / w.totalAll * 100) : 0;
    var maxCat = w.categories.length ? w.categories[0].minutes : 1;

    var rows = w.days.map(function (d) {
      var cls = 'week-row' + (d.iso === R.todayStr() ? ' today' : '') + (d.minutes || d.books ? ' has' : '');
      return '<button type="button" class="' + cls + '" data-act="sel-day" data-date="' + d.iso + '">' +
        '<span class="wk">' + d.weekday + '</span>' +
        '<span class="wk-date">' + R.fmtDateShort(d.iso) + '</span>' +
        '<span class="wk-track"><i style="width:' + Math.round(d.minutes / maxDay * 100) + '%"></i></span>' +
        '<span class="wk-val">' + (d.minutes ? compactMin(d.minutes) : '·') + '</span>' +
        '<span class="wk-books">' + (d.books ? '📚' + d.books : '') + '</span>' +
      '</button>';
    }).join('');

    return '<div class="card">' +
        '<div class="month-nav">' +
          '<button class="icon-btn" data-act="week-prev" aria-label="이전 주">‹</button>' +
          '<div class="label">' + R.fmtDateShort(w.start) + ' ~ ' + R.fmtDateShort(w.end) +
            '<small>' + (isThisWeek ? '이번 주' : '') + '</small></div>' +
          '<button class="icon-btn" data-act="week-next" aria-label="다음 주">›</button>' +
        '</div>' +
        '<div class="sum-grid">' +
          '<div class="sum-box"><div class="k">총 기록 시간</div><div class="v">' + R.fmtMinShort(w.totalAll) + '</div></div>' +
          '<div class="sum-box"><div class="k">공부 기록</div><div class="v">' + R.fmtMinShort(w.totalStudy) + '</div></div>' +
          '<div class="sum-box"><div class="k">듣기</div><div class="v">' + R.fmtMinShort(w.totalListen) + '</div></div>' +
          '<div class="sum-box"><div class="k">읽은 책</div><div class="v">' + w.booksDone + '<small>권</small></div></div>' +
        '</div>' +
        '<div class="mini-stats">' +
          '<div class="mini-stat"><div class="k">읽은 쪽수</div><div class="v">' + w.pagesDone.toLocaleString() + '쪽</div></div>' +
          '<div class="mini-stat"><div class="k">영어 비중</div><div class="v">' + englishPct + '%</div></div>' +
          '<div class="mini-stat"><div class="k">기록한 날</div><div class="v">' + w.daysPracticed + '/7일</div></div>' +
        '</div>' +
        '<div class="week-list">' + rows + '</div>' +
        weekResultHtml(w) +
        '<div class="row" style="gap:8px;margin-top:12px">' +
          '<button class="btn primary" style="flex:1;min-width:120px" data-act="batch-study">📝 한 번에 입력</button>' +
          '<button class="btn" style="flex:1;min-width:120px" data-act="week-today">이번 주로</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>영어 기록</h3><span class="hint">합계 · 5종 각각</span></div>' +
        englishBlockHtml(w.englishCats, { listen: w.totalListen, showDays: true }) +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>영역별 기록</h3><span class="hint">영어 제외 · 일수 · 시간</span></div>' +
        (w.categories.length ? '<div class="cat-bars">' + w.categories.map(function (c) {
          return '<div class="cat-bar">' +
            '<span class="name"><i style="background:' + (R.STUDY_COLORS[c.category] || '#A79B8F') + '"></i>' + R.esc(c.category) + '</span>' +
            '<div class="track"><i style="width:' + Math.max(3, Math.round(c.minutes / maxCat * 100)) + '%;background:' + (R.STUDY_COLORS[c.category] || '#A79B8F') + '"></i></div>' +
            '<span class="val">' + c.days + '일 · ' + R.fmtMinShort(c.minutes) + '</span>' +
          '</div>';
        }).join('') + '</div>' : emptyBox('📝', '이번 주 학습 기록이 아직 없어요.')) +
      '</div>' +

      levelCardHtml(w.levels, '이번 주 단계별 독서', '완료한 책 기준');
  }

  function studyYearView() {
    var year = ui.yearCursor || R.academicYearOf(R.todayStr());
    var s = R.academicYearSummary(year);
    var thisYear = year === R.academicYearOf(R.todayStr());
    var maxM = Math.max.apply(null, s.months.map(function (m) { return m.total; }).concat([1]));
    var englishPct = s.totalAll ? Math.round(s.english / s.totalAll * 100) : 0;

    var bars = s.months.map(function (m) {
      var hgt = Math.max(m.total ? 4 : 0, Math.round(m.total / maxM * 100));
      return '<div class="mb" title="' + m.label + ' · ' + R.fmtMin(m.total) + '">' +
        '<span class="mb-val">' + (m.total ? compactMin(m.total) : '') + '</span>' +
        '<span class="mb-bar"><i style="height:' + hgt + '%"></i></span>' +
        '<span class="mb-k">' + m.label + '</span>' +
      '</div>';
    }).join('');

    var rows = s.months.map(function (m) {
      return '<tr><th scope="row">' + m.label + '</th>' +
        '<td>' + (m.total ? R.fmtMinShort(m.total) : '·') + '</td>' +
        '<td>' + (m.books || '·') + '</td>' +
        '<td>' + (m.pages ? m.pages.toLocaleString() : '·') + '</td></tr>';
    }).join('') + '<tr><th scope="row">합계</th>' +
      '<td class="total">' + R.fmtMinShort(s.totalAll) + '</td>' +
      '<td class="total">' + s.booksDone + '</td>' +
      '<td class="total">' + s.pagesDone.toLocaleString() + '</td></tr>';

    return '<div class="card">' +
        '<div class="month-nav">' +
          '<button class="icon-btn" data-act="year-prev" aria-label="이전 학년도">‹</button>' +
          '<div class="label">' + year + '학년도<small>' + year + '.03 ~ ' + (year + 1) + '.02' +
            (thisYear ? ' · 지금' : '') + '</small></div>' +
          '<button class="icon-btn" data-act="year-next" aria-label="다음 학년도">›</button>' +
        '</div>' +
        '<div class="sum-grid">' +
          '<div class="sum-box"><div class="k">총 기록 시간</div><div class="v">' + R.fmtMinShort(s.totalAll) + '</div></div>' +
          '<div class="sum-box"><div class="k">하루 평균</div><div class="v">' + R.fmtMinShort(s.avgPerDay) + '</div></div>' +
          '<div class="sum-box"><div class="k">영어 비중</div><div class="v">' + englishPct + '<small>%</small></div></div>' +
          '<div class="sum-box"><div class="k">기록한 날</div><div class="v">' + s.daysPracticed + '<small>일</small></div></div>' +
        '</div>' +
        '<div class="mini-stats">' +
          '<div class="mini-stat"><div class="k">공부 기록</div><div class="v">' + R.fmtMinShort(s.totalStudy) + '</div></div>' +
          '<div class="mini-stat"><div class="k">듣기</div><div class="v">' + R.fmtMinShort(s.totalListen) + '</div></div>' +
          '<div class="mini-stat"><div class="k">읽은 책</div><div class="v">' + s.booksDone + '권</div></div>' +
          '<div class="mini-stat"><div class="k">읽은 쪽수</div><div class="v">' + s.pagesDone.toLocaleString() + '쪽</div></div>' +
        '</div>' +
        '<div class="month-bars">' + bars + '</div>' +
        '<div class="row" style="gap:8px;margin-top:12px">' +
          '<button class="btn primary" style="flex:1;min-width:120px" data-act="batch-study">📝 한 번에 입력</button>' +
          '<button class="btn" style="flex:1;min-width:120px" data-act="year-now">지금 학년도</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>영어 기록</h3><span class="hint">합계 · 5종 각각</span></div>' +
        englishBlockHtml(s.englishCats, { listen: s.totalListen, showDays: true }) +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>12개월 기록</h3><span class="hint">시간 · 책 · 쪽수</span></div>' +
        '<div class="table-scroll"><table class="matrix year-table"><thead><tr>' +
          '<th>달</th><th>시간</th><th>책</th><th>쪽수</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>' +

      levelCardHtml(s.levels, '학년도 단계별 독서', '완료한 책 기준');
  }

  /* ══ 📅 학습계획 세우기 · 결과분석 ══════════════ */

  function planDefaultDraft() {
    var t = R.todayStr();
    var rg = R.planPresetRange('7', t);
    return {
      id: '', title: '', from: rg.from, to: rg.to,
      cats: R.planCatItems().filter(function (it) { return !it.legacy; }).map(function (it) { return it.id; }),
      cells: {}, detail: '', evalText: ''
    };
  }

  function planDraft() {
    if (!ui.planDraft) ui.planDraft = planDefaultDraft();
    return ui.planDraft;
  }

  function planDurationText(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    var h = Math.floor(m / 60), mm = m % 60;
    if (!m) return '';
    if (h && mm) return h + 'h ' + (mm < 10 ? '0' : '') + mm + 'm';
    if (h) return h + 'h';
    return mm + 'm';
  }

  // 화면의 입력값을 초안(ui.planDraft)으로 담는다
  function planCapture() {
    var form = $('#planForm');
    var d = planDraft();
    if (!form || !form.isConnected) return;
    var ti = $('#planTitle');
    if (ti) d.title = String(ti.value || '');
    var fr = $('#planFrom'), to = $('#planTo');
    if (fr && R.isValidIso(fr.value)) d.from = fr.value;
    if (to && R.isValidIso(to.value)) d.to = to.value;
    if (d.to < d.from) { var sw = d.from; d.from = d.to; d.to = sw; }
    var det = $('#planDetail');
    if (det) d.detail = String(det.value || '');
    var cells = {};
    $$('.pc', form).forEach(function (pc) {
      var iso = pc.getAttribute('data-date');
      var cat = pc.getAttribute('data-cat');
      if (!iso || !cat) return;
      var hin = $('.ph', pc), min = $('.pm', pc);
      var m = R.clamp((Number(hin && hin.value) || 0) * 60 + (Number(min && min.value) || 0), 0, 1440);
      if (m > 0) {
        var row = cells[iso] || (cells[iso] = {});
        row[cat] = m;
      }
    });
    d.cells = cells;
  }

  function planCellHtml(iso, cat, minutes) {
    var m = Math.max(0, Math.round(Number(minutes) || 0));
    var h = Math.floor(m / 60), mm = m % 60;
    return '<div class="pc" data-date="' + iso + '" data-cat="' + R.esc(cat) + '">' +
      '<span class="pc-in"><input type="number" class="ph" inputmode="numeric" min="0" max="24" value="' + (h || '') + '" aria-label="시간"><i>h</i></span>' +
      '<span class="pc-in"><input type="number" class="pm" inputmode="numeric" min="0" max="59" value="' + (mm || '') + '" aria-label="분"><i>m</i></span>' +
      '<span class="pc-q">' +
        '<button type="button" data-act="plan-q" data-n="30">30m</button>' +
        '<button type="button" data-act="plan-q" data-n="60">1h</button>' +
        '<button type="button" data-act="plan-q" data-n="0">안함</button>' +
      '</span>' +
    '</div>';
  }

  function planGridHtml(d, week, catItems, readOnly) {
    var head = '<thead><tr><th scope="col" class="pg-l">구분</th>' +
      week.days.map(function (iso) {
        return '<th scope="col">' + R.fmtDateShort(iso) + '<small>(' + R.weekdayName(iso) + ')</small></th>';
      }).join('') + '</tr></thead>';
    var rows = catItems.map(function (it) {
      return '<tr><th scope="row" class="pg-cat"><i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</th>' +
        week.days.map(function (iso) {
          var m = (d.cells[iso] && d.cells[iso][it.id]) || 0;
          if (readOnly) {
            return '<td class="pg-plan"' + (m ? '' : ' class="z"') + '>' + (m ? planDurationText(m) : '–') + '</td>';
          }
          return '<td>' + planCellHtml(iso, it.id, m) + '</td>';
        }).join('') + '</tr>';
    }).join('');
    return '<div class="table-scroll pg-scroll"><table class="matrix pg-table">' + head + '<tbody>' + rows + '</tbody></table></div>';
  }

  function viewPlan() {
    var d = planDraft();
    var days = R.planDays(d.from, d.to);
    var weeks = R.planWeeks(d.from, d.to);
    var all = R.studyCats().filter(function (it) { return !it.noTime && it.group !== 'memo'; });
    var chips = all.filter(function (it) { return it.on || d.cats.indexOf(it.id) >= 0; }).map(function (it) {
      var on = d.cats.indexOf(it.id) >= 0;
      return '<button type="button" class="pf-chip' + (on ? ' on' : '') + '" data-act="plan-cat" data-id="' + R.esc(it.id) + '" aria-pressed="' + on + '">' +
        '<i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</button>';
    }).join('');
    var catItems = d.cats.map(function (id) { return R.catById(id); }).filter(Boolean);
    var presets = [['7', '7일'], ['30', '30일'], ['60', '60일'], ['90', '90일'], ['month', '이번달'], ['nextMonth', '다음달']];
    var weekHtml = weeks.map(function (w, wi) {
      var btns = '<span class="pw-btns">' +
        '<button type="button" class="btn small" data-act="plan-copy-day1" data-week="' + wi + '">1일차와 동일</button>' +
        (wi > 0 ? '<button type="button" class="btn small" data-act="plan-copy-week1" data-week="' + wi + '">1주차와 동일</button>' : '') +
        '</span>';
      return '<div class="pw">' +
        '<div class="pw-head"><b>' + w.index + '주차</b> <span class="tiny muted">(' + R.fmtDateShort(w.from) + ' ~ ' + R.fmtDateShort(w.to) + ')</span>' + btns + '</div>' +
        (catItems.length ? planGridHtml(d, w, catItems, false) : emptyBox('📝', '사용할 항목을 먼저 위에서 골라 주세요.')) +
      '</div>';
    }).join('');

    return '<div class="card" id="planForm">' +
      '<div class="plan-top">' +
        '<div class="field"><label for="planTitle">제목</label>' +
          '<input type="text" id="planTitle" maxlength="60" placeholder="예: 방학 영어·수학 습관 만들기" value="' + R.esc(d.title) + '"></div>' +
        '<div class="field"><span class="field-label">기간</span>' +
          '<div class="chips">' + presets.map(function (p) {
            return '<button type="button" class="btn small" data-act="plan-preset" data-val="' + p[0] + '">' + p[1] + '</button>';
          }).join('') + '</div>' +
          '<div class="plan-range">' +
            '<input type="date" id="planFrom" value="' + d.from + '" aria-label="시작일">' +
            '<span>~</span>' +
            '<input type="date" id="planTo" value="' + d.to + '" aria-label="종료일">' +
            '<span class="tiny muted">총 ' + days.length + '일</span>' +
          '</div></div>' +
        '<div class="field"><span class="field-label">사용할 카테고리 <button type="button" class="link-btn" data-act="note-pane" data-val="cats">항목 관리</button></span>' +
          '<div class="pf-chips">' + chips + '</div></div>' +
      '</div>' +
      '<p class="tiny muted" style="margin:10px 0 2px">※ 체크하지 않으면 “안함”으로 자동 설정됩니다. 각 칸에 시간을 적거나 30m · 1h · 안함을 눌러 보세요.</p>' +
      '<div class="plan-weeks">' + weekHtml + '</div>' +
      '<div class="field plan-detail"><label for="planDetail">세부계획 <span class="tiny muted">(선택)</span></label>' +
        '<textarea id="planDetail" rows="3" placeholder="예: 매일 저녁 8시, 주말은 오전 위주로">' + R.esc(d.detail) + '</textarea></div>' +
      '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' +
        '<button type="button" class="btn primary" style="flex:1;min-width:140px" data-act="plan-save">' + (d.id ? '계획 수정 저장' : '계획 저장') + '</button>' +
        (d.id ? '<button type="button" class="btn danger" data-act="plan-del" data-id="' + R.esc(d.id) + '">계획 삭제</button>' : '') +
        '<button type="button" class="btn" data-act="plan-reset">새로 쓰기</button>' +
      '</div>' +
    '</div>';
  }

  /* ══ 📈 학습계획 결과분석 ══════════════════════ */

  function planSummaryTableHtml(rep) {
    var rows = rep.rows.map(function (r) {
      return '<tr class="' + (r.id === '_total' ? 'total' : (r.isSub ? 'sub' : '')) + '">' +
        '<th scope="row" class="ps-l">' + R.esc(r.label) + '</th>' +
        '<td>' + (r.actual ? planDurationText(r.actual) : '–') + '</td>' +
        '<td>' + (r.actual ? (r.avg ? r.avg + 'm' : '0m') : '–') + '</td>' +
        '<td>' + (r.planned ? planDurationText(r.planned) : '–') + '</td>' +
        '<td class="ps-pct">' + (r.pct == null ? '–' : r.pct + '%') + '</td></tr>';
    }).join('');
    return '<div class="table-scroll"><table class="matrix plan-table">' +
      '<thead><tr><th scope="col">구분</th><th scope="col">합계</th><th scope="col">일평균</th><th scope="col">계획</th><th scope="col">달성률</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function planWeekTableHtml(w) {
    var head = '<thead><tr><th scope="col" class="ps-l">구분</th>' +
      w.days.map(function (iso) {
        return '<th scope="col">' + R.fmtDateShort(iso) + '<small>(' + R.weekdayName(iso) + ')</small></th>';
      }).join('') +
      '<th scope="col">주간 합계</th><th scope="col">일평균</th><th scope="col">계획</th><th scope="col">달성률</th></tr></thead>';
    var rows = w.rows.map(function (r) {
      return '<tr class="' + (r.id === '_total' ? 'total' : (r.isSub ? 'sub' : '')) + '">' +
        '<th scope="row" class="ps-l">' + R.esc(r.label) + '</th>' +
        w.days.map(function (iso) {
          var v = r.daily[iso] || 0;
          return '<td' + (v ? '' : ' class="z"') + '>' + (v ? planDurationText(v) : '–') + '</td>';
        }).join('') +
        '<td>' + (r.actual ? planDurationText(r.actual) : '–') + '</td>' +
        '<td>' + (r.actual ? (r.avg ? r.avg + 'm' : '0m') : '–') + '</td>' +
        '<td>' + (r.planned ? planDurationText(r.planned) : '–') + '</td>' +
        '<td class="ps-pct">' + (r.pct == null ? '–' : r.pct + '%') + '</td></tr>';
    }).join('');
    return '<div class="table-scroll"><table class="matrix plan-table wk-table">' + head + '<tbody>' + rows + '</tbody></table></div>';
  }

  function viewPlanResult() {
    var plans = R.state.plans || [];
    if (!plans.length) {
      return '<div class="card">' + emptyBox('📅', '아직 만든 학습계획이 없어요. 먼저 학습계획을 세워 보세요.') +
        '<button type="button" class="btn primary block" data-act="note-pane" data-val="plan">＋ 학습계획 세우기</button></div>';
    }
    var selId = ui.planSel;
    if (!selId || !plans.some(function (p) { return p.id === selId; })) {
      selId = plans.slice().sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); })[0].id;
      ui.planSel = selId;
    }
    var listHtml = '<div class="card"><div class="card-title"><h3>📅 저장된 학습계획</h3>' +
        '<button type="button" class="btn small primary" data-act="plan-new">＋ 새 계획 세우기</button></div>' +
      '<div class="plan-list">' + plans.slice().sort(function (a, b) { return String(b.from).localeCompare(String(a.from)) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); }).map(function (p) {
        var a = R.planAchievement(p);
        return '<button type="button" class="plan-item' + (p.id === selId ? ' on' : '') + '" data-act="plan-open" data-id="' + R.esc(p.id) + '">' +
          '<span class="pi-main"><b>' + R.esc(p.title || '학습계획') + '</b>' +
            '<small>' + p.from + ' ~ ' + p.to + ' · ' + (a.days || 0) + '일</small></span>' +
          '<span class="pi-pct">달성률 <b>' + (a.pct == null ? '–' : a.pct + '%') + '</b></span>' +
        '</button>';
      }).join('') + '</div></div>';

    var plan = plans.filter(function (p) { return p.id === selId; })[0];
    var rep = R.planReport(plan);
    var pct = rep.total.pct;
    var planView = ui.planView === 'plan' ? 'plan' : 'report';

    var seg = '<div class="pf-subtabs" role="tablist">' +
      '<button type="button" role="tab" class="pf-subtab' + (planView === 'report' ? ' on' : '') + '" data-act="plan-view" data-val="report">결과분석</button>' +
      '<button type="button" role="tab" class="pf-subtab' + (planView === 'plan' ? ' on' : '') + '" data-act="plan-view" data-val="plan">계획표 보기</button>' +
      '<button type="button" class="btn small" data-act="plan-edit" data-id="' + R.esc(plan.id) + '">계획 수정</button></div>';

    var body = '';
    if (planView === 'plan') {
      var dd = { cells: plan.cells };
      var catItems = plan.cats.map(function (id) { return R.catById(id); }).filter(Boolean);
      body = '<h4 class="pr-h">' + R.esc(plan.title || '학습계획') + ' <small>' + plan.from + ' ~ ' + plan.to + ' (총 ' + rep.totalDays + '일)</small></h4>' +
        R.planWeeks(plan.from, plan.to).map(function (w) {
          return '<div class="pw"><div class="pw-head"><b>' + w.index + '주차</b> <span class="tiny muted">(' + R.fmtDateShort(w.from) + ' ~ ' + R.fmtDateShort(w.to) + ')</span></div>' +
            planGridHtml(dd, w, catItems, true) + '</div>';
        }).join('');
    } else {
      body = '<h4 class="pr-h">' + R.esc(plan.title || '학습계획') + ' <small>' + plan.from + ' ~ ' + plan.to + ' (총 ' + rep.totalDays + '일)</small></h4>' +
        '<div class="pr-sum"><span class="pr-pct">' + (pct == null ? '–' : pct + '%') + '</span>' +
          '<span class="tiny muted">실제 ' + (rep.total.actual ? planDurationText(rep.total.actual) : '0m') +
          ' / 계획 ' + (rep.total.planned ? planDurationText(rep.total.planned) : '0m') + '</span></div>' +
        '<h5 class="pr-h2">전체 요약</h5>' + planSummaryTableHtml(rep) +
        '<h5 class="pr-h2">주간별 결과분석</h5>' +
        rep.weekReports.map(function (w) {
          return '<div class="pw"><div class="pw-head"><b>' + w.index + '주차</b> <span class="tiny muted">(' + R.fmtDateShort(w.from) + ' ~ ' + R.fmtDateShort(w.to) + ')</span></div>' +
            planWeekTableHtml(w) + '</div>';
        }).join('') +
        (rep.detail ? '<div class="plan-detail-box"><h5 class="pr-h2">세부계획</h5><p>' + R.esc(rep.detail).replace(/\n/g, '<br>') + '</p></div>' : '') +
        '<div class="plan-eval"><label for="planEval">스스로 평가</label>' +
          '<textarea id="planEval" rows="3" placeholder="이번 계획에서 잘한 점, 다음에 바꿀 점을 적어 보세요">' + R.esc(plan.evalText || '') + '</textarea>' +
          '<button type="button" class="btn small primary" data-act="plan-eval-save" data-id="' + R.esc(plan.id) + '">입력</button></div>' +
        '<p class="tiny muted" style="margin-top:8px">※ 실제 시간은 책벌레 듣기와 학습노트 기록을 기간에 맞춰 모은 값이에요. 계획이 없는 항목의 달성률은 ‘–’로 표시돼요.</p>';
    }

    return listHtml + '<div class="card">' + seg + body + '</div>';
  }

  /* ══ 📊 포트폴리오 분석 (영상의 다섯 탭) ═══════════════ */

  function pfRange() {
    if (ui.pfPeriod === 'custom' && R.isValidIso(ui.pfFrom) && R.isValidIso(ui.pfTo)) {
      var f = ui.pfFrom, t = ui.pfTo;
      if (t < f) { var sw = f; f = t; t = sw; }
      return { from: f, to: t };
    }
    return R.pfPeriodRange(ui.pfPeriod === 'custom' ? 'recent' : ui.pfPeriod, R.todayStr());
  }

  function pfFilterChips() {
    var items = R.planCatItems().filter(function (it) { return !it.legacy; });
    var f = ui.pfFilter || '';
    var chips = '<button type="button" class="pf-chip' + (f === '' ? ' on' : '') + '" data-act="pf-filter" data-val="">전체</button>' +
      '<button type="button" class="pf-chip' + (f === 'en' ? ' on' : '') + '" data-act="pf-filter" data-val="en">영어</button>' +
      items.filter(function (it) { return it.group !== 'en'; }).map(function (it) {
        return '<button type="button" class="pf-chip' + (f === it.id ? ' on' : '') + '" data-act="pf-filter" data-val="' + R.esc(it.id) + '"><i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</button>';
      }).join('');
    return '<div class="pf-chips">' + chips + '</div>';
  }

  function pfYearNav() {
    var y = ui.pfYear;
    var nowY = R.academicYearOf(R.todayStr());
    return '<div class="month-nav">' +
      '<button class="icon-btn" data-act="pf-year-prev" aria-label="이전 학년도">‹</button>' +
      '<div class="label">' + y + '학년도<small>' + y + '.03 ~ ' + (y + 1) + '.02' + (y === nowY ? ' · 지금' : '') + '</small></div>' +
      '<button class="icon-btn" data-act="pf-year-next" aria-label="다음 학년도">›</button></div>';
  }

  function viewPortfolio() {
    var tab = ['area', 'month', 'avg', 'graph', 'levels'].indexOf(ui.pfTab) >= 0 ? ui.pfTab : 'area';
    var tabs = '<div class="pf-subtabs pf-subtabs-main" role="tablist" aria-label="포트폴리오 분석">' +
      [['area', '영역별'], ['month', '월간'], ['avg', '일 평균'], ['graph', '그래프'], ['levels', '책단계분석']].map(function (t) {
        return '<button type="button" role="tab" class="pf-subtab' + (tab === t[0] ? ' on' : '') + '" data-act="pf-tab" data-val="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>';
    var body = tab === 'month' ? pfMonthTab() : tab === 'avg' ? pfAvgTab() : tab === 'graph' ? pfGraphTab() : tab === 'levels' ? pfLevelsTab() : pfAreaTab();
    return '<div class="card">' + tabs + body + '</div>';
  }

  function pfAreaTab() {
    var rg = pfRange();
    var periodBtns = [['recent', '최근기록'], ['lastMonth', '지난달'], ['thisMonth', '이번달']].map(function (p) {
      return '<button type="button" class="pf-chip' + (ui.pfPeriod === p[0] ? ' on' : '') + '" data-act="pf-period" data-val="' + p[0] + '">' + p[1] + '</button>';
    }).join('');
    var days = R.pfTimeline(rg.from, rg.to, ui.pfFilter || '');
    var html = days.length ? days.map(function (d) {
      var groups = d.groups.map(function (g) {
        var head = '<div class="pf-grp-head"><span class="pf-grp-name"><i style="background:' + g.color + '"></i>' + R.esc(g.label) + '</span>' +
          (g.minutes ? '<span class="pf-grp-min">' + planDurationText(g.minutes) + '</span>' : '') +
          (g.books.length ? '<span class="pf-grp-cnt">총 ' + g.books.length + '권</span>' : '') + '</div>';
        var lines = '';
        g.books.forEach(function (b) {
          lines += '<div class="pf-line"><span class="pf-tag">' + R.esc(b.level || R.LANGS[b.lang]) + '</span> ' + R.esc(b.title) +
            (b.pages ? ' <span class="nl">' + b.pages + '쪽</span>' : '') + '</div>';
        });
        g.listens.forEach(function (l) {
          lines += '<div class="pf-line"><span class="pf-tag">' + (l.type === 'passive' ? '🎵' : '🎧') + '</span> ' + R.esc(l.title || '제목 없음') +
            (l.minutes ? ' <span class="nl">' + R.fmtMinShort(l.minutes) + '</span>' : '') + '</div>';
        });
        g.notes.forEach(function (n) {
          if (n.memo) lines += '<div class="pf-line pf-memo">' + R.esc(n.memo).replace(/\n/g, '<br>') + '</div>';
        });
        return '<div class="pf-grp">' + head + (lines ? '<div class="pf-lines">' + lines + '</div>' : '') + '</div>';
      }).join('');
      return '<div class="pf-day"><div class="pf-day-head">' + d.iso.slice(0, 4) + '년 ' + R.fmtDate(d.iso) + '</div>' + groups + '</div>';
    }).join('') : emptyBox('📭', '이 기간·영역에는 기록이 없어요.');

    return '<div class="pf-period-row"><div class="pf-chips">' + periodBtns + '</div>' +
        '<div class="plan-range"><input type="date" id="pfFrom" value="' + rg.from + '" aria-label="시작일"><span>~</span>' +
        '<input type="date" id="pfTo" value="' + rg.to + '" aria-label="종료일"></div></div>' +
      pfFilterChips() +
      '<div class="pf-timeline">' + html + '</div>';
  }

  function pfMonthTab() {
    var ym = ui.pfMonth || R.monthKey(R.todayStr());
    var b = R.pfMonthBounds(ym);
    var ch = R.practiceChart(b.from, b.to);
    var mNum = Number(ym.slice(5, 7));
    var f = ui.pfFilter || '';
    var days = R.pfTimeline(b.from, b.to, f);
    var byIso = {};
    days.forEach(function (d) { byIso[d.iso] = d.groups; });

    // 달력 (일~토)
    var y = Number(ym.slice(0, 4));
    var first = new Date(y, mNum - 1, 1);
    var start = new Date(y, mNum - 1, 1 - first.getDay());
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push(d);
      if (i >= 34 && i % 7 === 6 && d.getMonth() === mNum - 1) break;
    }
    var calRows = '';
    for (var w = 0; w < cells.length / 7; w++) {
      calRows += '<tr>';
      for (var j = 0; j < 7; j++) {
        var dt = cells[w * 7 + j];
        var iso = R.toDateStr(dt);
        var other = dt.getMonth() !== mNum - 1;
        var gs = byIso[iso] || [];
        var labels = gs.map(function (g) {
          var nm = g.group === 'en' && g.id !== '흘듣' && g.id !== '집듣' ? g.label : g.label;
          return '<span class="pfc-cat" style="color:' + g.color + '">' + R.esc(nm) + '</span>';
        }).join('');
        calRows += '<td class="' + (other ? 'other ' : '') + (iso === R.todayStr() ? 'today' : '') + '">' +
          (other ? '<span class="pfc-d">' + dt.getDate() + '</span>' :
            '<button type="button" class="pfc-day" data-act="pf-day" data-date="' + iso + '"><span class="pfc-d">' + dt.getDate() + '</span>' + labels + '</button>') + '</td>';
      }
      calRows += '</tr>';
    }
    var cal = '<div class="table-scroll"><table class="pfc"><thead><tr><th class="sun">일</th><th>월</th><th>화</th><th>수</th><th>목</th><th>금</th><th class="sat">토</th></tr></thead><tbody>' + calRows + '</tbody></table></div>';

    return '<div class="month-nav">' +
        '<button class="icon-btn" data-act="pf-month-prev" aria-label="이전 달">‹</button>' +
        '<div class="label">' + R.monthLabel(ym) + '<small>' + (ym === R.monthKey(R.todayStr()) ? '이번 달' : '') + '</small></div>' +
        '<button class="icon-btn" data-act="pf-month-next" aria-label="다음 달">›</button></div>' +
      '<div class="pf-pill">' + mNum + '월 학습 진행률</div>' +
      (ch.rows.length ? pvChartHtml(ch) : emptyBox('📊', mNum + '월에는 아직 진행률이 없어요.')) +
      '<div class="pf-pill" style="margin-top:16px">' + mNum + '월 학습시간</div>' +
      pfFilterChips() + cal +
      '<p class="tiny muted" style="margin-top:8px">날짜를 누르면 그날 학습노트로 넘어가요. 분홍 막대가 진행일수, 회색이 안 한 날이에요.</p>';
  }

  function pfAvgTab() {
    var data = R.pfMonthRows(ui.pfYear);
    var cats = data.cats;
    var mode = ui.pfAvgMode === 'sum' ? 'sum' : 'avg';
    function cellText(m, v) {
      if (!(v > 0)) return '';
      if (mode === 'sum') return planDurationText(v);
      if (!(m.recordDays > 0)) return '';
      var av = Math.round(v / m.recordDays);
      return av > 0 ? planDurationText(av) : '';
    }
    var head = '<thead><tr><th scope="col" class="pa-l">구분</th>' +
      data.months.map(function (m) { return '<th scope="col">' + m.label + '</th>'; }).join('') + '</tr></thead>';
    var recRow = '<tr class="rec"><th scope="row" class="pa-l">기록일수</th>' +
      data.months.map(function (m) { return '<td>' + (m.recordDays ? m.recordDays + '일' : '–') + '</td>'; }).join('') + '</tr>';
    var catRows = cats.map(function (it) {
      return '<tr><th scope="row" class="pa-l"><i style="background:' + it.color + '"></i>' + R.esc(it.label) + '</th>' +
        data.months.map(function (m) {
          var txt = cellText(m, m.values[it.id] || 0);
          return '<td' + (txt ? '' : ' class="z"') + '>' + (txt || '–') + '</td>';
        }).join('') + '</tr>';
    }).join('');
    var enRow = '<tr class="sub"><th scope="row" class="pa-l">영어 소계</th>' +
      data.months.map(function (m) {
        var txt = cellText(m, m.en);
        return '<td' + (txt ? '' : ' class="z"') + '>' + (txt || '–') + '</td>';
      }).join('') + '</tr>';
    var totRow = '<tr class="total"><th scope="row" class="pa-l">총시간</th>' +
      data.months.map(function (m) {
        var txt = cellText(m, m.total);
        return '<td' + (txt ? '' : ' class="z"') + '>' + (txt || '–') + '</td>';
      }).join('') + '</tr>';
    var modeSeg = '<div class="seg-wrap" style="margin:2px 0 8px">' +
      segRadios('pfAvgMode', 'pf-avg-mode', [['avg', '일 평균'], ['sum', '월 합계']], mode) + '</div>';
    var caption = mode === 'sum'
      ? '달마다 영역별로 기록한 시간 합계와 기록일수예요.'
      : '기록한 날(기록일수) 기준으로 나눈 하루 평균 시간이에요. \'월 합계\'로 바꾸면 총합도 볼 수 있어요.';
    return pfYearNav() + modeSeg +
      '<p class="tiny muted" style="margin:6px 0 8px">' + caption + '</p>' +
      '<div class="table-scroll"><table class="matrix pa-table">' + head + '<tbody>' + recRow + catRows + enRow + totRow + '</tbody></table></div>';
  }

  function pfGraphSeries() {
    var items = R.planCatItems().filter(function (it) { return !it.legacy; });
    var en3 = items.filter(function (it) { return it.id === '흘듣' || it.id === '집듣' || it.id === '영어책'; });
    var others = items.filter(function (it) { return it.id !== '흘듣' && it.id !== '집듣' && it.id !== '영어책'; });
    return { en3: en3, others: others };
  }

  function pfStackChartHtml(months, series, hidden) {
    var shown = series.filter(function (s) { return !hidden[s.key]; });
    var rows = months.map(function (m) {
      var each = {}, total = 0;
      shown.forEach(function (s) {
        var v = s.sum ? sumKeys(m.values, s.keys) : (m.values[s.key] || 0);
        each[s.key] = v / 60;
        total += each[s.key];
      });
      return { m: m, each: each, total: total };
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.total; }).concat([0]));
    var top = max > 0 ? Math.ceil(max * 2) / 2 : 1;
    var cols = rows.map(function (r) {
      var segs = shown.map(function (s) {
        var v = r.each[s.key];
        return v > 0 ? '<i style="height:' + (v / top * 100) + '%;background:' + s.color + '"></i>' : '';
      }).join('');
      var tip = r.m.label + ' · ' + (r.total > 0 ? r.total.toFixed(1) + '시간' : '기록 없음');
      return '<div class="sc" title="' + R.esc(tip) + '">' +
        '<div class="sc-val">' + (r.total > 0 ? (r.total >= 10 ? Math.round(r.total) : r.total.toFixed(1)) : '') + '</div>' +
        '<div class="sc-bar">' + segs + '</div><div class="sc-k">' + r.m.label + '</div></div>';
    }).join('');
    return '<div class="pv-wrap"><div class="pv-axis sc-axis"><span>' + top + '</span><span>' + (top / 2) + '</span><span>0</span></div>' +
      '<div class="pv-scroll"><div class="sc-grid">' + cols + '</div></div></div>';
  }
  function sumKeys(values, keys) {
    var n = 0;
    (keys || []).forEach(function (k) { n += Number(values[k]) || 0; });
    return n;
  }

  function pfSeriesToggle(s, group, hidden) {
    return '<label class="srs"><input type="checkbox" data-act="pf-series" data-group="' + group + '" data-key="' + R.esc(s.key) + '"' +
      (hidden[s.key] ? '' : ' checked') + '><i style="background:' + s.color + '"></i>' + R.esc(s.label) + '</label>';
  }

  function pfGraphTab() {
    var data = R.pfMonthRows(ui.pfYear);
    var months = data.months.filter(function (m) { return m.elapsed; });
    if (!months.length) months = data.months;
    var ser = pfGraphSeries();
    var en3 = ser.en3.map(function (it) { return { key: it.id, label: it.label, color: it.color }; });
    var allSeries = [];
    if (ser.en3.length) allSeries.push({ key: 'en3', label: '영어3종', color: '#5B7DB1', sum: true, keys: ser.en3.map(function (it) { return it.id; }) });
    ser.others.forEach(function (it) {
      if (it.id === '리딩') allSeries.push({ key: it.id, label: it.label, color: it.color, sum: true, keys: it.keys || [it.id] });
      else allSeries.push({ key: it.id, label: it.label, color: it.color });
    });
    var hiddenAll = ui.pfGraphHiddenAll || {};
    // 기본으로 보고 싶은 것만 켜 둔다 (영어3종 · 한글책읽기 · 수학)
    var hiddenAllEff = {};
    allSeries.forEach(function (s) {
      var defOn = (s.key === 'en3' || s.key === '한글책읽기' || s.key === '수학');
      var h = hiddenAll[s.key];
      if (h == null) h = defOn ? 0 : 1;
      if (h) hiddenAllEff[s.key] = 1;
    });
    var hiddenEn = ui.pfGraphHiddenEn || {};
    return pfYearNav() +
      '<h4 class="sc-title"><span class="pf-pill small">영어3종</span></h4>' +
      '<div class="srs-wrap">' + en3.map(function (s) { return pfSeriesToggle(s, 'en3', hiddenEn); }).join('') + '</div>' +
      pfStackChartHtml(months, en3, hiddenEn) +
      '<h4 class="sc-title" style="margin-top:18px"><span class="pf-pill small green">전체</span></h4>' +
      '<div class="srs-wrap">' + allSeries.map(function (s) { return pfSeriesToggle(s, 'all', hiddenAllEff); }).join('') + '</div>' +
      pfStackChartHtml(months, allSeries, hiddenAllEff) +
      '<p class="tiny muted" style="margin-top:8px">가로는 학년도 달, 세로는 그 달 합계 시간(시간)이에요. 동그라미를 눌러 보고 싶은 영역만 켜 두세요.</p>';
  }

  function pfLevelsTab() {
    var y = ui.pfYear;
    var metric = ui.levelMetric === 'books' ? 'books' : 'pages';
    var isYear = ui.levelView === 'year';
    var ranges = [];
    if (isYear) {
      for (var i = y - 2; i <= y; i++) {
        var rg = R.academicYearRange(i);
        ranges.push({ key: 'y' + i, label: String(i), from: rg.from, to: rg.to });
      }
    } else {
      ranges = R.academicQuarters(y);
    }
    var ko = R.levelTable('ko', ranges);
    var en = R.levelTable('en', ranges);
    var empty = !ko.totals.books && !en.totals.books;
    return pfYearNav() +
      '<div class="seg-wrap" style="margin:8px 0 10px">' +
        '<div class="seg">' + [['quarter', '분기별'], ['year', '연도별']].map(function (o) {
          return '<label><input type="radio" name="levelView" value="' + o[0] + '" data-act="level-view"' + ((isYear ? 'year' : 'quarter') === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
        }).join('') + '</div>' +
        '<div class="seg">' + [['pages', '쪽수'], ['books', '권수']].map(function (o) {
          return '<label><input type="radio" name="levelMetric" value="' + o[0] + '" data-act="level-metric"' + (metric === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
        }).join('') + '</div>' +
      '</div>' +
      (empty ? emptyBox('📊', '이 학년도에는 완료한 책이 아직 없어요.') :
        '<div class="lv-caption"><span class="pill ko">한글책</span><span class="pill en">영어책</span>' +
          '<span class="tiny muted">' + (metric === 'books' ? '권수' : '쪽수') + ' · 비중은 그 기간 합계 대비</span></div>' +
        '<div class="lv-tables"><div>' + levelTableHtml(ko, metric) + '</div><div>' + levelTableHtml(en, metric) + '</div></div>' +
        ratioLineHtml(ko, en, metric));
  }

  /* ══ ⚙ 항목 관리 ══════════════════════ */

  function viewCatManager() {
    var cats = R.studyCats();
    var rows = cats.map(function (c) {
      var used = R.studyCatUsage(c.id);
      return '<div class="cat-row' + (c.on ? '' : ' off') + '">' +
        '<span class="cat-dot" style="background:' + c.color + '"></span>' +
        '<input type="text" class="cat-label" data-id="' + R.esc(c.id) + '" value="' + R.esc(c.label) + '" maxlength="20" aria-label="항목 이름">' +
        '<input type="color" class="cat-color" data-id="' + R.esc(c.id) + '" value="' + c.color + '" aria-label="항목 색">' +
        '<button type="button" class="btn small' + (c.on ? ' primary' : '') + '" data-act="cat-toggle" data-id="' + R.esc(c.id) + '" aria-pressed="' + c.on + '">' + (c.on ? '켜짐' : '꺼짐') + '</button>' +
        '<button type="button" class="btn small danger" data-act="cat-del" data-id="' + R.esc(c.id) + '" aria-label="' + (c.builtin ? '숨김' : '삭제') + '">' + (c.builtin ? '숨김' : '삭제') + '</button>' +
        '<span class="cat-meta">' + (c.builtin ? '기본' : '내 항목') + (c.group === 'en' ? ' · 영어' : (c.noTime ? ' · 메모' : ' · 영어 외')) + (used ? ' · 기록 ' + used + '건' : '') + '</span>' +
      '</div>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-title"><h3>⚙ 항목 관리</h3><span class="hint">학습노트 · 학습계획 · 분석에 쓰는 항목</span></div>' +
      '<p class="tiny muted" style="margin-bottom:10px">이름을 바꾸면 앞으로 보이는 이름만 바뀌고 예전 기록은 그대로 남아요. 끄면 쓰기 화면과 계획에서 숨겨지고 기록은 지워지지 않아요.</p>' +
      '<div class="cat-list">' + rows + '</div>' +
      '<div class="cat-add">' +
        '<label class="tiny muted" for="newCatLabel">새 항목 추가</label>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">' +
          '<input type="text" id="newCatLabel" placeholder="예: 코딩, 논술" maxlength="20" autocomplete="off">' +
          '<select id="newCatGroup"><option value="other">영어 외</option><option value="en">영어</option></select>' +
          '<input type="color" id="newCatColor" value="#5E8C74" aria-label="새 항목 색">' +
          '<button type="button" class="btn small primary" data-act="cat-add">＋ 추가</button>' +
        '</div>' +
      '</div>' +
      '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' +
        '<button type="button" class="btn small" data-act="cat-reset">기본 항목으로 되돌리기</button>' +
        '<button type="button" class="btn small" data-act="note-pane" data-val="plan">📅 학습계획 세우기</button>' +
      '</div>' +
    '</div>';
  }

  /* ══ 📝 학습노트 쓰기 ═══════════════════
     달력에서 날짜를 고르고 → 책벌레(읽은 책·듣기)를 불러오고 →
     영역별 카드에 사진·글자 모양·시간을 적어 그날의 학습노트를 만든다.
     적는 중인 내용은 이 기기 메모리(noteCache)에 날짜별로 두고,
     임시저장을 누르면 이 기기 저장소에 따로 남긴다(기록·통계에는 안 들어감). */

  var NOTE_CATS = [
    { cat: '흘듣', label: '영어 &gt; 흘려듣기', ph: '오늘 흘려들은 것' },
    { cat: '집듣', label: '영어 &gt; 집중듣기', ph: '오늘 집중들은 것' },
    { cat: '영어책', label: '영어책', ph: '오늘 읽은 영어책' },
    { cat: '한글책읽기', label: '한글책', ph: '오늘 읽은 한글책' },
    { cat: '연산', label: '연산', ph: '오늘 푼 연산' },
    { cat: '음미체', label: '음미체', ph: '음악·미술·체육' },
    { cat: '엄마공부', label: '엄마공부', ph: '엄마가 공부한 것' },
    { cat: '메모', label: 'MEMO', ph: 'MEMO 내용을 입력해 주세요', noTime: true }
  ];

  var NOTE_EXTRA_CATS = [
    { cat: '리딩', label: '영어 &gt; 리딩' },
    { cat: '보카', label: '영어 &gt; 보카' },
    { cat: '교과', label: '교과' },
    { cat: '코딩·AI', label: '코딩·AI' },
    { cat: '수학', label: '수학' },
    { cat: '한자', label: '한자' },
    { cat: R.LEGACY_ENGLISH, label: '영어 (예전 기록)' }
  ];

  // 항목 관리에서 끈 항목은 쓰기 화면에서 숨기고, 내가 추가한 항목은 카드로 보여 준다
  function noteCatOn(cat) {
    var it = R.catById(cat);
    return !it || it.on;
  }
  function customNoteDefs() {
    return R.studyCats().filter(function (it) { return it.custom && it.on && !it.noTime; }).map(function (it) {
      return { cat: it.id, label: R.esc(it.label), ph: R.esc(it.label) + ' 내용을 입력해 주세요' };
    });
  }
  function noteMainDefs() {
    var main = NOTE_CATS.filter(function (def) { return def.noTime || noteCatOn(def.cat); });
    return main.concat(customNoteDefs());
  }
  function noteExtraDefs() {
    return NOTE_EXTRA_CATS.filter(function (def) { return noteCatOn(def.cat); });
  }

  var NOTE_COLORS = [
    ['#38302A', '기본'], ['#C0392B', '빨강'], ['#D9704F', '주황'], ['#D9A441', '노랑'],
    ['#3F6B53', '초록'], ['#2F5A74', '파랑'], ['#6E4E8E', '보라'], ['#8E837A', '회색']
  ];
  var NOTE_SIZES = [13, 16, 20, 26, 34];
  var NOTE_PHOTO_LIMIT = 8;

  var noteCache = {};             // 날짜별 작성 중 내용 (이 기기 메모리에만)
  var noteSkipCapture = false;    // 화면을 새로 그릴 때 방금 담은 내용을 지키기
  var noteSel = { range: null };  // 마지막으로 고른 글자 범위 (툴바 버튼을 눌러도 살아 있게)

  function noteDraftKey(iso) {
    var prof = R.activeProfile() || {};
    return 'readingPortfolio.studyDraft.v1:' + (prof.id || 'p_default') + ':' + iso;
  }

  function loadNoteDraft(iso) {
    try {
      var raw = localStorage.getItem(noteDraftKey(iso));
      if (!raw) return null;
      var d = JSON.parse(raw);
      return (d && d.cats) ? { cats: d.cats, at: d.at || '' } : null;
    } catch (e) { return null; }
  }

  function saveNoteDraftStore(iso, cats) {
    try {
      localStorage.setItem(noteDraftKey(iso), JSON.stringify({ at: new Date().toISOString(), cats: cats }));
      return true;
    } catch (e) { return false; }
  }

  function clearNoteDraft(iso) {
    try { localStorage.removeItem(noteDraftKey(iso)); } catch (e) {}
  }

  function noteEmptyCat() { return { html: '', minutes: 0, photos: [], savedMin: 0 }; }

  // 그날의 학습노트 한 판 — 저장된 기록 + 임시저장본을 합쳐 이 기기 메모리에 둔다
  function noteFor(iso) {
    var d = R.isValidIso(iso) ? iso : R.todayStr();
    if (noteCache[d]) return noteCache[d];
    var cats = {};
    R.studyOn(d).forEach(function (s) {
      var c = cats[s.category] || (cats[s.category] = noteEmptyCat());
      if (s.html) c.html += s.html;
      else if (s.memo) c.html += '<div>' + R.esc(s.memo).replace(/\n/g, '</div><div>') + '</div>';
      (s.photos || []).forEach(function (p) { c.photos.push(p); });
      c.minutes += s.minutes;
      c.savedMin += s.minutes;
    });
    var draftAt = '';
    var draft = loadNoteDraft(d);
    if (draft) {
      Object.keys(draft.cats).forEach(function (cat) {
        var x = draft.cats[cat] || {};
        var cur = cats[cat] || noteEmptyCat();
        cats[cat] = {
          html: String(x.html || ''),
          minutes: Math.max(0, Math.round(Number(x.minutes) || 0)),
          photos: R.normPhotoList(x.photos),
          savedMin: cur.savedMin || 0
        };
      });
      draftAt = draft.at || '';
    }
    noteCache[d] = { cats: cats, dirty: !!draft, draftAt: draftAt };
    return noteCache[d];
  }

  function noteCardOf(iso, cat) {
    var box = noteFor(iso);
    return box.cats[cat] || (box.cats[cat] = noteEmptyCat());
  }

  // 책벌레에 그날 담긴 흘듣·집듣·영어책·한글책
  function bugStatusOf(iso) {
    var ls = R.listeningOn(iso);
    var bk = R.booksOn(iso);
    function lsRow(type) {
      var rows = ls.filter(function (l) { return l.type === type; });
      return { n: rows.length, min: R.sum(rows, function (l) { return l.minutes; }) };
    }
    function bkRow(lang) {
      var rows = bk.filter(function (b) { return b.lang === lang; });
      return { n: rows.length, pages: R.sum(rows, function (b) { return b.pages; }) };
    }
    return { passive: lsRow('passive'), focus: lsRow('focus'), en: bkRow('en'), ko: bkRow('ko') };
  }

  function fmtDraftAt(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
      (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' +
      (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }

  function noteTimeBarHtml(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    var h = Math.floor(m / 60), mm = m % 60;
    return '<div class="note-time" data-saved-min="' + m + '">' +
      '<span class="nt-in"><input type="number" class="nh" inputmode="numeric" min="0" max="24" value="' + (h || '') + '" aria-label="시간"><span class="u">h</span></span>' +
      '<span class="nt-in"><input type="number" class="nm" inputmode="numeric" min="0" max="59" value="' + (mm || '') + '" aria-label="분"><span class="u">m</span></span>' +
      '<span class="nt-q">' +
        [['5', '5m'], ['15', '15m'], ['30', '30m'], ['60', '1h']].map(function (q) {
          return '<button type="button" data-act="note-time" data-n="' + q[0] + '">' + q[1] + '</button>';
        }).join('') +
        '<button type="button" data-act="note-time-none">안함</button>' +
        '<button type="button" data-act="note-time-reset">정정</button>' +
      '</span>' +
    '</div>';
  }

  function notePhotosHtml(photos) {
    return (photos || []).map(function (src) {
      return '<span class="np-photo" data-src="' + R.esc(src) + '"><img src="' + R.esc(src) + '" alt="">' +
        '<button type="button" data-act="note-photo-del" aria-label="사진 빼기">✕</button></span>';
    }).join('');
  }

  function noteCardHtml(iso, def) {
    var c = noteCardOf(iso, def.cat);
    var color = R.STUDY_COLORS[def.cat] || '#A79B8F';
    return '<section class="note-card" data-cat="' + R.esc(def.cat) + '">' +
      '<div class="note-head">' +
        '<span class="note-name"><i style="background:' + color + '"></i>' + def.label + '</span>' +
        '<div class="note-tools">' +
          '<button type="button" class="nbtn" data-act="note-photo" title="사진 첨부" aria-label="사진 첨부">📷</button>' +
          '<button type="button" class="nbtn" data-act="note-find" title="책 검색" aria-label="책 검색">🔍</button>' +
          '<button type="button" class="nbtn fw" data-act="note-bold" title="굵게" aria-label="굵게"><b>B</b></button>' +
          '<button type="button" class="nbtn" data-act="note-size-open" title="글자 크기" aria-label="글자 크기">T</button>' +
          '<button type="button" class="nbtn" data-act="note-color-open" title="글자 색" aria-label="글자 색"><i class="sw" style="background:' + color + '"></i></button>' +
          '<input type="file" class="note-file" accept="image/*" multiple hidden>' +
        '</div>' +
      '</div>' +
      '<div class="note-palette" hidden>' +
        NOTE_SIZES.map(function (px) { return '<button type="button" data-act="note-size" data-px="' + px + '">' + px + '</button>'; }).join('') +
      '</div>' +
      '<div class="note-colors" hidden>' +
        NOTE_COLORS.map(function (cc) {
          return '<button type="button" class="cc" data-act="note-color" data-color="' + cc[0] + '" aria-label="' + cc[1] + '" title="' + cc[1] + '"><i style="background:' + cc[0] + '"></i></button>';
        }).join('') +
      '</div>' +
      (def.noTime ? '' : noteTimeBarHtml(c.minutes)) +
      '<div class="note-editor" contenteditable="true" role="textbox" aria-multiline="true" data-ph="' + R.esc(def.ph || '내용을 입력해 주세요') + '">' + (c.html || '') + '</div>' +
      '<div class="note-photos">' + notePhotosHtml(c.photos) + '</div>' +
      '<div class="note-findbox" hidden>' +
        '<div class="note-find-row">' +
          '<input type="text" class="note-find-in" placeholder="책 제목·지은이·ISBN (또는 📷)" aria-label="책 검색어" autocomplete="off" enterkeyhint="search">' +
          '<button type="button" class="nf-go" data-act="note-find-go">🔎 검색</button>' +
        '</div>' +
        '<div class="note-find-acts">' +
          '<button type="button" class="nf-scan" data-act="note-find-scan">📷 바코드로 찾기</button>' +
          '<span class="nf-hint">책을 누르면 바로 위 칸에 들어가요</span>' +
        '</div>' +
        '<div class="note-find-list"></div>' +
      '</div>' +
    '</section>';
  }

  function bugPanelHtml(iso) {
    var st = bugStatusOf(iso);
    var rows = [
      ['흘려듣기', st.passive.n ? st.passive.n + '건 · ' + R.fmtMinShort(st.passive.min) : '미입력', !!st.passive.n],
      ['집중듣기', st.focus.n ? st.focus.n + '건 · ' + R.fmtMinShort(st.focus.min) : '미입력', !!st.focus.n],
      ['영어책', st.en.n ? st.en.n + '권 · ' + st.en.pages + '쪽' : '미입력', !!st.en.n],
      ['한글책', st.ko.n ? st.ko.n + '권 · ' + st.ko.pages + '쪽' : '미입력', !!st.ko.n]
    ];
    return '<div class="bug-panel">' + rows.map(function (r) {
      return '<div class="bug-row' + (r[2] ? ' on' : '') + '">' +
        '<span class="bk">' + (r[2] ? '✓' : '○') + '</span>' +
        '<span class="bn">' + r[0] + '</span>' +
        '<span class="bv">' + r[1] + '</span>' +
      '</div>';
    }).join('') + '</div>';
  }

  function studyWriteView() {
    noteCapture();  // 화면에 있던 내용을 먼저 담아 둔다 (화면에 없으면 지나감)
    var iso = R.isValidIso(ui.studyDate) ? ui.studyDate : R.todayStr();
    var ym = R.monthKey(ui.studyMonth || iso);
    var box = noteFor(iso);
    var stored = R.studyOn(iso);
    var hasStored = stored.length > 0;
    var extraHas = stored.some(function (s) {
      return NOTE_EXTRA_CATS.some(function (def) { return def.cat === s.category; });
    });

    var nav = '<div class="note-cal-nav">' +
      '<button type="button" class="icon-btn" data-act="note-year-prev" aria-label="이전 해">«</button>' +
      '<button type="button" class="icon-btn" data-act="note-month-prev" aria-label="이전 달">‹</button>' +
      '<div class="label">' + R.monthLabel(ym) + '</div>' +
      '<button type="button" class="icon-btn" data-act="note-month-next" aria-label="다음 달">›</button>' +
      '<button type="button" class="icon-btn" data-act="note-year-next" aria-label="다음 해">»</button>' +
    '</div>';

    /* 달력은 기본 접힘 — 날짜 한 줄(이전 날 · 12/27(일) · 다음 날)과 '📅 달력 열기' 로 필요할 때만 펼친다.
       접혀 있을 때는 바로 아래 '영어 > 흘려듣기' 등 오늘 기록 카드가 첫 화면에 보인다. */
    var calOpen = !ui.noteCollapsed;
    var isToday = iso === R.todayStr();
    /* 접혀 있어도 달력은 hidden 으로 품고 있다(화면에만 안 보이고 높이 0) — 펼치면 그대로 보인다 */
    var calPanel = '<div class="note-cal-panel" id="noteCal"' + (calOpen ? '' : ' hidden') + '>' +
      nav + calendarHtml(ym, iso) + bugPanelHtml(iso) +
    '</div>';

    return '<div class="card note-top' + (calOpen ? ' is-open' : ' is-collapsed') + '" id="noteTop">' +
        '<div class="note-daybar" role="group" aria-label="날짜 고르기">' +
          '<button type="button" class="note-daynav" data-act="note-prev-day" aria-label="이전 날">‹ 이전 날</button>' +
          '<div class="note-daycur">' +
            '<b class="note-daytxt">' + R.fmtDateShort(iso) + '(' + R.weekdayName(iso) + ')</b>' +
            (isToday ? '<span class="note-today-tag">오늘</span>' : '<button type="button" class="note-today-btn" data-act="note-today">오늘로</button>') +
          '</div>' +
          '<button type="button" class="note-daynav" data-act="note-next-day" aria-label="다음 날">다음 날 ›</button>' +
        '</div>' +
        '<div class="note-top-acts">' +
          '<button type="button" class="btn import-btn" data-act="note-import">📚 ' + R.fmtDateShort(iso) + ' 책벌레 불러오기</button>' +
          '<button type="button" class="note-cal-toggle" data-act="note-fold" aria-expanded="' + (calOpen ? 'true' : 'false') + '" aria-controls="noteCal" aria-label="' + (calOpen ? '달력 접기' : '달력 열기') + '">' + (calOpen ? '📅 달력 접기' : '📅 달력 열기') + '</button>' +
        '</div>' +
        calPanel +
      '</div>' +

      '<div class="card note-form" id="noteForm" data-note-date="' + iso + '">' +
        '<div class="note-bar">' +
          '<button type="button" class="nb-cancel" data-act="note-cancel">취소</button>' +
          '<span class="nb-date">' + R.fmtDateShort(iso) + '(' + R.weekdayName(iso) + ')</span>' +
          (hasStored
            ? '<button type="button" class="nb-draft" data-act="note-delete">삭제</button>' +
              '<button type="button" class="nb-save" data-act="note-save">수정</button>'
            : '<button type="button" class="nb-draft" data-act="note-draft">임시저장</button>' +
              '<button type="button" class="nb-save" data-act="note-save">입력</button>') +
        '</div>' +
        (box.draftAt && box.dirty
          ? '<p class="note-tip warn">임시저장해 둔 내용을 불러왔어요 (' + fmtDraftAt(box.draftAt) + '). <b>입력</b>을 누르면 기록으로 저장돼요.</p>'
          : '') +
        noteMainDefs().map(function (def) { return noteCardHtml(iso, def); }).join('') +
        '<details class="note-extra"' + (ui.noteExtraOpen || extraHas ? ' open' : '') + '>' +
          '<summary>그 밖의 영역 (' + noteExtraDefs().map(function (def) { return def.label.replace(/^영어 &gt; /, ''); }).join(' · ') + ')</summary>' +
          noteExtraDefs().map(function (def) { return noteCardHtml(iso, def); }).join('') +
        '</details>' +
        '<p class="note-tip">사진과 글자 모양은 이 기기에 저장돼요. 구글 시트에는 글자만 들어가요.</p>' +
        '<div class="note-actions">' +
          '<button type="button" class="btn" data-act="note-draft">임시저장</button>' +
          '<button type="button" class="btn primary" data-act="note-save">' + (hasStored ? '수정' : '입력') + '</button>' +
        '</div>' +
      '</div>';
  }

  // 화면의 카드 내용을 메모리(noteCache)로 담는다
  function noteCapture() {
    var form = $('#noteForm');
    if (!form) { noteSkipCapture = false; return; }
    if (noteSkipCapture) { noteSkipCapture = false; return; }
    var iso = form.getAttribute('data-note-date');
    if (!R.isValidIso(iso)) return;
    var box = noteFor(iso);
    var cats = {};
    $$('.note-card', form).forEach(function (card) {
      var cat = card.getAttribute('data-cat');
      if (!cat) return;
      var ed = $('.note-editor', card);
      var bar = $('.note-time', card);
      var min = 0;
      if (bar) {
        var hv = Number(($('.nh', bar) || {}).value) || 0;
        var mv = Number(($('.nm', bar) || {}).value) || 0;
        min = R.clamp(Math.round(hv), 0, 24) * 60 + R.clamp(Math.round(mv), 0, 59);
      }
      cats[cat] = {
        html: ed ? ed.innerHTML : '',
        minutes: min,
        photos: $$('.np-photo', card).map(function (el) { return el.getAttribute('data-src'); }).filter(Boolean)
      };
    });
    if (noteSig(cats) !== noteSig(box.cats)) box.dirty = true;
    box.cats = cats;
  }

  // 사진 dataURL 을 통째로 비교하지 않도록 길이·개수로 가볍게 견준다
  function noteSig(cats) {
    return Object.keys(cats || {}).sort().map(function (k) {
      var c = cats[k] || {};
      var ph = c.photos || [];
      return k + '|' + (c.minutes || 0) + '|' + (c.html || '').length + '|' + (c.html || '').slice(0, 80) + '|' +
        ph.length + '|' + ph.reduce(function (a, p) { return a + String(p).length; }, 0);
    }).join('~');
  }

  function noteMarkDirty() {
    var form = $('#noteForm');
    if (!form) return;
    var iso = form.getAttribute('data-note-date');
    if (R.isValidIso(iso)) noteFor(iso).dirty = true;
  }

  // 책벌레(읽은 책·듣기)를 그날 학습노트 카드로 불러온다
  function noteImport() {
    noteCapture();
    var iso = R.isValidIso(ui.studyDate) ? ui.studyDate : R.todayStr();
    var box = noteFor(iso);
    function card(cat) { return box.cats[cat] || (box.cats[cat] = noteEmptyCat()); }

    function addLines(c, lines) {
      var html = c.html || '';
      var added = 0;
      lines.forEach(function (line) {
        if (line.key && html.indexOf(line.key) >= 0) return;
        html += '<div class="nrow">' + line.html + '</div>';
        added += 1;
      });
      if (added) c.html = html;
      return added;
    }
    function listenLines(rows, icon) {
      return rows.map(function (l) {
        var t = R.esc(l.title || '제목 없음');
        return {
          key: t,
          html: '<span class="ntag">' + icon + '</span> <span>' + t + '</span>' +
            (l.minutes ? ' <span class="nl">' + R.fmtMinShort(l.minutes) + '</span>' : '')
        };
      });
    }
    function bookLines(rows) {
      return rows.map(function (b) {
        var cover = b.isbn
          ? '<img class="ncover" src="https://covers.openlibrary.org/b/isbn/' + encodeURIComponent(b.isbn) + '-M.jpg" alt="" loading="lazy">'
          : '';
        var tag = '[' + (b.level || R.LANGS[b.lang]) + ']';
        return {
          key: R.esc(b.title),
          html: cover + '<span class="ntag">' + R.esc(tag) + '</span> <span>' + R.esc(b.title) + '</span>' +
            (b.pages ? ' <span class="nl">' + b.pages + '쪽</span>' : '')
        };
      });
    }

    var ls = R.listeningOn(iso);
    var bk = R.booksOn(iso);
    var got = { listen: 0, books: 0 };
    var passive = ls.filter(function (l) { return l.type === 'passive'; });
    var focus = ls.filter(function (l) { return l.type === 'focus'; });
    if (passive.length) {
      var pc = card('흘듣');
      got.listen += addLines(pc, listenLines(passive, '🎵'));
      pc.minutes = R.sum(passive, function (l) { return l.minutes; });
    }
    if (focus.length) {
      var fc = card('집듣');
      got.listen += addLines(fc, listenLines(focus, '🎧'));
      fc.minutes = R.sum(focus, function (l) { return l.minutes; });
    }
    var en = bk.filter(function (b) { return b.lang === 'en'; });
    var ko = bk.filter(function (b) { return b.lang === 'ko'; });
    if (en.length) got.books += addLines(card('영어책'), bookLines(en));
    if (ko.length) got.books += addLines(card('한글책읽기'), bookLines(ko));

    if (!got.listen && !got.books) {
      toast(R.fmtDateShort(iso) + '에 불러올 책벌레 기록이 없어요. 먼저 책벌레에 담아 주세요');
      return;
    }
    box.dirty = true;
    noteSkipCapture = true;
    render();
    var bits = [];
    if (got.books) bits.push('책 ' + got.books + '권');
    if (got.listen) bits.push('듣기 ' + got.listen + '건');
    toast('책벌레에서 ' + bits.join(' · ') + '을 불러왔어요' + (got.listen ? ' · 시간도 채웠어요' : ''));
  }

  function noteSave() {
    var form = $('#noteForm');
    if (!form) return;
    var iso = form.getAttribute('data-note-date') || ui.studyDate;
    noteCapture();
    var box = noteFor(iso);
    var items = [];
    var photoCount = 0;
    Object.keys(box.cats).forEach(function (cat) {
      var c = box.cats[cat] || {};
      var html = R.cleanStudyHtml(c.html);
      var memo = R.htmlToText(html);
      var minutes = R.isNoTimeCat(cat) ? 0 : R.clamp(Math.round(Number(c.minutes) || 0), 0, 1440);
      var photos = R.normPhotoList(c.photos);
      if (!minutes && !memo && !photos.length) return;
      items.push({ category: cat, minutes: minutes, memo: memo, html: html, photos: photos });
      photoCount += photos.length;
    });
    var had = R.studyOn(iso).length > 0;
    if (!items.length) {
      if (!had) { toast('시간이나 내용을 적어 주세요'); return; }
      if (!confirm('이 날 학습노트를 비울까요? 저장돼 있던 기록이 지워져요.')) return;
    }
    var n = R.applyStudyNote(iso, items);
    // v71: 학습노트 ‘흘듣’ 시간을 들은목록의 0분 기록에도 채운다
    try { if (R.fillListeningMinutesFromStudy) R.fillListeningMinutesFromStudy(R.state, iso); } catch (e) { /* 한 카드가 잘못돼도 저장은 그대로 */ }
    clearNoteDraft(iso);
    delete noteCache[iso];
    noteSkipCapture = true;
    saveOrWarn();
    render();
    toast(had ? '학습노트를 고쳤어요' : '학습노트 ' + n + '개 영역을 저장했어요' +
      (photoCount ? ' · 사진 ' + photoCount + '장' : ''));
  }

  function noteDraft() {
    var form = $('#noteForm');
    if (!form) return;
    var iso = form.getAttribute('data-note-date') || ui.studyDate;
    noteCapture();
    var box = noteFor(iso);
    var cats = {};
    Object.keys(box.cats).forEach(function (cat) {
      var c = box.cats[cat] || {};
      var html = R.cleanStudyHtml(c.html);
      var photos = R.normPhotoList(c.photos);
      var minutes = R.clamp(Math.round(Number(c.minutes) || 0), 0, 1440);
      if (!html && !minutes && !photos.length) return;
      cats[cat] = { html: html, minutes: minutes, photos: photos };
    });
    if (!Object.keys(cats).length) { toast('먼저 내용을 적어 주세요'); return; }
    if (!saveNoteDraftStore(iso, cats)) {
      toast('임시저장 공간이 부족해요. 사진을 줄이거나 지난 임시저장을 지워 주세요');
      return;
    }
    box.draftAt = new Date().toISOString();
    box.dirty = false;
    toast('임시저장했어요 · 입력을 누르면 기록으로 저장돼요');
  }

  function noteDelete() {
    var form = $('#noteForm');
    var iso = form ? form.getAttribute('data-note-date') : ui.studyDate;
    if (!confirm(R.fmtDate(iso) + ' 학습노트를 지울까요? 되돌릴 수 없어요.')) return;
    R.state.study = R.state.study.filter(function (s) { return s.date !== iso; });
    clearNoteDraft(iso);
    delete noteCache[iso];
    noteSkipCapture = true;
    saveOrWarn();
    render();
    toast('학습노트를 지웠어요');
  }

  function noteCancel() {
    noteCapture();
    var form = $('#noteForm');
    var iso = form ? form.getAttribute('data-note-date') : ui.studyDate;
    var box = noteFor(iso);
    if (box.dirty && !confirm('저장하지 않은 내용을 버릴까요? 임시저장한 내용은 남아 있어요.')) return;
    delete noteCache[iso];
    noteSkipCapture = true;
    render();
    toast('작성하던 내용을 되돌렸어요');
  }

  /* ── 사진 첨부 (Canvas 로 줄여 저장) ── */
  function noteShrink(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var scale = Math.min(1, 720 / w, 1200 / h);
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          var out = cv.toDataURL('image/jpeg', 0.72);
          if (out.length > 480000) out = cv.toDataURL('image/jpeg', 0.55);
          URL.revokeObjectURL(url);
          resolve(out.length < 500000 ? out : '');
        } catch (e) { URL.revokeObjectURL(url); resolve(''); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    });
  }

  function noteAddPhotos(input) {
    var card = input.closest ? input.closest('.note-card') : null;
    if (!card) return;
    var strip = $('.note-photos', card);
    if (!strip) return;
    var files = Array.prototype.slice.call(input.files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) { toast('사진 파일을 골라 주세요'); input.value = ''; return; }
    var room = Math.max(0, NOTE_PHOTO_LIMIT - $$('.np-photo', card).length);
    if (!room) { toast('사진은 한 영역에 ' + NOTE_PHOTO_LIMIT + '장까지 넣을 수 있어요'); input.value = ''; return; }
    files = files.slice(0, room);
    var done = 0, failed = 0;
    function finish() {
      input.value = '';
      noteMarkDirty();
      toast(done ? '사진 ' + done + '장을 넣었어요' : '사진을 넣지 못했어요');
    }
    files.forEach(function (file) {
      noteShrink(file).then(function (src) {
        if (!src) failed += 1;
        else { strip.insertAdjacentHTML('beforeend', notePhotosHtml([src])); done += 1; }
        if (done + failed === files.length) finish();
      }).catch(function () {
        failed += 1;
        if (done + failed === files.length) finish();
      });
    });
  }

  /* ── 글자 모양 (굵게 · 크기 · 색) ── */
  function noteRange() {
    var sel = window.getSelection ? window.getSelection() : null;
    if (sel && sel.rangeCount) {
      var r = sel.getRangeAt(0);
      var node = r.commonAncestorContainer;
      var el = node && node.nodeType === 1 ? node : (node ? node.parentNode : null);
      if (el && el.closest && el.closest('.note-editor')) return r;
    }
    if (noteSel.range) {
      var a = noteSel.range.commonAncestorContainer;
      var ae = a && a.nodeType === 1 ? a : (a ? a.parentNode : null);
      if (ae && ae.closest && ae.closest('.note-editor')) return noteSel.range;
    }
    return null;
  }

  function noteWrap(styles) {
    var r = noteRange();
    if (!r || r.collapsed) { toast('글자를 먼저 골라 주세요'); return; }
    var span = document.createElement('span');
    Object.keys(styles).forEach(function (k) { span.style[k] = styles[k]; });
    try {
      span.appendChild(r.extractContents());
      r.insertNode(span);
    } catch (e) { return; }
    var sel = window.getSelection();
    var r2 = document.createRange();
    r2.selectNodeContents(span);
    sel.removeAllRanges();
    sel.addRange(r2);
    noteSel.range = r2.cloneRange();
    noteMarkDirty();
  }

  function noteBold() {
    var r = noteRange();
    if (!r || r.collapsed) { toast('글자를 먼저 골라 주세요'); return; }
    var ok = false;
    try {
      document.execCommand('styleWithCSS', false, true);
      ok = document.execCommand('bold', false, null);
    } catch (e) { ok = false; }
    if (!ok) noteWrap({ fontWeight: '700' });
    noteMarkDirty();
  }

  /* 검색창(🔍)에서 쓰는 도우미 — 카드의 과목에 맞는 언어·듣기 종류를 고른다 */
  function noteFindCardLang(card) {
    var cat = card ? card.getAttribute('data-cat') : '';
    if (cat === '한글책읽기') return 'ko';
    if (cat === '영어책' || cat === '리딩' || cat === '보카' || cat === '흘듣' || cat === '집듣' || cat === R.LEGACY_ENGLISH) return 'en';
    return '';
  }
  function noteFindListenType(card) {
    var cat = card ? card.getAttribute('data-cat') : '';
    if (cat === '흘듣') return 'passive';
    if (cat === '집듣') return 'focus';
    return '';
  }
  // 그 영역에서 전에 들은 제목 (책벌레 들은목록·학습노트에 담긴 listening 기록에서)
  function noteListenCandidates(q, type, limit) {
    var key = R.titleKey(q || '');
    var ql = String(q || '').toLowerCase().replace(/\s+/g, '');
    var seen = {}, out = [];
    R.state.listening.filter(function (l) { return l.type === type; })
      .slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || (b.minutes || 0) - (a.minutes || 0); })
      .forEach(function (l) {
        var t = String(l.title || '').trim();
        if (!t) return;
        var k = R.titleKey(t);
        if (!k || seen[k]) return;
        if (key || ql) {
          var hit = k.indexOf(key) >= 0 || (ql && t.toLowerCase().replace(/\s+/g, '').indexOf(ql) >= 0);
          if (!hit) return;
        }
        seen[k] = 1;
        var rows = R.state.listening.filter(function (x) { return x.type === type && R.titleKey(x.title) === k; });
        out.push({ title: t, listen: true, level: l.level || '', minutes: R.sum(rows, function (x) { return x.minutes; }), n: rows.length });
      });
    return out.slice(0, limit || 6);
  }
  // 후보 한 줄 — 탭하면 data-* 값을 그대로 메모 칸에 넣는다
  function noteFindItemHtml(it) {
    var tag = it.tag || '';
    var meta = [it.level, it.pages ? it.pages + '쪽' : '', it.author || '', it.minutes ? R.fmtMinShort(it.minutes) : '', it.reading ? '읽는 중' : ''].filter(Boolean).join(' · ');
    return '<button type="button" class="nf-item" data-act="note-find-pick" data-title="' + R.esc(it.title) + '"' +
      ' data-level="' + R.esc(it.level || '') + '" data-pages="' + (it.pages || '') + '"' +
      (tag ? ' data-tag="' + R.esc(tag) + '"' : '') + '>' +
      '<span class="t">' + (it.listen ? '🎧 ' : '') + R.esc(it.title) + '</span>' +
      (meta ? '<span class="m">' + R.esc(meta) + '</span>' : '') +
    '</button>';
  }
  function noteFindCatalogHtml(entries) {
    return (entries || []).map(function (e) {
      return noteFindItemHtml({ title: e.title, level: e.level || '', pages: e.pages || 0, author: e.author || '', reading: !!e.reading });
    }).join('');
  }

  // 흘려듣기 영상 카탈로그 후보 — 단계 칩 + 제목 + 평점 선택(1~5점) 형태
  function noteVideoCandidates(q, limit) {
    if (!R.videoSearch) return [];
    var mine = R.state.listening.filter(function (l) { return l.type === 'passive'; });
    return R.videoSearch(q, limit || 5).map(function (v) {
      var k = R.titleKey(v.title);
      var rec = mine.filter(function (l) { return R.titleKey(l.title) === k; })
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0];
      return { title: v.title, level: v.level || '', area: v.area || '', video: true, minutes: rec ? (rec.minutes || 0) : 0 };
    });
  }
  function noteFindVideoHtml(it) {
    var lv = it.level ? '[' + it.level + ']' : '';
    var attr = ' data-video="1" data-title="' + R.esc(it.title) + '" data-level="' + R.esc(it.level || '') + '" data-area="' + R.esc(it.area || '') + '"';
    return '<div class="nf-item nf-video" data-title="' + R.esc(it.title) + '" data-level="' + R.esc(it.level || '') + '">' +
      '<button type="button" class="nf-vmain" data-act="note-find-pick"' + attr + '>' +
        '<span class="t">' + (lv ? '<span class="ntag">' + R.esc(lv) + '</span> ' : '') + R.esc(it.title) + '</span>' +
        '<span class="m">흘려듣기 영상' + (it.area ? ' · ' + R.esc(it.area) : '') + (it.minutes ? ' · ' + R.fmtMinShort(it.minutes) : '') + ' · 평점을 누르면 바로 들어가요</span>' +
      '</button>' +
      '<span class="nf-rates" role="group" aria-label="평점 선택">' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<button type="button" class="nf-rate" data-act="note-find-pick"' + attr + ' data-rate="' + n + '" aria-label="' + n + '점">' + n + '</button>';
        }).join('') +
      '</span>' +
    '</div>';
  }

  /* 검색 결과·안내를 그린다. 빈 검색어일 때도 최근 책/들은 제목 후보와 안내를 바로 보여 준다. */
  function noteFindRender(input) {
    var card = input.closest ? input.closest('.note-card') : null;
    var list = card ? $('.note-find-list', card) : null;
    if (!list) return;
    var q = String(input.value || '').trim();
    var lang = noteFindCardLang(card);
    var ltype = noteFindListenType(card);
    if (!q) {
      var recent = R.searchCatalogSmart('', 4, lang);
      var lis = ltype ? noteListenCandidates('', ltype, 4) : [];
      var out = '<p class="nf-guide">책 제목·지은이·ISBN을 입력하거나 <b>📷 바코드로 찾기</b>를 눌러 보세요.</p>';
      if (lis.length) {
        out += '<div class="nf-sec">최근 ' + (ltype === 'passive' ? '흘려들었던' : '집중들었던') + ' 제목</div>' +
          lis.map(noteFindItemHtml).join('');
      }
      if (recent.length) {
        out += '<div class="nf-sec">' + (lang === 'en' ? '최근 읽은 영어책' : lang === 'ko' ? '최근 읽은 한글책' : '최근 읽은 책') + '</div>' +
          noteFindCatalogHtml(recent);
      }
      list.innerHTML = out;
      return;
    }
    var entries = R.searchCatalogSmart(q, ltype ? 4 : 8, lang);
    var hits = [];
    if (ltype) {
      var vids0 = ltype === 'passive' ? noteVideoCandidates(q, 5) : [];
      var vidKeys = {};
      vids0.forEach(function (v) { vidKeys[R.titleKey(v.title)] = 1; });
      noteListenCandidates(q, ltype, 4).forEach(function (l) {
        if (vidKeys[R.titleKey(l.title)]) return;   // 영상 후보(단계 칩 + 평점 선택)로 보여 준다
        hits.push({ title: l.title, listen: true, level: l.level, pages: 0, author: '', minutes: l.minutes });
      });
      vids0.forEach(function (v) { hits.push(v); });
    }
    entries.forEach(function (e) {
      var dup = hits.some(function (h) { return R.titleKey(h.title) === R.titleKey(e.title); });
      if (dup) return;
      hits.push({ title: e.title, level: e.level || '', pages: e.pages || 0, author: e.author || '', reading: !!e.reading });
    });
    hits = hits.slice(0, 8);
    if (!hits.length) {
      list.innerHTML = '<p class="tiny muted nf-empty">“' + R.esc(q) + '” — 내 기록·책장·책 목록에서 찾지 못했어요.</p>' +
        '<p class="nf-guide">책벌레에 먼저 담아 두면 여기서 바로 고를 수 있어요. 바코드 숫자(ISBN 13자리)로도 찾아요.</p>';
      return;
    }
    list.innerHTML = '<div class="nf-sec">검색 결과 ' + hits.length + '개</div>' +
      hits.map(function (h) { return h.video ? noteFindVideoHtml(h) : noteFindItemHtml(h); }).join('');
  }

  /* 검색칸과 결과가 iOS 키보드에 가리지 않게 검색칸을 화면 맨 위로 올린다 */
  function noteFindReveal(box) {
    if (!box || box.hidden) return;
    var move = function () {
      try { box.scrollIntoView({ block: 'start', behavior: 'auto' }); } catch (e) { try { box.scrollIntoView(); } catch (e2) { /* 무시 */ } }
    };
    move();
    setTimeout(move, 320);
  }

  /* 학습노트 흘려듣기 검색에서 고른 영상은 책벌레 > 흘려듣기 들은목록에도 같은 제목·단계·평점으로 담는다 */
  function noteUpsertPassiveVideo(title, level, area, rate) {
    var form = $('#noteForm');
    var iso = (form && R.isValidIso(form.getAttribute('data-note-date'))) ? form.getAttribute('data-note-date')
      : (R.isValidIso(ui.studyDate) ? ui.studyDate : R.todayStr());
    var k = R.titleKey(title);
    if (!k) return;
    var lv = /^JD\d{1,2}$/.test(String(level || '').toUpperCase()) ? String(level).toUpperCase() : '';
    // v71: 흘듣 카드에 적어 둔 시간이 있으면 들은목록에도 그 시간으로 담는다(0분 버그 방지)
    var cardMin = 0;
    var ncard = form ? $('.note-card[data-cat="흘듣"]', form) : null;
    if (ncard) {
      cardMin = R.clamp((Number(($('.nh', ncard) || {}).value) || 0) * 60 + (Number(($('.nm', ncard) || {}).value) || 0), 0, 1440);
    }
    var rows = R.state.listening.filter(function (l) { return l.type === 'passive' && R.titleKey(l.title) === k && l.date === iso; });
    if (rows.length) {
      if (lv) rows[0].level = lv;
      if (rate) rows[0].rating = R.clamp(Math.round(rate), 0, 5);
      if (area && !rows[0].category) rows[0].category = area;
      if (!(Number(rows[0].minutes) > 0) && cardMin > 0) rows[0].minutes = cardMin;
    } else {
      R.state.listening.push(R.normListening({
        type: 'passive', title: title, level: lv, rating: rate, date: iso, minutes: cardMin, category: area || ''
      }));
    }
    saveOrWarn();
  }

  function noteInsertBook(btn) {
    var card = btn.closest('.note-card');
    if (!card) return;
    var ed = $('.note-editor', card);
    var title = btn.getAttribute('data-title') || '';
    var level = btn.getAttribute('data-level') || '';
    var pages = btn.getAttribute('data-pages') || '';
    var tag = btn.getAttribute('data-tag') || '';
    var isVideo = btn.getAttribute('data-video') === '1';
    var rate = R.clamp(Math.round(Number(btn.getAttribute('data-rate')) || 0), 0, 5);
    if (!ed || !title) return;
    if (!tag) tag = '[' + (level || (isVideo ? 'JD' : '책')) + ']';
    if (isVideo) noteUpsertPassiveVideo(title, level, btn.getAttribute('data-area') || '', rate);
    ed.insertAdjacentHTML('beforeend', '<div class="nrow' + (isVideo ? ' nvrow' : '') + '"><span class="ntag">' + R.esc(tag) +
      '</span> <span>' + R.esc(title) + '</span>' + (pages ? ' <span class="nl">' + R.esc(pages) + '쪽</span>' : '') +
      (rate ? ' <span class="nrate">' + rate + '점</span>' : '') + '</div>');
    var fb = $('.note-findbox', card);
    if (fb) fb.hidden = true;
    var fi = card.querySelector('.note-find-in');
    if (fi) fi.value = '';
    noteMarkDirty();
    toast(isVideo ? ('흘려듣기 기록에 담았어요' + (rate ? ' · ' + rate + '점' : '')) : '책을 넣었어요');
  }

  /* ══ 📊 통계 ═══════════════════════════ */

  // 월별 누적 그래프에 쓰는 영역 목록 (체크박스로 켜고 끔)
  var STATS_EN_SERIES = [
    { key: 'passive', label: '흘듣', color: '#86B39A' },
    { key: 'focus', label: '집듣', color: '#2F6A52' },
    { key: 'enbook', label: '영어책', color: '#4E8C6E' },
    { key: 'reading', label: '리딩', color: '#4F8A8B' },
    { key: 'voca', label: '보카', color: '#6E6FA8' },
    { key: 'legacy', label: '영어(예전)', color: '#A79B8F' }
  ];
  var STATS_ALL_SERIES = [
    { key: 'english', label: '영어 합계', color: '#5E8C74', sum: true },
    { key: 'kobook', label: '한글책', color: '#D9704F' },
    { key: 'subject', label: '교과', color: '#B9863F' },
    { key: 'coding', label: '코딩·AI', color: '#3D7A80' },
    { key: 'math', label: '수학', color: '#5A7FA8' },
    { key: 'calc', label: '연산', color: '#8E6FA8' },
    { key: 'arts', label: '음미체', color: '#C97B9A' },
    { key: 'hanja', label: '한자', color: '#8A6A4F' }
  ];

  function segRadios(name, act, options, value) {
    return '<div class="seg">' + options.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '" data-act="' + act + '"' +
        (String(value) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
    }).join('') + '</div>';
  }

  // 분 단위를 그래프 눈금(시간)으로
  function hoursTick(min) {
    var h = Math.max(0, Number(min) || 0) / 60;
    if (h >= 10) return String(Math.round(h));
    return h.toFixed(1);
  }

  function monthRange(ym) {
    var y = Number(String(ym).slice(0, 4));
    var m = Number(String(ym).slice(5, 7));
    var last = new Date(y, m, 0).getDate();
    return { from: ym + '-01', to: ym + '-' + (last < 10 ? '0' : '') + last };
  }

  function statsYearNavHtml() {
    var y = ui.statsYear;
    var nowY = R.academicYearOf(R.todayStr());
    return '<div class="month-nav">' +
      '<button class="icon-btn" data-act="stats-year-prev" aria-label="이전 학년도">‹</button>' +
      '<div class="label">' + y + '학년도<small>' + y + '.03 ~ ' + (y + 1) + '.02' +
        (y === nowY ? ' · 지금' : '') + '</small></div>' +
      '<button class="icon-btn" data-act="stats-year-next" aria-label="다음 학년도">›</button>' +
    '</div>';
  }

  function viewStats() {
    return '<div class="page-head"><div><h2>📊 통계</h2>' +
        '<p>그래프와 표로 독서·학습 흐름을 봐요. 모두 이 기기에 쌓인 기록으로만 계산해요.</p></div></div>' +
      statsPracticeCard() +
      statsMonthlyCard() +
      statsBookRecordCard() +
      statsLevelCard();
  }

  /* ── 1. 한 날 vs 안 한 날 ── */

  function statsPracticeCard() {
    var p = ui.statsPeriod;
    var range, nav;
    if (p === 'week') {
      var ws = R.weekStart(ui.statsWeek || R.todayStr());
      var we = R.shiftDays(ws, 6);
      range = { from: ws, to: we };
      nav = '<div class="month-nav">' +
        '<button class="icon-btn" data-act="stats-prev" aria-label="이전 주">‹</button>' +
        '<div class="label">' + R.fmtDateShort(ws) + ' ~ ' + R.fmtDateShort(we) +
          '<small>' + (ws === R.weekStart(R.todayStr()) ? '이번 주' : '') + '</small></div>' +
        '<button class="icon-btn" data-act="stats-next" aria-label="다음 주">›</button></div>';
    } else if (p === 'year') {
      var rg = R.academicYearRange(ui.statsYear);
      range = { from: rg.from, to: rg.to };
      nav = statsYearNavHtml();
    } else {
      range = monthRange(ui.statsMonth);
      nav = monthNavHtml(ui.statsMonth, 'stats-month');
    }

    var ch = R.practiceChart(range.from, range.to);
    var best = ch.rows.slice().sort(function (a, b) { return b.pct - a.pct || b.days - a.days; })[0];

    return '<div class="card">' +
        '<div class="card-title"><h3>한 날 vs 안 한 날</h3><span class="hint">기간 중 그 영역을 한 날</span></div>' +
        '<div class="seg-wrap" style="margin-bottom:10px">' +
          segRadios('statsPeriod', 'stats-period', [['week', '주'], ['month', '월'], ['year', '학년도']], p) +
        '</div>' +
        nav +
        '<div class="mini-stats" style="margin-top:0">' +
          '<div class="mini-stat"><div class="k">기간</div><div class="v">' + ch.totalDays + '<small>일</small></div></div>' +
          '<div class="mini-stat"><div class="k">기록한 영역</div><div class="v">' + ch.rows.length + '<small>개</small></div></div>' +
          '<div class="mini-stat"><div class="k">가장 꾸준한</div><div class="v" style="font-size:14px">' +
            (best ? R.esc(best.label) + ' ' + best.pct + '%' : '–') + '</div></div>' +
        '</div>' +
        pvChartHtml(ch) +
        '<p class="tiny muted" style="margin-top:8px">분홍 막대는 그 영역을 한 날, 회색 막대는 안 한 날이에요. 막대 안의 숫자가 기간 중 진행한 날의 비율입니다. 책만 담아 둔 날도 읽은 날로 세요.</p>' +
      '</div>';
  }

  function pvChartHtml(ch) {
    if (!ch.rows.length) return emptyBox('🌱', '이 기간에는 아직 기록이 없어요.');
    var axisTop = Math.max(ch.totalDays, 1);
    var cols = ch.rows.map(function (r) {
      var h = Math.round(r.days / axisTop * 100);
      var rh = Math.round(r.rest / axisTop * 100);
      var tip = r.label + ' · ' + r.days + '일 / ' + ch.totalDays + '일 · ' + r.pct + '%';
      return '<div class="pv-col" title="' + R.esc(tip) + '">' +
        '<div class="pv-top"><span class="v">' + r.days + '</span><span class="v g">' + r.rest + '</span></div>' +
        '<div class="pv-bars">' +
          '<span class="pv-bar done" style="height:' + Math.max(r.days ? 2 : 0, h) + '%">' +
            '<b class="' + (h >= 18 ? 'in' : 'out') + '">' + r.pct + '%</b></span>' +
          '<span class="pv-bar rest" style="height:' + Math.max(r.rest ? 2 : 0, rh) + '%"></span>' +
        '</div>' +
        '<div class="pv-k"><i style="background:' + r.color + '"></i>' + r.label + '</div>' +
      '</div>';
    }).join('');
    return '<div class="pv-wrap">' +
      '<div class="pv-axis"><span>' + axisTop + '</span><span>' + Math.round(axisTop / 2) + '</span><span>0</span></div>' +
      '<div class="pv-scroll"><div class="pv-cols">' + cols + '</div></div>' +
      '</div>' +
      '<div class="pv-legend"><span><i class="done"></i>진행일수</span><span><i class="rest"></i>안 한 날</span></div>';
  }

  /* ── 2. 월별 학습시간 (체크박스 누적 막대) ── */

  function seriesVal(m, s) {
    return s.sum ? m.english : (m.values[s.key] || 0);
  }

  function seriesToggles(series, hidden, group) {
    return '<div class="srs-wrap">' + series.map(function (s) {
      return '<label class="srs"><input type="checkbox" data-act="stats-series" data-group="' + group +
        '" data-key="' + s.key + '"' + (hidden[s.key] ? '' : ' checked') +
        '><i style="background:' + s.color + '"></i>' + s.label + '</label>';
    }).join('') + '</div>';
  }

  function stackChartHtml(data, series, hidden) {
    var shown = series.filter(function (s) { return !hidden[s.key]; });
    var totalMode = !!ui.statsTotalMode;
    var vals = data.months.map(function (m) {
      var each = {};
      var total = 0;
      shown.forEach(function (s) {
        var v = seriesVal(m, s);
        if (!totalMode) v = m.elapsedDays ? v / m.elapsedDays : 0;
        each[s.key] = v;
        total += v;
      });
      return { m: m, each: each, sum: total };
    });
    var max = Math.max.apply(null, vals.map(function (x) { return x.sum; }).concat([0]));
    var axisTop = max > 0 ? max : 0.1;
    var cols = vals.map(function (x) {
      var segs = shown.map(function (s) {
        var v = x.each[s.key];
        if (!(v > 0)) return '';
        return '<i style="height:' + (v / axisTop * 100) + '%;background:' + s.color + '"></i>';
      }).join('');
      var tip = x.m.label + ' · ' + R.fmtMin(x.m.total) +
        (totalMode ? '' : ' · 하루 ' + R.fmtMin(Math.round(x.sum)));
      return '<div class="sc" title="' + R.esc(tip) + '">' +
        '<div class="sc-val">' + (x.sum > 0 ? hoursTick(x.sum) : '') + '</div>' +
        '<div class="sc-bar">' + segs + '</div>' +
        '<div class="sc-k">' + x.m.label + '</div>' +
      '</div>';
    }).join('');
    return '<div class="pv-wrap">' +
      '<div class="pv-axis sc-axis"><span>' + hoursTick(axisTop) + '</span><span>' + hoursTick(axisTop / 2) + '</span><span>0</span></div>' +
      '<div class="pv-scroll"><div class="sc-grid">' + cols + '</div></div>' +
      '</div>';
  }

  function statsMonthlyCard() {
    var data = R.studyMonthly(ui.statsYear);
    var hasLegacy = data.months.some(function (m) { return m.values.legacy > 0; });
    var enSeries = STATS_EN_SERIES.filter(function (s) { return s.key !== 'legacy' || hasLegacy; });
    return '<div class="card">' +
        '<div class="card-title"><h3>월별 학습시간</h3><span class="hint">3월 ~ 다음 해 2월</span></div>' +
        statsYearNavHtml() +
        '<div class="seg-wrap" style="margin-bottom:10px">' +
          segRadios('statsTimeMode', 'stats-time-mode', [['avg', '일 평균'], ['total', '월 누적']], ui.statsTotalMode ? 'total' : 'avg') +
        '</div>' +
        '<div class="mini-stats" style="margin-top:0">' +
          '<div class="mini-stat"><div class="k">학년도 합계</div><div class="v">' + R.fmtMinShort(data.totalMinutes) + '</div></div>' +
          '<div class="mini-stat"><div class="k">지난 날 하루 평균</div><div class="v">' + R.fmtMinShort(data.avgPerDay) + '</div></div>' +
          '<div class="mini-stat"><div class="k">지난 날</div><div class="v">' + data.elapsedDays + '<small>일</small></div></div>' +
        '</div>' +
        '<h4 class="sc-title">영어 세부 영역 <span class="tiny muted">(시간)</span></h4>' +
        seriesToggles(enSeries, ui.statsEnHidden, 'en') +
        stackChartHtml(data, enSeries, ui.statsEnHidden) +
        '<h4 class="sc-title">전체 영역 <span class="tiny muted">(시간)</span></h4>' +
        seriesToggles(STATS_ALL_SERIES, ui.statsAllHidden, 'all') +
        stackChartHtml(data, STATS_ALL_SERIES, ui.statsAllHidden) +
        '<p class="tiny muted" style="margin-top:10px">일 평균은 그 달 이미 지난 날 수로 나눈 값이에요. 동그라미를 눌러 보고 싶은 영역만 켜 두세요.</p>' +
      '</div>';
  }

  /* ── 3. 책벌레 My 기록 ── */

  function miniBookRow(b) {
    return '<div class="log-row"><div style="min-width:0">' +
      '<div class="t"><button type="button" class="link-title" data-act="edit-book" data-id="' + b.id + '">' + R.esc(b.title) + '</button></div>' +
      '<div class="m">' + R.fmtDate(b.date) + (b.level ? ' · ' + R.esc(b.level) : '') +
        (b.pages ? ' · ' + b.pages + '쪽' : '') + '</div>' +
      '</div><span class="r">' + (b.rating ? starsHtml(b.rating) : '') + '</span></div>';
  }

  function statsBookRecordCard() {
    var bs = R.monthlyBookStats(ui.statsYear);
    var lang = ui.statsBookLang === 'en' ? 'en' : 'ko';
    var langName = lang === 'en' ? '영어책' : '한글책';
    var metric = ui.statsBookMetric === 'books' ? 'books' : 'pages';
    var unit = metric === 'books' ? '권' : '쪽';
    var vals = bs.months.map(function (m) { return m[lang][metric]; });
    var max = Math.max.apply(null, vals.concat([1]));

    var bars = bs.months.map(function (m, i) {
      var v = vals[i];
      var h = v ? Math.max(4, Math.round(v / max * 100)) : 0;
      var on = ui.statsMonthPick === m.ym;
      return '<button type="button" class="bk-col' + (on ? ' on' : '') + (v ? '' : ' zero') + '"' +
        ' data-act="stats-book-month" data-ym="' + m.ym + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' title="' + m.label + ' · ' + (v ? v.toLocaleString() + unit : '기록 없음') + '">' +
        '<span class="bk-val">' + (v ? v.toLocaleString() : '') + '</span>' +
        '<span class="bk-bar"><i style="height:' + h + '%"></i></span>' +
        '<span class="bk-k">' + m.label + '</span>' +
      '</button>';
    }).join('');

    var todayYm = R.monthKey(R.todayStr());
    var curIdx = -1;
    for (var i = bs.months.length - 1; i >= 0; i--) {
      if (bs.months[i].ym <= todayYm) { curIdx = i; break; }
    }
    var trendVal = '–';
    if (curIdx > 0) {
      var cur = vals[curIdx], prev = vals[curIdx - 1];
      trendVal = prev ? ((cur - prev >= 0 ? '+' : '') + Math.round((cur - prev) / prev * 100) + '%') : '새 기록';
    }
    var trendKey = curIdx > 0 ? bs.months[curIdx - 1].label + ' → ' + bs.months[curIdx].label : '지난달 대비';

    var pickHtml = '';
    if (ui.statsMonthPick) {
      var list = R.booksInMonth(ui.statsMonthPick, lang);
      pickHtml = '<div class="log-group">' +
        '<h4>' + R.monthLabel(ui.statsMonthPick) + ' · ' + langName + ' ' + list.length + '권</h4>' +
        (list.length ? '<div class="log-list">' + list.map(miniBookRow).join('') + '</div>' +
          '<div class="tiny muted" style="margin-top:6px">제목을 누르면 그 책 기록을 고칠 수 있어요.</div>'
          : emptyBox('📭', '이 달에는 담긴 책이 없어요.')) +
        '<button class="link-btn" data-act="stats-book-close">목록 닫기</button>' +
      '</div>';
    }

    return '<div class="card">' +
        '<div class="card-title"><h3>📚 책벌레 My 기록</h3><span class="hint">완료한 책 · 학년도</span></div>' +
        statsYearNavHtml() +
        '<div class="seg-wrap" style="margin-bottom:10px">' +
          segRadios('statsBookLang', 'stats-book-lang', [['ko', '한글책'], ['en', '영어책']], lang) +
          segRadios('statsBookMetric', 'stats-book-metric', [['pages', '쪽수 보기'], ['books', '권수 보기']], metric) +
        '</div>' +
        '<div class="mini-stats" style="margin-top:0">' +
          '<div class="mini-stat"><div class="k">학년도 합계</div><div class="v">' +
            (metric === 'books' ? bs.total[lang].books + '권' : bs.total[lang].pages.toLocaleString() + '쪽') + '</div></div>' +
          '<div class="mini-stat"><div class="k">' + trendKey + '</div><div class="v">' + trendVal + '</div></div>' +
          '<div class="mini-stat"><div class="k">한글+영어 책</div><div class="v">' +
            (bs.total.ko.books + bs.total.en.books) + '<small>권</small></div></div>' +
        '</div>' +
        '<div class="bk-chart">' + bars + '</div>' +
        '<p class="tiny muted" style="margin-top:6px">달 막대를 누르면 그 달에 읽은 책 목록이 열려요. 숫자는 ' + unit + ' 기준.</p>' +
        pickHtml +
      '</div>';
  }

  /* ── 4. 읽은 책 단계별 분석표 ── */

  function levelTableHtml(t, metric) {
    var isBooks = metric === 'books';
    var valOf = function (c) { return isBooks ? c.books : c.pages; };
    var colTot = t.cols.map(function (c, i) { return valOf(t.totals.cells[i]); });
    var grand = isBooks ? t.totals.books : t.totals.pages;
    var head = '<thead><tr><th scope="col" class="lv-l">단계</th>' +
      t.cols.map(function (c) { return '<th scope="col">' + R.esc(c.label) + '</th>'; }).join('') +
      '<th scope="col" class="lv-total">합계</th></tr></thead>';
    var cell = function (c, i) {
      var v = valOf(c);
      if (!v) return '<td class="z">·</td>';
      var pct = colTot[i] ? Math.round(v / colTot[i] * 100) : 0;
      return '<td class="n">' + v.toLocaleString() + '<small class="pcell">' + pct + '%</small></td>';
    };
    var rows = t.rows.map(function (r) {
      var tot = valOf({ books: r.books, pages: r.pages });
      return '<tr><th scope="row">' + R.esc(r.level) + '</th>' +
        r.cells.map(cell).join('') +
        '<td class="lv-total' + (tot ? ' n' : ' z') + '">' + (tot ? tot.toLocaleString() : '·') + '</td></tr>';
    }).join('');
    if (t.hasExtra) {
      var et = valOf({ books: t.extra.books, pages: t.extra.pages });
      rows += '<tr><th scope="row" class="lv-etc">미지정</th>' +
        t.extra.cells.map(cell).join('') +
        '<td class="lv-total' + (et ? ' n' : ' z') + '">' + (et ? et.toLocaleString() : '·') + '</td></tr>';
    }
    var totalRow = '<tr class="total"><th scope="row">총 ' + (isBooks ? '권수' : '쪽수') + '</th>' +
      colTot.map(function (v) {
        return '<td>' + (v ? v.toLocaleString() + '<small class="pcell">100%</small>' : '·') + '</td>';
      }).join('') +
      '<td class="lv-total">' + (grand ? grand.toLocaleString() : '·') + '</td></tr>';
    return '<div class="table-scroll"><table class="matrix lv-table">' + head +
      '<tbody>' + rows + totalRow + '</tbody></table></div>';
  }

  function ratioLineHtml(ko, en, metric) {
    var isBooks = metric === 'books';
    var kv = function (i) { return isBooks ? ko.totals.cells[i].books : ko.totals.cells[i].pages; };
    var ev = function (i) { return isBooks ? en.totals.cells[i].books : en.totals.cells[i].pages; };
    var items = ko.cols.map(function (c, i) {
      return '<span>' + R.esc(c.label) + ' <b>' + R.bookRatio(kv(i), ev(i)) + '</b></span>';
    }).join('');
    var kt = isBooks ? ko.totals.books : ko.totals.pages;
    var et = isBooks ? en.totals.books : en.totals.pages;
    return '<div class="ratio-line"><span class="rh">한글책 : 영어책</span>' + items +
      '<span class="rh-total">학년도 합계 <b>' + R.bookRatio(kt, et) + '</b></span></div>';
  }

  function statsLevelCard() {
    var y = ui.statsYear;
    var metric = ui.levelMetric === 'books' ? 'books' : 'pages';
    var isYear = ui.levelView === 'year';
    var ranges = [];
    if (isYear) {
      for (var i = y - 2; i <= y; i++) {
        var rg = R.academicYearRange(i);
        ranges.push({ key: 'y' + i, label: String(i), from: rg.from, to: rg.to });
      }
    } else {
      ranges = R.academicQuarters(y);
    }
    var ko = R.levelTable('ko', ranges);
    var en = R.levelTable('en', ranges);
    var empty = !ko.totals.books && !en.totals.books;

    return '<div class="card">' +
        '<div class="card-title"><h3>읽은 책 단계별 분석</h3><span class="hint">완료한 책 · ' + (isYear ? '학년도별' : '분기별') + '</span></div>' +
        (isYear ? statsYearNavHtml() : (function () {
          var nowY = R.academicYearOf(R.todayStr());
          return '<div class="month-nav">' +
            '<button class="icon-btn" data-act="stats-year-prev" aria-label="이전 학년도">‹</button>' +
            '<div class="label">' + y + '학년도<small>' + y + '.03 ~ ' + (y + 1) + '.02' +
              (y === nowY ? ' · 지금' : '') + '</small></div>' +
            '<button class="icon-btn" data-act="stats-year-next" aria-label="다음 학년도">›</button></div>';
        })()) +
        '<div class="seg-wrap" style="margin-bottom:10px">' +
          segRadios('levelView', 'level-view', [['quarter', '분기별'], ['year', '연도별']], isYear ? 'year' : 'quarter') +
          segRadios('levelMetric', 'level-metric', [['pages', '쪽수'], ['books', '권수']], metric) +
        '</div>' +
        (empty ? emptyBox('📊', '이 학년도에는 완료한 책이 아직 없어요.') :
          '<div class="lv-caption"><span class="pill ko">한글책</span><span class="pill en">영어책</span>' +
            '<span class="tiny muted">' + (metric === 'books' ? '권수' : '쪽수') + ' · 비중은 그 기간 합계 대비</span></div>' +
          '<div class="lv-tables">' +
            '<div>' + levelTableHtml(ko, metric) + '</div>' +
            '<div>' + levelTableHtml(en, metric) + '</div>' +
          '</div>' +
          ratioLineHtml(ko, en, metric)) +
        '<p class="tiny muted" style="margin-top:8px">단계는 한글책 JK0~JK10, 영어책 J1~J10 표기를 써요. 단계를 비워 두고 담은 책은 <b>미지정</b>으로 모아요.</p>' +
      '</div>';
  }

  function compactMin(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    return m >= 60 ? Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60) : String(m);
  }

  function monthNavHtml(ym, scope) {
    var prev = shiftMonth(ym, -1), next = shiftMonth(ym, 1);
    return '<div class="month-nav">' +
      '<button class="icon-btn" data-act="' + scope + '-prev" aria-label="이전 달">‹</button>' +
      '<div class="label">' + R.monthLabel(ym) + '<small>' + (ym === R.monthKey(R.todayStr()) ? '이번 달' : '') + '</small></div>' +
      '<button class="icon-btn" data-act="' + scope + '-next" aria-label="다음 달">›</button>' +
    '</div>';
  }

  function shiftMonth(ym, delta) {
    var p = String(ym).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1 + delta, 1);
    return d.getFullYear() + '-' + (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1);
  }

  function calendarHtml(ym, selected) {
    var p = String(ym).split('-');
    var y = Number(p[0]), m = Number(p[1]);
    var first = new Date(y, m - 1, 1);
    var startDow = first.getDay();
    var cells = [];

    var gridStart = new Date(y, m - 1, 1 - startDow);
    for (var i = 0; i < 42; i++) {
      var d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      cells.push(d);
      if (i >= 34 && i % 7 === 6 && d.getMonth() === m - 1) break;
    }

    var rows = '';
    for (var w = 0; w < cells.length / 7; w++) {
      rows += '<tr>';
      for (var j = 0; j < 7; j++) {
        var dt = cells[w * 7 + j];
        rows += '<td>' + dayCell(dt, m, selected) + '</td>';
      }
      rows += '</tr>';
    }

    return '<table class="cal" role="grid" aria-label="' + R.monthLabel(ym) + ' 달력">' +
      '<thead><tr>' +
        '<th class="sun">일</th><th>월</th><th>화</th><th>수</th><th>목</th><th>금</th><th class="sat">토</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function dayCell(dt, curMonth, selected) {
    var iso = R.toDateStr(dt);
    var dow = dt.getDay();
    var other = dt.getMonth() !== curMonth - 1;
    var s = R.daySummary(iso);
    var colors = [];
    s.study.forEach(function (x) { if (x.minutes > 0) colors.push(R.STUDY_COLORS[x.category] || '#A79B8F'); });
    if (s.listening.length) colors.push('#7FA88B');
    if (s.books.length) colors.push('#D9704F');
    colors = colors.filter(function (c, i, a) { return a.indexOf(c) === i; }).slice(0, 3);

    var has = !!(s.total || s.books.length || s.listening.length || s.study.length);
    var cls = ['day'];
    if (other) cls.push('other');
    if (has) cls.push('has');
    if (iso === R.todayStr()) cls.push('today');
    if (iso === selected) cls.push('sel');
    if (dow === 0) cls.push('sun');
    if (dow === 6) cls.push('sat');

    var label = iso + (has ? ', 기록 ' + R.fmtMin(s.total) : ', 기록 없음') +
      (s.books.length ? ', 책 ' + s.books.length + '권' : '');
    var compact = s.total >= 60
      ? Math.floor(s.total / 60) + ':' + (s.total % 60 < 10 ? '0' : '') + (s.total % 60)
      : String(s.total);

    return '<button type="button" class="' + cls.join(' ') + '" data-act="sel-day" data-date="' + iso + '" aria-label="' + label + '" title="' + label + '">' +
      '<span class="dnum">' + dt.getDate() + '</span>' +
      '<span class="dots">' + colors.map(function (c) { return '<i class="dot" style="background:' + c + '"></i>'; }).join('') + '</span>' +
      (s.total > 0 && !other ? '<span class="mins">' + compact + '</span>' : '') +
    '</button>';
  }

  function studyFormHtml(entry, date) {
    var v = entry || { date: date || ui.studyDate, category: '교과', minutes: '', memo: '' };
    var noTime = R.isNoTimeCat(v.category);
    var catOpts = inputCatKeys().map(function (c) {
      return '<option value="' + R.esc(c) + '"' + (c === v.category ? ' selected' : '') + '>' + R.esc(R.catLabelOf(c)) + '</option>';
    }).join('');
    if (v.category === R.LEGACY_ENGLISH) {
      catOpts = '<option value="' + R.LEGACY_ENGLISH + '" selected>' + R.LEGACY_ENGLISH + ' (예전 기록)</option>' + catOpts;
    }
    return '<div class="form-grid">' +
      '<div class="two">' +
        '<div class="field"><label for="stDate">날짜</label><input type="date" id="stDate" name="date" value="' + R.esc(v.date) + '"></div>' +
        '<div class="field"><label for="stCat">영역</label><select id="stCat" name="category">' +
          catOpts +
        '</select></div>' +
      '</div>' +
      '<div class="st-time stack"' + (noTime ? ' hidden' : '') + '>' +
        '<div class="field"><label for="stMinutes">시간(분) <span class="help">메모만 남길 때는 비워 두세요</span></label>' +
          '<input type="number" id="stMinutes" name="minutes" inputmode="numeric" min="0" max="1440" value="' + (v.minutes || '') + '" placeholder="예: 30"></div>' +
        '<div class="row">' + [10, 15, 20, 30, 40, 60].map(function (n) {
          return '<button type="button" class="btn small" data-act="study-min" data-n="' + n + '">+' + n + '분</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="field"><label for="stMemo">메모</label><textarea id="stMemo" name="memo" maxlength="500" placeholder="무엇을 했는지, 어땠는지">' + R.esc(v.memo) + '</textarea></div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="submit" class="btn primary">저장</button></div>' +
    '</div>';
  }

  /* 영어는 합계와 영어책·흘듣·집듣·리딩·보카 각각을 함께 보여 준다 */
  function englishBlockHtml(rows, opts) {
    var o = opts || {};
    var list = rows || [];
    var total = R.sum(list, function (r) { return r.minutes; });
    var bars = list.map(function (r) {
      var color = R.STUDY_COLORS[r.category] || '#A79B8F';
      var pct = total > 0 ? Math.round(r.minutes / total * 100) : 0;
      var label = r.legacy ? '예전 영어' : (r.label || r.category);
      var val = !r.minutes ? '·'
        : (o.showDays && r.days ? r.days + '일 · ' : '') + R.fmtMinShort(r.minutes) + ' · ' + pct + '%';
      return '<div class="cat-bar">' +
        '<span class="name"><i style="background:' + color + '"></i>' + R.esc(label) + '</span>' +
        '<div class="track"><i style="width:' + (r.minutes ? Math.max(3, pct) : 0) + '%;background:' + color + '"></i></div>' +
        '<span class="val">' + val + '</span>' +
      '</div>';
    }).join('');
    return '<div class="en-block">' +
      '<div class="en-head">' +
        '<span class="pill en">영어 합계</span>' +
        '<span class="en-total">' + R.fmtMinShort(total) + '</span>' +
        (o.listen ? '<span class="hint">듣기 기록 ' + R.fmtMinShort(o.listen) + ' 따로</span>'
          : '<span class="hint">영어책·흘듣·집듣·리딩·보카</span>') +
      '</div>' +
      '<div class="cat-bars en-bars">' + bars + '</div>' +
    '</div>';
  }

  /* 한 화면에서 여러 영역을 한 번에 입력 */
  function batchStudyHtml(dateVal) {
    var d = R.isValidIso(dateVal) ? dateVal : R.todayStr();
    return '<div class="batch-scroll">' +
        '<div class="batch-head">' +
          '<div class="field"><label for="bchDate">날짜</label>' +
            '<input type="date" id="bchDate" name="date" value="' + R.esc(d) + '"></div>' +
          '<div class="row" style="gap:6px">' +
            '<button type="button" class="btn small' + (d === R.todayStr() ? ' primary' : '') + '" data-act="batch-date" data-val="today">오늘</button>' +
            '<button type="button" class="btn small' + (d === R.shiftDays(R.todayStr(), -1) ? ' primary' : '') + '" data-act="batch-date" data-val="yesterday">어제</button>' +
          '</div>' +
        '</div>' +
        '<p class="tiny muted" style="margin:8px 0 4px">시간이 있거나 메모를 적은 줄만 저장돼요. <b>한글책읽기·영어책</b> 줄에서는 읽은 책도 함께 담을 수 있어요.</p>' +
        '<div class="batch-list">' + inputCatKeys().map(batchRowHtml).join('') + '</div>' +
      '</div>' +
      '<div class="batch-save">' +
        '<button type="button" class="btn" data-act="close-sheet">취소</button>' +
        '<button type="submit" class="btn primary">한 번에 저장</button>' +
      '</div>';
  }

  // 한 번에 입력·하나씩 추가 창의 항목 목록: 기본 14개 + 내가 추가해 켜 둔 항목
  function inputCatKeys() {
    var extra = R.studyCats().filter(function (it) { return it.custom && it.on && !it.noTime; }).map(function (it) { return it.id; });
    return R.STUDY_CATS.concat(extra);
  }

  function batchRowHtml(c) {
    var noTime = R.isNoTimeCat(c);
    var bookLang = R.bookLangOfCat(c);
    return '<div class="batch-row" data-cat="' + R.esc(c) + '">' +
      '<div class="batch-line">' +
        '<span class="batch-name"><i style="background:' + (R.STUDY_COLORS[c] || '#A79B8F') + '"></i>' + R.esc(c) + '</span>' +
        (noTime
          ? '<span class="tiny muted">메모만 적어요</span>'
          : '<span class="batch-input">' +
              '<input type="number" class="batch-min" inputmode="numeric" min="0" max="1440" placeholder="0" aria-label="' + R.esc(c) + ' 분" name="min:' + R.esc(c) + '">' +
              '<span class="unit">분</span>' +
            '</span>') +
      '</div>' +
      (noTime ? '' : '<div class="batch-chips">' +
        [10, 15, 20, 30, 60].map(function (n) {
          return '<button type="button" class="chip-btn" data-act="batch-add" data-cat="' + R.esc(c) + '" data-n="' + n + '">+' + n + '</button>';
        }).join('') +
        '<button type="button" class="chip-btn clear" data-act="batch-clear" data-cat="' + R.esc(c) + '">비우기</button>' +
      '</div>') +
      '<input type="text" class="batch-memo" name="memo:' + R.esc(c) + '" maxlength="300" placeholder="메모 (선택)">' +
      (bookLang ? batchBooksHtml(bookLang) : '') +
    '</div>';
  }

  // 한글책읽기·영어책 줄에서 그날 읽은 책을 바로 담는 칸
  function batchBooksHtml(lang) {
    var label = lang === 'en' ? '영어책' : '한글책';
    return '<div class="batch-books" data-lang="' + lang + '">' +
      '<div class="chips bb-chips"></div>' +
      '<div class="bb-editor" hidden>' +
        '<div class="ac-wrap bb-title-wrap">' +
          '<input type="text" class="bb-title" autocomplete="off" maxlength="120" placeholder="' + label + ' 제목 검색·입력" aria-label="' + label + ' 제목">' +
          '<div class="ac-list bb-ac" hidden></div>' +
        '</div>' +
        '<div class="bb-row">' +
          '<select class="bb-level" aria-label="' + label + ' 단계"><option value="">단계</option>' + levelOptions(lang, '') + '</select>' +
          '<input type="number" class="bb-pages" inputmode="numeric" min="0" max="9999" placeholder="쪽수" aria-label="쪽수">' +
          '<button type="button" class="btn small bb-add-btn" data-act="bb-add">＋ 추가</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="link-btn bb-toggle" data-act="bb-open">📖 ' + label + ' 담기</button>' +
    '</div>';
  }

  function addBatchBook(bb, item) {
    if (!bb || !item) return;
    var title = String(item.title || '').trim();
    if (!title) return;
    var chips = $('.bb-chips', bb);
    if (!chips) return;
    var key = R.titleKey(title);
    var dup = $$('.bb-chip', chips).some(function (el) { return el.getAttribute('data-key') === key; });
    if (dup) { toast('이미 담은 책이에요'); return; }
    var meta = [item.level, item.pages ? item.pages + '쪽' : ''].filter(Boolean).join(' · ');
    var el = document.createElement('span');
    el.className = 'chip bb-chip';
    el.setAttribute('data-key', key);
    el.setAttribute('data-title', title);
    el.setAttribute('data-level', item.level || '');
    el.setAttribute('data-pages', item.pages || '');
    el.setAttribute('data-cat', item.category || '');
    el.innerHTML = R.esc(title) +
      (meta ? ' <span class="tiny muted">' + R.esc(meta) + '</span>' : '') +
      '<button type="button" data-act="bb-del" aria-label="빼기">✕</button>';
    chips.appendChild(el);
  }

  function addBatchBookFrom(bb) {
    if (!bb) return;
    var ti = $('.bb-title', bb);
    var lv = $('.bb-level', bb);
    var pg = $('.bb-pages', bb);
    var title = ti ? String(ti.value || '').trim() : '';
    if (!title) { if (ti) ti.focus(); toast('책 제목을 적어 주세요'); return; }
    var found = R.findCatalog(title);
    addBatchBook(bb, {
      title: title,
      level: (lv && lv.value) || (found ? found.level : ''),
      pages: (pg && pg.value) || (found ? found.pages : ''),
      category: found ? found.category : ''
    });
    if (ti) { ti.value = ''; ti.focus(); }
    if (pg) pg.value = '';
    if (lv) lv.value = '';
  }

  var bbAc = { box: null, items: [], index: -1 };

  function hideBatchSuggest() {
    if (bbAc.box) { bbAc.box.hidden = true; bbAc.box.innerHTML = ''; }
    bbAc = { box: null, items: [], index: -1 };
  }

  function showBatchSuggest(input) {
    var bb = input.closest('.batch-books');
    var box = bb ? $('.bb-ac', bb) : null;
    if (!box) return;
    var items = R.searchCatalog(input.value, 5);
    if (!items.length) { hideBatchSuggest(); return; }
    bbAc.items = items;
    bbAc.index = -1;
    bbAc.box = box;
    box.innerHTML = items.map(function (e, i) {
      var meta = [R.LANGS[e.lang], e.level, e.pages ? e.pages + '쪽' : '', e.author].filter(Boolean).join(' · ');
      return '<button type="button" class="ac-item" role="option" data-act="bb-pick" data-i="' + i + '"' +
        ' data-title="' + R.esc(e.title) + '" data-level="' + R.esc(e.level) + '"' +
        ' data-pages="' + (e.pages || '') + '" data-cat="' + R.esc(e.category) + '">' +
        '<span class="ac-title">' + R.esc(e.title) + '</span>' +
        '<span class="ac-meta">' + R.esc(meta) + '</span>' +
      '</button>';
    }).join('');
    box.hidden = false;
  }

  function batchBooksOf(form, lang) {
    var bb = form.querySelector('.batch-books[data-lang="' + lang + '"]');
    if (!bb) return [];
    return $$('.bb-chip', bb).map(function (el) {
      return {
        title: el.getAttribute('data-title') || '',
        level: el.getAttribute('data-level') || '',
        pages: el.getAttribute('data-pages') || '',
        category: el.getAttribute('data-cat') || ''
      };
    }).filter(function (x) { return x.title; });
  }

  /* ══ 우리집책장 ═══════════════════════ */

  // 책장 책 추가·수정 창 — 책벌레 창과 같은 인터넷 검색·자동완성을 쓰고,
  // 단계(레벨)는 사용자가 직접 고를 수 있도록 검색이 건드리지 않는다.
  function shelfFormHtml(item) {
    var s = item || { lang: 'ko', level: '', category: '', title: '', author: '', pages: '', isbn: '', audio: false, audioMinutes: 0 };
    var sAudioMin = Math.max(0, Math.round(Number(s.audioMinutes) || 0));
    var lang = s.lang === 'en' ? 'en' : 'ko';
    return '<div class="form-grid">' +
      '<div class="field">' +
        '<span class="field-label">어떤 책인가요?</span>' +
        '<div class="seg">' +
          '<label><input type="radio" name="lang" value="ko"' + (lang === 'ko' ? ' checked' : '') + '><span>한글책</span></label>' +
          '<label><input type="radio" name="lang" value="en"' + (lang === 'en' ? ' checked' : '') + '><span>영어책</span></label>' +
        '</div>' +
      '</div>' +
      isbnFieldHtml('sh', s.isbn) +
      '<div class="field ac-field"><label for="shTitle">책 제목 <span class="help">(필수)</span></label>' +
        '<div class="ac-wrap">' +
          '<input type="text" id="shTitle" name="title" required maxlength="120" autocomplete="off" value="' + R.esc(s.title) + '" placeholder="예: 구름을 먹은 고양이">' +
          '<div class="ac-list" id="shAc" role="listbox" aria-label="전에 담은 책 제안" hidden></div>' +
        '</div>' +
        '<div class="net-bar">' +
          '<button type="button" class="btn small net-btn" data-act="net-search">🔍 인터넷에서 책 찾기</button>' +
          '<span class="tiny muted">찾으면 지은이·쪽수까지 채워요</span>' +
        '</div>' +
        '<div class="net-results" id="netResults" hidden></div>' +
        '<p class="tiny muted ac-hint" id="shHint">제목을 치면 전에 담은 책에서 지은이·쪽수를 찾아 채워 드려요. 단계는 직접 골라 주세요.</p>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="shLevel">단계</label><select id="shLevel" name="level"><option value="">선택 안 함</option>' + levelOptions(lang, s.level) + '</select></div>' +
        '<div class="field"><label for="shCat">영역</label><select id="shCat" name="category"><option value="">선택 안 함</option>' +
          R.CATEGORIES.map(function (c) { return '<option value="' + c + '"' + (c === s.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="shAuthor">지은이</label><input type="text" id="shAuthor" name="author" maxlength="60" value="' + R.esc(s.author) + '"></div>' +
        '<div class="field"><label for="shPages">쪽수</label><input type="number" id="shPages" name="pages" inputmode="numeric" min="0" max="9999" value="' + (s.pages || '') + '" placeholder="0"></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="shSeries">시리즈</label><input type="text" id="shSeries" name="series" maxlength="80" value="' + R.esc(s.series || '') + '"></div>' +
        '<div class="field"><label for="shPublisher">출판사</label><input type="text" id="shPublisher" name="publisher" maxlength="60" value="' + R.esc(s.publisher || '') + '"></div>' +
      '</div>' +
      '<label class="switch-row audio-row">' +
        '<input type="checkbox" id="shAudio" name="audio"' + (s.audio === true ? ' checked' : '') + '>' +
        '<span>🎧 우리집에 오디오 있음 <span class="tiny muted">(CD·음원으로도 들을 수 있는 책)</span></span>' +
      '</label>' +
      '<div class="audio-time-row">' +
        '<span class="field-label">오디오 러닝타임</span>' +
        '<div class="audio-time-in">' +
          '<input type="number" id="shAudioH" name="audioH" inputmode="numeric" min="0" max="99" value="' + (Math.floor(sAudioMin / 60) || '') + '" aria-label="오디오 시간"> <span>시간</span> ' +
          '<input type="number" id="shAudioM" name="audioM" inputmode="numeric" min="0" max="59" value="' + (sAudioMin % 60 || '') + '" aria-label="오디오 분"> <span>분</span> ' +
          '<button type="button" class="btn small" data-act="audio-find">🎧 시간 찾기</button>' +
        '</div>' +
        '<p class="tiny muted" id="shAudioHint">iTunes 오디오북과 내장 목록에서 러닝타임을 찾아 채워요 (예: 2시간 1분 = 121분)</p>' +
      '</div>' +
      shareFieldHtml() +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn" data-act="close-sheet">취소</button>' +
        '<button type="submit" class="btn primary">' + (item ? '수정 저장' : '책장에 담기') + '</button>' +
      '</div>' +
    '</div>';
  }

  function viewShelf() {
    var lang = ui.shelfLang;
    var all = R.state.shelf.filter(function (s) { return s.lang === lang; });
    var audioCount = all.filter(function (s) { return s.audio === true; }).length;
    var otherLang = lang === 'ko' ? 'en' : 'ko';
    var otherAudioCount = R.state.shelf.filter(function (s) { return s.audio === true && s.lang === otherLang; }).length;
    var audioOnly = !!ui.shelfAudioOnly;
    var list = audioOnly ? all.filter(function (s) { return s.audio === true; }) : all;
    var levels = R.LEVELS[lang];
    var counts = {};
    list.forEach(function (s) {
      var lv = s.level || '';
      counts[lv] = counts[lv] || {};
      counts[lv][s.category] = (counts[lv][s.category] || 0) + 1;
    });
    var extras = Object.keys(counts).filter(function (lv) { return levels.indexOf(lv) < 0; });

    var headRow = '<tr><th>단계</th>' + R.CATEGORIES.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '<th>합계</th></tr>';
    var body = '';
    levels.concat(extras).forEach(function (lv) {
      var rowTotal = 0;
      var cells = R.CATEGORIES.map(function (c) {
        var n = (counts[lv] && counts[lv][c]) || 0;
        rowTotal += n;
        return '<td class="' + (n ? 'n' : 'z') + '">' + (n || '·') + '</td>';
      }).join('');
      body += '<tr><th scope="row">' + (lv || '미지정') + '</th>' + cells + '<td class="total">' + (rowTotal || '·') + '</td></tr>';
    });
    var colTotals = R.CATEGORIES.map(function (c) {
      return list.filter(function (s) { return s.category === c; }).length;
    });
    body += '<tr><th scope="row">합계</th>' + colTotals.map(function (n) {
      return '<td class="total">' + (n || '·') + '</td>';
    }).join('') + '<td class="total">' + list.length + '</td></tr>';

    var groups = R.groupBy(list.slice().sort(function (a, b) {
      return (a.level || 'zz').localeCompare(b.level || 'zz') || a.title.localeCompare(b.title);
    }), function (s) { return s.level || '미지정'; });
    var groupKeys = levels.concat(extras).filter(function (lv) { return groups[lv]; });
    var pagesKnown = list.filter(function (s) { return s.pages > 0; });
    var pagesTotal = R.sum(pagesKnown, function (s) { return s.pages; });

    return '' +
      '<div class="page-head"><div><h2>우리집책장</h2><p>집에 있는 책을 단계·영역별로 세어 두면 다음 책 고르기가 쉬워져요.</p></div>' +
        '<button class="btn primary" data-act="new-shelf">＋ 책장에 추가</button></div>' +
      '<p class="tiny muted" style="margin:-4px 2px 12px">🔍 <b>인터넷에서 책 찾기</b>로 제목·지은이·쪽수를 채우고, <b>단계</b>는 직접 고르면 돼요.</p>' +

      '<div class="card">' +
        '<div class="card-title"><h3>단계 × 영역 표</h3>' +
          '<div class="seg">' +
            '<label><input type="radio" name="shelfLang" value="ko"' + (lang === 'ko' ? ' checked' : '') + ' data-act="shelf-lang"><span>한글</span></label>' +
            '<label><input type="radio" name="shelfLang" value="en"' + (lang === 'en' ? ' checked' : '') + ' data-act="shelf-lang"><span>영어</span></label>' +
          '</div>' +
        '</div>' +
        '<div class="shelf-filters">' +
          '<button type="button" class="filter-chip' + (audioOnly ? ' on' : '') + '" data-act="shelf-audio" aria-pressed="' + (audioOnly ? 'true' : 'false') + '">🎧 오디오 있는 책 <b>' + audioCount + '권</b></button>' +
        '</div>' +
        (audioCount === 0 && otherAudioCount
          ? '<p class="tiny muted shelf-audio-hint">🎧 오디오 있는 책 <b>' + otherAudioCount + '권</b>은 ' + (otherLang === 'en' ? '영어' : '한글') + ' 책장에 있어요. ' +
            '<button type="button" class="link-btn" data-act="shelf-audio-other">' + (otherLang === 'en' ? '영어' : '한글') + ' 책장에서 보기</button></p>'
          : '') +
        (list.length ? '<div class="table-scroll"><table class="matrix"><thead>' + headRow + '</thead><tbody>' + body + '</tbody></table></div>'
          : emptyBox(audioOnly ? '🎧' : '🏠', audioOnly
            ? '이 단계 책 중에는 <b>오디오 있는 책</b>이 아직 없어요. 책장에 담을 때 <b>🎧 우리집에 오디오 있음</b>을 켜 두면 여기에 모여요.'
            : '아직 책장이 비어 있어요. 오른쪽 위 <b>＋ 책장에 추가</b>로 책을 담아 보세요.')) +
        '<p class="tiny muted" style="margin-top:10px">모두 <b>' + R.state.shelf.length + '권</b> · 한글 ' + R.state.shelf.filter(function (s) { return s.lang === 'ko'; }).length + '권 · 영어 ' + R.state.shelf.filter(function (s) { return s.lang === 'en'; }).length + '권' +
          ' · 🎧 오디오 ' + R.state.shelf.filter(function (s) { return s.audio === true; }).length + '권' +
          (function () { var n = R.state.shelf.filter(function (s) { return s.audioMinutes > 0 || (s.lang === 'en' && R.lookupAudioMinutes(s.title) > 0); }).length; return n ? ' (러닝타임 아는 책 ' + n + '권)' : ''; })() +
          (pagesKnown.length ? ' · 쪽수 아는 책 ' + pagesKnown.length + '권 ' + pagesTotal.toLocaleString() + '쪽' : '') + '</p>' +
      '</div>' +

      (groupKeys.length ? '<div class="card">' + groupKeys.map(function (lv) {
        return '<div class="shelf-group"><h4>' + R.esc(lv) + ' <span class="tiny muted">' + groups[lv].length + '권</span></h4><div class="chips">' +
          groups[lv].map(function (s) {
            var meta = [s.category, s.pages ? s.pages + '쪽' : ''].filter(Boolean).join(' · ');
            var am = s.audioMinutes > 0 ? s.audioMinutes : (s.lang === 'en' ? R.lookupAudioMinutes(s.title) : 0);
            var audioBadge = am > 0 ? ' <span class="badge audio">🎧 ' + R.fmtMin(am) + '</span>'
              : (s.audio ? ' <span class="badge audio">🎧 오디오</span>' : '');
            return '<span class="chip">' +
              '<span class="chip-body">' + R.esc(s.title) +
              audioBadge +
              (meta ? ' <span class="tiny muted">' + R.esc(meta) + '</span>' : '') +
              '</span>' +
              '<span class="chip-acts">' +
              '<button data-act="edit-shelf" data-id="' + s.id + '" aria-label="책장 책 수정">✎</button>' +
              '<button data-act="shelf-del" data-id="' + s.id + '" aria-label="책장에서 빼기">✕</button>' +
              '</span></span>';
          }).join('') + '</div></div>';
      }).join('') + '</div>' : '');
  }

  /* ══ 👤 프로필 (한 기기에서 여러 사람) ═════════════════ */

  function profileName() {
    var p = R.activeProfile();
    return (p && p.name) || R.DEFAULT_PROFILE_NAME;
  }

  function profileRowHtml(p, list) {
    return '<div class="prof-row' + (p.active ? ' current' : '') + '">' +
      '<div class="prof-line">' +
        '<input type="text" class="prof-name-in" data-id="' + p.id + '" maxlength="20" value="' + R.esc(p.name) + '" aria-label="프로필 이름">' +
        (p.active
        ? '<span class="pill sky prof-now">지금 사용 중</span>'
        : '<button type="button" class="btn small" data-act="profile-switch" data-id="' + p.id + '">이 프로필로 전환</button>') +
        (list.length > 1
        ? '<button type="button" class="icon-btn" data-act="profile-delete" data-id="' + p.id + '" aria-label="' + R.esc(p.name) + ' 프로필 지우기">🗑</button>'
        : '') +
      '</div>' +
      '<div class="tiny muted prof-meta">책벌레 ' + p.books + '권 · 학습노트 ' + p.study + '건 · 책장 ' + p.shelf + '권</div>' +
    '</div>';
  }

  function profilesSheetHtml() {
    var list = R.profiles();
    var presets = ['아이', '엄마'].filter(function (n) {
      return !list.some(function (p) { return p.name === n; });
    });
    return '<div class="form-grid">' +
      '<p class="tiny muted">프로필마다 <b>읽은 책·듣기·학습노트·책장·목표</b>가 따로 쌓이고, 구글 시트 연결도 따로예요. <b>공용 책 사전</b>만 함께 써요.</p>' +
      '<div class="prof-list">' + list.map(function (p) { return profileRowHtml(p, list); }).join('') + '</div>' +
      '<button type="submit" class="btn block">이름 저장</button>' +
      '<div class="setting-block">' +
        '<h4>＋ 새 프로필</h4>' +
        '<p class="desc tiny muted">따로 기록할 사람을 더해요. 새 프로필은 빈 기록으로 시작해요.</p>' +
        (presets.length ? '<div class="row" style="gap:6px;margin-bottom:8px">' + presets.map(function (n) {
          return '<button type="button" class="btn small" data-act="profile-preset" data-name="' + R.esc(n) + '">' + R.esc(n) + '</button>';
        }).join('') + '</div>' : '') +
        '<div class="row" style="gap:8px">' +
          '<input type="text" id="newProfileName" maxlength="20" placeholder="이름 (예: 엄마)" aria-label="새 프로필 이름">' +
          '<button type="button" class="btn small primary" data-act="profile-add">추가</button>' +
        '</div>' +
        '<p class="tiny muted" style="margin-top:8px">프로필은 ' + R.MAX_PROFILES + '개까지 만들 수 있어요.</p>' +
      '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">닫기</button></div>' +
    '</div>';
  }

  function openProfileSheet() {
    openSheet('프로필 전환·관리', profilesSheetHtml(), 'profiles');
  }

  // 프로필을 바꾸면 필터·동기화 상태도 그 프로필 것으로 다시 잡는다
  function resetSyncForProfile() {
    if (syncState.timer) { clearTimeout(syncState.timer); syncState.timer = 0; }
    syncState.status = 'off';
    syncState.lastError = '';
    var c = syncCfg();
    syncState.lastSyncAt = c.lastSyncAt;
    updateSyncBadge();
    if (R.isSyncReady(c) && c.autoSync) setTimeout(function () { syncPull(true); }, 400);
  }

  function doSwitchProfile(id) {
    var res = R.switchProfile(id);
    if (!res.ok) { toast(res.message || '프로필을 바꾸지 못했어요'); return; }
    ui.bookFilter = { q: '', lang: '', status: '', level: '', category: '' };
    ui.bwQ = '';
    ui.bwLastQ = '';
    ui.bwLastArea = '';
    ui.bwFindOpen = false;
    ui.bwListQ = '';
    ui.bwListLevel = '';
    ui.bwTake = 20;
    ui.bwDate = R.todayStr();
    ui.shelfLang = 'ko';
    wlResetDraft();
    ui.studyDate = R.todayStr();
    ui.studyMode = 'day';
    ui.weekStart = R.weekStart(R.todayStr());
    ui.monthCursor = R.monthKey(R.todayStr());
    ui.yearCursor = R.academicYearOf(R.todayStr());
    ui.compare.code = '';
    ui.compare.url = '';
    ui.compare.name = '';
    ui.studyMonth = R.monthKey(R.todayStr());
    noteCache = {};
    noteSkipCapture = false;
    resetSyncForProfile();
    closeSheet();
    render();
    toast('"' + res.name + '" 프로필로 바꿨어요');
  }

  /* ══ 🤝 친구 비교 ═════════════════════
     코드·링크로만 주고받는다(서버 없음). 담는 것은 숫자와 최근 읽은 책의
     종류·제목·지은이·단계·쪽수·ISBN 뿐이다. */

  function fmtCompareWhen(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return R.fmtDateShort(R.toDateStr(d));
  }

  function cmpRow(label, mine, theirs, unit) {
    var max = Math.max(Number(mine) || 0, Number(theirs) || 0, 1);
    var wm = mine ? Math.max(6, Math.round(mine / max * 100)) : 0;
    var wt = theirs ? Math.max(6, Math.round(theirs / max * 100)) : 0;
    function txt(v) {
      var n = Number(v) || 0;
      return n ? n.toLocaleString() + (unit || '') : '0' + (unit || '');
    }
    return '<div class="cmp-row">' +
      '<span class="k">' + label + '</span>' +
      '<span class="cmp-track me"><i style="width:' + wm + '%"></i></span>' +
      '<span class="v">' + txt(mine) + '</span>' +
      '<span class="cmp-track you"><i style="width:' + wt + '%"></i></span>' +
      '<span class="v">' + txt(theirs) + '</span>' +
    '</div>';
  }

  function cmpPctRow(label, mine, theirs) {
    var wm = R.clamp(Number(mine) || 0, 0, 100);
    var wt = R.clamp(Number(theirs) || 0, 0, 100);
    return '<div class="cmp-row">' +
      '<span class="k">' + label + '</span>' +
      '<span class="cmp-track me"><i style="width:' + wm + '%"></i></span>' +
      '<span class="v">' + Math.round(wm) + '%</span>' +
      '<span class="cmp-track you"><i style="width:' + wt + '%"></i></span>' +
      '<span class="v">' + Math.round(wt) + '%</span>' +
    '</div>';
  }

  function cmpLegendHtml(youName) {
    return '<div class="cmp-legend">' +
      '<span class="me" style="display:inline-flex;align-items:center;gap:4px"><i></i>나</span>' +
      '<span class="you" style="display:inline-flex;align-items:center;gap:4px"><i></i>' + R.esc(youName || '친구') + '</span>' +
    '</div>';
  }

  function cmpGroupsHtml(mine, pal, youName) {
    return '<div class="cmp-group">' +
        '<div class="cmp-group-title">이번 주</div>' +
        cmpRow('권수', mine.week.books, pal.week.books, '권') +
        cmpRow('쪽수', mine.week.pages, pal.week.pages, '쪽') +
        cmpRow('영어 듣기', mine.week.enMin, pal.week.enMin, '분') +
      '</div>' +
      '<div class="cmp-group">' +
        '<div class="cmp-group-title">이번 달</div>' +
        cmpRow('권수', mine.month.books, pal.month.books, '권') +
        cmpRow('쪽수', mine.month.pages, pal.month.pages, '쪽') +
        cmpRow('영어 듣기', mine.month.enMin, pal.month.enMin, '분') +
      '</div>' +
      '<div class="cmp-group">' +
        '<div class="cmp-group-title">독서 나무 진행률</div>' +
        cmpPctRow('한글나무', mine.treePct.ko, pal.treePct.ko) +
        cmpPctRow('영어나무', mine.treePct.en, pal.treePct.en) +
      '</div>';
  }

  function cmpFriendBooksHtml(pal, fi) {
    var list = pal.recentBooks || [];
    return '<div class="cmp-group">' +
      '<div class="cmp-group-title">' + R.esc(pal.name) + '님이 최근 읽은 책 <span class="tiny muted">' + list.length + '권</span></div>' +
      (list.length
        ? '<div class="cmp-books">' + list.map(function (b, bi) {
          var meta = [R.LANGS[b.kind], b.level, b.pages ? b.pages + '쪽' : '', b.author].filter(Boolean).join(' · ');
          return '<div class="cmp-book">' +
            '<div style="min-width:0">' +
              '<div class="t">' + R.esc(b.title) + '</div>' +
              '<div class="m">' + R.esc(meta) + '</div>' +
            '</div>' +
            '<button type="button" class="btn small" data-act="cmp-add-shelf" data-fi="' + fi + '" data-bi="' + bi + '">＋ 내 책장</button>' +
          '</div>';
        }).join('') + '</div>'
        : '<p class="tiny muted">아직 완료한 책이 없어요.</p>') +
    '</div>';
  }

  function myCompareCardHtml(mine) {
    var name = mine.name;
    var share = '';
    if (ui.compare.code) {
      share = '<div class="cmp-share">' +
        '<div class="field"><label for="cmpCode">비교 코드</label>' +
          '<textarea id="cmpCode" readonly rows="3" class="cmp-code" aria-label="내 비교 코드">' + R.esc(ui.compare.code) + '</textarea>' +
        '</div>' +
        '<div class="field"><label for="cmpLink">링크</label>' +
          '<input type="text" id="cmpLink" readonly value="' + R.esc(ui.compare.url) + '" aria-label="내 비교 링크">' +
        '</div>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button type="button" class="btn small primary" data-act="cmp-copy-link">🔗 링크 복사</button>' +
          '<button type="button" class="btn small" data-act="cmp-copy-code">📋 코드 복사</button>' +
          (typeof navigator !== 'undefined' && navigator.share ? '<button type="button" class="btn small" data-act="cmp-share">📲 보내기</button>' : '') +
        '</div>' +
        '<p class="tiny muted" style="margin-top:8px">친구가 이 링크를 열면 <b>친구로 저장할까요?</b> 하고 물어봐요. 카카오톡·문자 아무 데나 보내면 돼요.</p>' +
      '</div>';
    }
    return '<div class="card cmp-mine">' +
      '<div class="card-title"><h3>내 기록 <span class="tiny muted">이 숫자와 책 목록이 친구에게 보여요</span></h3>' +
        '<button type="button" class="btn primary small" data-act="cmp-make">📤 내 비교 코드·링크 만들기</button></div>' +
      '<div class="field"><label for="cmpName">친구에게 보일 이름 <span class="help">(아이 이름 대신 애칭도 좋아요)</span></label>' +
        '<input type="text" id="cmpName" maxlength="20" value="' + R.esc(name) + '" placeholder="예: 아이, 엄마">' +
      '</div>' +
      '<div class="cmp-own">' +
        '<div class="cmp-box"><div class="k">이번 주</div><div class="v">' + mine.week.books + '권</div><div class="s">' + mine.week.pages.toLocaleString() + '쪽 · 영어 듣기 ' + R.fmtMinShort(mine.week.enMin) + '</div></div>' +
        '<div class="cmp-box"><div class="k">이번 달</div><div class="v">' + mine.month.books + '권</div><div class="s">' + mine.month.pages.toLocaleString() + '쪽 · 영어 듣기 ' + R.fmtMinShort(mine.month.enMin) + '</div></div>' +
        '<div class="cmp-box"><div class="k">전체</div><div class="v">' + (mine.total.koBooks + mine.total.enBooks) + '권</div><div class="s">한글 ' + mine.total.koBooks + ' · 영어 ' + mine.total.enBooks + ' · ' + mine.total.pages.toLocaleString() + '쪽</div></div>' +
        '<div class="cmp-box"><div class="k">독서 나무</div><div class="v">' + mine.treePct.ko + '%</div><div class="s">영어나무 ' + mine.treePct.en + '%</div></div>' +
      '</div>' +
      share +
      '<p class="tiny muted" style="margin-top:10px">비교 카드에는 <b>이번 주·이번 달 기록, 전체 권수·쪽수, 나무 진행률, 최근 읽은 책 20권의 제목·지은이·단계·쪽수</b>만 담겨요. 읽은 날짜·별점·메모는 담기지 않아요.</p>' +
    '</div>';
  }

  function viewCompare() {
    var mine = compareMine();
    var list = R.friends();
    var cards = list.map(function (f, fi) {
      var pal = f.payload;
      return '<article class="card cmp-card">' +
        '<div class="cmp-head">' +
          '<div><h3>🤝 ' + R.esc(pal.name) + '</h3>' +
            '<span class="tiny muted">' + (fmtCompareWhen(pal.updatedAt) ? fmtCompareWhen(pal.updatedAt) + ' 기준 · ' : '') + '최근 읽은 책 ' + pal.recentBooks.length + '권</span></div>' +
          '<button type="button" class="icon-btn" data-act="cmp-del" data-fi="' + fi + '" aria-label="' + R.esc(pal.name) + ' 카드 지우기">🗑</button>' +
        '</div>' +
        cmpLegendHtml(pal.name) +
        '<div class="cmp-groups">' + cmpGroupsHtml(mine, pal, pal.name) + '</div>' +
        cmpFriendBooksHtml(pal, fi) +
        '<button type="button" class="link-btn cmp-refresh" data-act="cmp-add">친구가 보낸 새 코드로 바꾸기</button>' +
      '</article>';
    }).join('');

    return '' +
      '<div class="page-head"><div><h2>🤝 친구 비교</h2><p>같은 앱을 쓰는 친구와 이번 주·이번 달 기록·독서 나무·최근 읽은 책을 나란히 비교해요.</p></div>' +
        '<div class="row" style="gap:8px">' +
          '<button type="button" class="btn" data-act="cmp-add">＋ 친구 추가</button>' +
        '</div>' +
      '</div>' +
      myCompareCardHtml(mine) +
      (cards || '<div class="card"><div class="card-title"><h3>친구 카드</h3><span class="hint">0명</span></div>' +
        emptyBox('🤝', '아직 저장한 친구 카드가 없어요.<br><b>＋ 친구 추가</b>로 친구가 보낸 코드나 링크를 붙여 넣어 보세요.' +
          '<br><span class="tiny muted">내 코드를 먼저 만들어 친구에게 보내도 돼요.</span>') + '</div>') +
      '<div class="card"><p class="tiny muted">🔒 친구 카드에는 숫자와 책 정보만 담겨요. 내 기록은 <b>내가 코드를 만들어 보낸 사람</b>에게만 보이고, 이 앱 운영자나 서버로는 아무것도 가지 않아요. 받은 카드는 이 기기 브라우저에만 저장돼요.</p></div>';
  }

  function compareMine() {
    var name = String(ui.compare.name || '').trim();
    return R.buildComparePayload({ name: name || profileName() });
  }

  function makeCompareCode() {
    var name = ui.compare.name || profileName();
    var payload = R.buildComparePayload({ name: name });
    ui.compare.code = R.compareEncode(payload);
    ui.compare.url = R.compareUrl(ui.compare.code);
    render();
    toast('비교 코드와 링크를 만들었어요');
  }

  function copyText(text, okMsg) {
    function done() { toast(okMsg || '복사했어요'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { /* 무시 */ }
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done();
        else toast('복사하지 못했어요. 코드를 길게 눌러 복사해 주세요');
      } catch (e) {
        toast('복사하지 못했어요. 코드를 길게 눌러 복사해 주세요');
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  function compareAddSheetHtml() {
    return '<div class="form-grid">' +
      '<div class="field"><label for="cmpIn">친구가 보낸 코드나 링크</label>' +
        '<textarea id="cmpIn" name="compareInput" rows="4" placeholder="RP1:… 또는 https://jamsusim.github.io/reading-portfolio/?compare=…"></textarea>' +
        '<p class="tiny muted">친구가 카카오톡·문자로 보낸 <b>링크</b>를 그대로 붙여 넣어도 돼요.</p>' +
      '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">취소</button></div>' +
      '<button type="submit" class="btn primary block">친구 카드 저장</button>' +
    '</div>';
  }

  function incomingCardHtml(p) {
    var mine = compareMine();
    return '<div class="form-grid">' +
      '<input type="hidden" name="compareCode" value="' + R.esc(ui.compare.incomingCode) + '">' +
      '<div class="cmp-head"><div><h3>🤝 ' + R.esc(p.name) + '</h3>' +
        '<span class="tiny muted">' + (fmtCompareWhen(p.updatedAt) ? fmtCompareWhen(p.updatedAt) + ' 기준' : '친구가 보낸 카드') + '</span></div></div>' +
      cmpLegendHtml(p.name) +
      '<div class="cmp-groups">' + cmpGroupsHtml(mine, p, p.name) + '</div>' +
      '<p class="tiny muted">저장하면 <b>친구 비교</b> 탭에 이 카드가 남아요. 친구가 새 코드를 보내면 그때 바꿀 수 있어요. 읽은 날짜·메모·별점은 담겨 있지 않아요.</p>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-act="close-sheet">닫기</button>' +
        '<button type="submit" class="btn primary">친구로 저장</button></div>' +
    '</div>';
  }

  function openIncomingCompare(raw) {
    var dec = R.compareDecode(raw);
    if (!dec.ok) return false;
    ui.compare.incoming = dec.payload;
    ui.compare.incomingCode = dec.code || raw;
    setTab('compare');
    openSheet('🤝 친구 비교 카드가 도착했어요', incomingCardHtml(dec.payload), 'compare-incoming');
    return true;
  }

  // 앱을 열 때 주소에 compare=… 가 있으면 저장할지 물어본다
  function initCompareFromUrl() {
    if (typeof location === 'undefined') return false;
    var raw = R.compareFromUrl(location.search) || R.compareFromUrl(location.hash);
    if (!raw) return false;
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', (location.pathname || '') + (location.hash || ''));
      }
    } catch (e) { /* 무시 */ }
    if (!openIncomingCompare(raw)) {
      setTab('compare');
      toast(R.compareDecode(raw).message || '비교 카드를 읽지 못했어요');
      return false;
    }
    return true;
  }

  /* ══ 설정·백업 ════════════════════════ */

  /* ── 설정에서 키를 저장한 직후: 연결 시험을 자동으로 돌리고, 방금 찾던 책이 있으면
     책벌레 탭으로 돌아가 그 검색을 바로 이어서 찾아 결과를 보여 준다 ── */

  // 책벌레 입력 화면에서 마지막으로 찾던 검색어·영역이 남아 있으면 돌려준다 (없으면 null)
  function pendingBwResume() {
    var typed = String(ui.bwQ || '').trim();
    var q = typed || String(ui.bwLastQ || '').trim();
    if (!q) return null;
    var area = typed ? bwArea() : (ui.bwLastArea || bwArea());
    if (['ko', 'en', 'focus', 'passive'].indexOf(area) < 0) area = 'en';
    return { q: q, area: area };
  }

  // 책벌레 탭으로 돌아가 입력 화면에서 그 검색을 다시 실행한다
  function resumePendingBwSearch(pending, fromKeySave) {
    if (!pending || !pending.q) return;
    ui.bwArea = pending.area;
    bwPrefSave('area', pending.area);
    ui.bwSub = 'input';
    bwPrefSave('sub', 'input');
    ui.bwQ = pending.q;
    ui.bwEntry = null;
    ui.bwFindOpen = false;
    setTab('books');
    // 주소 해시(#settings)도 책벌레로 맞춰 둔다 — 안 그러면 아래 메뉴에서 설정을 다시 눌러도 hashchange 가 안 일어난다
    try {
      var curHash = String(location.hash || '').replace(/^#/, '');
      if (TABS.indexOf(curHash) >= 0 && curHash !== 'books' && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', (location.pathname || '') + (location.search || '') + '#books');
      }
    } catch (e) { /* 무시 */ }
    bwSearch();
    if (fromKeySave) {
      toast(R.normIsbn(pending.q)
        ? '✅ 연결 성공! 방금 ISBN을 바로 찾았어요'
        : '✅ 연결 성공! 방금 찾던 검색을 바로 이어서 찾았어요');
    }
  }

  // 국립중앙도서관 연결 시험 — '연결 시험' 버튼과 인증키 저장 직후 자동 확인이 같이 쓴다.
  // 돌려주는 값: Promise<{ ok, found, title }>
  function runNlTest(keyOverride, opts) {
    var O = opts || {};
    var nlOut = $('#nlCertResult');
    var nlKey = R.normNlCert(keyOverride || '') || R.loadNlCert();
    var nlUrl = R.nlSeojiUrl(nlKey, { title: '지하 100층짜리 집' });
    if (!nlUrl) {
      if (nlOut) nlOut.textContent = '먼저 인증키를 저장해 주세요.';
      if (!O.quiet) toast('인증키를 먼저 저장해 주세요');
      return Promise.resolve({ ok: false, found: false, reason: 'nokey' });
    }
    if (nlOut) nlOut.textContent = '연결 확인 중…';
    return fetchJson(nlUrl).then(function (data) {
      var found = R.parseNlSeoji(data, '지하 100층짜리 집');
      if (found.length) {
        if (nlOut) {
          nlOut.innerHTML = '✅ 연결됐어요 · ' + found.length + '권 찾음 (예: ' + R.esc(found[0].title) +
            (found[0].pages ? ' · ' + found[0].pages + '쪽' : '') + ')';
        }
        if (!O.quiet) toast('국립중앙도서관이 연결됐어요');
        return { ok: true, found: true, title: found[0].title };
      }
      if (nlOut) nlOut.textContent = '⚠️ 주소는 열리지만 결과가 비어 있어요. 인증키를 확인해 주세요.';
      return { ok: true, found: false };
    }).catch(function () {
      if (nlOut) nlOut.textContent = '❌ 연결하지 못했어요. 인증키와 인터넷 연결을 확인해 주세요.';
      return { ok: false, found: false };
    });
  }

  // Google Books 연결 시험 — '연결 시험' 버튼과 API 키 저장 직후 자동 확인이 같이 쓴다.
  // 돌려주는 값: Promise<{ ok, found, title, code }>
  function runGBooksTest(keyOverride, opts) {
    var O = opts || {};
    var gbOut = $('#gbooksKeyResult');
    var gbIn = $('#gbooksKey');
    var gbKey = R.normGBooksKey(keyOverride || (gbIn ? gbIn.value : '')) || R.loadGBooksKey();
    if (!gbKey) {
      if (gbOut) gbOut.textContent = '먼저 API 키를 넣고 저장해 주세요.';
      if (!O.quiet) toast('API 키를 먼저 저장해 주세요');
      return Promise.resolve({ ok: false, found: false, reason: 'nokey' });
    }
    if (gbOut) gbOut.textContent = '연결 확인 중…';
    return fetchJson(R.googleBooksIsbnUrl('9781529097160', gbKey)).then(function (data) {
      var gbFound = R.parseGoogleBooks(data);
      if (gbFound.length) {
        if (gbOut) {
          gbOut.innerHTML = '✅ 연결 성공! 예: "' + R.esc(gbFound[0].title) + '" 찾았어요.' +
            (gbFound[0].pages ? ' (' + gbFound[0].pages + '쪽)' : '');
        }
        if (!O.quiet) toast('Google Books가 연결됐어요');
        return { ok: true, found: true, title: gbFound[0].title };
      }
      if (gbOut) gbOut.textContent = '⚠️ 연결은 됐지만 시험용 책을 찾지 못했어요. 잠시 뒤 다시 시험해 보거나 키를 확인해 주세요.';
      if (!O.quiet) toast('연결은 됐어요 · 결과가 비어 있어요');
      return { ok: true, found: false };
    }).catch(function (err) {
      var gbMsg = String(err && err.message || '');
      var gbCode = (/http (\d+)/.exec(gbMsg) || [])[1] * 1 || 0;
      var gbText;
      if (gbCode === 400 || gbCode === 403) {
        gbText = '❌ API 키가 올바르지 않거나 Google Cloud Console에서 Books API가 사용 설정되지 않았어요. (HTTP ' + gbCode + ')';
      } else if (gbCode === 429) {
        gbText = '❌ 호출 한도를 넘었어요(HTTP 429). 잠시 뒤나 내일 다시 시도해 주세요.';
      } else if (gbMsg === 'timeout') {
        gbText = '❌ 연결 시간이 너무 길어요. 인터넷 연결을 확인해 주세요.';
      } else {
        gbText = '❌ 연결하지 못했어요. 인터넷 연결과 API 키를 확인해 주세요.';
      }
      if (gbOut) gbOut.textContent = gbText;
      if (!O.quiet) toast(gbCode === 400 || gbCode === 403 ? 'API 키를 확인해 주세요' : gbCode === 429 ? '호출 한도를 넘었어요' : '연결하지 못했어요');
      return { ok: false, found: false, code: gbCode };
    });
  }

  // 설정 화면의 '국립중앙도서관 책 정보' 카드 — 인증키는 이 기기 저장소에만 둔다
  function nlCertCardHtml() {
    var key = R.loadNlCert();
    return '<div class="card">' +
      '<div class="card-title"><h3>🇰🇷 국립중앙도서관 책 정보 <span class="tiny muted">(한글책)</span></h3>' +
        '<span class="hint">' + (key ? '연결됨' : '연결 안 됨') + '</span></div>' +
      '<p class="desc tiny muted">한글책 <b>제목</b>과 책 뒤쪽 <b>ISBN 바코드</b>로 제목·지은이·출판사·쪽수를 찾아 채워요. 인증키는 <b>이 기기에만</b> 저장되고 백업 파일·시트에는 들어가지 않아요.</p>' +
      '<form data-form="nl-settings" novalidate>' +
        '<div class="field"><label for="nlCert">국립중앙도서관 API 인증키</label>' +
          '<input type="text" id="nlCert" name="certKey" autocomplete="off" spellcheck="false" placeholder="영문·숫자로 된 인증키를 붙여넣기" value="' + R.esc(key) + '">' +
        '</div>' +
        '<div class="row" style="gap:8px;margin-top:8px">' +
          '<button type="submit" class="btn small primary">저장</button>' +
          '<button type="button" class="btn small" data-act="test-nl">연결 시험</button>' +
          (key ? '<button type="button" class="link-btn" data-act="clear-nl">지우기</button>' : '') +
        '</div>' +
        '<div class="tiny muted" id="nlCertResult" style="margin-top:6px"></div>' +
      '</form>' +
      '<details class="net-help">' +
        '<summary>인증키 넣는 법</summary>' +
        '<ol>' +
          '<li>국립중앙도서관 <b>Open API</b>에서 신청해 승인받은 인증키를 복사해요.</li>' +
          '<li>위 칸에 붙여넣고 <b>저장</b>을 누르면 끝이에요. 앱을 다시 열거나 폰을 꺼도 이 기기에는 그대로 남아요.</li>' +
          '<li><b>연결 시험</b>을 눌러 ‘연결됐어요’가 나오면 준비 완료예요.</li>' +
        '</ol>' +
      '</details>' +
    '</div>';
  }

  // 설정 화면의 'Google Books 책 정보' 카드 — 영어책 검색용 개인 API 키. 키는 이 기기 저장소에만 둔다
  function gbooksKeyCardHtml() {
    var key = R.loadGBooksKey();
    return '<div class="card">' +
      '<div class="card-title"><h3>📘 Google Books 책 정보 <span class="tiny muted">(영어책)</span></h3>' +
        '<span class="hint">' + (key ? '연결됨' : '연결 안 됨') + '</span></div>' +
      '<p class="desc tiny muted">영어책 <b>제목</b>과 책 뒤쪽 <b>ISBN 바코드</b>로 제목·지은이·출판사·쪽수를 찾아 채워요. 내 개인 키를 넣으면 나만 쓰는 한도라 ‘사용량 제한(429)’에 덜 걸려요. <b>API 키는 이 기기에만 저장되고 백업 파일·시트·GitHub에는 들어가지 않아요.</b></p>' +
      '<form data-form="gbooks-settings" novalidate>' +
        '<div class="field"><label for="gbooksKey">Google Books API 키</label>' +
          '<input type="text" id="gbooksKey" name="gbooksKey" autocomplete="off" spellcheck="false" placeholder="AIza... 로 시작하는 API 키 붙여넣기" value="' + R.esc(key) + '">' +
        '</div>' +
        '<div class="row" style="gap:8px;margin-top:8px">' +
          '<button type="submit" class="btn small primary">저장</button>' +
          '<button type="button" class="btn small" data-act="test-gbooks">연결 시험</button>' +
          (key ? '<button type="button" class="link-btn" data-act="clear-gbooks">지우기</button>' : '') +
        '</div>' +
        '<div class="tiny muted" id="gbooksKeyResult" style="margin-top:6px"></div>' +
      '</form>' +
      '<details class="net-help">' +
        '<summary>무료 API 키 발급받는 법 (1분)</summary>' +
        '<ol>' +
          '<li><b>console.cloud.google.com</b> 에 접속해 구글 계정으로 로그인하고 <b>프로젝트 만들기</b>를 눌러요 (이름은 아무거나, 예: book-search).</li>' +
          '<li>왼쪽 <b>API 및 서비스 → 라이브러리</b>에서 <b>Books API</b>를 검색해 <b>사용</b>을 누르면 사용 설정돼요.</li>' +
          '<li><b>API 및 서비스 → 사용자 인증 정보 → + 사용자 인증 정보 만들기 → API 키</b>를 눌러요.</li>' +
          '<li>나온 <b>AIza...</b> 키를 복사해 위 칸에 붙여넣고 <b>저장</b> → <b>연결 시험</b>을 누르면 끝! 하루 무료 한도 안에서 이 앱 전용으로 써요.</li>' +
        '</ol>' +
      '</details>' +
    '</div>';
  }

  // 설정 화면의 '구글 시트 실시간 동기화' 카드
  function syncCardHtml() {
    var c = syncCfg();
    var ready = R.isSyncReady(c);
    var cls = !ready ? 'off' : syncState.busy ? 'busy' : syncState.status === 'error' ? 'error' : 'on';
    return '<div class="card sync-card">' +
        '<div class="card-title"><h3>구글 시트 실시간 동기화 <span class="tiny muted">(폰·PC 연동)</span></h3>' +
          '<span class="sync-status ' + cls + '" id="syncStatus">' + R.esc(syncStatusText()) + '</span></div>' +
        '<p class="desc tiny muted">폰에서 적은 기록이 구글 시트를 거친 뒤 PC에도 나타나고, PC에서 적은 기록은 폰에도 나타나요. 주소와 암호는 <b>이 기기에만</b> 저장되고 동기화에는 기록과 목표만 오른다요.</p>' +
        '<form data-form="sync-settings" novalidate>' +
          '<div class="field"><label for="syncUrl">웹 앱 주소</label>' +
            '<input type="url" id="syncUrl" name="syncUrl" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="' + R.esc(c.url) + '">' +
          '</div>' +
          '<div class="field" style="margin-top:10px"><label for="syncPin">동기화 암호 (PIN)</label>' +
            '<input type="password" id="syncPin" name="syncPin" autocomplete="new-password" spellcheck="false" placeholder="' + (c.pin ? '저장된 암호를 쓰려면 비워 두세요' : '앱스 스크립트에 적은 암호') + '">' +
            (c.pin ? '<p class="tiny muted" id="syncPinHint">암호가 저장돼 있어요. 바꿀 때만 새로 적으면 됩니다.</p>' : '') +
          '</div>' +
          '<label class="switch-row" style="margin-top:10px">' +
            '<input type="checkbox" id="syncAuto" name="autoSync"' + (c.autoSync ? ' checked' : '') + '>' +
            '<span>자동 동기화 <span class="tiny muted">(기록을 더할 때마다 시트로 보내기)</span></span>' +
          '</label>' +
          '<div class="row" style="gap:8px;margin-top:12px">' +
            '<button type="submit" class="btn small primary">연결 시험 및 불러오기</button>' +
            (ready ? '<button type="button" class="btn small" data-act="sync-push">지금 시트로 보내기</button>' : '') +
            (ready ? '<button type="button" class="link-btn danger" data-act="sync-disconnect">연결 해제</button>' : '') +
          '</div>' +
          '<div class="tiny muted" id="syncResult" style="margin-top:8px"></div>' +
        '</form>' +
        '<details class="net-help">' +
          '<summary>구글 시트와 연결하는 법 (3단계)</summary>' +
          '<ol>' +
            '<li>기록 시트를 열어 <b>확장 프로그램 → Apps Script</b>를 누르고, 받은 <b>sheet-sync.gs</b> 내용을 전부 붙여 넣어요. 맨 위 <b>SYNC_PIN</b> 을 나만 아는 암호로 바꾸고 저장해요.</li>' +
            '<li><b>배포 → 새 배포</b>에서 유형 <b>웹 앱</b>, 실행 <b>나</b>, 액세스 <b>모든 사용자</b>로 배포하고 나온 주소(<b>…/exec</b>)를 복사해요.</li>' +
            '<li>위 <b>웹 앱 주소</b>와 같은 암호를 넣고 <b>연결 시험 및 불러오기</b>를 누르면 끝! 시트에 books·listening·studyLogs·shelf·settings 탭이 자동으로 생겨요.</li>' +
          '</ol>' +
          '<p class="tiny muted" style="margin-top:6px">처음 연결할 때 시트가 비어 있으면 이 기기 기록을 올려 둡니다. 코드를 고쳤다면 배포 관리에서 <b>새 버전</b>으로 다시 배포해야 바뀐 내용이 반영돼요.</p>' +
          '<p class="tiny muted" style="margin-top:4px">시트에 직접 적어 둔 다른 탭(예: 손으로 만든 기록장)은 자동으로 합쳐지지 않아요. 그 기록을 앱으로 가져오려면 <b>파일에서 가져오기</b>로 한 번 넣어 주세요.</p>' +
        '</details>' +
      '</div>';
  }

  function viewSettings() {
    var s = R.state.settings;
    var c = R.counts();
    var updated = R.state.updatedAt ? new Date(R.state.updatedAt) : null;
    var updatedTxt = updated ? updated.getFullYear() + '-' +
      (updated.getMonth() + 1) + '-' + updated.getDate() + ' ' +
      (updated.getHours() < 10 ? '0' : '') + updated.getHours() + ':' +
      (updated.getMinutes() < 10 ? '0' : '') + updated.getMinutes() : '아직 없음';

    return '' +
      '<div class="page-head"><div><h2>설정·백업</h2><p>목표를 정하고, 기록을 파일로 내려받아 안전하게 보관하세요.</p></div></div>' +

      '<div class="data-split">' +
        '<div>' +
          '<form class="card" data-form="goals" novalidate>' +
            '<div class="card-title"><h3>독서 목표</h3><span class="hint">나무 열매가 여기서 채워져요</span></div>' +
            '<div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
              '<div class="field"><label for="goalKo">한글책 목표(권)</label><input type="number" id="goalKo" name="goalKo" inputmode="numeric" min="1" max="100000" value="' + s.goalKo + '"></div>' +
              '<div class="field"><label for="goalEn">영어책 목표(권)</label><input type="number" id="goalEn" name="goalEn" inputmode="numeric" min="1" max="100000" value="' + s.goalEn + '"></div>' +
            '</div>' +
            '<button type="submit" class="btn primary block" style="margin-top:12px">목표 저장</button>' +
          '</form>' +

          '<div class="card">' +
            '<div class="card-title"><h3>👤 프로필</h3>' +
              '<button type="button" class="link-btn" data-act="open-profiles">전환·관리</button></div>' +
            '<p class="desc tiny muted" style="margin-bottom:8px">지금은 <b>' + R.esc(profileName()) + '</b> 프로필로 기록하고 있어요(모두 ' + R.profiles().length + '개). 프로필마다 읽은 책·학습노트·책장·목표·시트 연결이 따로 쌓여요.</p>' +
            '<form data-form="profile" novalidate class="row" style="gap:8px">' +
              '<input type="text" name="profile" maxlength="20" placeholder="예: 아이" value="' + R.esc(profileName()) + '" style="flex:1;min-width:120px" aria-label="프로필 이름">' +
              '<button type="submit" class="btn">이름 저장</button>' +
            '</form>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-title"><h3>✏️ 학습 항목·학습계획</h3>' +
              '<button type="button" class="link-btn" data-act="goto-study" data-val="cats">항목 관리</button></div>' +
            '<p class="desc tiny muted">학습노트·학습계획·분석에 쓰는 항목(과목)의 이름·색을 바꾸거나 직접 추가·삭제할 수 있어요.</p>' +
            '<div class="row" style="gap:8px;flex-wrap:wrap">' +
              '<button type="button" class="btn small" data-act="goto-study" data-val="plan">📅 학습계획 세우기</button>' +
              '<button type="button" class="btn small" data-act="goto-study" data-val="result">📈 결과분석</button>' +
              '<button type="button" class="btn small" data-act="goto-study" data-val="analysis">📊 포트폴리오 분석</button>' +
            '</div>' +
          '</div>' +

          syncCardHtml() +

          sharedCardHtml() +

          nlCertCardHtml() +

          gbooksKeyCardHtml() +

          '<div class="card">' +
            '<div class="card-title"><h3>인터넷 책 검색 연결 <span class="tiny muted">(선택)</span></h3>' +
              '<span class="hint">' + (s.bookSearchProxyUrl ? '연결됨' : '연결 안 됨') + '</span></div>' +
            '<p class="desc tiny muted">책 추가 창과 <b>우리집책장 → 책장에 추가</b> 창의 <b>🔍 인터넷에서 책 찾기</b>는 영어책을 바로 찾아요. 한글책까지 찾으려면 네이버 책 검색을 감싼 주소를 붙여 넣어 주세요. 주소는 이 기기에만 저장됩니다.</p>' +
            '<form data-form="net-settings" novalidate>' +
              '<div class="field"><label for="netProxy">한글책 검색 주소</label>' +
                '<input type="url" id="netProxy" name="proxyUrl" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec" value="' + R.esc(s.bookSearchProxyUrl) + '">' +
              '</div>' +
              '<div class="row" style="gap:8px;margin-top:8px">' +
                '<button type="submit" class="btn small primary">저장</button>' +
                '<button type="button" class="btn small" data-act="test-proxy">연결 시험</button>' +
                (s.bookSearchProxyUrl ? '<button type="button" class="link-btn" data-act="clear-proxy">지우기</button>' : '') +
              '</div>' +
              '<div class="tiny muted" id="netProxyResult" style="margin-top:6px"></div>' +
            '</form>' +
            '<details class="net-help">' +
              '<summary>한글책 검색 연결하는 법</summary>' +
              '<ol>' +
                '<li>네이버 <b>개발자센터</b>에서 ‘검색’ API를 신청해 Client ID·Secret을 받아요.</li>' +
                '<li>구글 <b>앱스 스크립트</b>에 안내받은 코드를 붙이고 ‘웹 앱’으로 배포해요(실행: 나, 액세스: 모든 사용자).</li>' +
                '<li>배포하며 나온 주소(<b>…/exec</b>)를 위 칸에 붙여 넣고 <b>연결 시험</b>을 눌러요.</li>' +
              '</ol>' +
            '</details>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="card">' +
            '<div class="card-title"><h3>기록 현황</h3><span class="hint">마지막 저장 ' + updatedTxt + '</span></div>' +
            '<div class="data-counts">' +
              '<div class="dc"><div class="k">책벌레</div><div class="v">' + c.books + '권</div></div>' +
              '<div class="dc"><div class="k">듣기</div><div class="v">' + c.listening + '건</div></div>' +
              '<div class="dc"><div class="k">학습노트</div><div class="v">' + c.study + '건</div></div>' +
              '<div class="dc"><div class="k">책장</div><div class="v">' + c.shelf + '건</div></div>' +
              '<div class="dc"><div class="k">책 정보</div><div class="v">' + (c.catalog + R.catalog().length) + '권</div></div>' +
            '</div>' +
            '<div class="stack" style="gap:8px">' +
              '<button class="btn block" data-act="export-json">JSON으로 내려받기 <span class="tiny muted">(이 프로필만)</span></button>' +
              '<button class="btn block" data-act="export-full-json">전체 프로필 백업 <span class="tiny muted">(모든 프로필 한 번에)</span></button>' +
              '<button class="btn block" data-act="export-csv">CSV로 내려받기 <span class="tiny muted">(엑셀에서 열기)</span></button>' +
              '<label class="btn block" style="cursor:pointer">파일에서 가져오기<input type="file" id="importFile" accept=".json,.csv,text/csv,application/json" hidden></label>' +
              '<label class="btn block" style="cursor:pointer">책 목록(카탈로그) 가져오기 <span class="tiny muted">제목만 채우기</span><input type="file" id="catalogFile" accept=".json,.csv,text/csv,application/json" hidden></label>' +
            '</div>' +
            '<p class="tiny muted" style="margin-top:10px">CSV는 <b>날짜·구분·책 제목·지은이·출판사·단계·쪽수·시간·메모</b> 같은 머리글을 알아서 찾아 읽어요. 이미 있는 기록과 똑같은 줄은 건너뜁니다.</p>' +
            '<p class="tiny muted" style="margin-top:8px">책 정보 <b>' + (c.catalog + R.catalog().length) + '권</b>이 제목 자동완성에 쓰여요. 책벌레·책장에 담긴 책은 저절로 쌓이고, 전에 쓰던 책 목록(제목·단계·쪽수)을 파일로 넣으면 바로 찾아집니다. 기록은 바뀌지 않아요.' +
              (R.sharedCatalogInfo().count ? ' 공용 책 사전에서 받은 책도 함께 쓰고 있어요.' : '') +
              ' 한글책 베스트 <b>' + R.krBestInfo().count + '권</b>(ISBN ' + R.krBestInfo().isbn + '권)은 기본으로 들어 있어 책 뒤 바코드만 찍어도 바로 찾아요.' + '</p>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-title"><h3>연습용 데이터</h3></div>' +
            '<p class="desc tiny muted" style="margin-bottom:10px">화면을 미리 둘러볼 때만 써 보세요. 가상의 책 제목으로 채워집니다.</p>' +
            '<div class="stack" style="gap:8px">' +
              '<button class="btn block" data-act="demo">데모 데이터 채우기</button>' +
              '<button class="btn danger block" data-act="reset-all">모든 기록 지우기</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-title"><h3>아이폰 홈 화면에 추가하기</h3></div>' +
        '<ol class="install-steps">' +
          '<li>사파리에서 이 페이지를 엽니다.</li>' +
          '<li>아래쪽 <b>공유</b> 버튼(□↑)을 누릅니다.</li>' +
          '<li><b>홈 화면에 추가</b>를 선택하고 이름을 정합니다.</li>' +
          '<li>홈 화면의 아이콘으로 앱처럼 열 수 있어요.</li>' +
        '</ol>' +
        '<div class="notice soft" style="margin-top:12px">기록은 이 브라우저(이 기기)에 저장돼요. 폰·PC를 함께 쓰려면 위의 <b>구글 시트 실시간 동기화</b>를 연결하거나 JSON 파일로 내려받아 옮겨 주세요. 사파리에서 <b>방문 기록 지우기</b>를 하면 기록도 지워질 수 있으니 가끔 꼭 백업해 주세요.</div>' +
        '<p class="tiny muted" style="margin-top:12px">버전 2.2 · 책벌레(한글·영어·집중듣기·흘려듣기 영역 탭 · 영상 카탈로그 검색·그대로 추가 · 원클릭 입력 · 읽은책목록·형광펜 · My기록(집중듣기·영어책·한글책·흘려듣기 · 목표 기준선) · 도전!) · 듣기 기록 · 📝 학습노트 쓰기(달력·책벌레 불러오기·사진·글자 모양·시간 버튼)·보기(일·주·월·년) · 📊 통계(한 날 vs 안 한 날·월별 누적·내 독서 기록·단계별 분석표) · 영어 5종 세분화 · 한자 · 책 바로 입력 · 📷 바코드 스캔·ISBN 찾기 · 인터넷에서 책 찾기 · 우리집책장(쪽수·인터넷 찾기·🎧 오디오) · 구글 시트 동기화 · 🌐 공용 책 사전 · 👤 프로필 분리 · 🤝 친구 비교 · 백업</p>' +
      '</div>';
  }

  /* ══ 이벤트 ═══════════════════════════ */

  function onClick(e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) { hideBookSuggest(); return; }
    var act = btn.getAttribute('data-act');

    if (act === 'close-sheet') { closeSheet(); return; }

    /* ── 🎮 퀘스트 · 타이머 · 보물상자 · 캠스터디 ── */
    if (act === 'ext-banner-close') { ui.extBanner = null; render(); return; }
    if (act === 'qt-start') { qtStart(btn.getAttribute('data-cat'), btn.getAttribute('data-quest') || ''); return; }
    if (act === 'qt-claim-quest') { qtOpenFinishSheet('record', btn.getAttribute('data-id') || ''); return; }
    if (act === 'qt-pause') {
      var qtt = qt.timer;
      if (!qtt) return;
      if (qtt.running) { qtPauseTimer(false); toast('⏸ 잠시 멈췄어요. 준비되면 이어서 하세요'); }
      else if (qtt.pausedByCam) { toast('자리에 돌아오면 저절로 이어져요'); }
      else { qtt.startedAt = Date.now(); qtt.running = true; qtStartTick(); qtUpdateTimerDom(); toast('▶ 이어서 시작!'); }
      return;
    }
    if (act === 'qt-finish') { qtOpenFinishSheet('timer'); return; }
    if (act === 'qt-discard') {
      if (!qt.timer) return;
      if (!confirm('타이머를 그만둘까요? 지금까지의 시간은 기록되지 않아요.')) return;
      qtStopTimer(); render(); toast('타이머를 그만뒀어요');
      return;
    }
    if (act === 'qt-finish-commit') { qtFinishCommit(btn); return; }
    if (act === 'qt-photo-pick') { var qpi = $('#qtPhotoInput'); if (qpi) qpi.click(); return; }
    if (act === 'qt-photo-del') {
      var qpIdx = Number(btn.getAttribute('data-i'));
      if (qt.finish && qt.finish.photos) {
        qt.finish.photos.splice(qpIdx, 1);
        var qpStrip = $('#qtPhotos');
        if (qpStrip) qpStrip.innerHTML = qtPhotosHtml();
      }
      return;
    }
    if (act === 'qt-add-min') { ui.questAddMin = Number(btn.getAttribute('data-val')) || 20; render(); return; }
    if (act === 'qt-add-study') {
      var selC = $('#qtAddCat');
      var catAdd = selC ? selC.value : (ui.questAddCat || '');
      var ares = R.questAdd(R.todayStr(), { cat: catAdd, targetMin: ui.questAddMin || 20 });
      if (!ares.ok) { toast(ares.message || '퀘스트를 추가하지 못했어요'); return; }
      saveOrWarn(); render();
      toast('📋 오늘의 퀘스트에 담았어요: ' + R.catLabelOf(ares.quest.cat) + ' ' + ares.quest.targetMin + '분');
      return;
    }
    if (act === 'qt-routine-apply') {
      var rres = R.questApplyRoutine(R.todayStr());
      if (rres.added) { saveOrWarn(); render(); toast('✨ 기본 루틴 ' + rres.added + '개를 담았어요!' + (rres.skipped ? ' (이미 있던 ' + rres.skipped + '개는 그대로)' : '')); }
      else { toast('기본 루틴 4개가 이미 오늘 퀘스트에 있어요'); }
      return;
    }
    if (act === 'qt-habit-add') {
      var hres = R.questAdd(R.todayStr(), { habit: true, label: btn.getAttribute('data-label') || '' });
      if (!hres.ok) { toast(hres.message || '습관 퀘스트를 담지 못했어요'); return; }
      saveOrWarn(); render(); toast('☀️ 습관 퀘스트를 담았어요');
      return;
    }
    if (act === 'qt-habit-add-custom') {
      var hIn = $('#qtHabitInput');
      var hVal = String(hIn ? hIn.value : (ui.questHabit || '')).trim();
      var hres2 = R.questAdd(R.todayStr(), { habit: true, label: hVal });
      if (!hres2.ok) { toast(hres2.message || '습관 퀘스트를 담지 못했어요'); return; }
      ui.questHabit = '';
      saveOrWarn(); render(); toast('☀️ 습관 퀘스트를 담았어요');
      return;
    }
    if (act === 'qt-habit-done') { qtOpenFinishSheet('habit', btn.getAttribute('data-id') || ''); return; }
    if (act === 'qt-quest-del') {
      var qdid = btn.getAttribute('data-id') || '';
      if (!confirm('이 퀘스트를 오늘 목록에서 뺄까요?')) return;
      R.questRemove(R.todayStr(), qdid);
      saveOrWarn(); render(); toast('퀘스트를 뺐어요');
      return;
    }
    if (act === 'qt-time-mode') {
      var tm = btn.getAttribute('data-val') === 'now' ? 'now' : 'carry';
      R.questSetTimeMode(tm); saveOrWarn(); render();
      toast(tm === 'now' ? '⚡ 바로 쓰기 모드! 모은 게임시간을 바로 쓸 수 있어요' : '📅 오늘 모은 시간은 내일부터 쓸 수 있어요');
      return;
    }
    if (act === 'qt-spend-open') {
      var qIsoS = R.todayStr();
      if (R.questGameMinutes(qIsoS) <= 0) {
        toast(R.questGameMinutesLocked(qIsoS) > 0 ? '⏳ 오늘 모은 게임시간은 내일부터 쓸 수 있어요' : '아직 쓸 수 있는 게임시간이 없어요');
        return;
      }
      openSheet('🎮 게임시간 쓰기', qtSpendSheetHtml(), 'quest-spend');
      return;
    }
    if (act === 'qt-spend-quick') {
      var smIn = $('#qtSpendMin');
      if (smIn) smIn.value = btn.getAttribute('data-m') || '';
      return;
    }
    if (act === 'qt-chest-open') { qtChestReveal(); return; }
    if (act === 'qt-reward-done') { qtRewardClose(true); return; }
    if (act === 'qt-chests-open') { if (!qtRewardModalOpen()) toast('열어 둔 보물상자가 없어요'); return; }
    if (act === 'qt-coupon-use') {
      var cid = btn.getAttribute('data-id') || '';
      var cq = (R.questState().coupons || []).filter(function (x) { return x.id === cid; })[0];
      if (!cq) return;
      if (cq.kind === 'time' && !R.questTimeUsable(cq, R.todayStr())) { toast('⏳ 오늘 모은 게임시간은 내일부터 쓸 수 있어요'); return; }
      if (!confirm('「' + cq.label + '」 쿠폰을 사용할까요?\n사용 완료로 바뀌고 기록에 남아요.')) return;
      var ures = R.questUseCoupon(cid, R.todayStr());
      if (!ures.ok) { toast(ures.message || '쿠폰을 사용하지 못했어요'); return; }
      saveOrWarn(); render(); toast(ures.message || '쿠폰을 사용했어요');
      return;
    }
    if (act === 'qt-shop-buy') {
      var sid = btn.getAttribute('data-id') || '';
      var shopIt = (R.questState().shop || []).filter(function (x) { return x.id === sid; })[0];
      if (!shopIt) return;
      if (!confirm('🪙 ' + shopIt.cost + '코인으로 「' + shopIt.label + '」을(를) 바꿀까요?')) return;
      var bres = R.questBuyShop(sid);
      if (!bres.ok) { toast(bres.message || '교환하지 못했어요'); return; }
      saveOrWarn(); render(); toast('🛒 「' + shopIt.label + '」을(를) 쿠폰 보관함에 넣었어요!');
      return;
    }
    if (act === 'qt-settings-open') { openSheet('🎁 보물상자 보상 설정', qtRewardEditorHtml(), 'quest-rewards'); return; }
    if (act === 'qt-shop-edit') { openSheet('🛒 보상 상점 편집', qtShopEditorHtml(), 'quest-shop'); return; }
    if (act === 'qt-reward-addrow') {
      var rr = $('#qtRewardRows'); if (rr) rr.insertAdjacentHTML('beforeend', qtRewardRowHtml({ emoji: '🎟️', label: '', kind: 'ticket', amount: 1, weight: 5 }));
      return;
    }
    if (act === 'qt-shop-addrow') {
      var sr = $('#qtShopRows'); if (sr) sr.insertAdjacentHTML('beforeend', qtShopRowHtml({ emoji: '🎁', label: '', kind: 'time', amount: 10, cost: 10 }));
      return;
    }
    if (act === 'qt-row-del') {
      var qrow = btn.closest('.qt-edit-row');
      if (qrow && qrow.parentNode) qrow.parentNode.removeChild(qrow);
      return;
    }
    if (act === 'qt-cert-open') { openSheet('🏆 책걸이 상장 발급', qtCertFormHtml(), 'quest-cert'); return; }
    if (act === 'qt-cert-print') { qtCertPrint(btn.getAttribute('data-id') || ''); return; }
    if (act === 'qt-cert-image') { qtCertImage(btn.getAttribute('data-id') || ''); return; }
    if (act === 'qt-cert-del') {
      var cDid = btn.getAttribute('data-id') || '';
      if (!confirm('이 상장을 상장함에서 지울까요? (받은 보상은 그대로예요)')) return;
      R.questRemoveCertificate(cDid); saveOrWarn(); render(); toast('상장을 상장함에서 지웠어요');
      return;
    }
    if (act === 'qt-cam-toggle') {
      if (qtCam.on) { qtCamStop(); render(); toast('👀 캠스터디를 껐어요'); }
      else { qtCamStart(); }
      return;
    }

    /* ── 프로필 ── */
    if (act === 'open-profiles') { openProfileSheet(); return; }
    if (act === 'profile-switch') { doSwitchProfile(btn.getAttribute('data-id')); return; }
    if (act === 'profile-delete') {
      var delProfId = btn.getAttribute('data-id');
      var profName = '이 프로필';
      R.profiles().forEach(function (p) { if (p.id === delProfId) profName = p.name; });
      if (!confirm('"' + profName + '" 프로필과 그 안의 기록을 지울까요? 되돌릴 수 없어요.')) return;
      var delRes = R.deleteProfile(delProfId);
      if (!delRes.ok) { toast(delRes.message || '지우지 못했어요'); return; }
      bingoDropStore(delProfId);
      wlResetDraft();
      resetSyncForProfile();
      render();
      openSheet('프로필 전환·관리', profilesSheetHtml(), 'profiles');
      toast('"' + profName + '" 프로필을 지웠어요');
      return;
    }
    if (act === 'profile-preset') {
      var presetEl = $('#newProfileName');
      if (presetEl) { presetEl.value = btn.getAttribute('data-name') || ''; presetEl.focus(); }
      return;
    }
    if (act === 'profile-add') {
      var newNameEl = $('#newProfileName');
      var newName = newNameEl ? String(newNameEl.value || '') : '';
      var addRes = R.addProfile(newName);
      if (!addRes.ok) { toast(addRes.message || '프로필을 만들지 못했어요'); if (newNameEl) newNameEl.focus(); return; }
      ui.bookFilter = { q: '', lang: '', status: '', level: '', category: '' };
      ui.bwQ = '';
      ui.bwLastQ = '';
      ui.bwLastArea = '';
      ui.bwFindOpen = false;
      ui.bwListQ = '';
      ui.bwListLevel = '';
      ui.bwTake = 20;
      ui.bwDate = R.todayStr();
      ui.compare.code = '';
      ui.compare.url = '';
      ui.compare.name = '';
      wlResetDraft();
      noteCache = {};
      resetSyncForProfile();
      closeSheet();
      render();
      toast('"' + addRes.name + '" 프로필을 만들었어요. 이제 이 프로필로 기록해요');
      return;
    }

    /* ── 친구 비교 ── */
    if (act === 'cmp-make') { makeCompareCode(); return; }
    if (act === 'cmp-copy-code') {
      if (!ui.compare.code) { toast('먼저 비교 코드를 만들어 주세요'); return; }
      copyText(ui.compare.code, '비교 코드를 복사했어요');
      return;
    }
    if (act === 'cmp-copy-link') {
      if (!ui.compare.url) { toast('먼저 비교 코드를 만들어 주세요'); return; }
      copyText(ui.compare.url, '비교 링크를 복사했어요');
      return;
    }
    if (act === 'cmp-share') {
      if (!ui.compare.url) { toast('먼저 비교 코드를 만들어 주세요'); return; }
      try {
        navigator.share({ title: '독서 비교 카드', text: (ui.compare.name || profileName()) + '의 독서 기록 비교 카드예요', url: ui.compare.url });
      } catch (e) { copyText(ui.compare.url, '비교 링크를 복사했어요'); }
      return;
    }
    if (act === 'cmp-add') {
      openSheet('친구 비교 카드 추가', compareAddSheetHtml(), 'compare-add');
      return;
    }
    if (act === 'cmp-del') {
      var delFi = Number(btn.getAttribute('data-fi'));
      var fr = R.friends()[delFi];
      if (!fr) return;
      if (!confirm('"' + fr.name + '" 카드를 지울까요? 다시 받으면 언제든 저장할 수 있어요.')) return;
      R.removeFriend(fr.name);
      render();
      toast('친구 카드를 지웠어요');
      return;
    }
    if (act === 'cmp-add-shelf') {
      var fi = Number(btn.getAttribute('data-fi'));
      var bi = Number(btn.getAttribute('data-bi'));
      var fList = R.friends();
      var fBook = fList[fi] && fList[fi].payload.recentBooks[bi];
      if (!fBook) return;
      var sRes = R.addToShelf(fBook);
      if (!sRes.ok) { toast(sRes.message || '책장에 담지 못했어요'); return; }
      if (sRes.added) { render(); }
      toast(sRes.message);
      return;
    }

    if (act === 'ac-pick') {
      fillFromCatalog(acState.items[Number(btn.getAttribute('data-i'))]);
      hideBookSuggest();
      return;
    }

    if (act === 'net-search') { netSearch(); return; }
    if (act === 'net-close') { netReset(); return; }
    if (act === 'net-pick') { netPick(btn.getAttribute('data-i')); return; }

    if (act === 'scan-isbn') { scanState.target = ''; openScanner(); return; }
    if (act === 'isbn-lookup') { lookupIsbn(); return; }

    if (act === 'sync-push') { syncPush(false); return; }
    if (act === 'sync-disconnect') { syncDisconnect(); return; }

    if (act === 'shared-refresh') {
      if (!sharedUrl()) { toast('공용 책 사전 주소를 먼저 저장해 주세요'); var su = $('#sharedUrl'); if (su) su.focus(); return; }
      var outShared = $('#sharedResult');
      if (outShared) outShared.textContent = '공용 책 사전에서 목록을 받는 중…';
      refreshSharedCatalog(false).then(function (ok) {
        var o = $('#sharedResult');
        if (o) o.textContent = ok ? sharedStatusText() : (sharedState.error || '받지 못했어요');
      });
      return;
    }
    if (act === 'shared-clear') {
      if (!confirm('이 기기에 받아 둔 공용 책 사전 목록을 지울까요? 주소는 그대로 두고, 다음에 다시 받을 수 있어요.')) return;
      R.clearSharedCatalog();
      sharedState.count = 0;
      sharedState.fetchedAt = '';
      render();
      toast('받아 둔 공용 책 목록을 지웠어요');
      return;
    }

    if (act === 'test-proxy') {
      var out = $('#netProxyResult');
      var purl = R.proxySearchUrl(R.state.settings.bookSearchProxyUrl, '해리 포터');
      if (!purl) {
        if (out) out.textContent = '먼저 주소를 저장해 주세요.';
        toast('주소를 먼저 저장해 주세요');
        return;
      }
      if (out) out.textContent = '연결 확인 중…';
      fetchProxy(purl).then(function (data) {
        var items = R.parseNaverProxy(data);
        if (items.length) {
          if (out) out.innerHTML = '✅ 연결됐어요 · ' + items.length + '권 찾음 (예: ' + R.esc(items[0].title) + ')';
          toast('한글책 검색이 연결됐어요');
        } else if (data && data.error) {
          if (out) out.textContent = '⚠️ 주소는 열리지만 책을 못 찾았어요: ' + String(data.error).slice(0, 100);
        } else {
          if (out) out.textContent = '⚠️ 주소는 열리지만 결과가 비어 있어요. 네이버 키와 배포 설정을 확인해 주세요.';
        }
      }).catch(function () {
        if (out) out.textContent = '❌ 연결하지 못했어요. 주소와 공개 범위(모든 사용자)를 확인해 주세요.';
      });
      return;
    }
    if (act === 'clear-proxy') {
      R.state.settings.bookSearchProxyUrl = '';
      saveOrWarn(); render(); toast('한글책 검색 연결을 비웠어요');
      return;
    }

    if (act === 'test-nl') { runNlTest(); return; }
    if (act === 'clear-nl') {
      if (!confirm('이 기기에 저장한 국립중앙도서관 인증키를 지울까요?')) return;
      R.saveNlCert('');
      render();
      toast('국립중앙도서관 인증키를 지웠어요');
      return;
    }

    if (act === 'test-gbooks') { runGBooksTest(); return; }
    if (act === 'clear-gbooks') {
      if (!confirm('이 기기에 저장한 Google Books API 키를 지울까요?')) return;
      R.clearGBooksKey();
      render();
      toast('Google Books API 키를 지웠어요');
      return;
    }

    if (act === 'new-book') {
      openSheet('책 추가', bookFormHtml(null), 'book-new');
      return;
    }
    /* ── 책벌레: 영역 바 · 서브 탭 ── */
    if (act === 'bw-area') {
      var bwv = btn.getAttribute('data-val');
      if ((bwv === 'ko' || bwv === 'en' || bwv === 'focus' || bwv === 'passive') && bwv !== ui.bwArea) {
        ui.bwArea = bwv;
        bwPrefSave('area', bwv);
        ui.bwQ = '';
        ui.bwLastQ = '';
        ui.bwLastArea = '';
        ui.bwFindOpen = false;
        ui.bwListQ = '';
        ui.bwListLevel = '';
        ui.bwTake = 20;
        ui.bwWhen = 'all';
        ui.bwFrom = '';
        ui.bwTo = '';
        ui.bwTodayOpen = false;
        ui.bwTipOpen = false;
        ui.bwEntry = null;
        ui.bwPassiveAudio = false;
        bwState.items = []; bwState.local = []; bwState.remote = []; bwState.loading = false; bwState.seq += 1;
        bwBulkReset();
        render();
      }
      return;
    }
    if (act === 'bw-shelf') { setTab('shelf'); return; }
    if (act === 'bw-sub') {
      var bws = btn.getAttribute('data-val');
      if (['input', 'list', 'my', 'treasure', 'goal'].indexOf(bws) >= 0 && bws !== ui.bwSub) {
        ui.bwSub = bws;
        bwPrefSave('sub', bws);
        ui.bwFindOpen = false;
        ui.bwListQ = '';
        ui.bwListLevel = '';
        ui.bwEntry = null;
        bwBulkReset();
        render();
      }
      return;
    }
    if (act === 'bw-goto-list') {
      ui.bwSub = 'list'; bwPrefSave('sub', 'list'); render(); return;
    }
    if (act === 'bw-when') {
      ui.bwWhen = btn.getAttribute('data-val') || 'all';
      if (ui.bwWhen === 'range' && !ui.bwFrom && !ui.bwTo) {
        ui.bwFrom = R.shiftDays(R.todayStr(), -6);
        ui.bwTo = R.todayStr();
      }
      render();
      return;
    }
    if (act === 'bw-today') { ui.bwTodayOpen = !ui.bwTodayOpen; render(); return; }
    if (act === 'bw-tip') { ui.bwTipOpen = !ui.bwTipOpen; render(); return; }
    if (act === 'bw-go-goal') { ui.bwSub = 'goal'; bwPrefSave('sub', 'goal'); render(); return; }
    if (act === 'bw-finish') {
      var fid = btn.getAttribute('data-id');
      var fb = R.state.books.filter(function (b) { return b.id === fid; })[0];
      if (!fb) return;
      fb.status = 'done';
      fb.date = R.todayStr();
      if (!saveOrWarn()) return;
      render();
      toast('다 읽은 책으로 옮겼어요! 이제 쪽수·권수에 잡혀요');
      return;
    }
    if (act === 'bw-cert') { bwPrintCert(btn.getAttribute('data-n')); return; }
    if (act === 'bw-date') {
      var dv = btn.getAttribute('data-val');
      ui.bwDate = dv === 'yesterday' ? R.shiftDays(R.todayStr(), -1) : R.todayStr();
      render();
      return;
    }
    if (act === 'bw-search') { bwSearch(); return; }
    if (act === 'bw-scan') {
      // 바코드를 찍으면 입력 화면 검색칸으로 ISBN이 들어오고 바로 찾아 준다
      scanState.target = 'bw';
      openScanner();
      return;
    }
    if (act === 'bw-min') {
      ui.bwListen.minutes = Math.max(0, Math.round(Number(btn.getAttribute('data-n')) || 0));
      render();
      return;
    }
    if (act === 'bw-add') {
      var bwi = Number(btn.getAttribute('data-i'));
      var bwd = bwi >= 0 ? bwState.items[bwi] : null;
      if (bwIsBook()) {
        if (!bwd && !String(ui.bwQ || '').trim()) return;
        var srcA = bwd || { title: String(ui.bwQ || '').trim(), lang: bwArea() };
        var langA = srcA.lang === 'en' ? 'en' : (srcA.lang === 'ko' ? 'ko' : bwArea());
        var levelA = bwPickedLevel(srcA);
        var nextA = Object.assign({}, srcA, { lang: langA, level: levelA });
        // 단계를 모르는 책은 담기 직전에 한 번만 묻는다 (모르면 '그냥 담기')
        var metaA = R.matchCatalogMeta(srcA.title, langA) || {};
        if (!levelA && !metaA.level) { bwAskLevel(nextA, langA); return; }
        bwSaveBook(nextA);
      } else {
        bwSaveListen(bwd ? bwd.title : String(ui.bwQ || '').trim());
      }
      return;
    }
    if (act === 'bw-open') {
      var oi = Number(btn.getAttribute('data-i'));
      var od = oi >= 0 ? bwState.items[oi] : null;
      if (!od) return;
      bwOpenEntry(od, bwArea());
      return;
    }
    if (act === 'bw-listen-raw') {
      // 목록에 없는 새 제목도 막히지 않게 — 검색어를 제목으로 입력칸을 열어 단계·영역·시간·평점을 고르게 한다
      var rawQ = String(ui.bwQ || '').trim();
      if (!rawQ) return;
      bwOpenEntry({ title: rawQ }, bwArea() === 'passive' ? 'passive' : 'focus');
      return;
    }
    /* ── My기록: 목표 기준선 · 월별 보기 기준 ── */
    if (act === 'bwmy-metric') {
      var mArea = bwArea();
      var mVal = btn.value;
      if (bwMetricsOf(mArea).some(function (x) { return x[0] === mVal; })) {
        bwMetricSet(mArea, mVal);
        ui.bwMyBaseEdit = '';
        render();
      }
      return;
    }
    if (act === 'bwmy-base-edit') {
      ui.bwMyBaseEdit = bwArea();
      render();
      var firstBase = $('#bwMyBaseForm input');
      if (firstBase && firstBase.focus) { try { firstBase.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }
      return;
    }
    if (act === 'bwmy-base-close') {
      ui.bwMyBaseEdit = '';
      render();
      return;
    }
    if (act === 'bwmy-base-save') {
      var sArea = bwArea();
      var sMetric = bwMetricOf(sArea);
      var sArr = [];
      for (var bi = 0; bi < 12; bi++) sArr.push(0);
      $$('#bwMyBaseForm input[data-bwmy-base]').forEach(function (inp) {
        var idxB = Number(inp.getAttribute('data-bwmy-base'));
        if (idxB >= 0 && idxB < 12) sArr[idxB] = Math.max(0, Math.round(Number(inp.value) || 0));
      });
      if (!bwBaseSave(sArea, sMetric, sArr)) { toast('목표 기준선을 저장하지 못했어요'); return; }
      ui.bwMyBaseEdit = '';
      render();
      toast('우리 목표 기준선을 저장했어요');
      return;
    }
    if (act === 'bwmy-base-clear') {
      var cArea = bwArea();
      var cMetric = bwMetricOf(cArea);
      var cArr = [];
      for (var ci = 0; ci < 12; ci++) cArr.push(0);
      bwBaseSave(cArea, cMetric, cArr);
      render();
      toast('목표 기준선을 비웠어요');
      return;
    }
    if (act === 'bw-passive-audio') {
      if (bwEntryActive('passive')) {
        ui.bwEntry.media = ui.bwEntry.media === 'audio' ? '' : 'audio';
        render();
      } else {
        ui.bwPassiveAudio = !ui.bwPassiveAudio;
        render();
      }
      return;
    }
    if (act === 'bw-entry-cancel') {
      ui.bwEntry = null;
      render();
      return;
    }
    if (act === 'bw-entry-yesterday') {
      if (!ui.bwEntry) return;
      bwEntrySyncFromDom();
      ui.bwEntry.date = R.shiftDays(R.todayStr(), -1);
      render();
      return;
    }
    if (act === 'bw-entry-edit') {
      bwEditEntry(btn.getAttribute('data-kind') || 'book', btn.getAttribute('data-id'));
      return;
    }
    if (act === 'bw-entry-info') {
      bwEntryInfo();
      return;
    }
    if (act === 'bw-entry-save') {
      bwEntrySave(btn.getAttribute('data-status') || 'done', btn.getAttribute('data-shelf') === '1' || btn.getAttribute('data-shelf') === 'true');
      return;
    }
    if (act === 'bw-rate') {
      if (!ui.bwEntry) return;
      bwEntrySyncFromDom();
      var rv = Number(btn.getAttribute('data-v')) || 0;
      ui.bwEntry.rating = (ui.bwEntry.rating === rv) ? 0 : rv;
      render();
      return;
    }
    if (act === 'bw-eq') {
      if (!ui.bwEntry) return;
      bwEntrySyncFromDom();
      ui.bwEntry.minutes = R.clamp((Number(ui.bwEntry.minutes) || 0) + (Number(btn.getAttribute('data-n')) || 0), 0, 1440);
      bwEntryPaintTime();
      return;
    }
    if (act === 'bw-eq-reset') {
      if (!ui.bwEntry) return;
      ui.bwEntry.minutes = 0;
      bwEntryPaintTime();
      return;
    }
    if (act === 'bw-eq-all') {
      if (!ui.bwEntry || !(Number(ui.bwEntry.audioMinutes) > 0)) return;
      ui.bwEntry.minutes = Number(ui.bwEntry.audioMinutes);
      bwEntryPaintTime();
      return;
    }
    if (act === 'bw-tq') {
      ui.bwListen.minutes = R.clamp((Number(ui.bwListen.minutes) || 0) + (Number(btn.getAttribute('data-n')) || 0), 0, 1440);
      bwPaintListenTime();
      return;
    }
    if (act === 'bw-tq-reset') {
      ui.bwListen.minutes = 0;
      bwPaintListenTime();
      return;
    }
    if (act === 'audio-find') { audioFindClick(); return; }
    if (act === 'bw-level-pick') { bwPickLevel(btn.getAttribute('data-val') || ''); return; }
    if (act === 'bw-fast-add') {
      var ft = $('#bwFastTitle'), fl = $('#bwFastLevel'), fp = $('#bwFastPages');
      var ftitle = ft ? String(ft.value || '').trim() : '';
      if (!ftitle) { toast('책 제목을 적어 주세요'); if (ft) ft.focus(); return; }
      var areaF = bwArea();
      var isbnF = R.normIsbn(ui.bwQ) || R.normIsbn(ftitle);
      bwSaveBook({
        title: ftitle,
        lang: areaF === 'en' ? 'en' : 'ko',
        level: fl ? fl.value : '',
        pages: fp ? (Number(fp.value) || 0) : 0,
        isbn: isbnF || ''
      });
      return;
    }
    if (act === 'bw-direct') {
      var bwa = bwArea();
      if (bwa === 'ko' || bwa === 'en') {
        openSheet('책 추가', bookFormHtml({
          lang: bwa, title: String(ui.bwQ || ''), series: '', author: '', publisher: '',
          pages: '', level: '', category: '', status: 'done', rating: 0, date: bwDate(), memo: ''
        }), 'book-new');
      } else {
        openSheet('듣기 기록 추가', listenFormHtml({
          type: bwa === 'passive' ? 'passive' : 'focus', minutes: ui.bwListen.minutes || 20,
          title: String(ui.bwQ || ''), date: bwDate(), rating: 0, memo: ''
        }), 'listen-new');
      }
      return;
    }
    if (act === 'bw-find') {
      ui.bwFindOpen = !ui.bwFindOpen;
      if (!ui.bwFindOpen) ui.bwFindQ = '';
      render();
      return;
    }
    if (act === 'bw-pick-title') {
      ui.bwQ = btn.getAttribute('data-val') || '';
      ui.bwFindOpen = false;
      render();
      return;
    }
    if (act === 'bw-import') { bwOpenImport(); return; }
    if (act === 'bw-import-add') {
      var im = bwImport.items[Number(btn.getAttribute('data-i'))];
      if (!im) return;
      var madeBook = bwNewBook(im);
      if (!madeBook) return;
      bwImport.added[R.titleKey(im.title) + '|' + (im.lang || '')] = 1;
      var imList = $('#bwImportList');
      if (imList) imList.innerHTML = bwImportList();
      render();
      toast('담았어요! 학습노트에서 불러올 수 있어요');
      return;
    }
    if (act === 'bw-again') {
      var rid = btn.getAttribute('data-id');
      var rsrc = R.state.books.filter(function (b) { return b.id === rid; })[0];
      if (!rsrc) return;
      var rcopy = R.normBook(Object.assign({}, rsrc, { id: undefined, date: bwDate(), status: 'done', extId: '', extSig: '' }));
      R.state.books.push(rcopy);
      if (!saveOrWarn()) return;
      render();
      toast(R.fmtDateShort(rcopy.date) + ' 날짜로 한 번 더 담았어요');
      return;
    }
    if (act === 'bw-hl') {
      var hid = btn.getAttribute('data-id');
      var hbk = R.state.books.filter(function (b) { return b.id === hid; })[0];
      if (!hbk) return;
      hbk.highlight = !hbk.highlight;
      saveOrWarn();
      if (ui.tab === 'books' && ui.bwSub === 'list' && bwIsBook()) refreshBwList();
      else render();
      toast(hbk.highlight ? '형광펜을 칠했어요' : '형광펜을 지웠어요');
      return;
    }
    if (act === 'bw-more') {
      ui.bwTake = Math.max(20, (ui.bwTake || 20) + 100);
      refreshBwList();
      return;
    }
    /* ── v71: 목록 체크 → 선택한 날짜로 일괄 입력 ── */
    if (act === 'bw-bulk-date') {
      ui.bwBulkDate = btn.getAttribute('data-val') || '';
      refreshBwBulkUi();
      return;
    }
    if (act === 'bw-bulk-clear') {
      bwBulk.ids = {};
      refreshBwBulkUi();
      return;
    }
    if (act === 'bw-bulk-apply') { bwBulkApply(); return; }
    if (act === 'goto-stats') { setTab('stats'); return; }
    if (act === 'goto-study') {
      var gv = btn.getAttribute('data-val') || 'write';
      ui.studyPane = STUDY_PANES.some(function (p) { return p[0] === gv; }) ? gv : 'write';
      setTab('study');
      return;
    }
    /* ── 정렬 (읽은책목록) ── */
    if (act === 'book-sort') {
      ui.bookSort = btn.getAttribute('data-val') || 'recent';
      if (ui.tab === 'books' && ui.bwSub === 'list') refreshBwList();
      else render();
      return;
    }
    /* ── 📚 책 목록 ── */
    if (act === 'list-wish') {
      var lw = listState.items[Number(btn.getAttribute('data-i'))];
      if (!lw) return;
      var wres = R.toggleWish(lw);
      saveOrWarn();
      refreshList();
      toast(wres.on ? '🛒 찜에 담았어요 · 도서관 갈 때 모아 볼 수 있어요' : '찜을 풀었어요');
      return;
    }
    if (act === 'list-read') {
      var lr = listState.items[Number(btn.getAttribute('data-i'))];
      if (!lr) return;
      openSheet('읽은 책 기록', bookFormHtml({
        lang: lr.lang === 'en' ? 'en' : 'ko', title: lr.title, series: '',
        author: lr.author, publisher: lr.publisher, pages: '', level: lr.level,
        category: R.CATEGORIES.indexOf(lr.category) >= 0 ? lr.category : '',
        status: 'done', rating: 0, date: R.todayStr(), memo: '', isbn: lr.isbn
      }), 'book-new');
      return;
    }
    if (act === 'list-shelf') {
      var ls = listState.items[Number(btn.getAttribute('data-i'))];
      if (!ls) return;
      openSheet('책장에 책 추가', shelfFormHtml({
        lang: ls.lang === 'en' ? 'en' : 'ko', title: ls.title, author: ls.author,
        pages: '', level: ls.level, category: '', isbn: ls.isbn, audio: false
      }), 'shelf-new');
      return;
    }
    if (act === 'list-more') {
      ui.listLimit += 60;
      refreshList();
      return;
    }
    if (act === 'list-wish-only') {
      ui.listFilter.wish = !ui.listFilter.wish;
      ui.listLimit = 60;
      render();
      return;
    }
    if (act === 'list-reset') {
      ui.listFilter = { q: '', lang: 'ko', level: '', wish: false };
      var stReset = bingoStore();
      if (stReset.libFilter.length) { stReset.libFilter = []; bingoSave(); }
      ui.listLimit = 60;
      render();
      return;
    }
    /* ── 📚 책 목록: 베스트 · 위클리 · 🎯 빙고판 (v72) ── */
    if (act === 'list-sub') {
      var subVal = btn.getAttribute('data-val') || 'best';
      var stSub = bingoStore();
      stSub.sub = (subVal === 'weekly' || subVal === 'bingo') ? subVal : 'best';
      bingoSave();
      render();
      return;
    }
    if (act === 'lib-filter') {
      var libVal = btn.getAttribute('data-val') || '';
      var stLib = bingoStore();
      if (!libVal) stLib.libFilter = [];
      else if (stLib.libFilter.indexOf(libVal) >= 0) stLib.libFilter = stLib.libFilter.filter(function (n) { return n !== libVal; });
      else stLib.libFilter = stLib.libFilter.concat([libVal]);
      ui.listLimit = 60;
      bingoSave();
      render();
      return;
    }
    if (act === 'list-bingo') {
      var lbk = listState.items[Number(btn.getAttribute('data-i'))];
      if (!lbk) return;
      var lbkey = R.titleKey(lbk.title);
      if (bingoSelHas(bingoStore(), lbkey)) {
        bingoDelSel(lbkey);
        refreshList();
        toast('빙고 담기에서 뺐어요');
      } else {
        var lbres = bingoAddSel(lbk);
        if (lbres.full) { toast('빙고는 25권까지 담아요 · 빙고판에서 먼저 빼 주세요'); return; }
        if (lbres.already) { toast('이미 빙고에 담긴 책이에요'); return; }
        refreshList();
        toast('🎯 빙고에 담았어요 (' + bingoStore().sel.length + '/25) · 🎯 빙고판에서 채워 보세요');
      }
      return;
    }
    if (act === 'wl-add') { wlAddFromForm(); return; }
    if (act === 'wl-bulk-add') { wlBulkAdd(); return; }
    if (act === 'wl-read') { wlToggleRead(btn.getAttribute('data-id')); return; }
    if (act === 'wl-wish') { wlWish(btn.getAttribute('data-id')); return; }
    if (act === 'wl-bingo') { wlBingoToggle(btn.getAttribute('data-id')); return; }
    if (act === 'wl-del') { wlDelete(btn.getAttribute('data-id')); return; }
    if (act === 'bingo-auto') { bingoAutoFill(); return; }
    if (act === 'bingo-pick') { bingoPickBoard(); return; }
    if (act === 'bingo-fillempty') { bingoFillEmpty(); return; }
    if (act === 'bingo-clear') { bingoClearBoard(); return; }
    if (act === 'bingo-toggle') { bingoToggle(Number(btn.getAttribute('data-i'))); return; }
    if (act === 'bingo-empty') {
      toast('빈칸이에요 · 📚 베스트나 📝 위클리에서 ＋ 빙고를 눌러 이 칸을 채워 보세요');
      return;
    }
    if (act === 'bingo-sync') { bingoSyncRead(); return; }
    if (act === 'bingo-print') { bingoPrint(); return; }
    if (act === 'bingo-printmode') {
      var pmVal = btn.getAttribute('data-val') || 'live';
      var stPm = bingoStore();
      stPm.printMode = (pmVal === 'all' || pmVal === 'mono') ? pmVal : 'live';
      bingoSave();
      render();
      toast('🖨️ 인쇄 색상: ' + (stPm.printMode === 'all' ? '전체 컬러' : stPm.printMode === 'mono' ? '흑백 색칠용' : '읽은 칸만 컬러'));
      return;
    }
    if (act === 'bingo-lib') {
      var blVal = btn.getAttribute('data-val') || '';
      var stBl = bingoStore();
      if (!R.krLibChar(blVal)) return;
      if (stBl.bingoLibs.indexOf(blVal) >= 0) stBl.bingoLibs = stBl.bingoLibs.filter(function (n) { return n !== blVal; });
      else stBl.bingoLibs = stBl.bingoLibs.concat([blVal]);
      bingoSave();
      render();
      return;
    }
    if (act === 'edit-book') {
      var bid = btn.getAttribute('data-id');
      var book = R.state.books.filter(function (b) { return b.id === bid; })[0];
      if (!book) return;
      openSheet('책 수정', bookFormHtml(book), 'book-edit:' + bid);
      return;
    }
    if (act === 'del-book') {
      var delId = btn.getAttribute('data-id');
      var b2 = R.state.books.filter(function (b) { return b.id === delId; })[0];
      if (!b2) return;
      if (!confirm('"' + b2.title + '" 기록을 지울까요?')) return;
      R.state.books = R.state.books.filter(function (b) { return b.id !== delId; });
      if (ui.bwEntry && ui.bwEntry.editId === delId) ui.bwEntry.editId = '';
      saveOrWarn(); render(); toast('책 기록을 지웠어요');
      return;
    }

    if (act === 'add-time') {
      var n = Number(btn.getAttribute('data-n')) || 0;
      ui.listenDraft.minutes = R.clamp(ui.listenDraft.minutes + n, 0, 1440);
      var mn = $('#listenMinutes');
      if (mn) mn.textContent = ui.listenDraft.minutes;
      return;
    }
    if (act === 'reset-time') {
      ui.listenDraft.minutes = 0;
      var mn2 = $('#listenMinutes');
      if (mn2) mn2.textContent = '0';
      return;
    }
    if (act === 'listen-date') {
      var val = btn.getAttribute('data-val') === 'yesterday' ? R.shiftDays(R.todayStr(), -1) : R.todayStr();
      ui.listenDraft.date = val;
      var di = $('#lsDate');
      if (di) di.value = val;
      $$('[data-act="listen-date"]').forEach(function (b) {
        b.classList.toggle('primary', b.getAttribute('data-val') === btn.getAttribute('data-val'));
      });
      return;
    }
    if (act === 'edit-listen') {
      var lid = btn.getAttribute('data-id');
      var rec = R.state.listening.filter(function (l) { return l.id === lid; })[0];
      if (!rec) return;
      openSheet('듣기 기록 수정', listenFormHtml(rec), 'listen-edit:' + lid);
      return;
    }
    if (act === 'del-listen') {
      var lid2 = btn.getAttribute('data-id');
      if (!confirm('이 듣기 기록을 지울까요?')) return;
      R.state.listening = R.state.listening.filter(function (l) { return l.id !== lid2; });
      if (ui.bwEntry && ui.bwEntry.editId === lid2) ui.bwEntry.editId = '';
      saveOrWarn(); render(); toast('듣기 기록을 지웠어요');
      return;
    }

    if (act === 'study-mode') {
      var modeVal = btn.value;
      ui.studyMode = (modeVal === 'week' || modeVal === 'month' || modeVal === 'year') ? modeVal : 'day';
      if (ui.studyMode === 'week') ui.weekStart = R.weekStart(ui.studyDate);
      if (ui.studyMode === 'month') ui.monthCursor = R.monthKey(ui.studyDate);
      if (ui.studyMode === 'year') ui.yearCursor = R.academicYearOf(ui.studyDate);
      render(); return;
    }
    if (act === 'week-prev' || act === 'week-next') {
      ui.weekStart = R.weekStart(R.shiftDays(ui.weekStart, act === 'week-prev' ? -7 : 7));
      render(); return;
    }
    if (act === 'week-today') {
      ui.weekStart = R.weekStart(R.todayStr());
      render(); return;
    }
    if (act === 'year-prev' || act === 'year-next') {
      ui.yearCursor = (ui.yearCursor || R.academicYearOf(R.todayStr())) + (act === 'year-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'year-now') {
      ui.yearCursor = R.academicYearOf(R.todayStr());
      render(); return;
    }

    /* ── 📝 학습노트 쓰기 ── */
    if (act === 'note-pane') {
      noteCapture();
      if (ui.studyPane === 'plan') planCapture();
      var paneVal = btn.getAttribute('data-val') || btn.value || 'write';
      ui.studyPane = STUDY_PANES.some(function (p) { return p[0] === paneVal; }) ? paneVal : 'write';
      noteSkipCapture = true;
      render();
      return;
    }
    if (act === 'note-fold') {
      noteCapture();
      ui.noteCollapsed = !ui.noteCollapsed;
      noteSkipCapture = true;
      render();
      return;
    }
    if (act === 'note-prev-day' || act === 'note-next-day') {
      noteCapture();
      var dayStep = (act === 'note-next-day') ? 1 : -1;
      var dayBase = R.isValidIso(ui.studyDate) ? ui.studyDate : R.todayStr();
      ui.studyDate = R.shiftDays(dayBase, dayStep);
      ui.studyMonth = R.monthKey(ui.studyDate);
      noteSkipCapture = true;
      render();
      return;
    }
    if (act === 'note-today') {
      noteCapture();
      ui.studyDate = R.todayStr();
      ui.studyMonth = R.monthKey(ui.studyDate);
      noteSkipCapture = true;
      render();
      return;
    }
    if (act === 'note-month-prev' || act === 'note-month-next' || act === 'note-year-prev' || act === 'note-year-next') {
      noteCapture();
      var nDir = (act === 'note-month-next' || act === 'note-year-next') ? 1 : -1;
      var nMonths = /year/.test(act) ? nDir * 12 : nDir;
      var nBase = shiftMonth(ui.studyMonth || R.monthKey(ui.studyDate), nMonths);
      var nDay = Number(String(ui.studyDate).slice(8)) || 1;
      var nMax = new Date(Number(nBase.slice(0, 4)), Number(nBase.slice(5, 7)), 0).getDate();
      ui.studyMonth = nBase;
      ui.studyDate = nBase + '-' + String(Math.min(nDay, nMax)).padStart(2, '0');
      noteSkipCapture = true;
      render();
      return;
    }
    if (act === 'note-import') { noteImport(); return; }
    if (act === 'note-save') { noteSave(); return; }
    if (act === 'note-draft') { noteDraft(); return; }
    if (act === 'note-delete') { noteDelete(); return; }
    if (act === 'note-cancel') { noteCancel(); return; }
    if (act === 'note-photo') {
      var phIn = $('.note-file', btn.closest('.note-card'));
      if (phIn) phIn.click();
      return;
    }
    if (act === 'note-photo-del') {
      var phEl = btn.closest('.np-photo');
      if (phEl && phEl.parentNode) phEl.parentNode.removeChild(phEl);
      noteMarkDirty();
      return;
    }
    if (act === 'note-bold') { noteBold(); return; }
    if (act === 'note-size-open' || act === 'note-color-open') {
      var nCard = btn.closest('.note-card');
      if (nCard) {
        var pal = $('.note-palette', nCard);
        var cols = $('.note-colors', nCard);
        if (pal) pal.hidden = (act === 'note-size-open') ? !pal.hidden : true;
        if (cols) cols.hidden = (act === 'note-color-open') ? !cols.hidden : true;
      }
      return;
    }
    if (act === 'note-size') {
      noteWrap({ fontSize: (btn.getAttribute('data-px') || '16') + 'px' });
      var palRow = btn.closest('.note-palette');
      if (palRow) palRow.hidden = true;
      return;
    }
    if (act === 'note-color') {
      noteWrap({ color: btn.getAttribute('data-color') || '#38302A' });
      var colRow = btn.closest('.note-colors');
      if (colRow) colRow.hidden = true;
      return;
    }
    if (act === 'note-time' || act === 'note-time-none' || act === 'note-time-reset') {
      var tBar = btn.closest('.note-time');
      if (tBar) {
        var hIn = $('.nh', tBar), mIn = $('.nm', tBar);
        var tMin = (Number(hIn && hIn.value) || 0) * 60 + (Number(mIn && mIn.value) || 0);
        if (act === 'note-time') tMin += Number(btn.getAttribute('data-n')) || 0;
        else if (act === 'note-time-none') tMin = 0;
        else tMin = Number(tBar.getAttribute('data-saved-min')) || 0;
        tMin = R.clamp(tMin, 0, 1440);
        if (hIn) hIn.value = Math.floor(tMin / 60) || '';
        if (mIn) mIn.value = (tMin % 60) || '';
        noteMarkDirty();
      }
      return;
    }
    if (act === 'note-find') {
      var fCard = btn.closest('.note-card');
      var fBox = fCard ? $('.note-findbox', fCard) : null;
      if (fBox) {
        fBox.hidden = !fBox.hidden;
        var fIn = $('.note-find-in', fBox);
        if (fIn && !fBox.hidden) {
          noteFindRender(fIn);
          noteFindReveal(fBox);
          try { fIn.focus({ preventScroll: true }); } catch (e) { fIn.focus(); }
        }
      }
      return;
    }
    if (act === 'note-find-go') {
      var gCard = btn.closest('.note-card');
      var gIn = gCard ? $('.note-find-in', gCard) : null;
      if (gIn) { noteFindRender(gIn); noteFindReveal(gCard ? $('.note-findbox', gCard) : null); }
      return;
    }
    if (act === 'note-find-scan') {
      var sCard = btn.closest('.note-card');
      scanState.target = 'note';
      scanState.noteCat = sCard ? (sCard.getAttribute('data-cat') || '') : '';
      openScanner();
      return;
    }
    if (act === 'note-find-pick') { noteInsertBook(btn); return; }

    /* ── ⚙ 항목 관리 ── */
    if (act === 'cat-add') {
      var nLabel = $('#newCatLabel'), nGroup = $('#newCatGroup'), nColor = $('#newCatColor');
      var resAdd = R.addStudyCat({
        label: nLabel ? nLabel.value : '',
        group: nGroup ? nGroup.value : 'other',
        color: nColor ? nColor.value : ''
      });
      if (!resAdd.ok) { toast(resAdd.message || '항목을 추가하지 못했어요'); return; }
      saveOrWarn(); render();
      toast('‘' + resAdd.item.label + '’ 항목을 추가했어요');
      return;
    }
    if (act === 'cat-toggle') {
      var tid = btn.getAttribute('data-id');
      var curCat = R.catById(tid);
      if (!curCat) return;
      var wasOn = curCat.on;
      R.updateStudyCat(tid, { on: !wasOn });
      saveOrWarn(); render();
      toast(wasOn ? '‘' + curCat.label + '’ 항목을 껐어요' : '‘' + curCat.label + '’ 항목을 켰어요');
      return;
    }
    if (act === 'cat-del') {
      var did = btn.getAttribute('data-id');
      var dItem = R.catById(did);
      if (!dItem) return;
      if (!dItem.builtin && !confirm('‘' + dItem.label + '’ 항목을 지울까요?')) return;
      var resDel = R.deleteStudyCat(did);
      if (!resDel.ok) { toast(resDel.message || '지우지 못했어요'); return; }
      saveOrWarn(); render();
      toast(resDel.message || '항목을 지웠어요');
      return;
    }
    if (act === 'cat-reset') {
      if (!confirm('항목 이름·색·추가한 항목을 모두 기본값으로 되돌릴까요? (저장된 기록은 그대로 남아요)')) return;
      R.resetStudyCats();
      saveOrWarn(); render();
      toast('항목을 기본값으로 되돌렸어요');
      return;
    }

    /* ── 📅 학습계획 ── */
    if (act === 'plan-new') {
      ui.planDraft = planDefaultDraft();
      ui.studyPane = 'plan';
      render(); return;
    }
    if (act === 'plan-edit') {
      var editId = btn.getAttribute('data-id');
      var ep = R.getPlan(editId);
      if (!ep) { toast('계획을 찾지 못했어요'); return; }
      ui.planDraft = { id: ep.id, title: ep.title, from: ep.from, to: ep.to, cats: ep.cats.slice(), cells: JSON.parse(JSON.stringify(ep.cells || {})), detail: ep.detail || '', evalText: ep.evalText || '' };
      ui.studyPane = 'plan';
      render(); return;
    }
    if (act === 'plan-reset') {
      if (!confirm('쓰던 계획 내용을 버리고 새로 쓸까요?')) return;
      ui.planDraft = planDefaultDraft();
      render(); return;
    }
    if (act === 'plan-preset') {
      planCapture();
      var rgP = R.planPresetRange(btn.getAttribute('data-val'), R.todayStr());
      ui.planDraft.from = rgP.from; ui.planDraft.to = rgP.to;
      render();
      toast(R.fmtDateShort(rgP.from) + ' ~ ' + R.fmtDateShort(rgP.to) + ' · ' + R.daysBetween(rgP.from, rgP.to) + '일');
      return;
    }
    if (act === 'plan-cat') {
      planCapture();
      var pcid = btn.getAttribute('data-id');
      var d0 = planDraft();
      var at = d0.cats.indexOf(pcid);
      if (at >= 0) d0.cats.splice(at, 1); else d0.cats.push(pcid);
      render(); return;
    }
    if (act === 'plan-q') {
      var pcEl = btn.closest('.pc');
      if (!pcEl) return;
      var hIn = $('.ph', pcEl), mIn = $('.pm', pcEl);
      var curM = (Number(hIn && hIn.value) || 0) * 60 + (Number(mIn && mIn.value) || 0);
      var addN = Number(btn.getAttribute('data-n')) || 0;
      var nextM = R.clamp(addN === 0 ? 0 : curM + addN, 0, 1440);
      if (hIn) hIn.value = Math.floor(nextM / 60) || '';
      if (mIn) mIn.value = (nextM % 60) || '';
      var dIso = pcEl.getAttribute('data-date'), dCat = pcEl.getAttribute('data-cat');
      var dd = planDraft();
      var rowC = dd.cells[dIso] || (dd.cells[dIso] = {});
      if (nextM > 0) rowC[dCat] = nextM; else delete rowC[dCat];
      return;
    }
    if (act === 'plan-copy-day1' || act === 'plan-copy-week1') {
      planCapture();
      var wkIdx = Number(btn.getAttribute('data-week')) || 0;
      var dCopy = planDraft();
      dCopy.cells = act === 'plan-copy-day1' ? R.planFillWeekDay1(dCopy, wkIdx) : R.planFillWeek1(dCopy, wkIdx);
      render();
      toast(act === 'plan-copy-day1' ? '1일차 계획을 이번 주에 똑같이 채웠어요' : '1주차 계획을 같은 요일끼리 똑같이 채웠어요');
      return;
    }
    if (act === 'plan-save') {
      planCapture();
      var dSave = planDraft();
      if (!String(dSave.title || '').trim()) { toast('계획 제목을 적어 주세요'); return; }
      if (!dSave.cats.length) { toast('사용할 카테고리를 하나 이상 골라 주세요'); return; }
      var saved = R.savePlan(dSave);
      if (!saved.ok) { toast(saved.message || '계획을 저장하지 못했어요'); return; }
      saveOrWarn();
      ui.planSel = saved.id;
      ui.planDraft = null;
      ui.studyPane = 'result';
      ui.planView = 'report';
      render();
      toast('학습계획을 저장했어요 · 결과분석으로 넘어갔어요');
      return;
    }
    if (act === 'plan-del') {
      var delId = btn.getAttribute('data-id');
      if (!confirm('이 학습계획을 지울까요? 되돌릴 수 없어요.')) return;
      R.deletePlan(delId);
      saveOrWarn();
      ui.planDraft = null; ui.planSel = ''; ui.studyPane = 'result';
      render();
      toast('학습계획을 지웠어요');
      return;
    }
    if (act === 'plan-open') {
      ui.planSel = btn.getAttribute('data-id') || '';
      ui.planView = 'report';
      render(); return;
    }
    if (act === 'plan-view') {
      ui.planView = btn.getAttribute('data-val') === 'plan' ? 'plan' : 'report';
      render(); return;
    }
    if (act === 'plan-eval-save') {
      var evId = btn.getAttribute('data-id') || ui.planSel;
      var evIn = $('#planEval');
      var evRes = R.savePlanEval(evId, evIn ? evIn.value : '');
      if (!evRes.ok) { toast(evRes.message || '저장하지 못했어요'); return; }
      saveOrWarn(); render();
      toast('스스로 평가를 저장했어요');
      return;
    }

    /* ── 📊 포트폴리오 분석 ── */
    if (act === 'pf-tab') {
      var pft = btn.getAttribute('data-val');
      ui.pfTab = ['area', 'month', 'avg', 'graph', 'levels'].indexOf(pft) >= 0 ? pft : 'area';
      render(); return;
    }
    if (act === 'pf-period') {
      var pfp = btn.getAttribute('data-val');
      ui.pfPeriod = ['recent', 'lastMonth', 'thisMonth'].indexOf(pfp) >= 0 ? pfp : 'recent';
      ui.pfFrom = ''; ui.pfTo = '';
      render(); return;
    }
    if (act === 'pf-filter') {
      ui.pfFilter = btn.getAttribute('data-val') || '';
      render(); return;
    }
    if (act === 'pf-avg-mode') {
      ui.pfAvgMode = btn.value === 'sum' ? 'sum' : 'avg';
      render(); return;
    }
    if (act === 'pf-month-prev' || act === 'pf-month-next') {
      ui.pfMonth = shiftMonth(ui.pfMonth || R.monthKey(R.todayStr()), act === 'pf-month-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'pf-year-prev' || act === 'pf-year-next') {
      ui.pfYear = (ui.pfYear || R.academicYearOf(R.todayStr())) + (act === 'pf-year-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'pf-day') {
      noteCapture();
      var pfd = btn.getAttribute('data-date');
      if (!R.isValidIso(pfd)) return;
      ui.studyDate = pfd;
      ui.studyMonth = R.monthKey(pfd);
      ui.studyPane = 'view';
      ui.studyMode = 'day';
      noteSkipCapture = true;
      render();
      return;
    }

    /* ── 📊 통계 ── */
    if (act === 'stats-period') {
      var sp = btn.value;
      ui.statsPeriod = (sp === 'week' || sp === 'year') ? sp : 'month';
      render(); return;
    }
    if (act === 'stats-prev' || act === 'stats-next') {
      var sdir = act === 'stats-prev' ? -1 : 1;
      if (ui.statsPeriod === 'week') ui.statsWeek = R.shiftDays(R.weekStart(ui.statsWeek), sdir * 7);
      else if (ui.statsPeriod === 'year') ui.statsYear = (ui.statsYear || R.academicYearOf(R.todayStr())) + sdir;
      else ui.statsMonth = shiftMonth(ui.statsMonth, sdir);
      render(); return;
    }
    if (act === 'stats-month-prev' || act === 'stats-month-next') {
      ui.statsMonth = shiftMonth(ui.statsMonth, act === 'stats-month-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'stats-year-prev' || act === 'stats-year-next') {
      ui.statsYear = (ui.statsYear || R.academicYearOf(R.todayStr())) + (act === 'stats-year-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'stats-time-mode') {
      ui.statsTotalMode = btn.value === 'total';
      render(); return;
    }
    if (act === 'stats-book-lang') {
      ui.statsBookLang = btn.value === 'en' ? 'en' : 'ko';
      render(); return;
    }
    if (act === 'stats-book-metric') {
      ui.statsBookMetric = btn.value === 'books' ? 'books' : 'pages';
      render(); return;
    }
    if (act === 'stats-book-month') {
      var ymPick = btn.getAttribute('data-ym');
      ui.statsMonthPick = ui.statsMonthPick === ymPick ? '' : ymPick;
      render(); return;
    }
    if (act === 'stats-book-close') {
      ui.statsMonthPick = '';
      render(); return;
    }
    if (act === 'level-view') {
      ui.levelView = btn.value === 'year' ? 'year' : 'quarter';
      render(); return;
    }
    if (act === 'level-metric') {
      ui.levelMetric = btn.value === 'books' ? 'books' : 'pages';
      render(); return;
    }
    if (act === 'batch-study') {
      openSheet('한 번에 학습 기록 입력', batchStudyHtml(ui.studyDate), 'study-batch', { bodyClass: 'batch-body' });
      return;
    }
    if (act === 'batch-add' || act === 'batch-clear') {
      var bRow = btn.closest('.batch-row');
      var bMin = bRow ? bRow.querySelector('.batch-min') : null;
      if (bMin) {
        bMin.value = act === 'batch-clear'
          ? ''
          : (Number(bMin.value) || 0) + Number(btn.getAttribute('data-n'));
      }
      return;
    }
    if (act === 'bb-open') {
      var bb = btn.closest('.batch-books');
      if (!bb) return;
      var ed = $('.bb-editor', bb);
      if (ed) {
        ed.hidden = false;
        var ti = $('.bb-title', ed);
        if (ti) ti.focus();
      }
      btn.classList.add('hidden');
      return;
    }
    if (act === 'bb-add') {
      addBatchBookFrom(btn.closest('.batch-books'));
      return;
    }
    if (act === 'bb-pick') {
      var bb2 = btn.closest('.batch-books');
      var pickIdx = Number(btn.getAttribute('data-i'));
      var item = bbAc.items[pickIdx];
      addBatchBook(bb2, item || {
        title: btn.getAttribute('data-title'),
        level: btn.getAttribute('data-level'),
        pages: btn.getAttribute('data-pages'),
        category: btn.getAttribute('data-cat')
      });
      hideBatchSuggest();
      var pickedInput = bb2 ? $('.bb-title', bb2) : null;
      if (pickedInput) { pickedInput.value = ''; pickedInput.focus(); }
      return;
    }
    if (act === 'bb-del') {
      var chipEl = btn.closest('.bb-chip');
      if (chipEl && chipEl.parentNode) chipEl.parentNode.removeChild(chipEl);
      return;
    }
    if (act === 'study-cat-clear') {
      var stMin = $('#stMinutes');
      if (stMin) stMin.value = '';
      return;
    }
    if (act === 'batch-date') {
      var bd = $('#bchDate');
      if (bd) bd.value = btn.getAttribute('data-val') === 'yesterday' ? R.shiftDays(R.todayStr(), -1) : R.todayStr();
      return;
    }
    if (act === 'sel-day') {
      noteCapture();
      ui.studyDate = btn.getAttribute('data-date') || R.todayStr();
      ui.studyMonth = R.monthKey(ui.studyDate);
      ui.studyMode = 'day';
      noteSkipCapture = true;
      render(); return;
    }
    if (act === 'cal-prev' || act === 'cal-next') {
      var cur = R.monthKey(ui.studyDate);
      var nm = shiftMonth(cur, act === 'cal-prev' ? -1 : 1);
      var keepDay = ui.studyDate.slice(8);
      var maxDay = new Date(Number(nm.slice(0, 4)), Number(nm.slice(5, 7)), 0).getDate();
      ui.studyDate = nm + '-' + String(Math.min(Number(keepDay), maxDay)).padStart(2, '0');
      render(); return;
    }
    if (act === 'cal-today') {
      ui.studyDate = R.todayStr();
      ui.studyMode = 'day';
      render(); return;
    }
    if (act === 'month-prev' || act === 'month-next') {
      ui.monthCursor = shiftMonth(ui.monthCursor, act === 'month-prev' ? -1 : 1);
      render(); return;
    }
    if (act === 'new-study') {
      openSheet('학습 기록 추가', studyFormHtml(null, ui.studyDate), 'study-new');
      return;
    }
    if (act === 'study-min') {
      var mi = $('#stMinutes');
      if (mi) mi.value = (Number(mi.value) || 0) + Number(btn.getAttribute('data-n'));
      return;
    }
    if (act === 'edit-study') {
      var sid = btn.getAttribute('data-id');
      var se = R.state.study.filter(function (s) { return s.id === sid; })[0];
      if (!se) return;
      openSheet('학습 기록 수정', studyFormHtml(se), 'study-edit:' + sid);
      return;
    }
    if (act === 'del-study') {
      var sid2 = btn.getAttribute('data-id');
      if (!confirm('이 학습 기록을 지울까요?')) return;
      R.state.study = R.state.study.filter(function (s) { return s.id !== sid2; });
      saveOrWarn(); render(); toast('학습 기록을 지웠어요');
      return;
    }

    if (act === 'shelf-lang') {
      ui.shelfLang = btn.value === 'en' ? 'en' : 'ko';
      ui.shelfAudioOnly = false;
      render();
      return;
    }

    if (act === 'shelf-audio') {
      ui.shelfAudioOnly = !ui.shelfAudioOnly;
      render();
      return;
    }

    if (act === 'shelf-audio-other') {
      ui.shelfLang = ui.shelfLang === 'ko' ? 'en' : 'ko';
      ui.shelfAudioOnly = true;
      render();
      return;
    }
    if (act === 'new-shelf') {
      openSheet('책장에 책 추가', shelfFormHtml(null), 'shelf-new');
      return;
    }
    if (act === 'edit-shelf') {
      var shId = btn.getAttribute('data-id');
      var shItem = R.state.shelf.filter(function (s) { return s.id === shId; })[0];
      if (!shItem) return;
      openSheet('책장 책 수정', shelfFormHtml(shItem), 'shelf-edit:' + shId);
      return;
    }
    if (act === 'shelf-del') {
      var shid = btn.getAttribute('data-id');
      R.state.shelf = R.state.shelf.filter(function (s) { return s.id !== shid; });
      saveOrWarn(); render(); toast('책장에서 뺐어요');
      return;
    }

    if (act === 'export-json') {
      download('독서기록_' + profileName() + '_' + stamp() + '.json', R.buildJSON(), 'application/json');
      toast('JSON 백업 파일을 내려받았어요');
      return;
    }
    if (act === 'export-full-json') {
      download('독서기록_전체프로필_' + stamp() + '.json', R.buildFullJSON(), 'application/json');
      toast('모든 프로필을 한 파일로 내려받았어요');
      return;
    }
    if (act === 'export-csv') {
      download('독서기록_백업_' + stamp() + '.csv', R.buildCSV(), 'text/csv');
      toast('CSV 파일을 내려받았어요');
      return;
    }
    if (act === 'demo') {
      if (!confirm('가상의 연습 데이터를 채울까요? 지금 기록에 더해집니다.')) return;
      var added = R.fillDemo();
      render();
      toast('연습 데이터 ' + added.books + '권 등을 채웠어요');
      return;
    }
    if (act === 'reset-all') {
      if (!confirm('모든 기록을 지울까요? 되돌릴 수 없습니다. 먼저 백업해 두세요.')) return;
      if (!confirm('정말로 전부 지울까요? 이 기기의 기록이 사라집니다.')) return;
      R.resetAll();
      bingoDropStore((R.activeProfile() || {}).id);
      wlResetDraft();
      render();
      toast('모든 기록을 지웠어요');
      return;
    }
  }

  function onSubmit(e) {
    var form = e.target;
    var kind = form.getAttribute('data-form');
    if (!kind) return;
    e.preventDefault();

    if (kind === 'profiles') {
      var changed = 0;
      var all = R.profiles();
      $$('.prof-name-in').forEach(function (inp) {
        var pid = inp.getAttribute('data-id');
        var want = String(inp.value || '');
        var cur = all.filter(function (p) { return p.id === pid; })[0];
        if (!cur || !R.normProfileName(want) || cur.name === R.normProfileName(want)) return;
        if (R.renameProfile(pid, want).ok) changed += 1;
      });
      closeSheet();
      render();
      toast(changed ? '프로필 이름을 바꿨어요' : '바뀐 이름이 없어요');
      return;
    }

    if (kind === 'compare-add') {
      var fc = new FormData(form);
      var added = R.saveFriend(fc.get('compareInput'));
      if (!added.ok) { toast(added.message || '친구 카드를 저장하지 못했어요'); return; }
      closeSheet();
      render();
      toast(added.updated ? added.name + ' 카드를 새 기록으로 바꿨어요' : added.name + ' 카드를 저장했어요');
      return;
    }

    if (kind === 'compare-incoming') {
      var fi = new FormData(form);
      var incomingCode = fi.get('compareCode') || ui.compare.incomingCode;
      var savedFriend = R.saveFriend(incomingCode);
      ui.compare.incoming = null;
      ui.compare.incomingCode = '';
      closeSheet();
      render();
      toast(savedFriend.ok
        ? savedFriend.name + ' 카드를 친구 비교에 저장했어요'
        : (savedFriend.message || '카드를 저장하지 못했어요'));
      return;
    }

    if (kind === 'listen-new') {
      var fn = new FormData(form);
      var nrec = R.normListening({
        type: fn.get('type') === 'passive' ? 'passive' : 'focus',
        minutes: fn.get('minutes'),
        title: fn.get('title') || '',
        date: fn.get('date'),
        rating: fn.get('rating'),
        memo: fn.get('memo') || '',
        category: fn.get('type') === 'passive' ? (fn.get('category') || '') : ''
      });
      if (!nrec.minutes) { toast('시간을 적어 주세요'); return; }
      if (!nrec.title) { toast('영상·오디오 제목을 적어 주세요'); return; }
      R.state.listening.push(nrec);
      saveOrWarn(); closeSheet(); render();
      toast(R.fmtMin(nrec.minutes) + ' 듣기 기록을 저장했어요');
      return;
    }

    if (kind === 'listen-quick') {
      var fd = new FormData(form);
      var minutes = ui.listenDraft.minutes;
      if (!minutes) { toast('시간을 먼저 더해 주세요'); return; }
      var dateVal = fd.get('date') || R.todayStr();
      if (!R.isValidIso(dateVal)) dateVal = R.todayStr();
      var rating = Number(fd.get('rating')) || 0;
      var rec = R.normListening({
        type: fd.get('type') === 'passive' ? 'passive' : 'focus',
        minutes: minutes,
        title: fd.get('title') || '',
        date: dateVal,
        rating: rating,
        memo: fd.get('memo') || ''
      });
      R.state.listening.push(rec);
      saveOrWarn();
      ui.listenDraft.minutes = 0;
      ui.listenDraft.rating = 0;
      ui.listenDraft.date = dateVal;
      render();
      toast(R.fmtMin(minutes) + ' 듣기 기록을 저장했어요');
      return;
    }

    if (kind === 'shelf-new' || kind.indexOf('shelf-edit') === 0) {
      var fs = new FormData(form);
      var shelfTitle = String(fs.get('title') || '').trim();
      if (!shelfTitle) { toast('책 제목을 적어 주세요'); var sTitleEl = $('#shTitle'); if (sTitleEl) sTitleEl.focus(); return; }
      var audioH = Number(fs.get('audioH')) || 0;
      var audioM = Number(fs.get('audioM')) || 0;
      var audioTotal = R.normAudioMinutes(audioH * 60 + audioM);
      var audioOn = !!fs.get('audio') || audioTotal > 0;
      var shelfData = R.normShelf({
        id: kind === 'shelf-new' ? undefined : kind.split(':')[1],
        lang: fs.get('lang') === 'en' ? 'en' : 'ko',
        level: fs.get('level') || '',
        category: fs.get('category') || '기타',
        title: shelfTitle,
        isbn: fs.get('isbn'),
        author: fs.get('author') || '',
        series: fs.get('series') || '',
        publisher: fs.get('publisher') || '',
        pages: fs.get('pages') || '',
        audio: audioOn,
        audioMinutes: audioTotal
      });
      if (kind === 'shelf-new') {
        R.state.shelf.push(shelfData);
      } else {
        R.state.shelf = R.state.shelf.map(function (s) { return s.id === shelfData.id ? shelfData : s; });
      }
      // 🌐 공용 책 사전에 책 정보 나누기 (날짜·메모 없는 여섯 칸만 — lib.sharePayload 에서 추린다)
      if (sharedUrl() && fs.get('shareCatalog')) contributeBook(shelfData);
      if (ui.bwEntry && R.titleKey(ui.bwEntry.title) === R.titleKey(shelfData.title)) {
        var eb = ui.bwEntry;
        eb.level = shelfData.level || eb.level;
        eb.category = shelfData.category || eb.category;
        eb.author = shelfData.author || eb.author;
        eb.series = shelfData.series || eb.series;
        eb.publisher = shelfData.publisher || eb.publisher;
        eb.pages = shelfData.pages || eb.pages;
        eb.isbn = shelfData.isbn || eb.isbn;
        eb.audio = shelfData.audio;
        eb.audioMinutes = shelfData.audioMinutes || eb.audioMinutes;
        eb.shelfId = shelfData.id;
      }
      ui.shelfLang = shelfData.lang;
      saveOrWarn(); closeSheet(); render();
      toast(kind === 'shelf-new' ? '책장에 담았어요' : '책장 책 정보를 고쳤어요');
      return;
    }

    if (kind === 'goals') {
      var f3 = new FormData(form);
      R.state.settings.goalKo = Math.max(1, Math.round(Number(f3.get('goalKo')) || 300));
      R.state.settings.goalEn = Math.max(1, Math.round(Number(f3.get('goalEn')) || 1000));
      saveOrWarn(); render(); toast('목표를 저장했어요');
      return;
    }

    if (kind === 'profile') {
      var f4 = new FormData(form);
      var ren = R.renameProfile(R.activeProfile().id, f4.get('profile'));
      if (!ren.ok) { toast(ren.message || '이름을 저장하지 못했어요'); return; }
      saveOrWarn(); render(); toast('이름을 저장했어요');
      return;
    }

    if (kind === 'sync-settings') {
      var f9 = new FormData(form);
      var rawSync = String(f9.get('syncUrl') || '').trim();
      var fixedSync = R.normSyncUrl(rawSync);
      if (rawSync && !fixedSync) { toast('웹 앱 주소가 올바르지 않아요. https:// 로 시작하는 …/exec 주소를 넣어 주세요'); return; }
      var cur = syncCfg();
      var pinIn = R.normSyncPin(f9.get('syncPin'));
      var nextCfg = R.saveSyncConfig({
        url: fixedSync,
        pin: pinIn || cur.pin,
        autoSync: !!f9.get('autoSync'),
        lastSyncAt: cur.lastSyncAt
      });
      render();
      if (!nextCfg.url) { toast('동기화 연결을 비웠어요'); return; }
      if (!nextCfg.pin) { toast('동기화 암호를 적어 주세요'); var pe = $('#syncPin'); if (pe) pe.focus(); return; }
      syncConnect();
      return;
    }

    if (kind === 'shared-settings') {
      var f10 = new FormData(form);
      var rawShared = String(f10.get('sharedUrl') || '').trim();
      var fixedShared = R.normSharedUrl(rawShared);
      if (rawShared && !fixedShared) {
        toast('주소가 올바르지 않아요. https:// 로 시작하는 …/exec 주소를 넣어 주세요');
        return;
      }
      R.saveSharedCatalogUrl(fixedShared);
      sharedState.status = 'off';
      sharedState.count = R.sharedCatalogInfo().count;
      render();
      if (!fixedShared) { toast('공용 책 사전 연결을 비웠어요'); return; }
      refreshSharedCatalog(false);
      return;
    }

    if (kind === 'nl-settings') {
      var f9 = new FormData(form);
      var rawCert = String(f9.get('certKey') || '').trim();
      if (rawCert && !R.normNlCert(rawCert)) {
        toast('인증키가 올바르지 않아요. 공백 없이 영문·숫자로 된 키를 넣어 주세요');
        return;
      }
      R.saveNlCert(rawCert);
      render();
      if (!rawCert) { toast('국립중앙도서관 인증키를 비웠어요'); return; }
      // 저장하자마자 연결을 자동으로 시험하고, 방금 책벌레에서 찾던 책이 있으면 돌아가 바로 다시 찾아 준다
      var nlPending = pendingBwResume();
      runNlTest(rawCert, { quiet: true }).then(function (res) {
        if (!res || !res.ok) { toast('국립중앙도서관 연결을 확인하지 못했어요'); return; }
        if (nlPending) resumePendingBwSearch(nlPending, true);
        else if (res.found) toast('✅ 국립중앙도서관 연결 성공! 이제 ISBN·제목으로 바로 찾아요');
        else toast('연결은 됐어요 · 결과가 비어 있어요');
      });
      return;
    }

    if (kind === 'gbooks-settings') {
      var fg = new FormData(form);
      var rawGb = String(fg.get('gbooksKey') || '').trim();
      if (rawGb && !R.normGBooksKey(rawGb)) {
        toast('API 키가 올바르지 않아요. AIza... 로 시작하는 키를 공백 없이 넣어 주세요');
        return;
      }
      R.saveGBooksKey(rawGb);
      render();
      if (!rawGb) { toast('Google Books API 키를 비웠어요'); return; }
      // 저장하자마자 연결을 자동으로 시험하고, 방금 책벌레에서 찾던 책이 있으면 돌아가 바로 다시 찾아 준다
      var gbPending = pendingBwResume();
      runGBooksTest(rawGb, { quiet: true }).then(function (res) {
        if (!res || !res.ok) {
          toast(res && res.code === 429 ? '호출 한도를 넘었어요' : res && (res.code === 400 || res.code === 403) ? 'API 키를 확인해 주세요' : '연결하지 못했어요');
          return;
        }
        if (gbPending) resumePendingBwSearch(gbPending, true);
        else if (res.found) toast('✅ 연결 성공! 이제 ISBN만 넣어도 바로 찾아요');
        else toast('연결은 됐어요 · 결과가 비어 있어요');
      });
      return;
    }

    if (kind === 'net-settings') {
      var f8 = new FormData(form);
      var rawUrl = String(f8.get('proxyUrl') || '').trim();
      var fixed = R.normProxyUrl(rawUrl);
      if (rawUrl && !fixed) { toast('주소가 올바르지 않아요. https:// 로 시작하는 주소를 넣어 주세요'); return; }
      R.state.settings.bookSearchProxyUrl = fixed;
      saveOrWarn(); render();
      toast(fixed ? '한글책 검색 주소를 저장했어요' : '한글책 검색 연결을 비웠어요');
      return;
    }

    if (kind.indexOf('book-') === 0) {
      var f5 = new FormData(form);
      var t = String(f5.get('title') || '').trim();
      if (!t) { toast('책 제목을 적어 주세요'); $('#bkTitle').focus(); return; }
      var lang = f5.get('lang') === 'en' ? 'en' : 'ko';
      var oldBookEdit = (kind !== 'book-new') ? R.state.books.filter(function (b) { return b.id === kind.split(':')[1]; })[0] : null;
      var data = R.normBook({
        lang: lang,
        title: t,
        series: f5.get('series'),
        author: f5.get('author'),
        publisher: f5.get('publisher'),
        pages: f5.get('pages'),
        isbn: f5.get('isbn'),
        level: f5.get('level'),
        category: f5.get('category'),
        status: f5.get('status'),
        rating: f5.get('rating'),
        date: f5.get('date'),
        memo: f5.get('memo'),
        startPage: oldBookEdit ? oldBookEdit.startPage : 0,
        endPage: oldBookEdit ? oldBookEdit.endPage : 0,
        coverMode: oldBookEdit ? oldBookEdit.coverMode : '',
        audioMinutes: oldBookEdit ? oldBookEdit.audioMinutes : 0,
        highlight: oldBookEdit ? oldBookEdit.highlight : false,
        extId: oldBookEdit ? oldBookEdit.extId : '', extSig: oldBookEdit ? oldBookEdit.extSig : ''
      });
      if (kind === 'book-new') {
        R.state.books.push(data);
      } else {
        var editId = kind.split(':')[1];
        data.id = editId;
        R.state.books = R.state.books.map(function (b) { return b.id === editId ? data : b; });
      }
      // 🌐 공용 책 사전에는 책 정보만 보낸다 (읽은 날짜·별점·메모·출판사·시리즈 제외)
      if (sharedUrl() && f5.get('shareCatalog')) contributeBook(data);
      if (ui.bwEntry && (ui.bwEntry.bookId === data.id || R.titleKey(ui.bwEntry.title) === R.titleKey(data.title))) {
        var ebk = ui.bwEntry;
        ebk.level = data.level || ebk.level;
        ebk.category = data.category || ebk.category;
        ebk.series = data.series || ebk.series;
        ebk.author = data.author || ebk.author;
        ebk.publisher = data.publisher || ebk.publisher;
        ebk.pages = data.pages || ebk.pages;
        ebk.isbn = data.isbn || ebk.isbn;
        ebk.bookId = data.id;
      }
      ui.quickQ = '';
      saveOrWarn(); closeSheet(); render();
      toast(kind === 'book-new' ? '책을 기록했어요' : '수정했어요');
      return;
    }

    if (kind.indexOf('listen-edit') === 0) {
      var f6 = new FormData(form);
      var id6 = kind.split(':')[1];
      var oldL6 = R.state.listening.filter(function (l) { return l.id === id6; })[0] || null;
      var upd = R.normListening({
        id: id6,
        type: f6.get('type') === 'passive' ? 'passive' : 'focus',
        minutes: f6.get('minutes'),
        title: f6.get('title'),
        date: f6.get('date'),
        rating: f6.get('rating'),
        memo: f6.get('memo'),
        category: f6.get('type') === 'passive' ? (f6.get('category') || '') : '',
        extId: oldL6 ? oldL6.extId : '', extSig: oldL6 ? oldL6.extSig : '',
        level: oldL6 ? oldL6.level : '',
        items: oldL6 ? oldL6.items : null
      });
      if (!upd.minutes) { toast('시간을 적어 주세요'); return; }
      R.state.listening = R.state.listening.map(function (l) { return l.id === id6 ? upd : l; });
      saveOrWarn(); closeSheet(); render(); toast('수정했어요');
      return;
    }

    if (kind === 'study-batch') {
      var fb = new FormData(form);
      var bdate = String(fb.get('date') || '');
      if (!R.isValidIso(bdate)) bdate = ui.studyDate || R.todayStr();
      var rows = R.STUDY_CATS.map(function (c) {
        return { category: c, minutes: fb.get('min:' + c), memo: fb.get('memo:' + c) };
      });
      var books = { ko: batchBooksOf(form, 'ko'), en: batchBooksOf(form, 'en') };
      var res = R.saveDayBatch(bdate, rows, books);
      if (!res.study && !res.books) { toast('시간·메모를 적거나 읽은 책을 담아 주세요'); return; }
      ui.studyDate = bdate;
      ui.weekStart = R.weekStart(bdate);
      ui.monthCursor = R.monthKey(bdate);
      ui.yearCursor = R.academicYearOf(bdate);
      closeSheet(); render();
      var bits = [];
      if (res.study) bits.push('학습 ' + res.study + '줄');
      if (res.books) bits.push('책 ' + res.books + '권');
      toast(bits.join(' · ') + '을 저장했어요');
      return;
    }

    if (kind.indexOf('study-') === 0) {
      var f7 = new FormData(form);
      var id7 = kind.split(':')[1] || '';
      var cat7 = String(f7.get('category') || '교과');
      var entry = R.normStudy({
        id: id7 || undefined,
        date: f7.get('date'),
        category: cat7,
        minutes: R.isNoTimeCat(cat7) ? 0 : f7.get('minutes'),
        memo: f7.get('memo')
      });
      if (!entry.minutes && !entry.memo) { toast('시간이나 메모를 적어 주세요'); return; }
      if (kind === 'study-new') {
        R.state.study.push(entry);
        ui.studyDate = entry.date;
        ui.monthCursor = R.monthKey(entry.date);
      } else {
        R.state.study = R.state.study.map(function (s) { return s.id === id7 ? entry : s; });
      }
      saveOrWarn(); closeSheet(); render(); toast(kind === 'study-new' ? '학습 기록을 저장했어요' : '수정했어요');
      return;
    }

    /* ── 🎮 퀘스트 시트 ── */
    if (kind === 'quest-finish-sheet') { return; }
    if (kind === 'quest-spend') {
      var fqs = new FormData(form);
      var spRes = R.questSpendGameTime(fqs.get('minutes'), String(fqs.get('note') || ''), R.todayStr());
      if (!spRes.ok) { toast(spRes.message || '게임시간을 쓰지 못했어요'); return; }
      saveOrWarn(); closeSheet(); render();
      toast('🎮 게임 ' + spRes.minutes + '분 사용 완료! 남은 게임시간 ' + spRes.left + '분');
      return;
    }
    if (kind === 'quest-cert') {
      var fqc = new FormData(form);
      var certRes = R.questAddCertificate({
        kind: fqc.get('kind'), title: fqc.get('title'), recipient: fqc.get('recipient'),
        date: fqc.get('date'), message: fqc.get('message')
      });
      if (!certRes.ok) { toast(certRes.message || '상장을 발급하지 못했어요'); return; }
      saveOrWarn(); closeSheet(); render();
      toast('🏆 책걸이 상장 발급! 특별 보물상자 +' + R.QUEST_CERT_BIG_CHEST + ' · 코인 +' + R.QUEST_CERT_COIN);
      qtRewardModalOpen();
      return;
    }
    if (kind === 'quest-rewards') {
      var rRows = $$('#qtRewardRows .qt-edit-row');
      var rList = rRows.map(function (row) {
        return {
          emoji: $('.qe-emoji', row) ? $('.qe-emoji', row).value : '',
          label: $('.qe-label', row) ? $('.qe-label', row).value : '',
          kind: $('.qe-kind', row) ? $('.qe-kind', row).value : 'time',
          amount: $('.qe-amount', row) ? $('.qe-amount', row).value : 1,
          weight: $('.qe-weight', row) ? $('.qe-weight', row).value : 0
        };
      }).filter(function (r) { return String(r.label || '').trim(); });
      R.questSetRewards(rList);
      saveOrWarn(); closeSheet(); render();
      toast('🎁 보물상자 보상 목록을 저장했어요 (' + rList.length + '개)');
      return;
    }
    if (kind === 'quest-shop') {
      var sRows = $$('#qtShopRows .qt-edit-row');
      var sList = sRows.map(function (row) {
        return {
          emoji: $('.qe-emoji', row) ? $('.qe-emoji', row).value : '',
          label: $('.qe-label', row) ? $('.qe-label', row).value : '',
          kind: $('.qe-kind', row) ? $('.qe-kind', row).value : 'time',
          amount: $('.qe-amount', row) ? $('.qe-amount', row).value : 1,
          cost: $('.qe-cost', row) ? $('.qe-cost', row).value : 10
        };
      }).filter(function (r) { return String(r.label || '').trim(); });
      R.questSetShop(sList);
      saveOrWarn(); closeSheet(); render();
      toast('🛒 보상 상점을 저장했어요 (' + sList.length + '개)');
      return;
    }
  }

  function onChange(e) {
    var t = e.target;
    // v71: 목록 체크 → 하단 날짜 입력 액션 바
    if (t && t.getAttribute && t.getAttribute('data-bwsel')) {
      var bsid = t.getAttribute('data-id') || '';
      if (bsid) {
        if (t.checked) bwBulk.ids[bsid] = 1; else delete bwBulk.ids[bsid];
      }
      refreshBwBulkUi();
      return;
    }
    if (t && t.id === 'bwBulkDate') {
      ui.bwBulkDate = R.isValidIso(t.value) ? t.value : '';
      var bdToday = R.todayStr(), bdYest = R.shiftDays(bdToday, -1), bdPick = ui.bwBulkDate || bdToday;
      $$('#bwBulkBar .bw-bulk-chip').forEach(function (c) {
        c.classList.toggle('on', c.getAttribute('data-val') === bdPick);
      });
      return;
    }
    if (t && t.id === 'bwMyYear') { ui.bwMyYear = Number(t.value) || R.academicYearOf(R.todayStr()); render(); return; }
    if (t && t.id === 'qtAddCat') { ui.questAddCat = t.value; return; }
    if (t && t.id === 'qtPhotoInput') { qtAddPhotos(t); return; }
    if (t && t.classList && t.classList.contains('qt-check')) { return; }
    if (t && t.getAttribute && t.getAttribute('data-act') === 'pf-avg-mode') {
      ui.pfAvgMode = t.value === 'sum' ? 'sum' : 'avg';
      render();
      return;
    }
    if (t && t.getAttribute && t.getAttribute('data-act') === 'pf-series') {
      var pfg = t.getAttribute('data-group');
      var pfk = t.getAttribute('data-key');
      var pfTgt = pfg === 'en3' ? (ui.pfGraphHiddenEn || (ui.pfGraphHiddenEn = {})) : (ui.pfGraphHiddenAll || {});
      pfTgt[pfk] = t.checked ? 0 : 1;
      render();
      return;
    }
    if (t && t.classList && t.classList.contains('cat-label')) {
      var clId = t.getAttribute('data-id');
      var clRes = R.updateStudyCat(clId, { label: t.value });
      if (!clRes.ok) { toast(clRes.message || '이름을 바꾸지 못했어요'); render(); return; }
      saveOrWarn(); render();
      toast('항목 이름을 ‘' + clRes.item.label + '’(으)로 바꿨어요');
      return;
    }
    if (t && t.classList && t.classList.contains('cat-color')) {
      R.updateStudyCat(t.getAttribute('data-id'), { color: t.value });
      saveOrWarn(); render();
      return;
    }
    if (t && (t.id === 'planFrom' || t.id === 'planTo')) {
      planCapture();
      render();
      return;
    }
    if (t && t.classList && (t.classList.contains('ph') || t.classList.contains('pm'))) {
      var pcCell = t.closest ? t.closest('.pc') : null;
      if (pcCell) {
        var cIso = pcCell.getAttribute('data-date');
        var cCat = pcCell.getAttribute('data-cat');
        var cH = $('.ph', pcCell), cM = $('.pm', pcCell);
        var cMin = R.clamp((Number(cH && cH.value) || 0) * 60 + (Number(cM && cM.value) || 0), 0, 1440);
        var ddC = planDraft();
        var rowC2 = ddC.cells[cIso] || (ddC.cells[cIso] = {});
        if (cMin > 0) rowC2[cCat] = cMin; else delete rowC2[cCat];
      }
      return;
    }
    if (t && (t.id === 'pfFrom' || t.id === 'pfTo')) {
      if (t.id === 'pfFrom') ui.pfFrom = R.isValidIso(t.value) ? t.value : '';
      else ui.pfTo = R.isValidIso(t.value) ? t.value : '';
      if (ui.pfFrom && ui.pfTo) ui.pfPeriod = 'custom';
      render();
      return;
    }
    if (t && t.classList && t.classList.contains('note-file')) {
      noteAddPhotos(t);
      return;
    }
    if (t && t.getAttribute && t.getAttribute('data-act') === 'stats-series') {
      var sgrp = t.getAttribute('data-group');
      var skey = t.getAttribute('data-key');
      var tgt = sgrp === 'all' ? ui.statsAllHidden : ui.statsEnHidden;
      if (t.checked) delete tgt[skey];
      else tgt[skey] = 1;
      render();
      return;
    }
    if (t && t.getAttribute && t.getAttribute('data-act') === 'bw-lv') {
      // 검색 결과 줄에서 단계를 바로 고른다 — 다시 그리지 않고 고른 값만 기억해 둔다
      var lvi = Number(t.getAttribute('data-i'));
      var lvItem = bwState.items[lvi];
      var lvVal = String(t.value || '');
      bwSetPickedLevel(lvItem, lvVal);
      if (lvItem) lvItem.level = lvVal;
      if (t.classList && t.classList.toggle) {
        try { t.classList.toggle('needs', !lvVal); } catch (e) { /* 무시 */ }
      }
      return;
    }
    if (t.id === 'bweDate') {
      if (ui.bwEntry) { ui.bwEntry.date = R.isValidIso(t.value) ? t.value : R.todayStr(); render(); }
      return;
    }
    if (t.id === 'bweLevel') {
      if (ui.bwEntry) ui.bwEntry.level = String(t.value || '');
      return;
    }
    if (t.name === 'bwCover') {
      if (ui.bwEntry) ui.bwEntry.coverMode = t.value === 'series' ? 'series' : 'single';
      return;
    }
    if (t.id === 'bweFromPage' || t.id === 'bweToPage') {
      if (ui.bwEntry) {
        if (t.id === 'bweFromPage') ui.bwEntry.startPage = R.normPageNum(t.value);
        else ui.bwEntry.endPage = R.normPageNum(t.value);
      }
      return;
    }
    if (t.id === 'bweHours' || t.id === 'bweMinutes') {
      if (ui.bwEntry) {
        var eh = $('#bweHours'), em = $('#bweMinutes');
        ui.bwEntry.minutes = R.clamp((Number(eh && eh.value) || 0) * 60 + (Number(em && em.value) || 0), 0, 1440);
      }
      return;
    }
    if (t.id === 'bwHours' || t.id === 'bwMinutes') {
      var wh = $('#bwHours'), wm = $('#bwMinutes');
      ui.bwListen.minutes = R.clamp((Number(wh && wh.value) || 0) * 60 + (Number(wm && wm.value) || 0), 0, 1440);
      return;
    }
    if (t.id === 'bwDate') {
      ui.bwDate = R.isValidIso(t.value) ? t.value : R.todayStr();
      render();
      return;
    }
    if (t.id === 'bwLimit100') {
      ui.bwTake = t.checked ? 100 : 20;
      render();
      return;
    }
    if (t.id === 'bwFrom' || t.id === 'bwTo') {
      if (t.id === 'bwFrom') ui.bwFrom = R.isValidIso(t.value) ? t.value : '';
      else ui.bwTo = R.isValidIso(t.value) ? t.value : '';
      refreshBwList();
      return;
    }
    if (t.id === 'bwListLevel') {
      ui.bwListLevel = t.value;
      refreshBwList();
      return;
    }

    if (t.id === 'listLang') {
      ui.listFilter.lang = t.value;
      ui.listFilter.level = '';
      ui.listLimit = 60;
      render(); return;
    }
    if (t.id === 'listLevel') {
      ui.listFilter.level = t.value;
      ui.listLimit = 60;
      refreshList(); return;
    }
    if (t.id === 'wlLevel') {
      wlDraft.level = bingoNormLevel(t.value);
      return;
    }

    if (t.id === 'syncAuto') {
      var sc = syncCfg();
      sc.autoSync = !!t.checked;
      R.saveSyncConfig(sc);
      updateSyncBadge();
      toast(t.checked ? '자동 동기화를 켰어요' : '자동 동기화를 껐어요');
      return;
    }

    if (t.id === 'shareCatalog') {
      R.setSharePref(!!t.checked);
      return;
    }

    if (t.id === 'lsDate') {
      ui.listenDraft.date = R.isValidIso(t.value) ? t.value : R.todayStr();
      $$('[data-act="listen-date"]').forEach(function (b) {
        var v = b.getAttribute('data-val') === 'yesterday' ? R.shiftDays(R.todayStr(), -1) : R.todayStr();
        b.classList.toggle('primary', v === ui.listenDraft.date);
      });
      return;
    }

    if (t.id === 'stCat') {
      var stWrap = $('#sheetForm .st-time');
      var noT = R.isNoTimeCat(t.value);
      if (stWrap) stWrap.hidden = noT;
      var stMi = $('#stMinutes');
      if (stMi && noT) stMi.value = '';
      return;
    }

    if (t.name === 'lang') {
      // 사용자가 직접 고른 구분은 ISBN 찾기가 덮어쓰지 않는다
      var lf = $('#sheetForm');
      if (lf && lf.setAttribute) lf.setAttribute('data-lang-touched', '1');
      var lvSel = $('#bkLevel') || $('#shLevel');
      if (lvSel) {
        // 목록만 갈아 끼우면 '선택 안 함'이 사라져 저절로 JK0처럼 첫 단계가 골라진다.
        // 빈 칸을 다시 넣고, 전에 고른 단계가 새 목록에 있으면 그대로 둔다.
        var prevLv = String(lvSel.value || '');
        var langs = R.LEVELS[t.value === 'en' ? 'en' : 'ko'];
        var keepLv = prevLv && langs.indexOf(prevLv) >= 0 ? prevLv : '';
        lvSel.innerHTML = '<option value="">선택 안 함</option>' + levelOptions(t.value, keepLv);
      }
      return;
    }
  }

  function onInput(e) {
    var tg = e.target;
    if (tg && tg.id === 'qtHabitInput') { ui.questHabit = tg.value; return; }
    if (tg.classList && tg.classList.contains('note-find-in')) {
      noteFindRender(tg);
      return;
    }
    if (tg.id === 'bwQ') {
      ui.bwQ = tg.value;
      if (!String(tg.value || '').trim()) { ui.bwLastQ = ''; ui.bwLastArea = ''; }
      bwSearchLocal();
      return;
    }
    if (tg.id === 'bwMinutes' || tg.id === 'bwHours') {
      var wh2 = $('#bwHours'), wm2 = $('#bwMinutes');
      ui.bwListen.minutes = R.clamp((Number(wh2 && wh2.value) || 0) * 60 + (Number(wm2 && wm2.value) || 0), 0, 1440);
      return;
    }
    if (tg.id === 'bweMinutes' || tg.id === 'bweHours') {
      if (!ui.bwEntry) return;
      var eh2 = $('#bweHours'), em2 = $('#bweMinutes');
      ui.bwEntry.minutes = R.clamp((Number(eh2 && eh2.value) || 0) * 60 + (Number(em2 && em2.value) || 0), 0, 1440);
      return;
    }
    if (tg.id === 'bweFromPage') {
      if (ui.bwEntry) ui.bwEntry.startPage = R.normPageNum(tg.value);
      return;
    }
    if (tg.id === 'bweToPage') {
      if (ui.bwEntry) ui.bwEntry.endPage = R.normPageNum(tg.value);
      return;
    }
    if (tg.id === 'bwListQ') {
      ui.bwListQ = tg.value;
      refreshBwList();
      return;
    }
    if (tg.id === 'bwFindQ') {
      ui.bwFindQ = tg.value;
      var fl = $('#bwFindList');
      if (fl) fl.innerHTML = bwFindRowsHtml(bwArea());
      return;
    }
    if (tg.id === 'bwImportQ') {
      bwImport.q = tg.value;
      var il = $('#bwImportList');
      if (il) il.innerHTML = bwImportList();
      return;
    }
    if (tg.closest && tg.closest('#noteForm')) {
      noteMarkDirty();
    }
    if (e.target.id === 'listSearch') {
      ui.listFilter.q = e.target.value;
      ui.listLimit = 60;
      refreshList();
    }
    if (tg.id === 'wlTitle') { wlDraft.title = tg.value; return; }
    if (tg.id === 'wlAuthor') { wlDraft.author = tg.value; return; }
    if (tg.id === 'wlWeek') { wlDraft.week = tg.value; return; }
    if (tg.id === 'wlBulk') { wlDraft.bulk = tg.value; return; }
    if (e.target.id === 'cmpName') {
      ui.compare.name = String(e.target.value || '');
    }
    if (e.target.id === 'bkTitle' || e.target.id === 'shTitle') {
      showBookSuggest(e.target.value);
    }
    if (e.target.classList && e.target.classList.contains('bb-title')) {
      showBatchSuggest(e.target);
    }
  }

  function importFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var isJson = /\.json$/i.test(file.name) || /^\s*[\{\[]/.test(text);
      if (isJson) {
        if (!confirm('JSON 백업으로 지금 기록을 통째로 바꿀까요? (지금 프로필의 기존 기록은 사라집니다)')) return;
        var res = R.importJSON(text);
        if (!res.ok) { toast(res.message || '가져오지 못했어요'); return; }
        resetSyncForProfile();
        render();
        toast(res.profiles ? '프로필 ' + res.profiles + '개를 통째로 되살렸어요' : '백업을 복원했어요');
      } else {
        var r2 = R.importCSV(text);
        if (!r2.ok) { toast(r2.message || '가져오지 못했어요'); return; }
        render();
        var a = r2.added;
        toast('책 ' + a.books + ' · 듣기 ' + a.listening + ' · 학습 ' + a.study + ' · 책장 ' + a.shelf + '건 가져왔어요' + (r2.skipped ? ' (중복 ' + r2.skipped + '건 건너뜀)' : ''));
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function importCatalogFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = R.importCatalogText(String(reader.result || ''));
      if (!res.ok) { toast(res.message || '가져오지 못했어요'); return; }
      render();
      toast('책 정보 ' + res.added + '권을 담았어요' + (res.merged ? ' (이미 있던 ' + res.merged + '권은 그대로)' : '') +
        (res.audio ? ' · 🎧 오디오 ' + res.audio + '권 표시' : ''));
    };
    reader.readAsText(file, 'utf-8');
  }

  function init() {
    R.load();

    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'importFile') { importFile(e.target.files && e.target.files[0]); e.target.value = ''; return; }
      if (e.target && e.target.id === 'catalogFile') { importCatalogFile(e.target.files && e.target.files[0]); e.target.value = ''; return; }
      if (e.target && e.target.id === 'scanPhotoInput') { scanPhoto(e.target.files && e.target.files[0]); e.target.value = ''; return; }
      onChange(e);
    });
    document.addEventListener('input', onInput);

    /* 학습노트 검색칸에 커서가 들어오면(키보드가 올라오면) 검색칸을 위로 올려 결과가 가리지 않게 */
    document.addEventListener('focusin', function (e) {
      var ft = e.target;
      if (ft && ft.classList && ft.classList.contains('note-find-in')) {
        var fbox = ft.closest ? ft.closest('.note-findbox') : null;
        if (fbox) noteFindReveal(fbox);
      }
    });

    $('#sheetClose').addEventListener('click', closeSheet);
    var scanCloseBtn = $('#scanClose');
    if (scanCloseBtn) scanCloseBtn.addEventListener('click', closeScanner);
    var scanCancelBtn = $('#scanCancel');
    if (scanCancelBtn) scanCancelBtn.addEventListener('click', closeScanner);
    var scanTorchClick = $('#scanTorch');
    if (scanTorchClick) scanTorchClick.addEventListener('click', function () { toggleScannerTorch(); });
    var scanPhotoBtn = $('#scanPhoto');
    if (scanPhotoBtn) scanPhotoBtn.addEventListener('click', function () {
      var input = $('#scanPhotoInput');
      if (input) input.click();
    });
    $('#sheetBackdrop').addEventListener('click', function (e) {
      if (e.target === $('#sheetBackdrop')) closeSheet();
    });
    var qtRewardX = $('#qtRewardX');
    if (qtRewardX) qtRewardX.addEventListener('click', function () { qtRewardClose(true); });
    document.addEventListener('keydown', function (e) {
      if (e.target && e.target.id === 'bwQ' && e.key === 'Enter') {
        e.preventDefault();
        bwSearch();
        return;
      }
      if (e.target && e.target.id === 'wlTitle' && e.key === 'Enter') {
        e.preventDefault();
        wlAddFromForm();
        return;
      }
      if (e.target && e.target.classList && e.target.classList.contains('note-find-in') && e.key === 'Enter') {
        e.preventDefault();
        noteFindRender(e.target);
        noteFindReveal(e.target.closest ? e.target.closest('.note-findbox') : null);
        return;
      }
      if (e.target && (e.target.id === 'bkIsbn' || e.target.id === 'shIsbn') && e.key === 'Enter') {
        e.preventDefault();
        lookupIsbn();
        return;
      }
      if (e.target && (e.target.id === 'bkTitle' || e.target.id === 'shTitle') && acState.items.length) {
        var box = $(fieldIds().box);
        if (box && !box.hidden) {
          if (e.key === 'ArrowDown') {
            acState.index = Math.min(acState.items.length - 1, acState.index + 1);
            markAc(); e.preventDefault(); return;
          }
          if (e.key === 'ArrowUp') {
            acState.index = Math.max(-1, acState.index - 1);
            markAc(); e.preventDefault(); return;
          }
          if (e.key === 'Enter' && acState.index >= 0) {
            e.preventDefault();
            fillFromCatalog(acState.items[acState.index]);
            hideBookSuggest();
            return;
          }
        }
      }
      if (e.target && e.target.classList && e.target.classList.contains('bb-title')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var bbBox = bbAc.box;
          if (bbBox && !bbBox.hidden && bbAc.index >= 0) {
            var chosen = bbAc.items[bbAc.index];
            addBatchBook(e.target.closest('.batch-books'), chosen);
            hideBatchSuggest();
            e.target.value = '';
          } else {
            addBatchBookFrom(e.target.closest('.batch-books'));
            e.target.value = '';
            hideBatchSuggest();
          }
          return;
        }
        if (bbAc.items.length && bbAc.box && !bbAc.box.hidden) {
          if (e.key === 'ArrowDown') {
            bbAc.index = Math.min(bbAc.items.length - 1, bbAc.index + 1);
            $$('.ac-item', bbAc.box).forEach(function (el, i) { el.classList.toggle('on', i === bbAc.index); });
            e.preventDefault();
            return;
          }
          if (e.key === 'ArrowUp') {
            bbAc.index = Math.max(-1, bbAc.index - 1);
            $$('.ac-item', bbAc.box).forEach(function (el, i) { el.classList.toggle('on', i === bbAc.index); });
            e.preventDefault();
            return;
          }
        }
      }
      if (e.key === 'Escape') {
        if (scanState.open) { closeScanner(); return; }
        var acBox = $(fieldIds().box);
        if (acBox && !acBox.hidden) { hideBookSuggest(); return; }
        if (bbAc.box && !bbAc.box.hidden) { hideBatchSuggest(); return; }
        if (!$('#sheetBackdrop').hidden) closeSheet();
      }
    });

    /* 학습노트 쓰기: 툴바 버튼을 눌러도 방금 고른 글자 범위가 살아 있게 기억해 둔다 */
    document.addEventListener('selectionchange', function () {
      var sel = document.getSelection ? document.getSelection() : null;
      if (!sel || !sel.rangeCount) return;
      var r = sel.getRangeAt(0);
      var node = r.commonAncestorContainer;
      var el = node && node.nodeType === 1 ? node : (node ? node.parentNode : null);
      if (el && el.closest && el.closest('.note-editor')) noteSel.range = r.cloneRange();
    });

    /* 주소의 해시로 탭 열기 — #study(학습노트). 예전에 다른 앱들이 쓰던 #portfolio 도 학습노트로 잇는다. */
    function tabFromHash() {
      var h = String(location.hash || '').replace(/^#/, '').split('?')[0];
      if (h === 'portfolio') h = 'study';
      return TABS.indexOf(h) >= 0 ? h : '';
    }
    window.addEventListener('hashchange', function () {
      var tab = tabFromHash();
      if (tab && tab !== ui.tab) setTab(tab);
    });

    var initial = tabFromHash();
    setTab(initial || 'books');

    /* 🔗 외부 학습 웹앱이 인박스에 넣은 기록(또는 ?importStudy=…)이 있으면 바로 학습노트에 합친다 */
    try { extCheckOnOpen({ skipRender: true }); render(); } catch (e) { /* 못 읽어도 앱은 그대로 */ }
    /* v70: 학습노트에만 글자로 있던 단계 줄을 책·집중듣기 기록으로 채웠으면 이 기기에 한 번 저장해 둔다 */
    try { if (R.hasPendingStudyBackfill && R.hasPendingStudyBackfill()) R.save({ keepUpdatedAt: true }); } catch (e) { /* 저장 못 해도 화면은 그대로 */ }
    /* v71: 0분으로 담긴 흘려듣기 기록을 항목 초·학습노트 시간에서 되살렸으면 이 기기에 저장해 둔다 */
    try { if (R.hasPendingListeningBackfill && R.hasPendingListeningBackfill()) R.save({ keepUpdatedAt: true }); } catch (e) { /* 저장 못 해도 화면은 그대로 */ }
    window.addEventListener('focus', function () { try { extCheckOnOpen({}); } catch (e) {} });
    window.addEventListener('storage', function (e) {
      if (e && e.key === R.EXT_INBOX_KEY) { try { extCheckOnOpen({}); } catch (err) {} }
    });

    // 친구가 보낸 비교 링크(?compare=…)로 열었으면 저장할지 물어본다
    try { initCompareFromUrl(); } catch (e) { /* 주소를 읽지 못해도 앱은 그대로 */ }

    /* 구글 시트 동기화: 기록이 저장될 때마다 잠깐 모았다가 시트로 보내고,
       앱을 열면 시트에 더 새 기록이 있는지 조용히 확인한다 */
    R.setSaveHook(function () { scheduleSyncPush(); });
    var savedCfg = syncCfg();
    syncState.lastSyncAt = savedCfg.lastSyncAt;
    updateSyncBadge();
    if (R.isSyncReady(savedCfg) && savedCfg.autoSync) {
      setTimeout(function () { syncPull(true); }, 600);
    }
    window.addEventListener('online', function () {
      var onCfg = syncCfg();
      if (R.isSyncReady(onCfg) && onCfg.autoSync) syncPull(true);
      if (sharedUrl()) refreshSharedCatalog(true);
    });

    /* 🌐 공용 책 사전: 주소가 있으면 앱을 열 때 조용히 새 목록을 받아 둔다 */
    var sharedInfo = R.sharedCatalogInfo();
    sharedState.count = sharedInfo.count;
    sharedState.fetchedAt = sharedInfo.fetchedAt;
    if (sharedUrl()) setTimeout(function () { refreshSharedCatalog(true); }, 1200);

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 시험용 (콘솔에서 확인할 때만 사용) */
  window.__rp = {
    ui: ui, render: render, setTab: setTab, toast: toast,
    list: {
      view: viewList, store: bingoStore, save: bingoSave, drop: bingoDropStore,
      filtered: listFiltered, gridHtml: bingoGridHtml, decor: bingoDecor,
      stats: function () { return bingoStats(bingoDecor(bingoStore())); },
      lines: BINGO_LINES, auto: bingoAutoFill, pick: bingoPickBoard, fillEmpty: bingoFillEmpty,
      clear: bingoClearBoard, toggle: bingoToggle, syncRead: bingoSyncRead,
      addSel: bingoAddSel, delSel: bingoDelSel, sheetHtml: bingoPrintSheetHtml,
      printSheetHtml: bingoSubHtml, weeklyHtml: weeklySubHtml, bestHtml: bestTabHtml,
      draft: function () { return wlDraft; }, parseBulk: wlParseBulk, bulkAdd: wlBulkAdd,
      addBook: wlAddBook, resetDraft: wlResetDraft, libFullText: libFullText
    },
    bw: {
      view: viewBooks, area: bwArea, areaBar: bwAreaBar, subBar: bwSubBar,
      input: bwInputHtml, list: bwListHtml, my: bwMyHtml, goal: bwGoalHtml,
      local: bwLocal, listenLocal: bwListenLocal, search: bwSearch, results: bwResultsHtml,
      focusItems: bwFocusItems, focusHits: bwFocusBookHits, focusRemote: bwFocusRemote,
      addBook: bwNewBook, addListen: bwSaveListen, state: function () { return bwState; },
      importSheet: bwImportSheetHtml, findPanel: bwFindPanelHtml, row: bwBookRow,
      pickedLevel: bwPickedLevel, setLevel: bwSetPickedLevel, levelPick: bwLevelPickHtml,
      pick: function () { return bwPick; }, pickLevel: bwPickLevel,
      take: function () { return ui.bwTake; },
      openEntry: bwOpenEntry, entry: function () { return ui.bwEntry; }, entryHtml: bwEntryHtml,
      saveEntry: bwEntrySave, editEntry: bwEditEntry, titleMeta: bwTitleMeta,
      summary: bwSummaryLine, detail: bwDetailHtml, passiveRecent: bwPassiveRecent,
      videoItems: bwVideoItems, videoSearch: function (q, l) { return R.videoSearch(q, l); }, videoInfo: R.videoInfo,
      myData: { focus: bwFocusMyData, book: bwBookMyData, passive: bwPassiveData },
      base: { get: bwBaseFor, save: bwBaseSave },
      metric: { get: bwMetricOf, set: bwMetricSet },
      chart: bwMyChartHtml, baseCard: bwBaseCardHtml
    },
    audio: {
      find: audioFindClick, url: audioSearchUrl, pick: pickItunesAudiobook, minutes: itunesBookMinutes
    },
    trigger: function (act, attrs) {
      var btn = {
        value: attrs && attrs.value,
        getAttribute: function (k) {
          if (k === 'data-act') return act;
          var key = String(k == null ? '' : k).replace(/^data-/, '');
          return attrs && Object.prototype.hasOwnProperty.call(attrs, key) ? String(attrs[key]) : null;
        },
        closest: function () { return null; },
        classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } }
      };
      onClick({ target: { closest: function () { return btn; } }, preventDefault: function () {} });
      return act;
    },
    triggerChange: function (act, attrs) {
      var el = {
        value: attrs && attrs.value,
        name: attrs && attrs.name,
        getAttribute: function (k) {
          if (k === 'data-act') return act;
          var key = String(k == null ? '' : k).replace(/^data-/, '');
          return attrs && Object.prototype.hasOwnProperty.call(attrs, key) ? String(attrs[key]) : null;
        },
        classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } }
      };
      onChange({ target: el });
      return act;
    },
    profiles: {
      sheet: profilesSheetHtml, open: openProfileSheet, switch: doSwitchProfile,
      name: profileName, pill: function () { var el = $('#profilePillName'); return el ? el.textContent : ''; }
    },
    compare: {
      view: viewCompare, mine: compareMine, make: makeCompareCode, copy: copyText,
      addSheet: compareAddSheetHtml, incoming: incomingCardHtml, openIncoming: openIncomingCompare,
      fromUrl: initCompareFromUrl
    },
    forms: { book: bookFormHtml, shelf: shelfFormHtml, listen: listenFormHtml, study: studyFormHtml, batch: batchStudyHtml },
    note: {
      view: studyWriteView, import: noteImport, save: noteSave, draft: noteDraft,
      capture: noteCapture, box: noteFor, status: bugStatusOf, cache: function () { return noteCache; }
    },
    stats: {
      view: viewStats, practice: statsPracticeCard, monthly: statsMonthlyCard,
      books: statsBookRecordCard, levels: statsLevelCard, table: levelTableHtml
    },
    study: {
      view: viewStudy, write: studyWriteView, day: studyDayView, week: studyWeekView,
      plan: viewPlan, result: viewPlanResult, portfolio: viewPortfolio, cats: viewCatManager,
      capture: planCapture, draft: function () { return ui.planDraft; },
      todayResult: todayResultHtml, weekResult: weekResultHtml
    },
    ac: { fill: fillFromCatalog, hide: hideBookSuggest, suggest: bookSuggestHtml },
    net: {
      state: function () { return netState; },
      setItems: function (list) { netState.items = list || []; },
      mode: function () { return isShelfSheet() ? 'shelf' : 'book'; },
      render: netRender, pick: netPick, reset: netReset, search: netSearch
    },
    nl: {
      card: nlCertCardHtml, key: function () { return R.loadNlCert(); },
      save: function (v) { return R.saveNlCert(v); }, url: function (q) { return R.nlSeojiUrl(R.loadNlCert(), q); }
    },
    gb: {
      card: gbooksKeyCardHtml, key: function () { return R.loadGBooksKey(); },
      save: function (v) { return R.saveGBooksKey(v); }, clear: function () { return R.clearGBooksKey(); },
      url: function (q) { return R.googleBooksUrl(q); }, isbnUrl: function (isbn) { return R.googleBooksIsbnUrl(isbn); }
    },
    isbn: {
      field: isbnFieldHtml, value: isbnFieldValue, hint: function () { var el = $(fieldIds().isbnHint); return el ? el.innerHTML : ''; },
      lookup: lookupIsbn, apply: applyIsbnItem, norm: function (v) { return R.normIsbn(v); },
      state: function () { return isbnState; }
    },
    scan: {
      open: openScanner, close: closeScanner, torch: toggleScannerTorch, torchSet: scanTorchSet,
      state: function () { return scanState; }, pickBack: pickBackCamera, cameras: scanLoadCameras,
      fromCode: isbnFromCode, pick: pickScannedIsbn, found: scanFound,
      photo: scanPhoto, runHtml5: runHtml5Scan, message: function () {
        var el = $('#scanMsg'); return el ? el.textContent : '';
      }
    },
    sync: {
      state: function () { return syncState; },
      pull: syncPull, push: syncPush, connect: syncConnect,
      schedule: scheduleSyncPush, card: syncCardHtml, statusText: syncStatusText
    },
    shared: {
      state: function () { return sharedState; },
      url: sharedUrl, refresh: refreshSharedCatalog, card: sharedCardHtml,
      statusText: sharedStatusText, contribute: contributeBook, field: shareFieldHtml
    },
    ext: {
      check: extCheckOnOpen, banner: function () { return ui.extBanner; },
      setBanner: function (b) { ui.extBanner = b || null; }, html: extBannerHtml
    },
    quest: {
      view: viewQuest, wallet: qtWalletHtml, timerCard: qtTimerCardHtml, questsCard: qtQuestsCardHtml,
      couponsCard: qtCouponsCardHtml, certsCard: qtCertsCardHtml, shopCard: qtShopCardHtml, historyCard: qtHistoryCardHtml,
      finishSheet: qtFinishSheetHtml, rewardEditor: qtRewardEditorHtml, shopEditor: qtShopEditorHtml,
      spendSheet: qtSpendSheetHtml, certForm: qtCertFormHtml, certPrintHtml: qtCertPrintHtml,
      start: qtStart, pause: qtPauseTimer, elapsed: qtElapsedMs, clock: qtFmtClock, timer: function () { return qt.timer; },
      openFinish: qtOpenFinishSheet, finishCommit: qtFinishCommit, stop: qtStopTimer,
      finish: function () { return qt.finish; },
      rewardOpen: qtRewardModalOpen, rewardClose: qtRewardClose, rewardState: function () { return qt.reward; },
      chestReveal: qtChestReveal, showReveal: qtShowReveal,
      cam: function () { return qtCam; }, camStart: qtCamStart, camStop: qtCamStop, camSample: qtCamSample, camDom: qtCamDom
    }
  };
})();
