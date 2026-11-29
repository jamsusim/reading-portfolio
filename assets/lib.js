/* lib.js — 데이터 저장·계산·CSV 가져오기/내보내기 (외부 라이브러리 없음) */
(function (global) {
  'use strict';

  var STORE_KEY = 'readingPortfolio.v1';
  var SYNC_KEY = 'readingPortfolio.sync.v1';
  var SYNC_APP = 'reading-portfolio';
  var SCHEMA_VERSION = 1;

  // 공용 책 사전(모두가 함께 채우는 책 정보) 웹 앱 주소 — 비워 두면 설정 화면에서 넣은 주소를 쓴다
  var SHARED_CATALOG_URL = '';

  var LANGS = { ko: '한글책', en: '영어책' };

  var LEVELS = {
    ko: ['J0', 'J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7', 'J8', 'J9', 'J10'],
    en: ['JK1', 'JK2', 'JK3', 'JK4', 'JK5', 'JK6', 'JK7', 'JK8', 'JK9', 'JK10']
  };

  var CATEGORIES = ['창작', '사회', '과학', '수학', '인문/역사', '리더스북', '챕터북', '기타'];

  // 영어는 다섯 가지로 나눠 기록하고, 통계에서는 합계도 함께 본다
  var ENGLISH_CATS = ['영어책', '흘듣', '집듣', '리딩', '보카'];
  var LEGACY_ENGLISH = '영어'; // 예전 기록에 남아 있는 '영어' 항목 (지우지 않고 영어 합계에 포함)
  var NO_TIME_CATS = ['엄마공부', '메모']; // 시간 없이 메모만 남기는 항목
  var BOOK_LANG_CATS = { '한글책읽기': 'ko', '영어책': 'en' }; // 이 줄에서는 책도 함께 담을 수 있다

  var STUDY_CATS = ENGLISH_CATS.concat(['한글책읽기', '교과', '수학', '연산', '음미체', '한자', '엄마공부', '메모']);

  var CAT_COLORS = {
    '창작': '#D9704F', '사회': '#B9863F', '과학': '#5E8C74', '수학': '#5A7FA8',
    '인문/역사': '#8E6FA8', '리더스북': '#C97B9A', '챕터북': '#6E9AA8', '기타': '#A79B8F'
  };
  var STUDY_COLORS = {
    '영어책': '#4E8C6E', '흘듣': '#86B39A', '집듣': '#2F6A52', '리딩': '#4F8A8B', '보카': '#6E6FA8',
    '영어': '#4E8C6E',
    '한글책읽기': '#D9704F', '교과': '#B9863F', '수학': '#5A7FA8',
    '연산': '#8E6FA8', '음미체': '#C97B9A', '한자': '#8A6A4F', '엄마공부': '#8C93A8', '메모': '#A79B8F'
  };

  var LISTEN_TYPES = { focus: '집중듣기', passive: '흘려듣기' };
  var STATUS = { reading: '읽는중', done: '완료' };

  var RATES = [
    { v: 5, label: '아주 재미있다', face: '😍' },
    { v: 4, label: '재미있다', face: '🙂' },
    { v: 3, label: '보통', face: '😐' },
    { v: 2, label: '재미없다', face: '🙁' },
    { v: 1, label: '아주 재미없다', face: '😖' }
  ];

  /* ── 기본 유틸 ───────────────────────── */

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function toDateStr(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function todayStr() { return toDateStr(new Date()); }

  function shiftDays(iso, days) {
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + days);
    return toDateStr(d);
  }

  function dateObj(iso) {
    var p = String(iso || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2] || 1));
  }

  function isValidIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }

  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  function weekdayName(iso) { return WD[dateObj(iso).getDay()]; }

  function monthKey(iso) { return String(iso || '').slice(0, 7); }

  function monthLabel(ym) {
    var p = String(ym).split('-');
    return Number(p[0]) + '년 ' + Number(p[1]) + '월';
  }

  function fmtDate(iso) {
    if (!isValidIso(iso)) return '';
    var p = iso.split('-');
    return Number(p[1]) + '월 ' + Number(p[2]) + '일 (' + weekdayName(iso) + ')';
  }

  function fmtDateShort(iso) {
    if (!isValidIso(iso)) return '';
    var p = iso.split('-');
    return Number(p[1]) + '/' + Number(p[2]);
  }

  function fmtMin(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    if (m < 60) return m + '분';
    var h = Math.floor(m / 60), r = m % 60;
    return r === 0 ? h + '시간' : h + '시간 ' + r + '분';
  }

  function fmtMinShort(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    if (m < 60) return m + '분';
    var h = Math.floor(m / 60), r = m % 60;
    return r === 0 ? h + '시간' : h + '시간' + r + '분';
  }

  function num(v) {
    var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }

  // '1시간 30분', '90분', '1.5시간' 같은 표기를 분으로
  function parseMinutes(v) {
    var s = String(v == null ? '' : v);
    if (/시간/.test(s)) {
      var h = Number((s.match(/(\d+(?:\.\d+)?)\s*시간/) || [0, 0])[1]) || 0;
      var m = Number((s.match(/(\d+)\s*분/) || [0, 0])[1]) || 0;
      return Math.round(h * 60 + m);
    }
    return Math.round(num(s));
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function sum(arr, fn) {
    var t = 0;
    for (var i = 0; i < arr.length; i++) t += fn ? fn(arr[i]) : Number(arr[i]) || 0;
    return t;
  }

  function groupBy(arr, fn) {
    var out = {};
    arr.forEach(function (x) {
      var k = fn(x);
      (out[k] = out[k] || []).push(x);
    });
    return out;
  }

  /* ── 상태 저장 ───────────────────────── */

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      settings: { goalKo: 300, goalEn: 1000, profile: '', bookSearchProxyUrl: '' },
      books: [],
      listening: [],
      study: [],
      shelf: [],
      catalog: [],
      updatedAt: null
    };
  }

  var state = defaultState();

  function normalizeLoaded(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;
    var st = raw.settings || {};
    s.settings.goalKo = Math.max(1, Math.round(num(st.goalKo) || 300));
    s.settings.goalEn = Math.max(1, Math.round(num(st.goalEn) || 1000));
    s.settings.profile = typeof st.profile === 'string' ? st.profile.slice(0, 40) : '';
    s.settings.bookSearchProxyUrl = normProxyUrl(st.bookSearchProxyUrl);
    s.books = Array.isArray(raw.books) ? raw.books.filter(Boolean).map(normBook) : [];
    s.listening = Array.isArray(raw.listening) ? raw.listening.filter(Boolean).map(normListening) : [];
    s.study = Array.isArray(raw.study) ? raw.study.filter(Boolean).map(normStudy) : [];
    s.shelf = Array.isArray(raw.shelf) ? raw.shelf.filter(Boolean).map(normShelf) : [];
    s.catalog = Array.isArray(raw.catalog) ? raw.catalog.filter(Boolean).map(normCatalog) : [];
    s.updatedAt = raw.updatedAt || null;
    return s;
  }

  function normBook(b) {
    return {
      id: b.id || uid('bk'),
      lang: b.lang === 'en' ? 'en' : 'ko',
      isbn: normIsbn(b.isbn),
      title: String(b.title || '').trim(),
      series: String(b.series || '').trim(),
      author: String(b.author || '').trim(),
      publisher: String(b.publisher || '').trim(),
      pages: Math.max(0, Math.round(num(b.pages))),
      level: normLevel(b.level, b.lang === 'en' ? 'en' : 'ko'),
      category: CATEGORIES.indexOf(b.category) >= 0 ? b.category : '',
      status: b.status === 'reading' ? 'reading' : 'done',
      rating: clamp(Math.round(num(b.rating)), 0, 5),
      date: isValidIso(b.date) ? b.date : todayStr(),
      memo: String(b.memo || '').trim()
    };
  }

  function normListening(l) {
    return {
      id: l.id || uid('ls'),
      type: l.type === 'passive' ? 'passive' : 'focus',
      minutes: clamp(Math.round(num(l.minutes)), 0, 1440),
      title: String(l.title || '').trim(),
      date: isValidIso(l.date) ? l.date : todayStr(),
      rating: clamp(Math.round(num(l.rating)), 0, 5),
      memo: String(l.memo || '').trim()
    };
  }

  function normStudy(s) {
    return {
      id: s.id || uid('st'),
      date: isValidIso(s.date) ? s.date : todayStr(),
      category: isValidStudyCat(s.category) ? s.category : '교과',
      minutes: clamp(Math.round(num(s.minutes)), 0, 1440),
      memo: String(s.memo || '').trim()
    };
  }

  function isValidStudyCat(c) { return STUDY_CATS.indexOf(c) >= 0 || c === LEGACY_ENGLISH; }
  function isEnglishCat(c) { return ENGLISH_CATS.indexOf(c) >= 0 || c === LEGACY_ENGLISH; }
  function isNoTimeCat(c) { return NO_TIME_CATS.indexOf(c) >= 0; }
  function bookLangOfCat(c) { return BOOK_LANG_CATS[c] || ''; }

  // 책장 책 — 단계·영역은 직접 고르고, 인터넷 검색으로 지은이·쪽수를 채울 수 있다
  function normShelf(s) {
    return {
      id: s.id || uid('sh'),
      lang: s.lang === 'en' ? 'en' : 'ko',
      level: normLevel(s.level, s.lang === 'en' ? 'en' : 'ko'),
      category: CATEGORIES.indexOf(s.category) >= 0 ? s.category : '기타',
      title: String(s.title || '').trim(),
      isbn: normIsbn(s.isbn),
      author: String(s.author || '').trim().slice(0, 60),
      pages: Math.max(0, Math.round(num(s.pages)))
    };
  }

  function normCatalog(c) {
    return {
      id: c.id || uid('ct'),
      lang: c.lang === 'en' ? 'en' : 'ko',
      isbn: normIsbn(c.isbn),
      title: String(c.title || '').trim(),
      series: String(c.series || '').trim(),
      author: String(c.author || '').trim(),
      publisher: String(c.publisher || '').trim(),
      pages: Math.max(0, Math.round(num(c.pages))),
      level: normLevel(c.level, c.lang === 'en' ? 'en' : 'ko'),
      category: CATEGORIES.indexOf(c.category) >= 0 ? c.category : ''
    };
  }

  function normLevel(v, lang) {
    var list = LEVELS[lang === 'en' ? 'en' : 'ko'];
    if (!v) return '';
    var s = String(v).toUpperCase().replace(/\s+/g, '');
    if (list.indexOf(s) >= 0) return s;
    var m = s.match(/^(JK|J)?(\d{1,2})/);
    if (m) {
      var n = String(Number(m[2]));
      var want = m[1] === 'JK' ? 'JK' + n : (m[1] === 'J' ? 'J' + n : null);
      if (want && list.indexOf(want) >= 0) return want;
      var fallback = (lang === 'en' ? 'JK' : 'J') + n;
      if (list.indexOf(fallback) >= 0) return fallback;
    }
    return '';
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      state = raw ? normalizeLoaded(JSON.parse(raw)) : defaultState();
    } catch (e) {
      console.warn('저장된 기록을 읽지 못했습니다.', e);
      state = defaultState();
    }
    return state;
  }

  var saveHook = null;

  // 저장될 때마다 부르고 싶은 일(구글 시트로 보내기 등)을 걸어 둔다
  function setSaveHook(fn) { saveHook = typeof fn === 'function' ? fn : null; }

  function save(opts) {
    // 다른 기기에서 불러온 기록을 그대로 두고 저장할 때는 시각을 바꾸지 않는다
    if (!(opts && opts.keepUpdatedAt)) state.updatedAt = new Date().toISOString();
    var ok = true;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('저장 실패', e);
      ok = false;
    }
    if (saveHook) { try { saveHook(state, ok); } catch (err) { console.warn('저장 뒤 할 일 실패', err); } }
    return ok;
  }

  /* ── 계산 ────────────────────────────── */

  /* ── 책 정보 카탈로그 (제목 자동완성) ───── */

  // 띄어쓰기·괄호·문장부호를 빼고 비교해서 '구름을 먹은 고양이'와 '구름을먹은고양이'를 같이 찾는다
  function titleKey(t) {
    return String(t == null ? '' : t).toLowerCase()
      .replace(/[「」『』\[\](){}<>·・:;,.!?'"~\-]/g, '')
      .replace(/\s+/g, '')
      .trim();
  }

  function catalogEntries() {
    var map = {};
    var keys = [];

    function put(src, kind) {
      var title = String(src.title || '').trim();
      var k = titleKey(title);
      if (!k) return;
      var e = map[k];
      if (!e) {
        e = map[k] = {
          key: k, title: title, lang: src.lang === 'en' ? 'en' : 'ko', isbn: '',
          series: '', author: '', publisher: '', pages: 0, level: '', category: '',
          readCount: 0, reading: false, shelf: false, shared: false, lastDate: '', sources: []
        };
        keys.push(k);
      }
      ['series', 'author', 'publisher', 'category', 'level'].forEach(function (f) {
        if (!e[f] && src[f]) e[f] = String(src[f]).trim();
      });
      if (!e.pages && src.pages) e.pages = Math.max(0, Math.round(num(src.pages)));
      if (!e.isbn) { var srcIsbn = normIsbn(src.isbn); if (srcIsbn) e.isbn = srcIsbn; }
      if (!e.lang && src.lang) e.lang = src.lang === 'en' ? 'en' : 'ko';
      if (kind === 'book') {
        if (src.status === 'reading') e.reading = true;
        else e.readCount += 1;
        if (src.date && src.date > e.lastDate) e.lastDate = src.date;
      }
      if (kind === 'shelf') e.shelf = true;
      if (kind === 'shared') e.shared = true;
      if (kind && e.sources.indexOf(kind) < 0) e.sources.push(kind);
    }

    state.books.forEach(function (b) { put(b, 'book'); });
    state.shelf.forEach(function (s) { put(s, 'shelf'); });
    state.catalog.forEach(function (c) { put(c, 'catalog'); });
    // 공용 책 사전은 맨 뒤에 붙인다 — 내 기록·책장·목록이 늘 먼저 채워지고,
    // 모르는 책의 빈 칸만 공용 정보로 채워진다
    sharedCatalogItems().forEach(function (s) {
      put({ lang: s.kind, title: s.title, author: s.author, pages: s.pages, isbn: s.isbn, level: s.level, category: s.category }, 'shared');
    });

    return keys.map(function (k) { return map[k]; });
  }

  // 모든 기록에서 모은 책 목록 (많이 읽은 책이 앞으로)
  function catalog() {
    return catalogEntries().sort(function (a, b) {
      return b.readCount - a.readCount || String(a.title).localeCompare(String(b.title));
    });
  }

  function searchCatalog(q, limit) {
    var n = titleKey(q);
    var all = catalogEntries();
    var max = limit || 6;
    if (!n) {
      return all.sort(function (a, b) {
        return b.readCount - a.readCount || String(a.title).localeCompare(String(b.title));
      }).slice(0, max);
    }
    var hits = all.filter(function (e) { return String(e.key).indexOf(n) >= 0; });
    hits.sort(function (a, b) {
      var as = String(a.key).indexOf(n) === 0 ? 0 : 1;
      var bs = String(b.key).indexOf(n) === 0 ? 0 : 1;
      return as - bs || b.readCount - a.readCount ||
        (a.key.length - b.key.length) || String(a.title).localeCompare(String(b.title));
    });
    return hits.slice(0, max);
  }

  function findCatalog(title) {
    var k = titleKey(title);
    if (!k) return null;
    var all = catalogEntries();
    for (var i = 0; i < all.length; i++) {
      if (all[i].key === k) return all[i];
    }
    return null;
  }

  // ISBN으로 찾기 — 내 책벌레 → 내 책장 → 가져온 목록 → 공용 책 사전 순으로 먼저 채운 책
  function findIsbnInCatalog(v) {
    var n = normIsbn(v);
    if (!n) return null;
    var rank = { book: 0, shelf: 1, catalog: 2, shared: 3 };
    function best(e) {
      var r = 9;
      (e.sources || []).forEach(function (s) { if (rank[s] != null && rank[s] < r) r = rank[s]; });
      return r;
    }
    var hits = catalogEntries().filter(function (e) { return e.isbn === n; });
    if (!hits.length) return null;
    hits.sort(function (a, b) { return best(a) - best(b) || b.readCount - a.readCount; });
    return hits[0];
  }

  /* ── 🌐 공용 책 사전 (모두가 함께 채우는 책 정보) ──────────
     책의 정보(종류·제목·지은이·쪽수·단계·영역)만 주고받는다.
     읽은 날짜·메모·별점·이름 같은 개인 기록은 보내지도 받지도 않는다.
     주소는 이 기기에만 저장하고(백업 파일·시트 동기화에 넣지 않음), 받아 둔 목록은
     rp_shared_catalog_v1 에 담았다가 제목 자동완성의 맨 뒤에 붙인다. */

  var SHARED_KEY = 'rp_shared_catalog_v1';
  var SHARE_PREF_KEY = 'rp_share_book_v1';
  var SHARED_FIELDS = ['kind', 'title', 'author', 'pages', 'level', 'category', 'isbn'];
  var sharedMemo = { raw: null, items: [] };

  function normSharedUrl(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
    if (!/^https?:\/\//i.test(s)) {
      if (/^[\w.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(s)) s = 'https://' + s;
      else return '';
    }
    return s.slice(0, 600);
  }

  function sharedStore() {
    try {
      var raw = localStorage.getItem(SHARED_KEY);
      var o = raw ? JSON.parse(raw) : null;
      return (o && typeof o === 'object') ? o : {};
    } catch (e) {
      return {};
    }
  }

  function sharedCatalogUrl() {
    return normSharedUrl(sharedStore().url) || normSharedUrl(SHARED_CATALOG_URL);
  }

  function saveSharedCatalogUrl(v) {
    var s = sharedStore();
    var next = normSharedUrl(v);
    // 주소를 바꾸면 다른 사전이므로 받아 둔 목록은 버린다
    if (next !== normSharedUrl(s.url)) { s.items = []; s.count = 0; s.fetchedAt = ''; }
    s.url = next;
    try { localStorage.setItem(SHARED_KEY, JSON.stringify(s)); } catch (e) { /* 무시 */ }
    return s.url;
  }

  // 공용 사전에서 받은 책 — 약속한 여섯 칸만 남긴다 (날짜·메모·이름은 아예 들이지 않음)
  function normSharedItem(raw) {
    var it = raw || {};
    var title = String(it.title || '').trim().slice(0, 120);
    if (!title) return null;
    var kindRaw = it.kind || it.lang;
    var kind = kindRaw === 'en' || kindRaw === 'ko' ? kindRaw : (guessLang(title, it.author) || 'ko');
    var pages = Math.round(num(it.pages));
    if (!isFinite(pages) || pages < 0 || pages > 5000) pages = 0;
    return {
      kind: kind,
      title: title,
      author: String(it.author || '').trim().slice(0, 60),
      pages: pages,
      isbn: normIsbn(it.isbn),
      level: normLevel(it.level, kind),
      category: CATEGORIES.indexOf(it.category) >= 0 ? it.category : '',
      contributions: clamp(Math.round(num(it.contributions)), 0, 9999)
    };
  }

  function sharedCatalogItems() {
    var raw = null;
    try { raw = localStorage.getItem(SHARED_KEY); } catch (e) { raw = null; }
    // 제목을 칼 때마다 다시 해석하지 않도록 마지막 결과를 들고 있는다
    if (raw === sharedMemo.raw) return sharedMemo.items;
    var s = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    var list = (s && Array.isArray(s.items)) ? s.items.map(normSharedItem).filter(Boolean) : [];
    sharedMemo.raw = raw;
    sharedMemo.items = list;
    return list;
  }

  function saveSharedCatalog(items, fetchedAt) {
    var s = sharedStore();
    var list = (items || []).map(normSharedItem).filter(Boolean);
    s.items = list;
    s.count = list.length;
    s.fetchedAt = String(fetchedAt || new Date().toISOString()).slice(0, 32);
    try {
      localStorage.setItem(SHARED_KEY, JSON.stringify(s));
    } catch (e) {
      return false;
    }
    return true;
  }

  function clearSharedCatalog() {
    var s = sharedStore();
    s.items = [];
    s.count = 0;
    s.fetchedAt = '';
    try { localStorage.setItem(SHARED_KEY, JSON.stringify(s)); } catch (e) { /* 무시 */ }
  }

  function sharedCatalogInfo() {
    var s = sharedStore();
    return {
      url: sharedCatalogUrl(),
      count: Array.isArray(s.items) ? s.items.length : 0,
      fetchedAt: typeof s.fetchedAt === 'string' ? s.fetchedAt : ''
    };
  }

  function sharedListUrl(url, q, limit) {
    var base = normSharedUrl(url);
    if (!base) return '';
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    var out = base + sep + 'action=list';
    var s = String(q == null ? '' : q).replace(/\s+/g, ' ').trim().slice(0, 80);
    if (s) out += '&q=' + encodeURIComponent(s);
    if (limit) out += '&limit=' + Math.round(Number(limit) || 0);
    return out;
  }

  function parseSharedCatalogResponse(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, message: '공용 책 사전에서 답을 읽지 못했어요.', items: [] };
    }
    if (Object.prototype.toString.call(raw) === '[object Array]') raw = { ok: true, items: raw };
    if (raw.ok === false) {
      return {
        ok: false,
        message: String(raw.error || raw.hint || '공용 책 사전을 읽지 못했어요.').slice(0, 200),
        items: []
      };
    }
    var arr = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.catalog) ? raw.catalog : []);
    var items = arr.map(normSharedItem).filter(Boolean);
    return {
      ok: true, items: items, count: items.length, empty: !items.length,
      hint: String(raw.hint || '').slice(0, 200)
    };
  }

  /* 공용 사전으로 보낼 책 정보 — 이 일곱 칸만. 날짜·메모·별점·출판사·시리즈·이름은 담지 않는다 */
  function sharePayload(item) {
    var it = item || {};
    var title = String(it.title || '').trim().slice(0, 120);
    var kind = it.kind === 'en' || it.lang === 'en' ? 'en'
      : (it.kind === 'ko' || it.lang === 'ko' ? 'ko' : (guessLang(title) === 'en' ? 'en' : 'ko'));
    var pages = Math.round(num(it.pages));
    return {
      kind: kind,
      title: title,
      author: String(it.author || '').trim().slice(0, 60),
      pages: (isFinite(pages) && pages >= 0 && pages <= 5000) ? pages : 0,
      isbn: normIsbn(it.isbn),
      level: normLevel(it.level, kind),
      category: CATEGORIES.indexOf(it.category) >= 0 ? it.category : ''
    };
  }

  function buildContributeBody(item) {
    return JSON.stringify({ action: 'contribute', item: sharePayload(item) });
  }

  // '공용 책 사전에 책 정보 나누기' 체크 상태 (한 번 고른 값을 기억)
  function sharePref() {
    try {
      var v = localStorage.getItem(SHARE_PREF_KEY);
      return v === null ? true : v === '1';
    } catch (e) {
      return true;
    }
  }

  function setSharePref(on) {
    try { localStorage.setItem(SHARE_PREF_KEY, on ? '1' : '0'); } catch (e) { /* 무시 */ }
    return !!on;
  }

  /* ── 인터넷 책 검색 (Google Books · Open Library · 네이버 책 연결) ─────
     검색은 브라우저에서 직접 하고, 응답을 앱이 쓰는 모양으로 바꾸는 일만 여기서 한다. */

  var SEARCH_SOURCES = { naver: '네이버 책', google: 'Google Books', openlibrary: 'Open Library' };

  function hasHangul(s) { return /[\uAC00-\uD7A3]/.test(String(s == null ? '' : s)); }

  // 제목·지은이에 한글이 있으면 한글책, 로마자만 있으면 영어책으로 본다
  function guessLang(a, b) {
    var text = String(a == null ? '' : a) + ' ' + String(b == null ? '' : b);
    if (hasHangul(text)) return 'ko';
    if (/[A-Za-z]/.test(text)) return 'en';
    return '';
  }

  function stripTags(s) {
    return String(s == null ? '' : s)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
  }

  // 설정에 붙여 넣는 검색 주소 — 앞에 https:// 를 빠뜨려도 알아서 붙인다
  function normProxyUrl(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) {
      if (/^[\w.-]+\.[a-z]{2,}(\/|$|\?)/i.test(s)) s = 'https://' + s;
      else return '';
    }
    return s.slice(0, 600);
  }

  function searchQuery(q) {
    return String(q == null ? '' : q).replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function googleBooksUrl(q) {
    return 'https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(searchQuery(q)) +
      '&maxResults=6&printType=books';
  }

  // ISBN 한 권을 바로 물어보는 주소 (제목 검색과 달리 결과가 한 권으로 좁혀진다)
  function googleBooksIsbnUrl(isbn) {
    return googleBooksUrl('isbn:' + normIsbn(isbn));
  }

  function openLibraryIsbnUrl(isbn) {
    return 'https://openlibrary.org/search.json?q=' + encodeURIComponent('isbn:' + normIsbn(isbn)) +
      '&limit=3&fields=title,author_name,publisher,number_of_pages_median,first_publish_year,language,isbn';
  }

  // ISBN으로 찾은 결과들 — 스캔한 ISBN이 똑같은 책을 앞에 둔다
  function mergeIsbnResults(groups, isbn, limit) {
    var g = groups || {};
    var n = normIsbn(isbn);
    var lang = isbnLang(n);
    var order = lang === 'en' ? ['google', 'openlibrary', 'naver'] : ['naver', 'google', 'openlibrary'];
    var seen = {};
    var all = [];
    order.forEach(function (key) {
      mapSearchItems(g[key], key).forEach(function (it) {
        var k = titleKey(it.title);
        if (!k || seen[k]) return;
        seen[k] = 1;
        all.push(it);
      });
    });
    var exact = all.filter(function (it) { return it.isbn === n; });
    var rest = all.filter(function (it) { return it.isbn !== n; });
    return exact.concat(rest).slice(0, limit || 6);
  }

  function openLibraryUrl(q) {
    return 'https://openlibrary.org/search.json?q=' + encodeURIComponent(searchQuery(q)) +
      '&limit=5&fields=title,author_name,publisher,number_of_pages_median,first_publish_year,language,isbn';
  }

  function proxySearchUrl(proxy, q) {
    var base = normProxyUrl(proxy);
    if (!base) return '';
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    return base + sep + 'q=' + encodeURIComponent(searchQuery(q));
  }

  // ISBN 다듬기 — 하이픈·공백을 빼고 숫자와 맨 끝의 X만 남긴다. 10자리·13자리가 아니면 빈 값
  function normIsbn(v) {
    var s = String(v == null ? '' : v).toUpperCase().replace(/[^0-9X]/g, '');
    if (s.length !== 10 && s.length !== 13) return '';
    if (s.length === 13) return s.indexOf('X') >= 0 ? '' : s;
    // 10자리 ISBN은 마지막 한 자리만 X일 수 있다
    return (s.indexOf('X') >= 0 && s.indexOf('X') !== 9) ? '' : s;
  }

  // ISBN 앞자리로 한글책/영어책을 짐작한다 (97889·97911 = 한국, 9780·9781 = 영어권)
  function isbnLang(v) {
    var s = normIsbn(v);
    if (!s) return '';
    if (s.length === 13) {
      if (s.indexOf('97889') === 0 || s.indexOf('97911') === 0) return 'ko';
      if (s.indexOf('9780') === 0 || s.indexOf('9781') === 0) return 'en';
      return '';
    }
    if (/^89/.test(s)) return 'ko';
    if (/^[01]/.test(s)) return 'en';
    return '';
  }

  // '9788936434121 8936434125' → 13자리부터
  function isbnOf(v) {
    var s = String(v == null ? '' : v).replace(/[^0-9Xx]+/g, ' ').trim();
    var parts = s.split(/\s+/).filter(Boolean);
    var i;
    for (i = 0; i < parts.length; i++) { if (parts[i].length === 13) return parts[i]; }
    for (i = 0; i < parts.length; i++) { if (parts[i].length === 10) return parts[i]; }
    return '';
  }

  // '롤링 지음', '김영하 저' 처럼 이름 뒤에 붙은 역할 말을 뺀다
  function cleanAuthor(s) {
    var t = stripTags(s).replace(/\s*\|\s*/g, ', ').replace(/\s*,\s*/g, ', ');
    t = t.replace(/\s*(?:지음|지은이|저자|저|글\s*[·,]?\s*그림|글|그림|옮김|역자|역|편저|편|감수|원작)\s*(?=,|$)/g, '');
    return t.replace(/^[\s,]+|[\s,]+$/g, '');
  }

  // 어느 검색처에서 온 결과든 같은 모양으로 맞춘다
  function normSearchItem(raw, source) {
    var it = raw || {};
    var title = stripTags(it.title || it.name || it.volumeInfo && it.volumeInfo.title || '');
    var author = cleanAuthor(it.author || it.authors || it.author_name || '');
    var publisher = stripTags(it.publisher || '');
    var pages = Math.round(num(it.pages || it.pageCount || it.page_count ||
      it.number_of_pages_median || it.number_of_pages || 0));
    var lang = (it.lang === 'ko' || it.lang === 'en') ? it.lang : guessLang(title, author);
    return {
      title: title,
      author: author,
      publisher: publisher,
      pages: (pages > 0 && pages < 10000) ? pages : 0,
      year: String(it.year || it.publishedDate || it.pubdate || '').slice(0, 4),
      isbn: isbnOf(it.isbn),
      lang: lang,
      source: SEARCH_SOURCES[source] || ''
    };
  }

  function mapSearchItems(list, source) {
    return (list || []).map(function (x) { return normSearchItem(x, source); })
      .filter(function (x) { return !!x.title; });
  }

  // https://www.googleapis.com/books/v1/volumes 응답
  function parseGoogleBooks(data) {
    var items = (data && data.items) || [];
    return mapSearchItems(items.map(function (vol) {
      var info = (vol && vol.volumeInfo) || {};
      var nums = (info.industryIdentifiers || []).map(function (x) {
        return String((x && (x.identifier || x.value)) || '').replace(/[^0-9Xx]/g, '');
      });
      var isbn = nums.filter(function (n) { return n.length === 13; })[0] ||
        nums.filter(function (n) { return n.length === 10; })[0] || '';
      return {
        title: info.title,
        author: (info.authors || []).join(', '),
        publisher: info.publisher,
        pages: info.pageCount,
        year: String(info.publishedDate || '').slice(0, 4),
        isbn: isbn,
        lang: (info.language === 'ko' || info.language === 'en') ? info.language : ''
      };
    }), 'google');
  }

  // https://openlibrary.org/search.json 응답
  function parseOpenLibrary(data) {
    var docs = (data && data.docs) || [];
    return mapSearchItems(docs.map(function (d) {
      var langs = d.language || [];
      // 제목이 한글이면 한글책, 아니면 영어판이 있는지 먼저 본다 (한 작품에 여러 언어 판본이 섮여 오기도 함)
      var lang = '';
      if (hasHangul(d.title)) lang = 'ko';
      else if (langs.indexOf('eng') >= 0) lang = 'en';
      else if (langs.indexOf('kor') >= 0) lang = 'ko';
      return {
        title: d.title,
        author: (d.author_name || []).join(', '),
        publisher: (d.publisher || [])[0] || '',
        pages: d.number_of_pages_median,
        year: d.first_publish_year,
        isbn: d.isbn || '',
        lang: lang
      };
    }), 'openlibrary');
  }

  // 네이버 책 검색을 감싼 주소(구글 앱스 스크립트 등)의 응답 — 네이버 원본 그대로여도 되고,
  // {items:[…]}, {documents:[…]}, [{…}] 처럼 단순한 모양이어도 된다
  function parseNaverProxy(data) {
    var arr = [];
    if (Array.isArray(data)) arr = data;
    else if (data && Array.isArray(data.items)) arr = data.items;
    else if (data && Array.isArray(data.documents)) arr = data.documents;
    else if (data && Array.isArray(data.results)) arr = data.results;
    else if (data && Array.isArray(data.books)) arr = data.books;
    return mapSearchItems(arr, 'naver');
  }

  // 여러 검색처 결과를 겹치지 않게 합친다. 한글 제목으로 찾으면 네이버 책이 앞에 온다
  function mergeSearchResults(groups, query, limit) {
    var g = groups || {};
    var order = hasHangul(query)
      ? ['naver', 'google', 'openlibrary']
      : ['google', 'naver', 'openlibrary'];
    var seen = {};
    var out = [];
    var max = limit || 10;
    order.forEach(function (key) {
      mapSearchItems(g[key], key).forEach(function (it) {
        var k = titleKey(it.title);
        if (!k || seen[k]) return;
        seen[k] = 1;
        out.push(it);
      });
    });
    return out.slice(0, max);
  }

  function bookStats() {
    var done = state.books.filter(function (b) { return b.status === 'done'; });
    var ko = done.filter(function (b) { return b.lang === 'ko'; });
    var en = done.filter(function (b) { return b.lang === 'en'; });
    var reading = state.books.filter(function (b) { return b.status === 'reading'; });
    return {
      koBooks: ko.length,
      koPages: sum(ko, function (b) { return b.pages; }),
      enBooks: en.length,
      enPages: sum(en, function (b) { return b.pages; }),
      readingKo: reading.filter(function (b) { return b.lang === 'ko'; }).length,
      readingEn: reading.filter(function (b) { return b.lang === 'en'; }).length,
      readingTotal: reading.length
    };
  }

  function booksOn(iso) {
    return state.books.filter(function (b) { return b.date === iso; });
  }

  function listeningOn(iso) {
    return state.listening.filter(function (l) { return l.date === iso; });
  }

  function studyOn(iso) {
    return state.study.filter(function (s) { return s.date === iso; });
  }

  function daySummary(iso) {
    var listen = listeningOn(iso);
    var st = studyOn(iso);
    var englishStudy = sum(st, function (s) { return isEnglishCat(s.category) ? s.minutes : 0; });
    var englishListen = sum(listen, function (l) { return l.minutes; });
    var other = sum(st, function (s) { return isEnglishCat(s.category) ? 0 : s.minutes; });
    var studyTotal = sum(st, function (s) { return s.minutes; });
    var cats = {};
    st.forEach(function (s) { if (s.minutes > 0) cats[s.category] = (cats[s.category] || 0) + s.minutes; });
    var engRows = ENGLISH_CATS.map(function (c) {
      return { category: c, minutes: cats[c] || 0, days: (cats[c] || 0) > 0 ? 1 : 0 };
    });
    if (cats[LEGACY_ENGLISH] > 0) {
      engRows.push({ category: LEGACY_ENGLISH, minutes: cats[LEGACY_ENGLISH], days: 1, legacy: true });
    }
    return {
      english: englishStudy + englishListen,
      englishStudy: englishStudy,
      englishListen: englishListen,
      englishCats: engRows,
      other: other,
      total: englishStudy + englishListen + other,
      studyTotal: studyTotal,
      listenTotal: englishListen,
      categories: cats,
      books: booksOn(iso),
      listening: listen,
      study: st
    };
  }

  function monthSummary(ym) {
    var st = state.study.filter(function (s) { return monthKey(s.date) === ym; });
    var ls = state.listening.filter(function (l) { return monthKey(l.date) === ym; });
    var bk = state.books.filter(function (b) { return monthKey(b.date) === ym; });
    var from = ym + '-01';
    var to = ym + '-' + pad(new Date(Number(String(ym).slice(0, 4)), Number(String(ym).slice(5, 7)), 0).getDate());
    var r = summaryOf(st, ls, bk, from, to);
    r.ym = ym;
    return r;
  }

  // 기간(from~to, 날짜 문자열 포함)의 학습·듣기·독서를 한 번에 계산
  function rangeSummary(from, to) {
    var st = state.study.filter(function (s) { return inRange(s.date, from, to); });
    var ls = state.listening.filter(function (l) { return inRange(l.date, from, to); });
    var bk = state.books.filter(function (b) { return inRange(b.date, from, to); });
    return summaryOf(st, ls, bk, from, to);
  }

  function inRange(iso, from, to) {
    return isValidIso(iso) && String(iso) >= from && String(iso) <= to;
  }

  function summaryOf(st, ls, bk, from, to) {
    var perCat = {};
    STUDY_CATS.forEach(function (c) { perCat[c] = { minutes: 0, days: {} }; });
    st.forEach(function (s) {
      if (!perCat[s.category]) perCat[s.category] = { minutes: 0, days: {} };
      perCat[s.category].minutes += s.minutes;
      if (s.minutes > 0) perCat[s.category].days[s.date] = 1;
    });

    var daySet = {};
    st.forEach(function (s) { if (s.minutes > 0) daySet[s.date] = 1; });
    ls.forEach(function (l) { if (l.minutes > 0) daySet[l.date] = 1; });

    var totalStudy = sum(st, function (s) { return s.minutes; });
    var totalListen = sum(ls, function (l) { return l.minutes; });
    var daysPracticed = Object.keys(daySet).length;

    // 영어는 영어책·흘듣·집듣·리딩·보카 각각과 합계를 함께 넘긴다
    var engRows = ENGLISH_CATS.map(function (c) {
      return {
        category: c,
        minutes: perCat[c].minutes,
        days: Object.keys(perCat[c].days).length
      };
    });
    if (perCat[LEGACY_ENGLISH] && perCat[LEGACY_ENGLISH].minutes > 0) {
      engRows.push({
        category: LEGACY_ENGLISH,
        minutes: perCat[LEGACY_ENGLISH].minutes,
        days: Object.keys(perCat[LEGACY_ENGLISH].days).length,
        legacy: true
      });
    }
    var englishStudy = sum(engRows, function (r) { return r.minutes; });

    var catList = STUDY_CATS.filter(function (c) { return !isEnglishCat(c); }).map(function (c) {
      return {
        category: c,
        minutes: perCat[c].minutes,
        days: Object.keys(perCat[c].days).length
      };
    }).filter(function (x) { return x.minutes > 0; })
      .sort(function (a, b) { return b.minutes - a.minutes; });

    var done = bk.filter(function (b) { return b.status === 'done'; });

    return {
      from: from,
      to: to,
      totalStudy: totalStudy,
      totalListen: totalListen,
      totalAll: totalStudy + totalListen,
      english: englishStudy + totalListen,
      englishStudy: englishStudy,
      englishCats: engRows,
      daysPracticed: daysPracticed,
      avgPerDay: daysPracticed ? Math.round((totalStudy + totalListen) / daysPracticed) : 0,
      categories: catList,
      booksDone: done.length,
      booksTotal: bk.length,
      pagesDone: sum(done, function (b) { return b.pages; }),
      listenCount: ls.length,
      levels: levelBreakdown(done),
      bookList: done.slice().sort(byDateDesc)
    };
  }

  // 완료한 책을 단계별로 책 수·쪽수 집계
  function levelBreakdown(books) {
    var out = {};
    ['ko', 'en'].forEach(function (lang) {
      var rows = {};
      LEVELS[lang].forEach(function (lv) { rows[lv] = { level: lv, books: 0, pages: 0 }; });
      var extra = { level: '', books: 0, pages: 0 };
      (books || []).filter(function (b) { return b.lang === lang; }).forEach(function (b) {
        var row = (b.level && rows[b.level]) ? rows[b.level] : extra;
        row.books += 1;
        row.pages += Math.max(0, Number(b.pages) || 0);
      });
      var list = LEVELS[lang].map(function (lv) { return rows[lv]; })
        .filter(function (r) { return r.books > 0; });
      if (extra.books) list.push(extra);
      out[lang] = {
        levels: list,
        books: sum(list, function (r) { return r.books; }),
        pages: sum(list, function (r) { return r.pages; })
      };
    });
    return out;
  }

  // 주(월요일~일요일)
  function weekStart(iso) {
    var base = isValidIso(iso) ? iso : todayStr();
    var back = (dateObj(base).getDay() + 6) % 7;
    return shiftDays(base, -back);
  }

  function weekSummary(startIso) {
    var start = weekStart(startIso);
    var end = shiftDays(start, 6);
    var r = rangeSummary(start, end);
    r.start = start;
    r.end = end;
    r.days = [];
    for (var i = 0; i < 7; i++) {
      var iso = shiftDays(start, i);
      var d = daySummary(iso);
      r.days.push({
        iso: iso,
        weekday: weekdayName(iso),
        minutes: d.total,
        study: d.studyTotal,
        listen: d.listenTotal,
        books: d.books.length,
        pages: sum(d.books.filter(function (b) { return b.status === 'done'; }), function (b) { return b.pages; })
      });
    }
    return r;
  }

  // 학년도 (3월 ~ 다음 해 2월)
  function academicYearOf(iso) {
    var base = isValidIso(iso) ? iso : todayStr();
    var y = Number(base.slice(0, 4));
    var m = Number(base.slice(5, 7));
    return m >= 3 ? y : y - 1;
  }

  function academicYearRange(year) {
    var y = Number(year) || academicYearOf(todayStr());
    var lastFeb = new Date(y + 1, 2, 0).getDate();
    return { from: y + '-03-01', to: (y + 1) + '-02-' + pad(lastFeb), year: y };
  }

  function academicYearSummary(year) {
    var rg = academicYearRange(year);
    var r = rangeSummary(rg.from, rg.to);
    r.year = rg.year;
    r.from = rg.from;
    r.to = rg.to;
    r.label = rg.year + '학년도 (' + rg.year + '.03 ~ ' + (rg.year + 1) + '.02)';
    r.months = [];
    for (var i = 0; i < 12; i++) {
      var d = new Date(rg.year, 2 + i, 1);
      var ym = d.getFullYear() + '-' + pad(d.getMonth() + 1);
      var m = monthSummary(ym);
      r.months.push({
        ym: ym,
        label: (d.getMonth() + 1) + '월',
        total: m.totalAll,
        study: m.totalStudy,
        listen: m.totalListen,
        books: m.booksDone,
        pages: m.pagesDone
      });
    }
    return r;
  }

  // 학습 기록을 여러 줄 한 번에 저장 (비어 있는 줄은 건너뜀)
  function addStudyBatch(date, rows) {
    var d = isValidIso(date) ? date : todayStr();
    var added = 0;
    (rows || []).forEach(function (row) {
      var category = row && isValidStudyCat(row.category) ? row.category : '교과';
      // 엄마공부·메모는 시간 없이 메모만 남긴다
      var minutes = isNoTimeCat(category) ? 0 : clamp(Math.round(num(row && row.minutes)), 0, 1440);
      var memo = String((row && row.memo) || '').trim();
      if (!minutes && !memo) return;
      state.study.push(normStudy({ date: d, category: category, minutes: minutes, memo: memo }));
      added++;
    });
    if (added) save();
    return added;
  }

  // 그날 읽은 책을 책벌레에 바로 담기 (같은 날 같은 제목은 한 번만)
  function addBooksForDay(date, lang, items) {
    var d = isValidIso(date) ? date : todayStr();
    var lg = lang === 'en' ? 'en' : 'ko';
    var seen = {};
    state.books.forEach(function (b) {
      if (b.date === d && b.lang === lg) seen[titleKey(b.title)] = 1;
    });
    var added = 0;
    (items || []).forEach(function (it) {
      var title = String((it && it.title) || '').trim();
      if (!title) return;
      var k = titleKey(title);
      if (!k || seen[k]) return;
      seen[k] = 1;
      state.books.push(normBook({
        lang: lg, title: title, pages: it.pages, level: it.level,
        category: it.category, status: 'done', date: d, memo: it.memo
      }));
      added++;
    });
    if (added) save();
    return added;
  }

  // 한 번에 입력: 학습 줄과 그날 읽은 책을 함께 저장
  function saveDayBatch(date, rows, books) {
    var d = isValidIso(date) ? date : todayStr();
    var studyCount = addStudyBatch(d, rows);
    var bookCount = 0;
    bookCount += addBooksForDay(d, 'ko', books && books.ko);
    bookCount += addBooksForDay(d, 'en', books && books.en);
    return { study: studyCount, books: bookCount };
  }

  /* ── CSV ─────────────────────────────── */

  var CSV_HEADERS = ['기록', '언어', '날짜', '제목', '시리즈', '지은이', '출판사', '쪽수', '단계', '영역', '유형', '상태', '별점', '시간(분)', '메모', 'ISBN'];

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildCSV() {
    var rows = [CSV_HEADERS];
    state.books.slice().sort(byDateDesc).forEach(function (b) {
      rows.push(['책벌레', LANGS[b.lang], b.date, b.title, b.series, b.author, b.publisher,
        b.pages || '', b.level, b.category, '', STATUS[b.status], b.rating || '', '', b.memo, b.isbn || '']);
    });
    state.listening.slice().sort(byDateDesc).forEach(function (l) {
      rows.push(['듣기', '', l.date, l.title, '', '', '', '', '', '', LISTEN_TYPES[l.type],
        '', l.rating || '', l.minutes || '', l.memo, '']);
    });
    state.study.slice().sort(byDateDesc).forEach(function (s) {
      rows.push(['학습노트', '', s.date, '', '', '', '', '', '', s.category, '', '', '',
        s.minutes || '', s.memo, '']);
    });
    state.shelf.slice().sort(function (a, b) {
      return a.lang === b.lang ? (a.level || '').localeCompare(b.level || '') || a.title.localeCompare(b.title)
        : a.lang.localeCompare(b.lang);
    }).forEach(function (s) {
      rows.push(['책장', LANGS[s.lang], '', s.title, '', s.author, '', s.pages || '', s.level, s.category, '', '', '', '', '', s.isbn || '']);
    });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  function byDateDesc(a, b) { return String(b.date).localeCompare(String(a.date)); }

  function buildJSON() {
    return JSON.stringify({
      app: 'reading-portfolio',
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      books: state.books,
      listening: state.listening,
      study: state.study,
      shelf: state.shelf,
      catalog: state.catalog
    }, null, 2);
  }

  function parseCSVText(text) {
    var s = String(text || '').replace(/^\ufeff/, '');
    var rows = [];
    var row = [];
    var field = '';
    var inQ = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inQ) {
        if (ch === '"') {
          if (s[i + 1] === '"') { field += '"'; i++; } else { inQ = false; }
        } else field += ch;
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ',') {
        row.push(field); field = '';
      } else if (ch === '\n') {
        row.push(field); field = ''; rows.push(row); row = [];
      } else if (ch === '\r') {
        /* skip */
      } else {
        field += ch;
      }
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  function normHeader(h) {
    return String(h || '').replace(/[\s_()\[\].]/g, '').toLowerCase();
  }

  var HEADER_ALIASES = {
    kind: ['기록', '기록종류', '종류'],
    lang: ['언어', '구분', '책구분', '독서구분'],
    date: ['날짜', '일자', 'date', '등록일', '읽은날짜', '기록일'],
    title: ['제목', '책제목', '도서명', 'title', '책'],
    series: ['시리즈', 'series'],
    author: ['지은이', '저자', '작가', 'author'],
    publisher: ['출판사', '출판', 'publisher'],
    pages: ['쪽수', '페이지', '쪽', 'pages', 'page'],
    level: ['단계', '레벨', 'level'],
    category: ['영역', '분류', '카테고리', '장르', 'category'],
    type: ['유형', '듣기종류', '듣기구분'],
    status: ['상태', 'status'],
    rating: ['별점', '평점', 'rating'],
    minutes: ['시간분', '시간', '분', 'minutes', 'min', '쪽수/시간분', '쪽수/시간', '시간(분)'],
    memo: ['메모', '한줄메모', '노트', '비고', 'memo', 'note'],
    isbn: ['isbn', '국제표준도서번호', 'isbn13', 'isbn10', '도서번호']
  };

  var HEADER_LOOKUP = {};
  Object.keys(HEADER_ALIASES).forEach(function (k) {
    HEADER_ALIASES[k].forEach(function (a) { HEADER_LOOKUP[normHeader(a)] = k; });
  });

  function mapHeaders(headerRow) {
    var map = {};
    headerRow.forEach(function (h, idx) {
      headerKeys(h).forEach(function (key) {
        if (map[key] == null) map[key] = idx;
      });
    });
    return map;
  }

  // '단계/레벨', '쪽수/시간(분)' 처럼 한 칸에 두 이름이 붙은 머리글도 알아본다
  function headerKeys(h) {
    var raw = String(h || '');
    var keys = [];
    if (/쪽수/.test(raw) && /시간/.test(raw)) keys.push('pagesOrMinutes');
    var whole = HEADER_LOOKUP[normHeader(raw)];
    if (whole) keys.push(whole);
    raw.split(/[\/·,\|()\[\]]/).forEach(function (part) {
      var k = HEADER_LOOKUP[normHeader(part)];
      if (k && keys.indexOf(k) < 0) keys.push(k);
    });
    return keys;
  }

  function pick(row, map, key) {
    return map[key] == null ? '' : String(row[map[key]] == null ? '' : row[map[key]]).trim();
  }

  function parseDate(v) {
    var s = String(v || '').trim();
    if (!s) return '';
    var m = s.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
    if (m) return m[1] + '-' + pad(Number(m[2])) + '-' + pad(Number(m[3]));
    m = s.match(/^(\d{1,2})\s*[.\-\/]\s*(\d{1,2})$/);
    if (m) return new Date().getFullYear() + '-' + pad(Number(m[1])) + '-' + pad(Number(m[2]));
    return '';
  }

  function parseRating(v) {
    var s = String(v || '');
    if (/[★☆]/.test(s)) {
      var on = (s.match(/★/g) || []).length;
      return clamp(on, 0, 5);
    }
    var n = Math.round(num(s.replace(/[^0-9.]/g, '')));
    return clamp(n, 0, 5);
  }

  function parseLang(v, level) {
    var s = String(v || '');
    if (/영어|원서|english|en\b/i.test(s)) return 'en';
    if (/한글|국어|korean/i.test(s)) return 'ko';
    if (/^JK/i.test(String(level || ''))) return 'en';
    return 'ko';
  }

  function parseCategory(v, fallback) {
    var s = String(v || '').replace(/\s/g, '');
    if (!s) return fallback || '';
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (s === CATEGORIES[i].replace(/\s/g, '')) return CATEGORIES[i];
    }
    var keys = ['리더스', '챕터', '창작', '동화', '그림책', '사회', '과학', '수학', '역사', '인문'];
    var hit = keys.filter(function (k) { return s.indexOf(k) >= 0; })[0];
    if (hit === '리더스') return '리더스북';
    if (hit === '챕터') return '챕터북';
    if (hit === '동화' || hit === '그림책') return '창작';
    if (hit === '역사') return '인문/역사';
    if (hit === '인문') return '인문/역사';
    if (hit) return hit;
    return fallback || '';
  }

  function parseStudyCat(v) {
    var s = String(v || '').replace(/\s/g, '');
    if (!s) return '교과';
    for (var i = 0; i < STUDY_CATS.length; i++) {
      if (s === STUDY_CATS[i].replace(/\s/g, '')) return STUDY_CATS[i];
    }
    if (s === LEGACY_ENGLISH) return LEGACY_ENGLISH;
    if (/흘려|흘듣/.test(s)) return '흘듣';
    if (/집중듣기|집듣/.test(s)) return '집듣';
    if (/리딩|reading/i.test(s)) return '리딩';
    if (/보카|단어장|vocab/i.test(s)) return '보카';
    if (/한자|漢字/.test(s)) return '한자';
    if (/영어|듣기|원서/.test(s)) return LEGACY_ENGLISH;
    if (/한글|독서|읽기|책/.test(s)) return '한글책읽기';
    if (/수학|연산/.test(s)) return /연산/.test(s) ? '연산' : '수학';
    if (/음악|미술|체육|음미체/.test(s)) return '음미체';
    if (/엄마/.test(s)) return '엄마공부';
    if (/메모|일기|노트/.test(s)) return '메모';
    if (/교과|국어|사회|과학|숙제/.test(s)) return '교과';
    return '교과';
  }

  var dedupeKeys = {
    book: function (b) { return ['b', b.lang, b.date, b.title, b.pages, b.level].join('|'); },
    listening: function (l) { return ['l', l.type, l.date, l.title, l.minutes].join('|'); },
    study: function (s) { return ['s', s.date, s.category, s.minutes, s.memo].join('|'); },
    shelf: function (s) { return ['h', s.lang, s.level, s.title].join('|'); }
  };

  function importCSV(text) {
    var rows = parseCSVText(text);
    if (!rows.length) return { ok: false, message: '표에서 읽을 내용을 찾지 못했어요.' };

    var header = rows[0];
    var map = mapHeaders(header);
    if (map.date == null && map.title == null && map.memo == null) {
      // 머리글이 없는 표로 보고 첫 줄부터 데이터로 처리
      rows.unshift(['날짜', '구분', '책 제목', '지은이', '출판사', '단계', '쪽수', '시간(분)', '메모']);
      header = rows[0];
      map = mapHeaders(header);
    }
    if (map.date == null) map.date = 0;

    var haveKind = map.kind != null;
    var added = { books: 0, listening: 0, study: 0, shelf: 0 };
    var skipped = 0;
    var seen = {
      books: {}, listening: {}, study: {}, shelf: {}
    };
    state.books.forEach(function (b) { seen.books[dedupeKeys.book(b)] = 1; });
    state.listening.forEach(function (l) { seen.listening[dedupeKeys.listening(l)] = 1; });
    state.study.forEach(function (s) { seen.study[dedupeKeys.study(s)] = 1; });
    state.shelf.forEach(function (s) { seen.shelf[dedupeKeys.shelf(s)] = 1; });

    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      var date = parseDate(pick(r, map, 'date')) || todayStr();
      var kindRaw = haveKind ? pick(r, map, 'kind') : '';
      var langRaw = pick(r, map, 'lang');
      var title = pick(r, map, 'title');
      var pages = Math.round(num(pick(r, map, 'pages') || pick(r, map, 'pagesOrMinutes')));
      var minutes = parseMinutes(pick(r, map, 'minutes') || pick(r, map, 'pagesOrMinutes'));
      var memo = pick(r, map, 'memo');
      var levelRaw = pick(r, map, 'level');
      var catRaw = pick(r, map, 'category');
      var typeRaw = pick(r, map, 'type');
      var statusRaw = pick(r, map, 'status');
      var rating = parseRating(pick(r, map, 'rating'));
      var isbnRaw = pick(r, map, 'isbn');

      var kind = '';
      if (kindRaw) {
        if (/책장|보유|소장/.test(kindRaw)) kind = 'shelf';
        else if (/듣기/.test(kindRaw)) kind = 'listening';
        else if (/학습|공부|노트|메모/.test(kindRaw)) kind = 'study';
        else if (/책|독서|도서/.test(kindRaw)) kind = 'book';
      }
      if (!kind) {
        if (/듣기/.test(langRaw + ' ' + typeRaw)) kind = 'listening';
        else if (title && (pages > 0 || /한글|영어|원서/.test(langRaw) || levelRaw)) kind = 'book';
        else if (title && minutes > 0) kind = 'listening';
        else if (!title && (minutes > 0 || memo)) kind = 'study';
        else if (title) kind = 'book';
        else { skipped++; continue; }
      }
      if (kind === 'book' && !title) { skipped++; continue; }

      if (kind === 'book') {
        // 잠수네처럼 제목 앞에 [JK8] 단계가 붙어 있으면 단계 칸으로 옮긴다
        var titleLevel = String(title).match(/^\s*[\[\(（]\s*(JK?\s?\d{1,2})\s*[\]\)）]\s*(.+)$/i);
        if (titleLevel) {
          title = titleLevel[2].trim();
          if (!levelRaw) levelRaw = titleLevel[1].replace(/\s/g, '').toUpperCase();
        }
        var lang = parseLang(langRaw, levelRaw);
        var book = normBook({
          lang: lang,
          title: title,
          series: pick(r, map, 'series'),
          author: pick(r, map, 'author'),
          publisher: pick(r, map, 'publisher'),
          pages: pages,
          isbn: isbnRaw,
          level: levelRaw,
          category: parseCategory(catRaw, '기타'),
          status: /읽는|읽기|중$/.test(statusRaw) ? 'reading' : 'done',
          rating: rating,
          date: date,
          memo: memo
        });
        var k = dedupeKeys.book(book);
        if (seen.books[k]) { skipped++; continue; }
        seen.books[k] = 1;
        state.books.push(book);
        added.books++;
      } else if (kind === 'listening') {
        var item = normListening({
          type: /흘려/.test(typeRaw) || /흘려/.test(kindRaw) ? 'passive' : 'focus',
          minutes: minutes || 0,
          title: title,
          date: date,
          rating: rating,
          memo: memo
        });
        var k2 = dedupeKeys.listening(item);
        if (seen.listening[k2]) { skipped++; continue; }
        seen.listening[k2] = 1;
        state.listening.push(item);
        added.listening++;
      } else if (kind === 'study') {
        var st = normStudy({
          date: date,
          category: parseStudyCat(catRaw || kindRaw),
          minutes: minutes || 0,
          memo: memo
        });
        if (st.minutes === 0 && !st.memo) { skipped++; continue; }
        var k3 = dedupeKeys.study(st);
        if (seen.study[k3]) { skipped++; continue; }
        seen.study[k3] = 1;
        state.study.push(st);
        added.study++;
      } else if (kind === 'shelf') {
        var sh = normShelf({
          lang: parseLang(langRaw, levelRaw),
          level: levelRaw,
          category: parseCategory(catRaw, '기타'),
          title: title,
          author: pick(r, map, 'author'),
          pages: pages,
          isbn: isbnRaw
        });
        if (!sh.title) { skipped++; continue; }
        var k4 = dedupeKeys.shelf(sh);
        if (seen.shelf[k4]) { skipped++; continue; }
        seen.shelf[k4] = 1;
        state.shelf.push(sh);
        added.shelf++;
      }
    }

    save();
    return { ok: true, added: added, skipped: skipped };
  }

  /* 책 제목·단계·쪽수만 담긴 목록(카탈로그) 가져오기 — 기존 책 정보를 덮지 않고 빈 칸만 채움 */
  function importCatalogText(text) {
    var raw = String(text || '').replace(/^\ufeff/, '');
    var entries = [];

    if (/^\s*[\[{]/.test(raw)) {
      var data;
      try { data = JSON.parse(raw); } catch (e) {
        return { ok: false, message: 'JSON 파일 형식이 올바르지 않아요.' };
      }
      if (Array.isArray(data)) entries = data;
      else if (data && Array.isArray(data.catalog)) entries = data.catalog;
      else if (data && (Array.isArray(data.books) || Array.isArray(data.shelf))) {
        entries = (data.books || []).concat(data.shelf || []);
      } else return { ok: false, message: '책 목록을 찾지 못했어요.' };
    } else {
      var rows = parseCSVText(raw);
      if (!rows.length) return { ok: false, message: '표에서 읽을 내용을 찾지 못했어요.' };
      var map = mapHeaders(rows[0]);
      if (map.title == null) return { ok: false, message: '책 제목 열을 찾지 못했어요.' };
      for (var i = 1; i < rows.length; i++) {
        var r = rows[i];
        var levelRaw = pick(r, map, 'level');
        entries.push({
          lang: parseLang(pick(r, map, 'lang'), levelRaw),
          title: pick(r, map, 'title'),
          series: pick(r, map, 'series'),
          author: pick(r, map, 'author'),
          publisher: pick(r, map, 'publisher'),
          pages: num(pick(r, map, 'pages') || pick(r, map, 'pagesOrMinutes')),
          isbn: pick(r, map, 'isbn'),
          level: levelRaw,
          category: parseCategory(pick(r, map, 'category'), '')
        });
      }
    }

    var known = {};
    var inRecords = {};
    state.catalog.forEach(function (c) { known[titleKey(c.title)] = c; });
    state.books.forEach(function (b) { inRecords[titleKey(b.title)] = 1; });
    state.shelf.forEach(function (sh) { inRecords[titleKey(sh.title)] = 1; });
    var added = 0, merged = 0;

    entries.forEach(function (e) {
      var title = String((e && e.title) || '').trim();
      if (!title) return;
      var k = titleKey(title);
      if (inRecords[k] && !known[k]) { merged++; return; }
      var cur = known[k];
      if (cur) {
        ['series', 'author', 'publisher'].forEach(function (f) {
          if (!cur[f] && e[f]) cur[f] = String(e[f]).trim();
        });
        if (!cur.pages && num(e.pages)) cur.pages = Math.max(0, Math.round(num(e.pages)));
        if (!cur.isbn && normIsbn(e.isbn)) cur.isbn = normIsbn(e.isbn);
        if (!cur.level && e.level) cur.level = normLevel(e.level, cur.lang);
        if (!cur.category && e.category) cur.category = parseCategory(e.category, '');
        merged++;
      } else {
        var c = normCatalog({
          lang: e.lang === 'en' ? 'en' : parseLang(e.lang, e.level),
          title: title,
          series: e.series,
          author: e.author,
          publisher: e.publisher,
          pages: e.pages,
          isbn: e.isbn,
          level: e.level,
          category: e.category
        });
        state.catalog.push(c);
        known[k] = c;
        added++;
      }
    });

    if (added || merged) save();
    return { ok: true, added: added, merged: merged };
  }

  function importJSON(text) {
    var raw;
    try { raw = JSON.parse(String(text).replace(/^\ufeff/, '')); } catch (e) {
      return { ok: false, message: 'JSON 파일 형식이 올바르지 않아요.' };
    }
    if (!raw || typeof raw !== 'object') return { ok: false, message: 'JSON 파일에 기록이 없어요.' };
    var next = normalizeLoaded(raw);
    state = next;
    save();
    return { ok: true };
  }

  /* ── 구글 시트 동기화 (선택) ─────────────
     웹 앱 주소와 암호(PIN)는 기기마다 따로 두고(SYNC_KEY), 시트와 주고받는 것은
     기록과 목표뿐이다. 주소·암호는 백업 파일에도 시트에도 들어가지 않는다. */

  function defaultSyncConfig() {
    return { url: '', pin: '', autoSync: true, lastSyncAt: null, lastResult: '' };
  }

  // 'script.google.com/macros/s/…/exec' 처럼 https:// 를 빠뜨려도 알아서 붙인다
  function normSyncUrl(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
    if (!/^https?:\/\//i.test(s)) {
      if (/^[\w.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(s)) s = 'https://' + s;
      else return '';
    }
    if (!/^https:\/\//i.test(s)) return '';
    return s.slice(0, 600);
  }

  function normSyncPin(v) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 60);
  }

  function normalizeSyncConfig(raw) {
    var c = defaultSyncConfig();
    if (raw && typeof raw === 'object') {
      c.url = normSyncUrl(raw.url);
      c.pin = normSyncPin(raw.pin);
      c.autoSync = raw.autoSync === false ? false : true;
      c.lastSyncAt = typeof raw.lastSyncAt === 'string' ? raw.lastSyncAt : null;
      c.lastResult = typeof raw.lastResult === 'string' ? raw.lastResult.slice(0, 200) : '';
    }
    return c;
  }

  function loadSyncConfig() {
    try {
      var raw = localStorage.getItem(SYNC_KEY);
      return normalizeSyncConfig(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return defaultSyncConfig();
    }
  }

  function saveSyncConfig(cfg) {
    var c = normalizeSyncConfig(cfg);
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(c));
    } catch (e) {
      console.warn('동기화 설정을 저장하지 못했습니다.', e);
    }
    return c;
  }

  function clearSyncConfig() {
    try { localStorage.removeItem(SYNC_KEY); } catch (e) { /* 무시 */ }
    return defaultSyncConfig();
  }

  function isSyncReady(cfg) {
    var c = cfg || loadSyncConfig();
    return !!(c && c.url && c.pin);
  }

  function buildPullUrl(url, pin, stamp) {
    var base = normSyncUrl(url);
    if (!base) return '';
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    return base + sep + 'action=pull&pin=' + encodeURIComponent(normSyncPin(pin)) +
      (stamp ? '&_=' + encodeURIComponent(String(stamp)) : '');
  }

  function dataCounts(d) {
    var s = d || {};
    function len(v) { return Array.isArray(v) ? v.length : 0; }
    return {
      books: len(s.books),
      listening: len(s.listening),
      study: len(s.studyLogs) || len(s.study),
      shelf: len(s.shelf),
      catalog: len(s.catalog)
    };
  }

  function hasRecords(d) {
    var c = dataCounts(d);
    return (c.books + c.listening + c.study + c.shelf + c.catalog) > 0;
  }

  // 시트로 보낼 모양 — study 는 시트 탭 이름(studyLogs)에 맞춰 보낸다.
  // 주소·암호(동기화 설정)와 이 기기 전용 책 검색 주소는 넣지 않는다.
  function buildSyncPayload() {
    return {
      app: SYNC_APP,
      version: SCHEMA_VERSION,
      updatedAt: state.updatedAt || new Date().toISOString(),
      settings: {
        goalKo: state.settings.goalKo,
        goalEn: state.settings.goalEn,
        profile: state.settings.profile
      },
      books: state.books,
      listening: state.listening,
      studyLogs: state.study,
      shelf: state.shelf,
      catalog: state.catalog
    };
  }

  // 앱스 스크립트는 Content-Type: text/plain 으로 받는다 (브라우저의 CORS 사전 요청을 피하려고)
  function buildPushBody(pin, data) {
    return JSON.stringify({ action: 'push', pin: normSyncPin(pin), data: data || buildSyncPayload() });
  }

  // 시트 응답 풀기 — { ok, data, updatedAt } / { ok:false, error, code }
  function parseSyncResponse(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, message: '시트에서 답을 읽지 못했어요.', code: 'shape' };
    }
    if (raw.ok === false) {
      return {
        ok: false,
        message: String(raw.error || '동기화하지 못했어요.').slice(0, 200),
        code: String(raw.code || 'error')
      };
    }
    var payload = raw.data || raw.state || null;
    if (!payload || typeof payload !== 'object') {
      return { ok: true, data: null, updatedAt: null, empty: true, counts: raw.counts || dataCounts(null) };
    }
    var updatedAt = String(payload.updatedAt || raw.updatedAt || '') || null;
    return {
      ok: true,
      data: payload,
      updatedAt: updatedAt,
      empty: !hasRecords(payload),
      counts: raw.counts || dataCounts(payload)
    };
  }

  var syncSource = { remote: 'remote', local: 'local', none: 'none' };

  // 시트와 이 기기 중 어느 쪽을 쓸지 — 시트가 비었으면 올리고, 시트가 더 새로우면 내려받는다
  function syncDecision(remote) {
    if (!remote || typeof remote !== 'object' || !hasRecords(remote)) return syncSource.none;
    if (!hasRecords(state)) return syncSource.remote;
    var rTs = String(remote.updatedAt || '');
    var lTs = String(state.updatedAt || '');
    if (rTs && (!lTs || rTs > lTs)) return syncSource.remote;
    return syncSource.local;
  }

  // 시트에서 받은 기록으로 이 기기 기록을 바꾼다 (목표·이름은 시트 값으로, 검색 주소는 이 기기 값 유지)
  function applySyncPayload(data, updatedAt) {
    if (!data || typeof data !== 'object' || !hasRecords(data) && !data.settings) {
      return { ok: false, message: '시트에서 읽은 기록이 비어 있어요.' };
    }
    var keepProxy = state.settings.bookSearchProxyUrl;
    var next = normalizeLoaded({
      version: SCHEMA_VERSION,
      settings: data.settings || {},
      books: data.books,
      listening: data.listening,
      study: data.studyLogs || data.study,
      shelf: data.shelf,
      catalog: data.catalog,
      updatedAt: updatedAt || data.updatedAt || null
    });
    next.settings.bookSearchProxyUrl = keepProxy;
    if (!next.updatedAt) next.updatedAt = new Date().toISOString();
    state = next;
    save({ keepUpdatedAt: true });
    return { ok: true, counts: counts() };
  }

  function counts() {
    return {
      books: state.books.length,
      listening: state.listening.length,
      study: state.study.length,
      shelf: state.shelf.length,
      catalog: state.catalog.length
    };
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  /* ── 데모 데이터 (가상의 제목, 실제 기록 아님) ── */
  function fillDemo() {
    var t = todayStr();
    var d = function (n) { return shiftDays(t, -n); };
    var demoBooks = [
      { lang: 'ko', title: '구름을 먹은 고양이', series: '상상그림책', author: '글쓴이1', publisher: '햇살출판', pages: 32, level: 'J1', category: '창작', status: 'done', rating: 5, date: d(2), memo: '그림이 따뜻해서 두 번 읽음' },
      { lang: 'ko', title: '우리 동네 지도 만들기', series: '', author: '글쓴이2', publisher: '파란숲', pages: 48, level: 'J3', category: '사회', status: 'done', rating: 4, date: d(5), memo: '' },
      { lang: 'ko', title: '물방울의 여행', series: '과학이야기', author: '글쓴이3', publisher: '별빛책', pages: 40, level: 'J2', category: '과학', status: 'done', rating: 5, date: d(9), memo: '실험 해 보고 싶다고 함' },
      { lang: 'ko', title: '숫자 도둑을 잡아라', series: '', author: '글쓴이4', publisher: '수수께끼책방', pages: 56, level: 'J4', category: '수학', status: 'reading', rating: 0, date: d(1), memo: '' },
      { lang: 'ko', title: '옛날 사람들은 어떻게 살았을까', series: '역사 첫걸음', author: '글쓴이5', publisher: '햇살출판', pages: 72, level: 'J5', category: '인문/역사', status: 'done', rating: 4, date: d(12), memo: '' },
      { lang: 'en', title: 'The Little Blue Bird', series: 'Ready Readers', author: 'A. Writer', publisher: 'Sunny Books', pages: 24, level: 'JK2', category: '리더스북', status: 'done', rating: 5, date: d(3), memo: '소리 내어 읽기 성공' },
      { lang: 'en', title: 'A Trip to the Moon', series: '', author: 'B. Writer', publisher: 'Star Press', pages: 32, level: 'JK3', category: '과학', status: 'done', rating: 4, date: d(6), memo: '' },
      { lang: 'en', title: 'The Secret Garden Door', series: 'Green Chapter', author: 'C. Writer', publisher: 'Leaf Books', pages: 64, level: 'JK5', category: '챕터북', status: 'done', rating: 5, date: d(8), memo: '다음 편도 있다고 함' },
      { lang: 'en', title: 'Where Do Rainbows Go?', series: '', author: 'D. Writer', publisher: 'Sky Books', pages: 28, level: 'JK1', category: '창작', status: 'done', rating: 3, date: d(11), memo: '' },
      { lang: 'en', title: 'My First Cook Book', series: '', author: 'E. Writer', publisher: 'Kitchen Kids', pages: 40, level: 'JK4', category: '기타', status: 'reading', rating: 0, date: d(4), memo: '' }
    ].map(function (b) {
      return normBook(Object.assign({}, b, { id: uid('bk') }));
    });

    var demoListen = [
      { type: 'focus', minutes: 25, title: 'The Little Blue Bird (음원)', date: d(0), rating: 5, memo: '두 번 반복' },
      { type: 'passive', minutes: 40, title: 'A Trip to the Moon (음원)', date: d(0), rating: 4, memo: '' },
      { type: 'focus', minutes: 15, title: 'Where Do Rainbows Go? (음원)', date: d(1), rating: 4, memo: '' },
      { type: 'passive', minutes: 60, title: '영어 동요 모음', date: d(2), rating: 3, memo: '자유 놀이하면서' }
    ].map(function (l) { return normListening(Object.assign({}, l, { id: uid('ls') })); });

    var demoStudy = [
      { date: d(0), category: '영어책', minutes: 20, memo: 'The Little Blue Bird 읽기' },
      { date: d(0), category: '리딩', minutes: 25, memo: '리딩 교재 1단원' },
      { date: d(0), category: '보카', minutes: 10, memo: '단어 10개' },
      { date: d(0), category: '수학', minutes: 20, memo: '분수 문제 3장' },
      { date: d(0), category: '한글책읽기', minutes: 30, memo: '잠자리 독서' },
      { date: d(1), category: '흘듣', minutes: 40, memo: '이동 중에 들려줌' },
      { date: d(1), category: '집듣', minutes: 15, memo: '' },
      { date: d(1), category: '연산', minutes: 10, memo: '' },
      { date: d(1), category: '교과', minutes: 35, memo: '과학 숙제' },
      { date: d(2), category: '리딩', minutes: 15, memo: '' },
      { date: d(2), category: '한자', minutes: 10, memo: '8급 한자 5자' },
      { date: d(3), category: '음미체', minutes: 40, memo: '줄넘기' },
      { date: d(4), category: '엄마공부', minutes: 0, memo: '기록 정리' },
      { date: d(5), category: '수학', minutes: 25, memo: '' },
      { date: d(6), category: '메모', minutes: 0, memo: '도서관 책 반납일 확인하기' }
    ].map(function (s) { return normStudy(Object.assign({}, s, { id: uid('st') })); });

    var demoShelf = [
      { lang: 'ko', level: 'J1', category: '창작', title: '구름을 먹은 고양이', author: '글쓴이1', pages: 32 },
      { lang: 'ko', level: 'J2', category: '과학', title: '물방울의 여행', author: '글쓴이3', pages: 40 },
      { lang: 'ko', level: 'J3', category: '사회', title: '우리 동네 지도 만들기', author: '글쓴이2', pages: 48 },
      { lang: 'ko', level: 'J4', category: '수학', title: '숫자 도둑을 잡아라', author: '글쓴이4', pages: 56 },
      { lang: 'en', level: 'JK1', category: '창작', title: 'Where Do Rainbows Go?', author: 'D. Writer', pages: 28 },
      { lang: 'en', level: 'JK2', category: '리더스북', title: 'The Little Blue Bird', author: 'A. Writer', pages: 24 },
      { lang: 'en', level: 'JK3', category: '과학', title: 'A Trip to the Moon', author: 'B. Writer', pages: 32 },
      { lang: 'en', level: 'JK5', category: '챕터북', title: 'The Secret Garden Door', author: 'C. Writer', pages: 64 }
    ].map(function (s) { return normShelf(Object.assign({}, s, { id: uid('sh') })); });

    state.books = state.books.concat(demoBooks);
    state.listening = state.listening.concat(demoListen);
    state.study = state.study.concat(demoStudy);
    state.shelf = state.shelf.concat(demoShelf);
    save();
    return { books: demoBooks.length, listening: demoListen.length, study: demoStudy.length, shelf: demoShelf.length };
  }

  global.RP = {
    STORE_KEY: STORE_KEY,
    LANGS: LANGS,
    LEVELS: LEVELS,
    CATEGORIES: CATEGORIES,
    STUDY_CATS: STUDY_CATS,
    ENGLISH_CATS: ENGLISH_CATS,
    LEGACY_ENGLISH: LEGACY_ENGLISH,
    NO_TIME_CATS: NO_TIME_CATS,
    BOOK_LANG_CATS: BOOK_LANG_CATS,
    isValidStudyCat: isValidStudyCat,
    isEnglishCat: isEnglishCat,
    isNoTimeCat: isNoTimeCat,
    bookLangOfCat: bookLangOfCat,
    CAT_COLORS: CAT_COLORS,
    STUDY_COLORS: STUDY_COLORS,
    LISTEN_TYPES: LISTEN_TYPES,
    STATUS: STATUS,
    RATES: RATES,
    WD: WD,
    get state() { return state; },
    load: load, save: save, resetAll: resetAll,
    uid: uid, esc: esc, num: num, clamp: clamp, sum: sum, groupBy: groupBy, parseMinutes: parseMinutes,
    todayStr: todayStr, shiftDays: shiftDays, dateObj: dateObj, toDateStr: toDateStr,
    isValidIso: isValidIso, weekdayName: weekdayName, monthKey: monthKey, monthLabel: monthLabel,
    fmtDate: fmtDate, fmtDateShort: fmtDateShort, fmtMin: fmtMin, fmtMinShort: fmtMinShort,
    bookStats: bookStats, daySummary: daySummary, monthSummary: monthSummary,
    rangeSummary: rangeSummary, weekSummary: weekSummary, weekStart: weekStart,
    academicYearOf: academicYearOf, academicYearRange: academicYearRange,
    academicYearSummary: academicYearSummary, levelBreakdown: levelBreakdown,
    catalog: catalog, searchCatalog: searchCatalog, findCatalog: findCatalog, titleKey: titleKey,
    findIsbnInCatalog: findIsbnInCatalog,
    SHARED_KEY: SHARED_KEY, SHARE_PREF_KEY: SHARE_PREF_KEY, SHARED_FIELDS: SHARED_FIELDS,
    normSharedUrl: normSharedUrl, sharedCatalogUrl: sharedCatalogUrl,
    saveSharedCatalogUrl: saveSharedCatalogUrl, normSharedItem: normSharedItem,
    sharedCatalogItems: sharedCatalogItems, saveSharedCatalog: saveSharedCatalog,
    clearSharedCatalog: clearSharedCatalog, sharedCatalogInfo: sharedCatalogInfo,
    sharedListUrl: sharedListUrl, parseSharedCatalogResponse: parseSharedCatalogResponse,
    sharePayload: sharePayload, buildContributeBody: buildContributeBody,
    sharePref: sharePref, setSharePref: setSharePref,
    SEARCH_SOURCES: SEARCH_SOURCES,
    normProxyUrl: normProxyUrl, googleBooksUrl: googleBooksUrl, openLibraryUrl: openLibraryUrl,
    googleBooksIsbnUrl: googleBooksIsbnUrl, openLibraryIsbnUrl: openLibraryIsbnUrl,
    mergeIsbnResults: mergeIsbnResults, normIsbn: normIsbn, isbnLang: isbnLang,
    proxySearchUrl: proxySearchUrl, parseGoogleBooks: parseGoogleBooks,
    parseOpenLibrary: parseOpenLibrary, parseNaverProxy: parseNaverProxy,
    mergeSearchResults: mergeSearchResults, normSearchItem: normSearchItem,
    guessLang: guessLang, cleanAuthor: cleanAuthor, isbnOf: isbnOf, stripTags: stripTags,
    addStudyBatch: addStudyBatch, addBooksForDay: addBooksForDay, saveDayBatch: saveDayBatch,
    importCatalogText: importCatalogText,
    booksOn: booksOn, listeningOn: listeningOn, studyOn: studyOn,
    normBook: normBook, normListening: normListening, normStudy: normStudy, normShelf: normShelf,
    normCatalog: normCatalog, normLevel: normLevel,
    buildCSV: buildCSV, buildJSON: buildJSON, importCSV: importCSV, importJSON: importJSON,
    counts: counts, fillDemo: fillDemo, parseCSVText: parseCSVText,
    setSaveHook: setSaveHook,
    SYNC_KEY: SYNC_KEY,
    defaultSyncConfig: defaultSyncConfig,
    normSyncUrl: normSyncUrl, normSyncPin: normSyncPin,
    normalizeSyncConfig: normalizeSyncConfig,
    loadSyncConfig: loadSyncConfig, saveSyncConfig: saveSyncConfig, clearSyncConfig: clearSyncConfig,
    isSyncReady: isSyncReady, buildPullUrl: buildPullUrl, buildPushBody: buildPushBody,
    buildSyncPayload: buildSyncPayload, parseSyncResponse: parseSyncResponse,
    syncDecision: syncDecision, applySyncPayload: applySyncPayload, syncSource: syncSource,
    dataCounts: dataCounts, hasRecords: hasRecords
  };
})(window);
