/* lib.js — 데이터 저장·계산·CSV 가져오기/내보내기 (외부 라이브러리 없음) */
(function (global) {
  'use strict';

  var STORE_KEY = 'readingPortfolio.v1';
  var SYNC_KEY = 'readingPortfolio.sync.v1';
  // 국립중앙도서관 Open API 인증키 — 이 기기 저장소에만 두고 기록·백업·시트와 섞지 않는다
  var NL_CERT_KEY = 'readingPortfolio.nlCert.v1';
  // Google Books 개인 API 키 — 이 기기 저장소에만 두고 기록·백업·시트와 섞지 않는다
  var GBOOKS_KEY_STORE = 'readingPortfolio.gbooksKey.v1';
  var SYNC_APP = 'reading-portfolio';
  var SCHEMA_VERSION = 1;

  // 공용 책 사전(모두가 함께 채우는 책 정보) 웹 앱 주소 — 비워 두면 설정 화면에서 넣은 주소를 쓴다
  var SHARED_CATALOG_URL = '';

  var LANGS = { ko: '한글책', en: '영어책' };

  // 단계 표기 — 한글책은 JK0~JK10, 영어책은 J1~J10
  var LEVELS = {
    ko: ['JK0', 'JK1', 'JK2', 'JK3', 'JK4', 'JK5', 'JK6', 'JK7', 'JK8', 'JK9', 'JK10'],
    en: ['J1', 'J2', 'J3', 'J4', 'J5', 'J6', 'J7', 'J8', 'J9', 'J10']
  };

  var CATEGORIES = ['창작', '사회', '과학', '수학', '인문/역사', '리더스북', '챕터북', '기타'];

  /* ── 한글책 베스트 기본 목록 (초3·4·5 · 387권) ──────────────
     assets/catalog-kr-best.js 가 window.RP_KR_BEST 로 넣어 두는 서지 정보만 쓴다.
     제목·지은이·출판사·단계(JK5·JK6·JK7)·ISBN·도서관 소장 여부(libs)만 있고, 읽은 기록이나 메모는 없다.
     ISBN 이 있으면 책 뒤 바코드를 찍었을 때 인터넷 없이도 바로 책을 찾는다. */
  var KR_BEST_RAW = (global && Array.isArray(global.RP_KR_BEST)) ? global.RP_KR_BEST : [];
  var krBestMemo = null;

  // 📚 빙고판·책 목록에서 쓰는 부산 공공도서관 6곳 — [긴 이름, libs 문자열에 들어가는 한 글자]
  var KR_LIBS = [['화명', '화'], ['덕천', '덕'], ['부산', '부'], ['구포', '구'], ['금곡', '금'], ['만덕', '만']];

  function krLibChar(name) {
    for (var i = 0; i < KR_LIBS.length; i++) if (KR_LIBS[i][0] === name) return KR_LIBS[i][1];
    return '';
  }

  function krLibName(ch) {
    for (var i = 0; i < KR_LIBS.length; i++) if (KR_LIBS[i][1] === ch) return KR_LIBS[i][0];
    return '';
  }

  function krBestEntries() {
    if (krBestMemo) return krBestMemo;
    krBestMemo = KR_BEST_RAW.map(function (b) {
      var title = String(b && b.t || '').trim();
      return {
        title: title,
        author: String(b && b.a || '').trim(),
        publisher: String(b && b.p || '').trim(),
        level: String(b && b.l || '').trim(),
        isbn: normIsbn(b && b.i || ''),
        libs: String(b && b.libs || '').trim(),   // 소장 도서관 한 글자씩 (예: '화덕부') · 없으면 빈 값
        lang: 'ko',
        key: titleKey(title)   // 글자를 칠 때마다 다시 계산하지 않게 미리 만들어 둔다
      };
    }).filter(function (b) { return !!b.title; });
    return krBestMemo;
  }

  // 제목으로 베스트 목록의 책 한 권 찾기 (단계·지은이·ISBN·소장 도서관을 채울 때)
  var krBestKeyMemo = null;
  function krBestFind(title) {
    if (!krBestKeyMemo) {
      krBestKeyMemo = {};
      krBestEntries().forEach(function (b) { if (!krBestKeyMemo[b.key]) krBestKeyMemo[b.key] = b; });
    }
    return krBestKeyMemo[titleKey(title)] || null;
  }

  // 제목만으로 소장 도서관 문자열('화덕부' 등) — 베스트 목록에 없는 책은 빈 값
  function krBestLibs(title) {
    var e = krBestFind(title);
    return e ? (e.libs || '') : '';
  }

  // 목록 탭 안내에 쓰는 숫자 (긴 이름별 소장 권수 · 6개관 중 하나라도 가진 책 수)
  function krBestInfo() {
    var all = krBestEntries();
    var byLib = {};
    KR_LIBS.forEach(function (p) { byLib[p[0]] = 0; });
    var held = 0;
    all.forEach(function (b) {
      if (!b.libs) return;
      held += 1;
      KR_LIBS.forEach(function (p) { if (b.libs.indexOf(p[1]) >= 0) byLib[p[0]] += 1; });
    });
    return {
      count: all.length,
      isbn: all.filter(function (b) { return !!b.isbn; }).length,
      held: held,
      byLib: byLib
    };
  }

  /* ── 영어책 오디오북 러닝타임 기본 목록 ──────────────────
     assets/catalog-en-audio.js 가 window.RP_EN_AUDIO 로 넣어 두는 도서 정보(제목·지은이·분)만 쓴다.
     읽은 기록·메모는 없고, 제목으로 그 책의 오디오북 러닝타임(분)을 찾는다. */
  var EN_AUDIO_RAW = (global && Array.isArray(global.RP_EN_AUDIO)) ? global.RP_EN_AUDIO : [];
  var enAudioMemo = null;

  function enAudioEntries() {
    if (enAudioMemo) return enAudioMemo;
    enAudioMemo = EN_AUDIO_RAW.map(function (b) {
      var title = String(b && b.t || '').trim();
      var m = Math.max(0, Math.round(num(b && b.m)));
      return {
        title: title,
        author: String(b && b.a || '').trim(),
        minutes: m,
        key: titleKey(title),
        core: titleCore(title)
      };
    }).filter(function (b) { return !!b.title && b.minutes > 0; });
    return enAudioMemo;
  }

  function enAudioInfo() { return { count: enAudioEntries().length }; }

  // 제목으로 영어책 오디오북 러닝타임(분) 찾기 — 정확한 제목 → 대표 제목(부제·시리즈 괄호 뗀 것) 순
  function enAudioFind(title) {
    var k = titleKey(title);
    if (!k) return null;
    var all = enAudioEntries();
    var i;
    for (i = 0; i < all.length; i++) if (all[i].key === k) return all[i];
    var c = titleCore(title);
    if (c) for (i = 0; i < all.length; i++) if (all[i].core === c) return all[i];
    // '제목: 부제' 에서 부제를 뗀 본제목으로도 찾는다
    var hk = titleKey(String(title || '').split(/\s*[:：]\s*/)[0]);
    if (hk && hk !== k) {
      for (i = 0; i < all.length; i++) if (all[i].key === hk) return all[i];
    }
    return null;
  }

  // 이 기기의 기록(책·책장·책 목록)에 적어 둔 audioMinutes → 내장 기본 목록 순으로 찾는다
  function lookupAudioMinutes(title) {
    var k = titleKey(title);
    if (!k) return 0;
    var i, v;
    for (i = 0; i < state.books.length; i++) {
      v = state.books[i];
      if (v.audioMinutes > 0 && titleKey(v.title) === k) return v.audioMinutes;
    }
    for (i = 0; i < state.shelf.length; i++) {
      v = state.shelf[i];
      if (v.audioMinutes > 0 && titleKey(v.title) === k) return v.audioMinutes;
    }
    for (i = 0; i < state.catalog.length; i++) {
      v = state.catalog[i];
      if (v.audioMinutes > 0 && titleKey(v.title) === k) return v.audioMinutes;
    }
    var hit = enAudioFind(title);
    return hit ? hit.minutes : 0;
  }

  function fmtAudio(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    return m > 0 ? fmtMin(m) : '';
  }

  function normAudioMinutes(v) {
    return clamp(Math.round(num(v)), 0, 6000);
  }

  function normPageNum(v) {
    return clamp(Math.round(num(v)), 0, 9999);
  }

  function normCoverMode(v) {
    return v === 'series' ? 'series' : (v === 'single' ? 'single' : '');
  }

  // 영어는 다섯 가지로 나눠 기록하고, 통계에서는 합계도 함께 본다
  var ENGLISH_CATS = ['영어책', '흘듣', '집듣', '리딩', '보카'];
  var LEGACY_ENGLISH = '영어'; // 예전 기록에 남아 있는 '영어' 항목 (지우지 않고 영어 합계에 포함)
  var NO_TIME_CATS = ['메모']; // 시간 없이 메모만 남기는 항목 (엄마공부는 학습노트에서 시간도 적는다)
  var BOOK_LANG_CATS = { '한글책읽기': 'ko', '영어책': 'en' }; // 이 줄에서는 책도 함께 담을 수 있다

  var STUDY_CATS = ENGLISH_CATS.concat(['한글책읽기', '교과', '코딩·AI', '수학', '연산', '음미체', '한자', '엄마공부', '메모']);
  var CODING_AI_CAT = '코딩·AI';   // AI·코딩 놀이터 기록의 기본 항목 (2026-12-23 추가 — 예전에는 '교과'로 들어옴)

  var CAT_COLORS = {
    '창작': '#D9704F', '사회': '#B9863F', '과학': '#5E8C74', '수학': '#5A7FA8',
    '인문/역사': '#8E6FA8', '리더스북': '#C97B9A', '챕터북': '#6E9AA8', '기타': '#A79B8F'
  };
  var STUDY_COLORS = {
    '영어책': '#4E8C6E', '흘듣': '#86B39A', '집듣': '#2F6A52', '리딩': '#4F8A8B', '보카': '#6E6FA8',
    '영어': '#4E8C6E',
    '한글책읽기': '#D9704F', '교과': '#B9863F', '코딩·AI': '#3D7A80', '수학': '#5A7FA8',
    '연산': '#8E6FA8', '음미체': '#C97B9A', '한자': '#8A6A4F', '엄마공부': '#8C93A8', '메모': '#A79B8F'
  };

  var STUDY_CAT_DEFS = [
    { id: '흘듣', label: '흘려듣기', color: '#86B39A', group: 'en', on: true, main: true },
    { id: '집듣', label: '집중듣기', color: '#2F6A52', group: 'en', on: true, main: true },
    { id: '영어책', label: '영어책읽기', color: '#4E8C6E', group: 'en', on: true, main: true },
    { id: '리딩', label: '리딩/보카', color: '#4F8A8B', group: 'en', on: true, main: false, keys: ['리딩', '보카'] },
    { id: '한글책읽기', label: '한글책읽기', color: '#D9704F', group: 'other', on: true, main: true },
    { id: '교과', label: '교과·글쓰기', color: '#B9863F', group: 'other', on: true, main: false },
    { id: '코딩·AI', label: '코딩·AI', color: '#3D7A80', group: 'other', on: true, main: false },
    { id: '수학', label: '수학', color: '#5A7FA8', group: 'other', on: true, main: false },
    { id: '연산', label: '연산', color: '#8E6FA8', group: 'other', on: true, main: true },
    { id: '음미체', label: '음미체', color: '#C97B9A', group: 'other', on: true, main: true },
    { id: '엄마공부', label: '엄마공부', color: '#8C93A8', group: 'other', on: true, main: true },
    { id: '한자', label: '한자', color: '#8A6A4F', group: 'other', on: true, main: false },
    { id: '영어', label: '영어(예전)', color: '#4E8C6E', group: 'en', on: false, main: false, legacy: true },
    { id: '메모', label: '메모', color: '#A79B8F', group: 'memo', on: true, main: true, noTime: true }
  ];
  var CAT_PALETTE = ['#5E8C74', '#C97B9A', '#5A7FA8', '#D9704F', '#8E6FA8', '#B9863F', '#4F8A8B', '#8C93A8', '#A79B8F'];

  var LISTEN_TYPES = { focus: '집중듣기', passive: '흘려듣기' };
  var STATUS = { reading: '읽는중', done: '완료' };

  var RATES = [
    { v: 5, label: '아주 재미있다', face: '😍' },
    { v: 4, label: '재미있다', face: '🙂' },
    { v: 3, label: '보통이다', face: '😐' },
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
      studyCats: defaultStudyCats(),   // 학습노트·계획·분석에 쓰는 항목 (이름·색·켜기/끄기·커스텀)
      plans: [],                       // 학습계획 (기간·항목별 시간표·세부계획·스스로 평가)
      quest: defaultQuestState(),      // 🎮 오늘의 퀘스트·타이머 보상·쿠폰 보관함·스트릭·책걸이 상장
      shelf: [],
      catalog: [],
      wish: [],          // 읽고 싶어서 찜해 둔 책 (프로필마다 · 이 기기에만)
      updatedAt: null
    };
  }

  /* ── 프로필 (한 기기에서 여러 사람의 기록을 따로) ─────────────
     프로필마다 읽은 책·듣기·학습노트·책장·목표·책 정보와 시트 동기화 설정을 따로 둔다.
     공용 책 사전(SHARED_KEY)은 프로필과 상관없이 함께 쓴다.
     예전(한 사람만 쓰던) 기록은 readingPortfolio.v1 에서 첫 프로필로 그대로 옮겨 온다. */

  var PROFILES_KEY = 'readingPortfolio.profiles.v1';
  var MAX_PROFILES = 6;
  var DEFAULT_PROFILE_NAME = '기본';
  var DEFAULT_PROFILE_ID = 'p_default';

  var state = defaultState();
  var store = {
    version: 2,
    active: DEFAULT_PROFILE_ID,
    updatedAt: null,
    items: [{ id: DEFAULT_PROFILE_ID, name: DEFAULT_PROFILE_NAME, updatedAt: null, state: state }]
  };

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
    s.studyCats = normStudyCats(raw.studyCats || raw.categories);
    s.study = Array.isArray(raw.study) ? raw.study.filter(Boolean).map(function (x) { return normStudy(x, s.studyCats); }) : [];
    migrateCodingAiStudy(s.study);   // 예전에 '교과'로 들어온 AI·코딩 놀이터 기록을 '코딩·AI'로 바로잡는다 (여러 번 불러도 안전)
    s.plans = Array.isArray(raw.plans || raw.studyPlans)
      ? (raw.plans || raw.studyPlans).filter(Boolean).map(function (x) { return normPlan(x, s.studyCats); }) : [];
    s.quest = normQuestState(raw.quest);
    s.shelf = Array.isArray(raw.shelf) ? raw.shelf.filter(Boolean).map(normShelf) : [];
    s.catalog = Array.isArray(raw.catalog) ? raw.catalog.filter(Boolean).map(normCatalog) : [];
    s.wish = Array.isArray(raw.wish) ? raw.wish.filter(Boolean).map(normWish) : [];
    s.updatedAt = raw.updatedAt || null;
    syncStudyColors(s.studyCats);
    migrateExternalListening(s);   // v62 에서 학습노트에만 들어간 외부 흘려듣기 기록을 들은목록에도 (제자리, 중복 없음)
    migrateStudyBooks(s);          // v70: 학습노트에 글자로만 들어간 [J#]·[JK#] 책·집중듣기 줄을 책벌레 기록으로도 (제자리, 중복 없음)
    migrateListeningMinutes(s);    // v71: 0분으로 담긴 흘려듣기 기록을 항목 초·학습노트 시간에서 되살린다 (여러 번 불러도 안전)
    return s;
  }

  function normBook(b) {
    var out = {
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
      memo: String(b.memo || '').trim(),
      // 📍 형광팬: 읽은책목록에서 중요하거나 좋아하는 책을 노란 줄로 표시
      highlight: !!b.highlight,
      // 📖 쪽수 구간·표지(시리즈/낱권)·오디오 러닝타임 (예전 기록에는 없어도 0·빈 값으로 저장)
      startPage: normPageNum(b.startPage),
      endPage: normPageNum(b.endPage),
      coverMode: normCoverMode(b.coverMode),
      audioMinutes: normAudioMinutes(b.audioMinutes)
    };
    // 🔗 외부 학습기록(?importStudy=)·학습노트 단계 줄에서 만든 책 표시 — 있을 때만 넣어 기존 기록 모양은 그대로 둔다
    if (b.extId) out.extId = String(b.extId).slice(0, 120);
    if (b.extSig) out.extSig = String(b.extSig).slice(0, 120);
    return out;
  }

  // 흘려듣기 영역(종류) — My기록의 '영역별 보기' 표에 쓰는 이름
  var ENJOY_AREAS = ['그림책영상', '애니메이션', '시리즈애니', '영화', '드라마', '유튜브/TED', '다큐멘터리', '어린이프로', '비영어권 영화'];

  /* ── 흘려듣기 영상 카탈로그 ──────────────────────────────
     assets/videos-catalog.js 가 window.RP_VIDEO_CATALOG 로 넣어 두는 [제목, 단계(JD), 영역] 목록.
     출처 사이트의 설명 문구·주소·개인정보 없이 영상 제목·단계·영역만 담는다. */
  var VIDEO_RAW = (global && Array.isArray(global.RP_VIDEO_CATALOG)) ? global.RP_VIDEO_CATALOG : [];
  var videoMemo = null;

  function videoEntries() {
    if (videoMemo) return videoMemo;
    videoMemo = VIDEO_RAW.map(function (r) {
      var title = String((r && r[0]) || '').trim();
      var lv = String((r && r[1]) || '').toUpperCase();
      if (!/^JD\d{1,2}$/.test(lv)) lv = '';
      var area = String((r && r[2]) || '').trim();
      if (area && ENJOY_AREAS.indexOf(area) < 0) area = '';
      return { title: title, level: lv, area: area, key: titleKey(title) };
    }).filter(function (e) { return !!e.title; });
    return videoMemo;
  }

  // 제목으로 영상 카탈로그를 찾는다 — 'Emily' → Emily's Wonder Lab(JD5), 'Sheriff' → Sheriff Labrador(JD3)
  function videoSearch(q, limit) {
    var raw = String(q == null ? '' : q).trim();
    if (!raw) return [];
    var low = raw.toLowerCase().replace(/\s+/g, ' ');
    var compact = titleKey(raw);
    var tokens = low.split(' ').filter(Boolean);
    var hits = [];
    videoEntries().forEach(function (e) {
      var tl = e.title.toLowerCase();
      var s = 0;
      if (compact && e.key === compact) s = 100;
      else if (compact && e.key.indexOf(compact) === 0) s = 86;
      else if (tl.indexOf(low) >= 0) s = 80;
      else if (compact && e.key.indexOf(compact) >= 0) s = 70;
      else if (tokens.length > 1 && tokens.every(function (tk) { return tl.indexOf(tk) >= 0; })) s = 60;
      if (!s) return;
      hits.push({ e: e, s: s - Math.min(9, Math.floor(tl.length / 30)) });
    });
    hits.sort(function (a, b) { return b.s - a.s || a.e.title.localeCompare(b.e.title, 'en'); });
    return hits.slice(0, Math.max(1, limit || 8)).map(function (h) {
      return { title: h.e.title, level: h.e.level, area: h.e.area, category: h.e.area, video: true, n: 0, minutes: 0 };
    });
  }

  function videoInfo() {
    var all = videoEntries();
    var by = {};
    all.forEach(function (e) { var k = e.level || 'JD-'; by[k] = (by[k] || 0) + 1; });
    return { count: all.length, byLevel: by };
  }

  function normListening(l) {
    var out = {
      id: l.id || uid('ls'),
      type: l.type === 'passive' ? 'passive' : 'focus',
      minutes: clamp(Math.round(num(l.minutes)), 0, 1440),
      title: String(l.title || '').trim(),
      date: isValidIso(l.date) ? l.date : todayStr(),
      rating: clamp(Math.round(num(l.rating)), 0, 5),
      memo: String(l.memo || '').trim(),
      // 📖 집중듣기·흘려듣기 입력 화면의 쪽수 구간·표지·완료 상태(1권 다 들음=done · 듣는 중=reading)
      status: l.status === 'reading' ? 'reading' : (l.status === 'done' ? 'done' : ''),
      startPage: normPageNum(l.startPage),
      endPage: normPageNum(l.endPage),
      coverMode: normCoverMode(l.coverMode),
      media: l.media === 'audio' ? 'audio' : ''
    };
    // 🔗 외부 흘려듣기 TV 기록·학습노트 집중듣기 줄과 이어 준 표시 — 있을 때만 넣어 기존 기록 모양은 그대로 둔다
    if (l.extId) out.extId = String(l.extId).slice(0, 120);
    if (l.extSig) out.extSig = String(l.extSig).slice(0, 120);
    // 흘려듣기는 JD 단계, 집중듣기는 책 단계(J1~J10)를 저장한다
    if (l.level) {
      var lv = String(l.level).toUpperCase();
      if (/^JD\d{1,2}$/.test(lv) || (/^J\d{1,2}$/.test(lv) && out.type === 'focus')) out.level = lv;
    }
    if (l.category) out.category = String(l.category).replace(/\s+/g, ' ').trim().slice(0, 20);
    if (Array.isArray(l.items) && l.items.length) out.items = normExtItems(l.items);
    return out;
  }

  /* 학습노트 한 줄.
     memo 는 늘 '글자만' 담는다(통계·CSV·구글 시트·검색이 쓰는 값).
     글자 모양(굵게·크기·색)과 사진은 html·photos 에 따로 담아 이 기기에만 두고,
     시트로 보낼 때는 글자만 넘긴다(buildSyncPayload). */
  function normStudy(s, cats) {
    var html = cleanStudyHtml(s && s.html);
    var memo = html ? htmlToText(html) : String((s && s.memo) || '').trim();
    var out = {
      id: (s && s.id) || uid('st'),
      date: (s && isValidIso(s.date)) ? s.date : todayStr(),
      category: (s && isValidStudyCat(s.category, cats || (state && state.studyCats))) ? s.category : '교과',
      minutes: clamp(Math.round(num(s && s.minutes)), 0, 1440),
      memo: memo.slice(0, 4000),
      html: html,
      photos: normPhotoList(s && s.photos)
    };
    // 🔗 외부 학습 앱에서 들어온 기록의 표시용 칸 — 있을 때만 넣어 기존 기록 모양은 그대로 둔다
    if (s && s.extId) out.extId = String(s.extId).slice(0, 64);
    if (s && s.title) out.title = String(s.title).replace(/\s+/g, ' ').trim().slice(0, 80);
    if (s && s.score != null && s.score !== '') out.score = (typeof s.score === 'number' && isFinite(s.score)) ? s.score : String(s.score).replace(/\s+/g, ' ').trim().slice(0, 20);
    if (s && s.sourceApp) out.sourceApp = String(s.sourceApp).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (s && Array.isArray(s.items) && s.items.length) out.items = normExtItems(s.items);
    return out;
  }

  // AI·코딩 놀이터에서 온 기록이 '코딩·AI' 기본 항목이 생기기 전에 '교과'로 저장된 것을 옮긴다.
  // sourceApp 이 'ai-coding-play' 이거나 메모가 '[ai-coding-play]'로 시작하는 '교과' 기록만 건드리고,
  // 실제 '교과' 기록은 그대로 둔다. 이미 옮긴 기록은 category 가 '교과'가 아니라 다시 실행해도 바뀌지 않는다.
  function migrateCodingAiStudy(list) {
    var moved = 0;
    (list || []).forEach(function (s) {
      if (!s || s.category !== '교과') return;
      var src = String(s.sourceApp || '');
      var memo = String(s.memo || '');
      if (src === 'ai-coding-play' || memo.indexOf('[ai-coding-play]') === 0) {
        s.category = CODING_AI_CAT;
        moved += 1;
      }
    });
    return moved;
  }

  /* ── 학습노트 글자 모양·사진 ─────────────────
     붙여 넣은 글에 섞여 들어오는 태그를 걸러 낸다. 허용한 태그만 남기고,
     onclick 같은 속성·스크립트·바깥 주소로 연결되는 링크는 지운다. */
  var NOTE_HTML_MAX = 20000;
  var NOTE_PHOTO_MAX = 8;
  var NOTE_ALLOWED = /^(DIV|P|BR|SPAN|FONT|B|STRONG|I|EM|U|S|STRIKE|SUB|SUP|UL|OL|LI|H1|H2|H3|H4|BLOCKQUOTE|IMG|A|CODE|PRE|HR)$/;

  function cleanStudyHtml(html) {
    var s = String(html == null ? '' : html);
    if (!s) return '';
    if (s.length > NOTE_HTML_MAX) s = s.slice(0, NOTE_HTML_MAX);
    if (!/<[a-z!/]/i.test(s)) return esc(s).replace(/\n/g, '<br>');
    try {
      var box = document.createElement('div');
      box.innerHTML = s;
      Array.prototype.slice.call(box.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,textarea,button,select,svg,math,video,audio,source')).forEach(function (el) {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
      Array.prototype.slice.call(box.querySelectorAll('*')).forEach(function (el) {
        if (!NOTE_ALLOWED.test(el.tagName)) {
          var t = document.createTextNode(el.textContent || '');
          if (el.parentNode) el.parentNode.replaceChild(t, el);
          return;
        }
        Array.prototype.slice.call(el.attributes).forEach(function (at) {
          var n = String(at.name || '').toLowerCase();
          var v = String(at.value || '');
          if (/^on/.test(n)) { el.removeAttribute(at.name); return; }
          if (n === 'style') {
            if (/expression|javascript:|behaviou?r|url\s*\(|@import/i.test(v)) el.removeAttribute('style');
            else el.setAttribute('style', v.slice(0, 300));
            return;
          }
          if (n === 'href') {
            if (/^https?:/i.test(v)) el.setAttribute('href', v); else el.removeAttribute('href');
            return;
          }
          if (n === 'src') {
            if (/^(https?:|data:image\/)/i.test(v)) el.setAttribute('src', v); else el.removeAttribute('src');
            return;
          }
          if (n === 'class' || n === 'title' || n === 'alt' || n === 'target' || n === 'rel' || n === 'data-src') return;
          el.removeAttribute(at.name);
        });
        if (el.tagName === 'IMG' && !el.getAttribute('src') && el.parentNode) el.parentNode.removeChild(el);
        if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
      });
      return box.innerHTML.slice(0, NOTE_HTML_MAX);
    } catch (e) {
      return esc(String(s).replace(/<[^>]*>/g, ' ')).slice(0, 4000);
    }
  }

  // 글자 모양이 담긴 HTML 에서 사람이 읽는 글자만 뽑는다 (통계·시트·CSV·검색용)
  function htmlToText(html) {
    var s = String(html == null ? '' : html);
    if (!s) return '';
    if (!/<[a-z!/]/i.test(s)) return s.trim();
    try {
      var box = document.createElement('div');
      box.innerHTML = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|h[1-6]|blockquote|tr)>/gi, '\n');
      var t = box.textContent || '';
      return t.replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    } catch (e) {
      return s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }

  function normPhotoList(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (x) {
      return typeof x === 'string' && /^data:image\/(png|jpe?g|webp);base64,/i.test(x) && x.length < 500000;
    }).slice(0, NOTE_PHOTO_MAX);
  }

  /* ── 학습 항목(카테고리) 관리 ─────────────────────────────
     학습노트·학습계획·분석에 쓰는 항목을 직접 추가·이름 수정·삭제·켜고 끄기를 할 수 있다.
     각 항목의 id 는 예전 기록에 저장된 category 값과 같아서(흘듣·집듣·영어책·리딩·보카…) 이름을 바꾸거나
     꺼도 이미 저장된 학습노트 기록은 그대로 남는다. '리딩' 항목은 예전의 리딩·보카 기록을 함께 묶는다. */

  function cloneCatDef(d) {
    return {
      id: d.id, label: d.label, color: d.color, group: d.group || 'other',
      on: d.on !== false, main: !!d.main,
      keys: d.keys ? d.keys.slice() : [d.id],
      noTime: !!d.noTime, legacy: !!d.legacy,
      builtin: d.builtin != null ? !!d.builtin : true,
      custom: !!d.custom
    };
  }

  function defaultStudyCats() {
    return STUDY_CAT_DEFS.map(function (d) { return cloneCatDef(d); });
  }

  function normHexColor(v, fallback) {
    var s = String(v || '');
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
  }

  // 저장된 항목 목록을 정리하고, 빠진 기본 항목은 기본값으로 뒤에 채워 넣는다(기록 호환)
  function normStudyCats(list) {
    var defs = defaultStudyCats();
    var defById = {};
    defs.forEach(function (d) { defById[d.id] = d; });
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      var id = String(raw.id == null ? '' : raw.id).trim().slice(0, 24);
      if (!id || seen[id]) return;
      var base = defById[id];
      if (base) {
        var item = cloneCatDef(base);
        var lb = String(raw.label == null ? '' : raw.label).trim().slice(0, 20);
        if (lb) item.label = lb;
        item.color = normHexColor(raw.color, base.color);
        item.on = raw.on !== false;
        out.push(item);
      } else {
        var label = String(raw.label == null ? id : raw.label).trim().slice(0, 20) || id;
        out.push({
          id: id, label: label, color: normHexColor(raw.color, '#A79B8F'),
          group: raw.group === 'en' ? 'en' : 'other', on: raw.on !== false, main: true,
          keys: [id], noTime: !!raw.noTime, legacy: false, builtin: false, custom: true
        });
      }
      seen[id] = 1;
    });
    defs.forEach(function (d) { if (!seen[d.id]) out.push(d); });
    return out;
  }

  function studyCatList(cats) {
    if (Array.isArray(cats)) return cats;
    if (!state.studyCats || !state.studyCats.length) state.studyCats = defaultStudyCats();
    return state.studyCats;
  }

  function studyCats() { return studyCatList(state.studyCats); }

  function catById(cat, cats) {
    var list = studyCatList(cats || state.studyCats);
    var key = String(cat == null ? '' : cat);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === key) return list[i];
    }
    for (var j = 0; j < list.length; j++) {
      if ((list[j].keys || []).indexOf(key) >= 0) return list[j];
    }
    return null;
  }

  function catIdOf(cat, cats) {
    var it = catById(cat, cats);
    return it ? it.id : String(cat == null ? '' : cat);
  }

  function catLabelOf(cat, cats) {
    var it = catById(cat, cats);
    return it ? it.label : String(cat == null ? '' : cat);
  }

  function allStudyCatKeys(cats) {
    var out = [];
    studyCatList(cats).forEach(function (it) {
      (it.keys || [it.id]).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
      if (out.indexOf(it.id) < 0) out.push(it.id);
    });
    return out;
  }

  // STUDY_COLORS 는 앱 여러 곳에서 R.STUDY_COLORS[cat] 로 읽는다 — 항목이 바뀔 때마다 같은 객체를 고친다
  function syncStudyColors(cats) {
    var list = Array.isArray(cats) ? cats : studyCatList(state.studyCats);
    list.forEach(function (it) {
      STUDY_COLORS[it.id] = it.color;
      (it.keys || []).forEach(function (k) { if (!STUDY_COLORS[k]) STUDY_COLORS[k] = it.color; });
    });
  }

  function isValidStudyCat(c, cats) {
    var key = String(c == null ? '' : c);
    if (!key) return false;
    var list = studyCatList(cats || state.studyCats);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === key || (list[i].keys || []).indexOf(key) >= 0) return true;
    }
    return STUDY_CATS.indexOf(key) >= 0 || key === LEGACY_ENGLISH;
  }

  function isEnglishCat(c) {
    var it = catById(c);
    if (it) return it.group === 'en';
    return ENGLISH_CATS.indexOf(c) >= 0 || c === LEGACY_ENGLISH;
  }

  function isNoTimeCat(c) {
    var it = catById(c);
    if (it) return !!it.noTime;
    return NO_TIME_CATS.indexOf(c) >= 0;
  }

  function bookLangOfCat(c) { return BOOK_LANG_CATS[c] || ''; }

  /* 항목 추가·수정·삭제 (앱은 R.save() 로 저장한다) */

  function addStudyCat(opts) {
    var o = opts || {};
    var label = String(o.label == null ? '' : o.label).replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!label) return { ok: false, message: '항목 이름을 적어 주세요.' };
    var list = studyCats();
    var clash = list.some(function (it) {
      return it.id === label || it.label === label || (it.keys || []).indexOf(label) >= 0;
    }) || STUDY_CATS.indexOf(label) >= 0 || label === LEGACY_ENGLISH;
    if (clash) return { ok: false, message: '같은 이름의 항목이 이미 있어요.' };
    var item = {
      id: label, label: label,
      color: normHexColor(o.color, CAT_PALETTE[list.length % CAT_PALETTE.length]),
      group: o.group === 'en' ? 'en' : 'other', on: true, main: true,
      keys: [label], noTime: false, legacy: false, builtin: false, custom: true
    };
    list.push(item);
    syncStudyColors();
    return { ok: true, id: label, item: item };
  }

  function updateStudyCat(id, patch) {
    var list = studyCats();
    var item = list.filter(function (it) { return it.id === id; })[0];
    if (!item) return { ok: false, message: '그 항목을 찾지 못했어요.' };
    var p = patch || {};
    if (Object.prototype.hasOwnProperty.call(p, 'label')) {
      var label = String(p.label == null ? '' : p.label).replace(/\s+/g, ' ').trim().slice(0, 20);
      if (!label) return { ok: false, message: '이름을 비워 둘 수 없어요.' };
      var dup = list.some(function (it) { return it.id !== id && (it.label === label || it.id === label); });
      if (dup) return { ok: false, message: '같은 이름의 항목이 이미 있어요.' };
      item.label = label;
    }
    if (Object.prototype.hasOwnProperty.call(p, 'color')) item.color = normHexColor(p.color, item.color);
    if (Object.prototype.hasOwnProperty.call(p, 'on')) item.on = !!p.on;
    syncStudyColors();
    return { ok: true, item: item };
  }

  function studyCatUsage(id) {
    var n = 0;
    state.study.forEach(function (s) { if (catIdOf(s.category) === id) n += 1; });
    (state.plans || []).forEach(function (pl) {
      if ((pl.cats || []).indexOf(id) >= 0) n += 1;
    });
    return n;
  }

  // 기본 항목은 기록 호환 때문에 실제로 지우지 않고 '꺼짐'으로 숨긴다.
  // 내가 만든 항목도 기록이 있으면 꺼짐으로 남기고, 기록이 없을 때만 목록에서 뺀다.
  function deleteStudyCat(id) {
    var list = studyCats();
    var item = list.filter(function (it) { return it.id === id; })[0];
    if (!item) return { ok: false, message: '그 항목을 찾지 못했어요.' };
    if (item.builtin) {
      item.on = false;
      return { ok: true, hidden: true, message: '기본 항목은 지우지 않고 꺼 둬요. 필요하면 다시 켤 수 있어요.' };
    }
    var used = state.study.some(function (s) { return catIdOf(s.category) === id; }) ||
      (state.plans || []).some(function (pl) { return (pl.cats || []).indexOf(id) >= 0; });
    if (used) {
      item.on = false;
      return { ok: true, hidden: true, message: '이 항목에 기록이 남아 있어서 지우지 않고 꺼 둬요. 예전 기록은 그대로 보여요.' };
    }
    state.studyCats = list.filter(function (it) { return it.id !== id; });
    syncStudyColors();
    return { ok: true, removed: true, message: '항목을 지웠어요.' };
  }

  function resetStudyCats() {
    state.studyCats = defaultStudyCats();
    syncStudyColors();
    return { ok: true };
  }

  /* ── 🎮 퀘스트 · 보물상자 · 쿠폰 보관함 · 스트릭 · 책걸이 상장 ────────────
     아이가 스스로 오늘의 퀘스트(공부·습관)를 골라 집중 타이머로 공부하고,
     완료하면 보물상자를 열어 쿠폰·코인·게임시간을 받아 '내 쿠폰 보관함'에 모은다.
     게임시간 통장 잔액 = 아직 안 쓴 게임시간 쿠폰의 합(분).
     연속 달성 마일스톤(3·7·14·30일)과 책걸이 상장은 특별 보물상자·큰 코인을 준다.
     모든 데이터는 프로필 state.quest 에 담겨 localStorage·JSON 백업·구글 시트로 함께 오간다. */

  var QUEST_PERFECT_COIN = 3;        // 💎 퍼펙트 클리어 보너스 코인
  var QUEST_PERFECT_MIN = 5;         // 💎 퍼펙트 클리어 보너스 게임시간(분) — 게임시간 쿠폰으로 지급
  var QUEST_BIG_CHEST_MULT = 3;      // 👑 특별 보물상자 보상 배수(게임시간·코인)
  var QUEST_BIG_TICKET_MULT = 2;     // 👑 특별 보물상자 교환권 장수 배수
  var QUEST_CERT_COIN = 20;          // 🏆 책걸이 상장 발급 시 주는 코인
  var QUEST_CERT_BIG_CHEST = 1;      // 🏆 책걸이 상장 발급 시 주는 특별 보물상자
  var QUEST_MAX_DAY = 8;             // 하루에 담을 수 있는 퀘스트 수
  var QUEST_STREAK_MILESTONES = [
    { days: 3, coins: 5, bigChests: 1, badge: '🥉', title: '3일 연속' },
    { days: 7, coins: 10, bigChests: 1, badge: '🥈', title: '7일 연속' },
    { days: 14, coins: 20, bigChests: 2, badge: '🥇', title: '14일 연속' },
    { days: 30, coins: 50, bigChests: 3, badge: '👑', title: '30일 연속' }
  ];
  var QUEST_HABIT_PRESETS = [
    '☀️ 스스로 일어나서 준비하기',
    '⏰ 정해진 시간에 자리에 앉기',
    '🛏️ 이불 정리하기',
    '🍽️ 밥 먹고 그릇 정리하기',
    '📚 책가방 미리 싸기'
  ];
  var QUEST_TARGET_PRESETS = [10, 15, 20, 30, 45, 60];
  var QUEST_DEFAULT_CERT_MSG = '끝까지 포기하지 않고 해냈어요! 정말 대단해요 👏';
  // ✨ 한 번에 불러오는 고정 퀘스트(기본 루틴 4종) — ▶ 시작 → ■ 완료 → 🎁 상자, 3번만 누르면 끝
  var QUEST_ROUTINE_PRESET = [
    { cat: '흘듣', targetMin: 25, label: '🎧 흘려듣기 (25분)' },
    { cat: '집듣', targetMin: 20, label: '🎧 집중듣기 (20분)' },
    { cat: '영어책', targetMin: 20, label: '📖 영어·한글책 읽기 (20분)' },
    { cat: '수학', targetMin: 20, label: '🧮 수학 연산·문제집 (20분)' }
  ];
  var QUEST_TIME_MODES = [['carry', '오늘 모음 → 내일 쓰기'], ['now', '바로 쓰기']];

  function defaultQuestRewards() {
    return [
      { id: 'qr_g10', emoji: '🎮', label: '게임 +10분', kind: 'time', amount: 10, weight: 24 },
      { id: 'qr_g15', emoji: '🎮', label: '게임 +15분', kind: 'time', amount: 15, weight: 16 },
      { id: 'qr_g20', emoji: '🎮', label: '게임 +20분', kind: 'time', amount: 20, weight: 10 },
      { id: 'qr_big', emoji: '👑', label: '주말 빅타임권 +30분', kind: 'time', amount: 30, weight: 4 },
      { id: 'qr_c5', emoji: '🪙', label: '코인 +5', kind: 'coin', amount: 5, weight: 20 },
      { id: 'qr_c10', emoji: '🪙', label: '코인 +10', kind: 'coin', amount: 10, weight: 10 },
      { id: 'qr_dbl', emoji: '🔥', label: '다음 미션 2배권', kind: 'ticket', amount: 1, weight: 6 },
      { id: 'qr_snack', emoji: '🍗', label: '간식·야식 선택권', kind: 'ticket', amount: 1, weight: 5 },
      { id: 'qr_shield', emoji: '🛡️', label: '잔소리 1회 방어권', kind: 'ticket', amount: 1, weight: 5 }
    ];
  }

  function defaultQuestShop() {
    return [
      { id: 'qs_g10', emoji: '🎮', label: '게임 10분', cost: 10, kind: 'time', amount: 10 },
      { id: 'qs_g30', emoji: '🎮', label: '게임 30분', cost: 25, kind: 'time', amount: 30 },
      { id: 'qs_dbl', emoji: '🔥', label: '다음 미션 2배권', cost: 15, kind: 'ticket', amount: 1 },
      { id: 'qs_snack', emoji: '🍗', label: '간식·야식 선택권', cost: 20, kind: 'ticket', amount: 1 }
    ];
  }

  function defaultQuestState() {
    return {
      version: 1,
      rewards: defaultQuestRewards(),
      shop: defaultQuestShop(),
      days: {},                              // 날짜별 오늘의 퀘스트 { 'YYYY-MM-DD': { quests: [...] } }
      coupons: [],                           // 🎒 내 쿠폰 보관함 (뽑은 쿠폰 · 사용 기록 포함)
      certificates: [],                      // 🏆 책걸이 상장함
      bank: { coins: 0, history: [] },       // 코인 · 사용/획득 기록
      timeMode: 'carry',                     // 게임시간 사용 모드: carry(오늘 모은 건 내일부터) · now(바로 쓰기)
      chests: 0,                             // 열지 않은 보물상자
      bigChests: 0,                          // 열지 않은 특별 보물상자
      nextDouble: false,                     // 🔥 다음 미션 2배권 사용 대기
      totalChests: 0,
      streak: { count: 0, lastDate: '', best: 0, reached: {} }
    };
  }

  function normQuestReward(r, i) {
    r = r || {};
    var kind = (r.kind === 'coin' || r.kind === 'ticket') ? r.kind : 'time';
    var label = String(r.label == null ? '' : r.label).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!label) label = (kind === 'time' ? '게임 시간' : kind === 'coin' ? '코인' : '쿠폰');
    var amt = Math.round(num(r.amount) || 1);
    amt = kind === 'ticket' ? clamp(amt, 1, 20) : clamp(amt, 1, 1440);
    var emo = String(r.emoji == null ? (kind === 'coin' ? '🪙' : kind === 'ticket' ? '🎟️' : '🎮') : r.emoji).trim().slice(0, 8);
    return {
      id: String(r.id || ('qr_' + i + '_' + Math.random().toString(36).slice(2, 6))).slice(0, 24),
      emoji: emo || '🎁', label: label, kind: kind, amount: amt,
      weight: clamp(Math.round(num(r.weight) || 0), 0, 1000)
    };
  }

  function normQuestShopItem(s, i) {
    s = s || {};
    var kind = s.kind === 'ticket' ? 'ticket' : 'time';
    var label = String(s.label == null ? '' : s.label).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!label) label = (kind === 'time' ? '게임 시간' : '쿠폰');
    var amt = Math.round(num(s.amount) || 1);
    amt = kind === 'ticket' ? clamp(amt, 1, 20) : clamp(amt, 1, 1440);
    var emo = String(s.emoji == null ? (kind === 'ticket' ? '🎟️' : '🎮') : s.emoji).trim().slice(0, 8);
    return {
      id: String(s.id || ('qs_' + i + '_' + Math.random().toString(36).slice(2, 6))).slice(0, 24),
      emoji: emo || '🎁', label: label, kind: kind, amount: amt,
      cost: clamp(Math.round(num(s.cost) || 1), 1, 9999)
    };
  }

  function normCoupon(c, i) {
    c = c || {};
    var kind = (c.kind === 'ticket' || c.kind === 'coin') ? c.kind : 'time';
    var emo = String(c.emoji == null ? (kind === 'ticket' ? '🎟️' : kind === 'coin' ? '🪙' : '🎮') : c.emoji).trim().slice(0, 8);
    return {
      id: String(c.id || ('cp_' + i + '_' + Math.random().toString(36).slice(2, 6))).slice(0, 32),
      emoji: emo || '🎟️',
      label: String(c.label || '쿠폰').replace(/\s+/g, ' ').trim().slice(0, 40),
      kind: kind,
      amount: clamp(Math.round(num(c.amount) || 1), 0, 1440),
      gotAt: String(c.gotAt || ''),
      gotDay: isValidIso(c.gotDay) ? c.gotDay : (isValidIso(String(c.gotAt || '').slice(0, 10)) ? String(c.gotAt).slice(0, 10) : ''),
      source: String(c.source || '').slice(0, 30),
      used: !!c.used,
      usedAt: String(c.usedAt || ''),
      note: String(c.note || '').slice(0, 80)
    };
  }

  function normQuestItem(q, i) {
    q = q || {};
    var habit = !!q.habit;
    return {
      id: String(q.id || ('qt_' + i + '_' + Math.random().toString(36).slice(2, 6))).slice(0, 32),
      cat: habit ? '' : String(q.cat || '').slice(0, 24),
      habit: habit,
      label: String(q.label || '').replace(/\s+/g, ' ').trim().slice(0, 40),
      targetMin: habit ? 0 : clamp(Math.round(num(q.targetMin) || 0), 1, 240),
      done: !!q.done,
      perfect: !!q.perfect,
      doneAt: String(q.doneAt || ''),
      minutes: clamp(Math.round(num(q.minutes) || 0), 0, 1440),
      created: String(q.created || '')
    };
  }

  function normCertificate(c, i) {
    c = c || {};
    return {
      id: String(c.id || ('ct_' + i + '_' + Math.random().toString(36).slice(2, 6))).slice(0, 32),
      kind: String(c.kind || '문제집').slice(0, 12),
      title: String(c.title || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      recipient: String(c.recipient || '').replace(/\s+/g, ' ').trim().slice(0, 20),
      date: isValidIso(c.date) ? c.date : todayStr(),
      message: String(c.message || '').replace(/\s+/g, ' ').trim().slice(0, 200),
      awardedAt: String(c.awardedAt || '')
    };
  }

  function normQHistory(h) {
    h = h || {};
    return {
      at: String(h.at || ''),
      kind: String(h.kind || 'note').slice(0, 20),
      label: String(h.label || '').slice(0, 80),
      amount: Math.round(num(h.amount) || 0),
      note: String(h.note || '').slice(0, 80)
    };
  }

  function normQuestState(raw) {
    var q = defaultQuestState();
    if (!raw || typeof raw !== 'object') return q;
    if (Array.isArray(raw.rewards)) q.rewards = raw.rewards.filter(Boolean).map(normQuestReward);
    if (Array.isArray(raw.shop)) q.shop = raw.shop.filter(Boolean).map(normQuestShopItem);
    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach(function (iso) {
        if (!isValidIso(iso)) return;
        var d = raw.days[iso] || {};
        q.days[iso] = { quests: Array.isArray(d.quests) ? d.quests.filter(Boolean).map(normQuestItem) : [] };
      });
    }
    if (Array.isArray(raw.coupons)) q.coupons = raw.coupons.filter(Boolean).map(normCoupon);
    if (Array.isArray(raw.certificates)) q.certificates = raw.certificates.filter(Boolean).map(normCertificate);
    if (raw.bank && typeof raw.bank === 'object') {
      q.bank.coins = clamp(Math.round(num(raw.bank.coins) || 0), 0, 999999);
      q.bank.history = Array.isArray(raw.bank.history)
        ? raw.bank.history.filter(Boolean).slice(-200).map(normQHistory) : [];
    }
    q.timeMode = raw.timeMode === 'now' ? 'now' : 'carry';
    q.chests = clamp(Math.round(num(raw.chests) || 0), 0, 99);
    q.bigChests = clamp(Math.round(num(raw.bigChests) || 0), 0, 99);
    q.nextDouble = !!raw.nextDouble;
    q.totalChests = clamp(Math.round(num(raw.totalChests) || 0), 0, 99999);
    var st = raw.streak || {};
    q.streak.count = clamp(Math.round(num(st.count) || 0), 0, 9999);
    q.streak.lastDate = isValidIso(st.lastDate) ? st.lastDate : '';
    q.streak.best = clamp(Math.round(num(st.best) || 0), 0, 9999);
    if (st.reached && typeof st.reached === 'object') {
      Object.keys(st.reached).forEach(function (k) {
        if (isValidIso(st.reached[k])) q.streak.reached[String(k)] = st.reached[k];
      });
    }
    return q;
  }

  function questState() {
    if (!state.quest || typeof state.quest !== 'object') state.quest = defaultQuestState();
    var q = state.quest;
    if (!q.days || typeof q.days !== 'object') q.days = {};
    if (!Array.isArray(q.coupons)) q.coupons = [];
    if (!Array.isArray(q.certificates)) q.certificates = [];
    if (!q.bank || typeof q.bank !== 'object') q.bank = { coins: 0, history: [] };
    if (!Array.isArray(q.bank.history)) q.bank.history = [];
    if (!q.streak || typeof q.streak !== 'object') q.streak = { count: 0, lastDate: '', best: 0, reached: {} };
    if (!q.streak.reached) q.streak.reached = {};
    return q;
  }

  function questDay(iso) {
    var q = questState();
    var d = isValidIso(iso) ? iso : todayStr();
    return q.days[d] || { quests: [] };
  }

  function questEnsureDay(iso) {
    var q = questState();
    var d = isValidIso(iso) ? iso : todayStr();
    if (!q.days[d] || !Array.isArray(q.days[d].quests)) q.days[d] = { quests: [] };
    return q.days[d];
  }

  function questPushHistory(entry) {
    var q = questState();
    var e = normQHistory(Object.assign({ at: new Date().toISOString() }, entry));
    q.bank.history.push(e);
    if (q.bank.history.length > 200) q.bank.history = q.bank.history.slice(-200);
    return e;
  }

  // 오늘의 퀘스트 추가 — 공부 퀘스트(학습 항목 + 목표 시간) 또는 습관 퀘스트(이름)
  function questAdd(iso, opts) {
    var o = opts || {};
    var day = questEnsureDay(iso);
    if (day.quests.length >= QUEST_MAX_DAY) {
      return { ok: false, message: '퀘스트는 하루에 ' + QUEST_MAX_DAY + '개까지 담을 수 있어요.' };
    }
    if (o.habit) {
      var hl = String(o.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!hl) return { ok: false, message: '습관 퀘스트 이름을 적어 주세요.' };
      if (day.quests.some(function (x) { return x.habit && x.label === hl; })) {
        return { ok: false, message: '오늘은 이미 같은 습관 퀘스트가 있어요.' };
      }
      var hq = normQuestItem({ id: uid('qt'), habit: true, label: hl, targetMin: 0, created: new Date().toISOString() });
      day.quests.push(hq);
      return { ok: true, id: hq.id, quest: hq };
    }
    var cat = String(o.cat || '').slice(0, 24);
    if (!isValidStudyCat(cat) || isNoTimeCat(cat)) {
      return { ok: false, message: '공부할 항목을 먼저 골라 주세요.' };
    }
    var catId = catIdOf(cat);
    var target = clamp(Math.round(num(o.targetMin) || 20), 1, 240);
    if (day.quests.some(function (x) { return !x.habit && catIdOf(x.cat) === catId; })) {
      return { ok: false, message: '이미 오늘 퀘스트에 있는 항목이에요.' };
    }
    var sl = String(o.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    var item = normQuestItem({ id: uid('qt'), cat: catId, habit: false, targetMin: target, label: sl, created: new Date().toISOString() });
    day.quests.push(item);
    return { ok: true, id: item.id, quest: item };
  }

  // ✨ 기본 루틴 4종 한 번에 담기 — 이미 있는 항목은 건너뛴다
  function questApplyRoutine(iso) {
    var added = 0, skipped = 0;
    QUEST_ROUTINE_PRESET.forEach(function (p) {
      var r = questAdd(iso, { cat: p.cat, targetMin: p.targetMin, label: p.label });
      if (r.ok) added += 1; else { skipped += 1; }
    });
    return { ok: true, added: added, skipped: skipped };
  }

  function questRemove(iso, id) {
    var day = questEnsureDay(iso);
    var before = day.quests.length;
    day.quests = day.quests.filter(function (x) { return x.id !== id; });
    return { ok: day.quests.length < before };
  }

  // 쿠폰 보관함에 쿠폰 하나 담기(맨 위에)
  function addQuestCoupon(opts) {
    var q = questState();
    var o = opts || {};
    var kind = (o.kind === 'ticket' || o.kind === 'coin') ? o.kind : 'time';
    var cp = normCoupon({
      id: uid('cp'), emoji: o.emoji, label: o.label, kind: kind, amount: o.amount,
      gotAt: new Date().toISOString(), gotDay: isValidIso(o.gotDay) ? o.gotDay : todayStr(),
      source: o.source || '', used: false
    });
    q.coupons.unshift(cp);
    return cp;
  }

  // 퀘스트 완료 — 목표 시간(공부 퀘스트)을 채웠을 때만. 하루 첫 완료면 연속 달성 갱신·마일스톤 보상.
  function questMarkDone(iso, id, opts) {
    var o = opts || {};
    var d = isValidIso(iso) ? iso : todayStr();
    var day = questEnsureDay(d);
    var q = questState();
    var item = day.quests.filter(function (x) { return x.id === id; })[0];
    if (!item) return { ok: false, message: '퀘스트를 찾지 못했어요.' };
    if (item.done) return { ok: false, message: '이미 끝낸 퀘스트예요.' };
    var minutes = Math.max(0, Math.round(num(o.minutes) || 0));
    if (!item.habit && minutes < item.targetMin) {
      return { ok: false, message: '목표 ' + item.targetMin + '분을 채워야 퀘스트를 깰 수 있어요.' };
    }
    var perfect = !!o.perfect;
    item.done = true;
    item.perfect = perfect;
    item.doneAt = new Date().toISOString();
    item.minutes = minutes;

    // 🔥 연속 달성 — 하루에 처음 퀘스트를 깬 때 한 번만 센다
    var st = q.streak;
    var milestone = null;
    if (st.lastDate !== d) {
      if (st.lastDate && shiftDays(st.lastDate, 1) === d) st.count = Math.max(1, st.count) + 1;
      else st.count = 1;
      st.lastDate = d;
      if (st.count > (st.best || 0)) st.best = st.count;
      QUEST_STREAK_MILESTONES.forEach(function (m) {
        if (st.count >= m.days && !st.reached[String(m.days)]) {
          st.reached[String(m.days)] = d;
          q.bigChests = (q.bigChests || 0) + m.bigChests;
          q.bank.coins += m.coins;
          questPushHistory({
            kind: 'milestone', amount: m.coins,
            label: m.badge + ' ' + m.days + '일 연속 달성! 특별 보물상자 +' + m.bigChests + ' · 코인 +' + m.coins
          });
          milestone = { days: m.days, badge: m.badge, coins: m.coins, bigChests: m.bigChests };
        }
      });
    }

    // 💎 퍼펙트 클리어 보너스 — 코인 + 꼼꼼 보너스 게임시간 쿠폰
    var bonus = { coins: 0, minutes: 0, coupon: null };
    if (perfect) {
      q.bank.coins += QUEST_PERFECT_COIN;
      bonus.coins = QUEST_PERFECT_COIN;
      bonus.coupon = addQuestCoupon({
        emoji: '🔍', label: '꼼꼼 보너스 게임 +' + QUEST_PERFECT_MIN + '분', kind: 'time',
        amount: QUEST_PERFECT_MIN, source: 'perfect'
      });
      bonus.minutes = QUEST_PERFECT_MIN;
      questPushHistory({ kind: 'coin-earn', label: '💎 퍼펙트 클리어 보너스 코인', amount: QUEST_PERFECT_COIN });
    }

    // 🎁 완료하면 보물상자 1개
    q.chests = (q.chests || 0) + 1;
    return { ok: true, quest: item, perfect: perfect, bonus: bonus, streak: st.count, milestone: milestone, chests: q.chests, bigChests: q.bigChests };
  }

  // 보물상자·특별 보물상자·타이머 완료로 상자 주기
  function questGrantChests(opts) {
    var q = questState();
    var o = opts || {};
    q.chests = (q.chests || 0) + Math.max(0, Math.round(num(o.chests) || 0));
    q.bigChests = (q.bigChests || 0) + Math.max(0, Math.round(num(o.bigChests) || 0));
    return { ok: true, chests: q.chests, bigChests: q.bigChests };
  }

  function isDoubleCoupon(c) {
    if (!c || c.kind !== 'ticket') return false;
    return /2배|두 배|더블/.test(String(c.label || ''));
  }

  // 🎁 보물상자 열기 — 가중치(weight) 비율로 보상을 뽑는다. rand 는 시험용(0~1).
  function questOpenChest(opts) {
    var o = opts || {};
    var q = questState();
    var big = !!o.big;
    if (big) {
      if ((q.bigChests || 0) <= 0) return { ok: false, message: '열 특별 보물상자가 없어요.' };
    } else if ((q.chests || 0) <= 0) {
      return { ok: false, message: '열 보물상자가 없어요.' };
    }
    var pool = (q.rewards || []).filter(function (r) { return r && r.weight > 0 && r.amount > 0; });
    var reward;
    if (!pool.length) {
      reward = { id: 'qr_fallback', emoji: '🪙', label: '코인 +5', kind: 'coin', amount: 5, weight: 1 };
    } else {
      var total = 0;
      pool.forEach(function (r) { total += r.weight; });
      var rand = (typeof o.rand === 'number' && isFinite(o.rand)) ? Math.min(0.999999, Math.max(0, o.rand)) : Math.random();
      var pick = rand * total;
      reward = pool[pool.length - 1];
      for (var i = 0; i < pool.length; i++) {
        pick -= pool[i].weight;
        if (pick < 0) { reward = pool[i]; break; }
      }
    }
    var mult = 1;
    var doubled = false;
    if (q.nextDouble) { mult *= 2; q.nextDouble = false; doubled = true; }
    if (big) mult *= (reward.kind === 'ticket' ? QUEST_BIG_TICKET_MULT : QUEST_BIG_CHEST_MULT);
    var kind = reward.kind === 'coin' ? 'coin' : (reward.kind === 'ticket' ? 'ticket' : 'time');
    var amount = Math.max(1, Math.round(num(reward.amount) || 1) * mult);
    var coupon = null;
    var tag = big ? '👑 특별 보물상자 · ' : '🎁 보물상자 · ';
    if (kind === 'coin') {
      q.bank.coins += amount;
      questPushHistory({ kind: 'coin-earn', label: tag + reward.label + (mult > 1 ? ' ×' + mult : ''), amount: amount });
    } else if (kind === 'ticket') {
      var copies = amount;   // 교환권은 장수로 센다(특별 상자는 2장, 2배권이면 또 2배)
      var cpLabel = reward.label;
      for (var c = 0; c < copies; c++) {
        coupon = addQuestCoupon({ emoji: reward.emoji, label: cpLabel, kind: 'ticket', amount: 1, source: big ? 'big-chest' : 'chest' });
      }
      amount = copies;
      questPushHistory({ kind: 'coupon-earn', label: tag + reward.label + (copies > 1 ? ' ×' + copies : ''), amount: copies });
    } else {
      var timeLabel = reward.label + (mult > 1 ? ' (×' + mult + ')' : '');
      coupon = addQuestCoupon({ emoji: reward.emoji || '🎮', label: timeLabel, kind: 'time', amount: amount, source: big ? 'big-chest' : 'chest' });
      questPushHistory({ kind: 'coupon-earn', label: tag + timeLabel, amount: amount });
    }
    if (big) q.bigChests -= 1; else q.chests -= 1;
    q.totalChests = (q.totalChests || 0) + 1;
    return { ok: true, big: big, reward: reward, kind: kind, amount: amount, mult: mult, doubled: doubled, coupon: coupon, chests: q.chests, bigChests: q.bigChests };
  }

  /* 🎮 게임시간 통장 — timeMode 'carry'면 오늘 모은 시간은 내일부터 쓸 수 있고,
     어제까지 모은 시간을 '지금 쓸 수 있는 시간'으로 본다. 'now'(바로 쓰기)면 다 바로 쓸 수 있다. */
  function questTimeUsable(c, iso) {
    if (!c || c.used || c.kind !== 'time') return false;
    var q = questState();
    if ((q.timeMode || 'carry') === 'now') return true;
    var d = isValidIso(iso) ? iso : todayStr();
    return !c.gotDay || c.gotDay < d;
  }

  // 지금 쓸 수 있는 게임시간(분)
  function questGameMinutes(iso) {
    var q = questState();
    return sum(q.coupons.filter(function (c) { return questTimeUsable(c, iso); }), function (c) { return c.amount; });
  }

  // 오늘 모아서 내일부터 쓸 수 있는 게임시간(분) — carry 모드에서만
  function questGameMinutesLocked(iso) {
    var q = questState();
    if ((q.timeMode || 'carry') === 'now') return 0;
    var d = isValidIso(iso) ? iso : todayStr();
    return sum(q.coupons.filter(function (c) { return !c.used && c.kind === 'time' && c.gotDay && c.gotDay >= d; }), function (c) { return c.amount; });
  }

  function questSetTimeMode(mode) {
    var q = questState();
    q.timeMode = mode === 'now' ? 'now' : 'carry';
    return { ok: true, timeMode: q.timeMode };
  }

  function questUsableCoupons() {
    return questState().coupons.filter(function (c) { return !c.used; });
  }

  function questUsedCoupons() {
    return questState().coupons.filter(function (c) { return c.used; });
  }

  // 쿠폰 [사용하기] — 사용 완료로 바꾸고 기록을 남긴다. 2배권은 다음 상자 2배를 켠다.
  function questUseCoupon(id, iso) {
    var q = questState();
    var c = q.coupons.filter(function (x) { return x.id === id; })[0];
    if (!c) return { ok: false, message: '쿠폰을 찾지 못했어요.' };
    if (c.used) return { ok: false, message: '이미 사용한 쿠폰이에요.' };
    if (c.kind === 'time' && !questTimeUsable(c, iso)) {
      return { ok: false, message: '⏳ 오늘 모은 게임시간은 내일부터 쓸 수 있어요! 통장에 차곡차곡 모아 둘게요.' };
    }
    c.used = true;
    c.usedAt = new Date().toISOString();
    var msg = c.label + ' 사용 완료!';
    if (c.kind === 'time') {
      msg = c.label + ' 사용 완료! 게임 ' + c.amount + '분 즐겁게 해요 🎮';
      questPushHistory({ kind: 'time-use', label: '🎟️ ' + c.label + ' 사용', amount: c.amount });
    } else if (isDoubleCoupon(c)) {
      q.nextDouble = true;
      msg = '🔥 다음 미션 2배권 사용! 다음 보물상자는 보상이 2배예요';
      questPushHistory({ kind: 'coupon-use', label: '🔥 다음 미션 2배권 사용 → 다음 상자 2배!', amount: 1 });
    } else {
      questPushHistory({ kind: 'coupon-use', label: '🎟️ ' + c.label + ' 사용', amount: 1 });
    }
    return { ok: true, coupon: c, message: msg, nextDouble: q.nextDouble };
  }

  // 통장에서 게임시간 쓰기 — 지금 쓸 수 있는 게임시간 쿠폰부터 오래된 것 먼저 차감(모자라면 쪼개서)
  function questSpendGameTime(minutes, note, iso) {
    var q = questState();
    var want = Math.round(num(minutes));
    if (!(want > 0)) return { ok: false, message: '쓸 시간을 적어 주세요.' };
    var pool = q.coupons.filter(function (c) { return questTimeUsable(c, iso); })
      .slice().sort(function (a, b) { return String(a.gotAt || '').localeCompare(String(b.gotAt || '')); });
    var total = sum(pool, function (c) { return c.amount; });
    if (want > total) return { ok: false, message: '지금 쓸 수 있는 게임시간은 ' + total + '분이에요. 그 안에서 쓸 수 있어요.' + (questGameMinutesLocked(iso) ? ' (오늘 모은 ' + questGameMinutesLocked(iso) + '분은 내일부터!)' : '') };
    var now = new Date().toISOString();
    var left = want;
    pool.forEach(function (c) {
      if (left <= 0 || c.used) return;
      if (c.amount <= left) {
        left -= c.amount;
        c.used = true; c.usedAt = now; c.note = String(note || '').slice(0, 80);
      } else {
        var usedAmt = left;
        c.amount -= usedAmt;
        q.coupons.push(normCoupon({
          id: uid('cp'), emoji: c.emoji, label: c.label, kind: 'time', amount: usedAmt,
          gotAt: c.gotAt, gotDay: c.gotDay, source: c.source, used: true, usedAt: now, note: String(note || '').slice(0, 80)
        }));
        left = 0;
      }
    });
    questPushHistory({ kind: 'time-use', label: '🎮 게임시간 쓰기' + (note ? ' · ' + String(note).slice(0, 40) : ''), amount: want });
    return { ok: true, minutes: want, left: questGameMinutes(iso) };
  }

  // 🛒 보상 상점 — 코인으로 교환
  function questBuyShop(id) {
    var q = questState();
    var it = (q.shop || []).filter(function (s) { return s.id === id; })[0];
    if (!it) return { ok: false, message: '상점 물건을 찾지 못했어요.' };
    if (q.bank.coins < it.cost) return { ok: false, message: '코인이 ' + (it.cost - q.bank.coins) + '개 부족해요.' };
    q.bank.coins -= it.cost;
    questPushHistory({ kind: 'coin-spend', label: '🛒 보상 상점 · ' + it.label, amount: -it.cost });
    var cp = addQuestCoupon({
      emoji: it.emoji, label: it.label, kind: it.kind === 'ticket' ? 'ticket' : 'time',
      amount: it.amount, source: 'shop'
    });
    return { ok: true, item: it, coupon: cp, coins: q.bank.coins };
  }

  // 🏆 책걸이 상장 발급 — 상장함에 담고 특별 보물상자 + 코인 지급
  function questAddCertificate(opts) {
    var q = questState();
    var o = opts || {};
    var title = String(o.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!title) return { ok: false, message: '어떤 책·문제집을 끝냈는지 이름을 적어 주세요.' };
    var cert = normCertificate({
      id: uid('ct'), kind: o.kind || '문제집', title: title, recipient: o.recipient,
      date: o.date, message: o.message, awardedAt: new Date().toISOString()
    });
    if (!cert.message) cert.message = QUEST_DEFAULT_CERT_MSG;
    q.certificates.unshift(cert);
    q.bigChests = (q.bigChests || 0) + QUEST_CERT_BIG_CHEST;
    q.bank.coins += QUEST_CERT_COIN;
    questPushHistory({
      kind: 'cert', amount: QUEST_CERT_COIN,
      label: '🏆 책걸이 상장 · ' + title + ' (특별 보물상자 +' + QUEST_CERT_BIG_CHEST + ' · 코인 +' + QUEST_CERT_COIN + ')'
    });
    return { ok: true, certificate: cert, coins: q.bank.coins, bigChests: q.bigChests };
  }

  function questRemoveCertificate(id) {
    var q = questState();
    var before = q.certificates.length;
    q.certificates = q.certificates.filter(function (c) { return c.id !== id; });
    return { ok: q.certificates.length < before };
  }

  // 🔥 지금 보여 줄 연속 달성 일수 (어제까지 이어졌으면 오늘 아직 안 깼어도 그대로 보여 준다)
  function questStreakNow(iso) {
    var q = questState();
    var d = isValidIso(iso) ? iso : todayStr();
    var st = q.streak;
    if (!st.lastDate) return 0;
    if (st.lastDate === d || st.lastDate === shiftDays(d, -1)) return st.count || 0;
    return 0;
  }

  function questNextMilestone(count) {
    for (var i = 0; i < QUEST_STREAK_MILESTONES.length; i++) {
      if (QUEST_STREAK_MILESTONES[i].days > (count || 0)) return QUEST_STREAK_MILESTONES[i];
    }
    return null;
  }

  function questSetRewards(list) {
    var q = questState();
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function (r, i) {
      var n = normQuestReward(r, i);
      while (seen[n.id]) n.id = uid('qr');
      seen[n.id] = 1;
      out.push(n);
    });
    q.rewards = out;
    return { ok: true, count: out.length };
  }

  function questSetShop(list) {
    var q = questState();
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function (s, i) {
      var n = normQuestShopItem(s, i);
      while (seen[n.id]) n.id = uid('qs');
      seen[n.id] = 1;
      out.push(n);
    });
    q.shop = out;
    return { ok: true, count: out.length };
  }

  // 책장 책 — 단계·영역은 직접 고르고, 인터넷 검색으로 지은이·쪽수를 채울 수 있다
  // 우리집에 오디오(CD·음원)가 있는 책인지 — 파일·시트·CSV 에서 O·true·1·있음 등으로 들어와도 읽는다
  function parseAudio(v) {
    if (v === true) return true;
    if (v === false || v == null) return false;
    if (typeof v === 'number') return v > 0;
    var s = String(v).trim().toLowerCase();
    if (!s || /^(x|n|no|false|0|없음|없)$/.test(s)) return false;
    return /^(o|on|y|yes|v|1|true|있음|오디오|유|🎧)$/.test(s) || /오디오|audio/.test(s);
  }

  function normShelf(s) {
    return {
      id: s.id || uid('sh'),
      lang: s.lang === 'en' ? 'en' : 'ko',
      level: normLevel(s.level, s.lang === 'en' ? 'en' : 'ko'),
      category: CATEGORIES.indexOf(s.category) >= 0 ? s.category : '기타',
      title: String(s.title || '').trim(),
      series: String(s.series || '').trim().slice(0, 80),
      isbn: normIsbn(s.isbn),
      author: String(s.author || '').trim().slice(0, 60),
      publisher: String(s.publisher || '').trim().slice(0, 60),
      pages: Math.max(0, Math.round(num(s.pages))),
      audio: parseAudio(s.audio),
      audioMinutes: normAudioMinutes(s.audioMinutes)
    };
  }

  // 찜(장바구니) 목록 — 책 정보만 담고, 읽은 날짜·별점 같은 기록은 붙이지 않는다
  function normWish(w) {
    var lang = w.lang === 'en' ? 'en' : 'ko';
    return {
      id: w.id || uid('ws'),
      lang: lang,
      title: String(w.title || '').trim(),
      author: String(w.author || '').trim(),
      publisher: String(w.publisher || '').trim(),
      level: normLevel(w.level, lang),
      isbn: normIsbn(w.isbn),
      added: isValidIso(w.added) ? w.added : todayStr()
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
      category: CATEGORIES.indexOf(c.category) >= 0 ? c.category : '',
      audio: parseAudio(c.audio),
      audioMinutes: normAudioMinutes(c.audioMinutes)
    };
  }

  // 예전 앱은 한글책을 J0~J10, 영어책을 JK1~JK10으로 저장했다. 이 앱의 표기(JK=한글책, J=영어책)와
  // 접두사가 반대라, 책 종류(lang)에 맞지 않는 접두사는 여기서 한 번만 바꾼다.
  // 이미 제 접두사로 저장된 값은 그대로라 여러 번 불러도 같은 값이 나온다(멱등).
  function normLevel(v, lang) {
    var lg = lang === 'en' ? 'en' : 'ko';
    var list = LEVELS[lg];
    if (!v) return '';
    var s = String(v).toUpperCase().replace(/\s+/g, '');
    if (list.indexOf(s) >= 0) return s;
    var m = s.match(/^(JK|J)?0*(\d{1,2})/);
    if (m) {
      var want = (lg === 'en' ? 'J' : 'JK') + Number(m[2]);
      if (list.indexOf(want) >= 0) return want;
    }
    return '';
  }

  /* ── 프로필 저장소 ─────────────────── */

  function normProfileName(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ').trim().slice(0, 20);
  }

  // 프로필 하나를 반듯한 모양으로 (기록이 없던 예전 파일도 열린다)
  function normProfile(raw, fallbackName) {
    var p = raw || {};
    var st = normalizeLoaded(p.state || p);
    var name = normProfileName(p.name) || normProfileName(st.settings.profile) || fallbackName || DEFAULT_PROFILE_NAME;
    st.settings.profile = name;
    return {
      id: typeof p.id === 'string' && p.id ? p.id.slice(0, 40) : uid('pf'),
      name: name,
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : (st.updatedAt || null),
      state: st
    };
  }

  function normalizeStore(raw) {
    var src = (raw && Array.isArray(raw.items)) ? raw.items : [];
    var seen = {};
    var list = src.slice(0, MAX_PROFILES).map(function (p) { return normProfile(p, DEFAULT_PROFILE_NAME); })
      .filter(function (p) {
        if (seen[p.id]) return false;
        seen[p.id] = 1;
        return true;
      });
    if (!list.length) list = [normProfile({ id: DEFAULT_PROFILE_ID, name: DEFAULT_PROFILE_NAME }, DEFAULT_PROFILE_NAME)];
    var active = String((raw && raw.active) || '');
    var found = false;
    list.forEach(function (p) { if (p.id === active) found = true; });
    if (!found) active = list[0].id;
    return {
      version: 2,
      active: active,
      updatedAt: (raw && typeof raw.updatedAt === 'string') ? raw.updatedAt : null,
      items: list
    };
  }

  function readProfilesStore() {
    try {
      var raw = localStorage.getItem(PROFILES_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.items) || !o.items.length) return null;
      return o;
    } catch (e) {
      return null;
    }
  }

  // 예전 저장 방식(한 프로필)의 기록 — 프로필로 옮길 때와, 마지막 저장을 되살릴 때 쓴다
  function readStoredState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null;
    } catch (e) {
      return null;
    }
  }

  function activeIndex() {
    for (var i = 0; i < store.items.length; i++) {
      if (store.items[i].id === store.active) return i;
    }
    return -1;
  }

  // 프로필 목록 + 이 기기의 마지막 기록(readingPortfolio.v1, 예전 방식과 호환)을 함께 저장
  function writeProfiles(mirror) {
    var ok = true;
    store.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
    } catch (e) {
      console.error('프로필 저장 실패', e);
      ok = false;
    }
    if (mirror !== false) {
      try {
        // 이 기기의 마지막 기록(mirror)에는 어느 프로필 것인지 표시를 함께 남긴다
        // (창을 두 개 띄워 다른 프로필을 쓰다가 새로 열어도 기록이 섞이지 않게)
        var snap = {};
        Object.keys(state).forEach(function (k) { snap[k] = state[k]; });
        snap.profileId = store.active;
        localStorage.setItem(STORE_KEY, JSON.stringify(snap));
      } catch (e) {
        ok = false;
      }
    }
    return ok;
  }

  function load() {
    var raw = readProfilesStore();
    var legacy = readStoredState();

    if (!raw) {
      // 예전 기록(또는 처음 여는 앱)을 첫 프로필로 옮긴다 — 기록은 하나도 잃지 않는다
      var first = normProfile({
        id: DEFAULT_PROFILE_ID,
        name: (legacy && legacy.settings && legacy.settings.profile) || DEFAULT_PROFILE_NAME,
        state: legacy
      }, DEFAULT_PROFILE_NAME);
      store = { version: 2, active: first.id, updatedAt: null, items: [first] };
      state = first.state;
      migrateSyncConfig(first.id);
      writeProfiles();
      return state;
    }

    store = normalizeStore(raw);
    var i = activeIndex();
    if (i < 0) { i = 0; store.active = store.items[0].id; }

    // 이 기기의 마지막 저장이 프로필 저장보다 새로우면 그 기록을 지금 프로필에 반영한다
    // (다른 프로필의 기록이면 절대 섞지 않는다)
    if (legacy) {
      var cur = store.items[i].state;
      var lTs = String(legacy.updatedAt || '');
      var cTs = String(cur.updatedAt || '');
      var sameOwner = !legacy.profileId || legacy.profileId === store.items[i].id;
      if (sameOwner && (!lTs || !cTs || lTs >= cTs)) {
        var adopted = normalizeLoaded(legacy);
        adopted.settings.profile = store.items[i].name;
        store.items[i].state = adopted;
      }
    }

    state = store.items[i].state;
    state.settings.profile = store.items[i].name;
    migrateSyncConfig(store.items[i].id);
    return state;
  }

  /* ── 프로필 다루기 ─────────────────── */

  function profiles() {
    return store.items.map(function (p) {
      var st = p.state || {};
      return {
        id: p.id,
        name: p.name,
        active: p.id === store.active,
        books: Array.isArray(st.books) ? st.books.length : 0,
        study: Array.isArray(st.study) ? st.study.length : 0,
        shelf: Array.isArray(st.shelf) ? st.shelf.length : 0,
        updatedAt: p.updatedAt || (st.updatedAt || null)
      };
    });
  }

  function activeProfile() {
    var i = activeIndex();
    if (i < 0) i = 0;
    var p = store.items[i];
    return { id: p.id, name: p.name };
  }

  function profileIndex(id) {
    var target = String(id == null ? '' : id);
    for (var i = 0; i < store.items.length; i++) {
      if (store.items[i].id === target) return i;
    }
    return -1;
  }

  function switchProfile(id) {
    var idx = profileIndex(id);
    if (idx < 0) return { ok: false, message: '그 프로필을 찾지 못했어요.' };
    if (store.items[idx].id === store.active) {
      return { ok: true, same: true, id: store.active, name: store.items[idx].name };
    }
    save({ keepUpdatedAt: true });   // 지금 프로필 기록을 먼저 담아 둔다
    store.active = store.items[idx].id;
    state = store.items[idx].state;
    state.settings.profile = store.items[idx].name;
    mirrorSyncConfig();
    writeProfiles();
    return { ok: true, id: store.active, name: store.items[idx].name };
  }

  function addProfile(name) {
    if (store.items.length >= MAX_PROFILES) {
      return { ok: false, message: '프로필은 ' + MAX_PROFILES + '개까지 만들 수 있어요.' };
    }
    var nm = normProfileName(name);
    if (!nm) return { ok: false, message: '프로필 이름을 적어 주세요.' };
    var taken = true;
    var base = nm;
    var n = 2;
    while (taken && n <= 20) {
      taken = store.items.some(function (p) { return p.name === nm; });
      if (taken) nm = (base + ' ' + n).slice(0, 20);
      n++;
    }
    save({ keepUpdatedAt: true });
    var st = defaultState();
    st.settings.profile = nm;
    var prof = { id: uid('pf'), name: nm, updatedAt: null, state: st };
    store.items.push(prof);
    store.active = prof.id;
    state = st;
    mirrorSyncConfig();
    save();
    return { ok: true, id: prof.id, name: nm };
  }

  function renameProfile(id, name) {
    var nm = normProfileName(name);
    if (!nm) return { ok: false, message: '이름을 적어 주세요.' };
    var idx = profileIndex(id);
    if (idx < 0) return { ok: false, message: '프로필을 찾지 못했어요.' };
    store.items[idx].name = nm;
    store.items[idx].state.settings.profile = nm;
    if (store.items[idx].id === store.active) state.settings.profile = nm;
    writeProfiles();
    return { ok: true, id: store.items[idx].id, name: nm };
  }

  function deleteProfile(id) {
    var idx = profileIndex(id);
    if (idx < 0) return { ok: false, message: '프로필을 찾지 못했어요.' };
    if (store.items.length < 2) {
      return { ok: false, message: '프로필이 하나뿐이라 지울 수 없어요. 기록은 설정의 <모든 기록 지우기>로 지울 수 있어요.' };
    }
    var target = store.items[idx].id;
    var wasActive = target === store.active;
    store.items.splice(idx, 1);
    try { localStorage.removeItem(SYNC_KEY + '.' + target); } catch (e) { /* 무시 */ }
    if (wasActive) {
      store.active = store.items[0].id;
      state = store.items[0].state;
      mirrorSyncConfig();
    }
    writeProfiles();
    return { ok: true, active: store.active, name: activeProfile().name };
  }

  // 지금 프로필의 기록을 통째로 바꾼다 (불러오기·시트 동기화가 쓴다)
  function setState(next) {
    state = next;
    var i = activeIndex();
    if (i >= 0) store.items[i].state = next;
    return state;
  }

  var saveHook = null;

  // 저장될 때마다 부르고 싶은 일(구글 시트로 보내기 등)을 걸어 둔다
  function setSaveHook(fn) { saveHook = typeof fn === 'function' ? fn : null; }

  function save(opts) {
    // 다른 기기에서 불러온 기록을 그대로 두고 저장할 때는 시각을 바꾸지 않는다
    if (!(opts && opts.keepUpdatedAt)) state.updatedAt = new Date().toISOString();
    var i = activeIndex();
    if (i >= 0) {
      store.items[i].state = state;
      store.items[i].updatedAt = state.updatedAt;
    }
    var ok = writeProfiles();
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

  // '대표 제목' — 앞에 붙은 시리즈 괄호와, 한글 제목의 ' : ' 뒤 부제를 뗀 제목.
  // 도서관 서지정보·소장검색은 같은 책을 '초등 1, 2학년 공부법 : 영어/수학/국어'처럼
  // 부제까지 붙여 주기도 해서, 이렇게 줄인 제목으로 같은 책을 알아본다.
  function titleCore(t) {
    var s = String(t == null ? '' : t).trim();
    if (!s) return '';
    var body = s.replace(/^\s*[(\[{（【][^)\]}）】]{1,40}[)\]}）】]\s*/, '');
    if (hasHangul(body)) body = body.split(/\s*[:：]\s*/)[0];
    var k = titleKey(body);
    return k || titleKey(s);
  }

  function catalogEntries() {
    var map = {};
    var keys = [];

    function put(src, kind) {
      var title = String(src.title || '').trim();
      var k = src.key || titleKey(title);
      if (!k) return;
      var e = map[k];
      if (!e) {
        e = map[k] = {
          key: k, title: title, lang: src.lang === 'en' ? 'en' : 'ko', isbn: '',
          series: '', author: '', publisher: '', pages: 0, level: '', category: '',
          audioMinutes: 0, readCount: 0, reading: false, shelf: false, shared: false, lastDate: '', sources: [],
          libs: ''   // 부산 6개 공공도서관 소장 여부 (한글책 베스트 목록에서만 채워진다)
        };
        keys.push(k);
      }
      ['series', 'author', 'publisher', 'category', 'level'].forEach(function (f) {
        if (!e[f] && src[f]) e[f] = String(src[f]).trim();
      });
      if (!e.libs && src.libs) e.libs = String(src.libs).trim();
      if (!e.pages && src.pages) e.pages = Math.max(0, Math.round(num(src.pages)));
      if (!e.audioMinutes && src.audioMinutes) e.audioMinutes = normAudioMinutes(src.audioMinutes);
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
    // 기본으로 넣어 둔 한글책 베스트 목록은 맨 뒤 — 내 기록·책장·공용 사전의 빈 칸만 채운다
    krBestEntries().forEach(function (b) { put(b, 'krbest'); });

    // 영어책 오디오북 러닝타임은 내장 기본 목록(제목 기준)에서 빈 칸만 채운다
    keys.forEach(function (k) {
      var e = map[k];
      if (!e.audioMinutes && e.lang === 'en') {
        var ea = enAudioFind(e.title);
        if (ea) e.audioMinutes = ea.minutes;
      }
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

  /* 🔍 학습노트 '책 찾기' — 제목·지은이·출판사·ISBN(13자리·10자리)으로 내 기록·책장·책 목록·공용 사전·기본 목록에서 찾는다.
     카드에 맞는 언어(한글책 카드→ko, 영어책 카드→en)를 먼저 보고, 거기에 없을 때만 전체에서 찾는다.
     검색어가 비어 있으면 최근에 읽은 책부터 돌려준다. */
  function searchCatalogSmart(q, limit, lang) {
    var max = limit || 8;
    var raw = String(q == null ? '' : q).trim();
    var all = catalogEntries();
    var lg = (lang === 'ko' || lang === 'en') ? lang : '';
    var pool = lg ? all.filter(function (e) { return e.lang === lg; }) : all.slice();
    if (!raw) {
      // 빈 검색어 — 내 기록·책장·책 목록·공용 사전에 있는 책 중 최근 읽은 책부터 (기본 베스트 목록은 뺌)
      var mine = pool.filter(function (e) {
        return (e.sources || []).some(function (s) { return s !== 'krbest'; });
      });
      return (mine.length ? mine : pool).sort(function (a, b) {
        return String(b.lastDate || '').localeCompare(String(a.lastDate || '')) ||
          (b.readCount || 0) - (a.readCount || 0) || String(a.title).localeCompare(String(b.title), 'ko');
      }).slice(0, max);
    }
    var nk = titleKey(raw);
    var nq = raw.toLowerCase().replace(/\s+/g, '');
    var isbnQ = normIsbn(raw);
    var isbnDigits = isbnQ || (/^[0-9Xx\- ]{9,17}$/.test(raw) ? raw.replace(/[^0-9Xx]/g, '') : '');
    function scoreOf(e) {
      var s = 0;
      if (isbnDigits && e.isbn) {
        var eis = normIsbn(e.isbn) || '';
        if (eis && (eis === isbnDigits || isbn10to13(eis) === isbnDigits || eis === isbn10to13(isbnDigits))) s = 100;
        else if (eis && eis.indexOf(isbnDigits) === 0) s = Math.max(s, 60);
      }
      if (nk) {
        var key = e.key || titleKey(e.title);
        if (key === nk) s = Math.max(s, 90);
        else if (key.indexOf(nk) === 0) s = Math.max(s, 70);
        else if (key.indexOf(nk) >= 0) s = Math.max(s, 50);
      }
      var au = String(e.author || '').toLowerCase().replace(/\s+/g, '');
      if (au && nq && au.indexOf(nq) >= 0) s = Math.max(s, 40);
      var pb = String(e.publisher || '').toLowerCase().replace(/\s+/g, '');
      if (pb && nq && pb.indexOf(nq) >= 0) s = Math.max(s, 20);
      return s;
    }
    var hits = [];
    pool.forEach(function (e) { var sc = scoreOf(e); if (sc > 0) hits.push({ e: e, s: sc }); });
    if (!hits.length && lg) {
      all.forEach(function (e) { var sc = scoreOf(e); if (sc > 0) hits.push({ e: e, s: sc }); });
    }
    hits.sort(function (a, b) {
      return b.s - a.s || (b.e.readCount || 0) - (a.e.readCount || 0) || String(a.e.title).localeCompare(String(b.e.title), 'ko');
    });
    return hits.slice(0, max).map(function (h) { return h.e; });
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

  // 제목으로 내 기록(책벌레·책장·가져온 목록·공용 사전)에서 단계·영역·쪽수 찾기
  //  · 정규화된 제목이 같거나, 한쪽이 다른 쪽의 '대표 제목'이면 같은 책으로 본다
  //    ('초등 1, 2학년 공부법' ↔ '초등 1, 2학년 공부법 : 영어/수학/국어')
  //  · 둘 다 부제를 달고 있고 부제가 서로 다르면 다른 책으로 본다 (시리즈의 다른 권)
  //  · 단계는 그 책의 언어에 맞춰 보고(JK3↔J3), 값이 여럿이면 단계·영역·쪽수가 찬 책을 먼저 쓴다
  function matchCatalogMeta(title, lang) {
    var k = titleKey(title);
    if (!k) return null;
    var core = titleCore(title);
    var lg = (lang === 'en' || lang === 'ko') ? lang : '';
    var exact = [], nearby = [];
    catalogEntries().forEach(function (e) {
      if (!e.title) return;
      if (lg && e.lang && e.lang !== lg) return;
      var ek = e.key, ec = titleCore(e.title);
      if (ek === k) exact.push(e);
      else if (core && (ek === core || ec === k)) nearby.push(e);
    });
    var pool = exact.length ? exact : nearby;
    if (!pool.length) return null;
    function score(e) {
      return (e.level ? 4 : 0) + (e.category ? 2 : 0) + (e.pages ? 1 : 0) + (e.audioMinutes ? 2 : 0) + (e.readCount ? 0.5 : 0);
    }
    pool.sort(function (a, b) { return score(b) - score(a); });
    var e = pool[0];
    var level = e.level ? normLevel(e.level, lg || e.lang) : '';
    var category = (e.category && CATEGORIES.indexOf(e.category) >= 0) ? e.category : '';
    var pages = e.pages > 0 ? Math.round(e.pages) : 0;
    var audioM = e.audioMinutes > 0 ? e.audioMinutes : 0;
    if (!audioM && (lg === 'en' || e.lang === 'en')) {
      var ea = enAudioFind(e.title);
      if (ea) audioM = ea.minutes;
    }
    if (!level && !category && !pages && !audioM) return null;
    return { entry: e, title: e.title, level: level, category: category, pages: pages, audioMinutes: audioM, exact: exact.length > 0 };
  }

  // 10자리 ISBN을 13자리로 (바코드는 13자리, 책 뒤 ISBN은 10자리인 경우도 있다)
  function isbn10to13(v) {
    var s = normIsbn(v);
    if (s.length !== 10) return '';
    var core = '978' + s.slice(0, 9);
    var tot = 0;
    for (var i = 0; i < 12; i++) tot += Number(core.charAt(i)) * (i % 2 === 0 ? 1 : 3);
    return core + String((10 - tot % 10) % 10);
  }

  // ISBN으로 찾기 — 내 책벌레 → 내 책장 → 가져온 목록 → 공용 책 사전 → 한글책 베스트 순으로 먼저 채운 책
  function findIsbnInCatalog(v) {
    var n = normIsbn(v);
    if (!n) return null;
    if (n.length === 10) n = isbn10to13(n) || n;
    var rank = { book: 0, shelf: 1, catalog: 2, shared: 3, krbest: 4 };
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

  /* ── 🛒 찜(장바구니) — 읽고 싶거나 도서관에서 빌릴 책을 모아 둔다 ── */

  function wishKeyOf(title, lang) {
    return (lang === 'en' ? 'en' : 'ko') + '|' + titleKey(title);
  }

  function wishItems() { return state.wish.slice(); }

  function wishCount() { return state.wish.length; }

  // 카탈로그 항목(또는 책 모양)이 찜되어 있는지
  function isWished(item) {
    if (!item || !item.title) return false;
    var k = wishKeyOf(item.title, item.lang);
    return state.wish.some(function (w) { return wishKeyOf(w.title, w.lang) === k; });
  }

  // 찜 켜기/끄기 → { on: true/false, item }
  function toggleWish(item) {
    if (!item || !String(item.title || '').trim()) return { on: false };
    var k = wishKeyOf(item.title, item.lang);
    var at = -1;
    state.wish.forEach(function (w, i) { if (wishKeyOf(w.title, w.lang) === k) at = i; });
    if (at >= 0) {
      state.wish.splice(at, 1);
      return { on: false };
    }
    var add = normWish({
      lang: item.lang === 'en' ? 'en' : 'ko',
      title: item.title,
      author: item.author,
      publisher: item.publisher,
      level: item.level,
      isbn: item.isbn
    });
    state.wish.push(add);
    return { on: true, item: add };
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

  var SEARCH_SOURCES = {
    naver: '네이버 책', google: 'Google Books', openlibrary: 'Open Library',
    nl: '국립중앙도서관', nls: '국립중앙도서관 소장검색'
  };

  // 국립중앙도서관 Open API — 두 주소 모두 브라우저에서 바로 부를 수 있다(Access-Control-Allow-Origin: *)
  var NL_SEOJI_URL = 'https://www.nl.go.kr/seoji/SearchApi.do';
  var NL_SEARCH_URL = 'https://www.nl.go.kr/NL/search/openApi/search.do';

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

  // Google Books 개인 API 키 다듬기 — 공백·줄바꿈을 지우고, 키에 쓰이는 글자만 남긴다
  function normGBooksKey(v) {
    var s = String(v == null ? '' : v).replace(/\s+/g, '');
    if (!/^[0-9A-Za-z_\-]{20,200}$/.test(s)) return '';
    return s;
  }

  function loadGBooksKey() {
    try { return normGBooksKey(localStorage.getItem(GBOOKS_KEY_STORE)); } catch (e) { return ''; }
  }

  function saveGBooksKey(v) {
    var s = normGBooksKey(v);
    try {
      if (s) localStorage.setItem(GBOOKS_KEY_STORE, s);
      else localStorage.removeItem(GBOOKS_KEY_STORE);
    } catch (e) { /* 무시 */ }
    return s;
  }

  function clearGBooksKey() {
    try { localStorage.removeItem(GBOOKS_KEY_STORE); } catch (e) { /* 무시 */ }
    return '';
  }

  // 개인 키가 있으면(인자로 받았거나 이 기기에 저장된 키) &key= 를 붙인다. 없으면 예전처럼 익명으로 부른다
  function googleBooksUrl(q, apiKey) {
    var url = 'https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(searchQuery(q)) +
      '&maxResults=6&printType=books';
    var key = normGBooksKey(apiKey) || loadGBooksKey();
    if (key) url += '&key=' + encodeURIComponent(key);
    return url;
  }

  // ISBN 한 권을 바로 물어보는 주소 (제목 검색과 달리 결과가 한 권으로 좁혀진다)
  function googleBooksIsbnUrl(isbn, apiKey) {
    return googleBooksUrl('isbn:' + normIsbn(isbn), apiKey);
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
    var order = lang === 'en'
      ? ['google', 'openlibrary', 'naver', 'nl']
      : ['nl', 'naver', 'google', 'openlibrary'];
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

  /* ── 국립중앙도서관(서지정보·소장검색) ───────────────
     한글책 제목·지은이·출판사·쪽수·ISBN을 주는 곳. 인증키는 이 기기 저장소에만 둔다. */

  // 설정에 붙여 넣은 인증키 다듬기 — 공백·줄바꿈을 지우고 영문·숫자만 남긴다
  function normNlCert(v) {
    var s = String(v == null ? '' : v).replace(/\s+/g, '');
    if (!/^[0-9A-Za-z]{16,128}$/.test(s)) return '';
    return s;
  }

  function loadNlCert() {
    try { return normNlCert(localStorage.getItem(NL_CERT_KEY)); } catch (e) { return ''; }
  }

  function saveNlCert(v) {
    var s = normNlCert(v);
    try {
      if (s) localStorage.setItem(NL_CERT_KEY, s);
      else localStorage.removeItem(NL_CERT_KEY);
    } catch (e) { /* 무시 */ }
    return s;
  }

  // ISBN 한 권 또는 제목으로 서지정보를 묻는 주소 (인증키가 없으면 빈 값)
  function nlSeojiUrl(cert, query) {
    var key = normNlCert(cert);
    if (!key) return '';
    var q = query || {};
    var param = '';
    if (q.isbn != null && String(q.isbn).trim()) {
      var isbn = normIsbn(q.isbn);
      if (!isbn) return '';
      param = '&isbn=' + encodeURIComponent(isbn);
    } else if (q.title != null) {
      var title = searchQuery(q.title);
      if (!title) return '';
      param = '&title=' + encodeURIComponent(title);
    } else {
      return '';
    }
    return NL_SEOJI_URL + '?cert_key=' + encodeURIComponent(key) +
      '&result_style=json&page_no=1&page_size=' + (q.size || 10) + param;
  }

  // 도서관 소장검색(통합검색) 주소 — 서지정보에서 못 찾았을 때 한 번 더 묻는다
  function nlSearchUrl(cert, keyword) {
    var key = normNlCert(cert);
    var kwd = searchQuery(keyword);
    if (!key || !kwd) return '';
    return NL_SEARCH_URL + '?key=' + encodeURIComponent(key) + '&apiType=json' +
      '&pageNum=1&pageSize=10&kwd=' + encodeURIComponent(kwd);
  }

  // '지은이: 한강', '저자 : 김성화;저자 : 권수진;', '글: 데이비드 맥컬레이,닐 아들리 ;옮김: 박영재' → 이름만
  var NL_AUTHOR_ROLES = /^(지은이|지은|지음|저자|저|글쓴이|글|옮긴이|옮김|역자|역|원작|감수|편저|편집|기획|그림|삽화가|삽화|사진|글그림|글·그림)$/;

  function nlAuthor(v) {
    var raw = stripTags(v);
    if (!raw) return '';
    var names = [];
    raw.split(';').forEach(function (part) {
      var p = String(part == null ? '' : part).trim();
      if (!p) return;
      var cut = p.indexOf(':');
      if (cut < 0) { names.push(p); return; }
      var role = p.slice(0, cut).replace(/\s+/g, '').replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '');
      if (!NL_AUTHOR_ROLES.test(role)) return;   // 낭독자·해설처럼 지은이가 아닌 역할은 뺀다
      var name = p.slice(cut + 1).trim();
      if (name) names.push(name);
    });
    // 같은 사람이 지은이·그림으로 두 번 오는 경우가 있어 한 번만 남긴다
    var seen = {}, uniq = [];
    names.forEach(function (n) {
      var k = n.replace(/\s+/g, '').toLowerCase();
      if (!k || seen[k]) return;
      seen[k] = 1;
      uniq.push(n);
    });
    return cleanAuthor(uniq.join(', ')).slice(0, 120);
  }

  // '(주식회사)다산북스', '(도서출판)북뱅크' → '다산북스', '북뱅크'
  function nlPublisher(v) {
    return stripTags(v)
      .replace(/^\s*(?:\(\s*(?:주|유|사|재|도서출판|주식회사)\s*\)|주식회사|유한회사)\s*/g, '')
      .trim().slice(0, 60);
  }

  // PAGE는 '32' 또는 '408 p.'처럼 온다. 비어 있는 책도 많아서 못 읽으면 0(쪽수 미확인)
  function nlPageCount(v) {
    var m = String(v == null ? '' : v).match(/(\d{1,4})/);
    var n = m ? parseInt(m[1], 10) : 0;
    return (n > 0 && n < 10000) ? n : 0;
  }

  // 도서관 서지정보 제목에는 '전자책_', '오디오북_' 처럼 자료 종류가 붙어 오기도 한다 → 뗀다
  function nlTitle(v) {
    return stripTags(v).replace(/^\s*(?:전자책|오디오북|오디오\s*북|큰글자책|점자|e-?book)\s*[_\-:|]\s*/i, '').trim();
  }

  function parseNlSeoji(data, query) {
    var docs = (data && Array.isArray(data.docs)) ? data.docs : [];
    var rows = docs.map(function (d) {
      if (!d || typeof d !== 'object') return null;
      var title = nlTitle(d.TITLE);
      if (!title) return null;
      var form = String(d.FORM || '').trim();
      return {
        title: title,
        author: nlAuthor(d.AUTHOR),
        publisher: nlPublisher(d.PUBLISHER),
        pages: nlPageCount(d.PAGE),
        year: String(d.PUBLISH_PREDATE || d.REAL_PUBLISH_DATE || d.INPUT_DATE || '').slice(0, 4),
        isbn: isbnOf(String(d.EA_ISBN || '') + ' ' + String(d.SET_ISBN || '')),
        lang: hasHangul(title) ? 'ko' : '',
        ebook: String(d.EBOOK_YN || '') === 'Y' || form.indexOf('전자') >= 0,
        audio: form.indexOf('오디오') >= 0
      };
    }).filter(Boolean);
    return mapSearchItems(sortNlRows(rows, query), 'nl');
  }

  // 제목이 딱 맞는 책 → 앞부분이 같은 책 → 제목 안에 들어 있는 책 순으로,
  // 같은 제목이면 쪽수·종이책을 먼저 둔다
  function sortNlRows(rows, query) {
    var q = titleKey(query);
    function score(r) {
      var t = titleKey(r.title), s = 0;
      if (q) {
        if (t === q) s = 40;
        else if (t.indexOf(q) === 0) s = 30;
        else if (t.indexOf(q) >= 0) s = 20;
        else if (q.indexOf(t) >= 0 && t.length >= 2) s = 10;
      }
      if (r.pages) s += 4;
      if (!r.ebook) s += 2;
      if (!r.audio) s += 1;
      return s;
    }
    return rows.slice().sort(function (a, b) { return score(b) - score(a); });
  }

  // 소장검색의 저자 칸은 '데니스 리글리 글.그림;김시환 옮김'처럼 역할이 뒤에 붙어 온다
  function nlSearchAuthor(v) {
    return cleanAuthor(stripTags(v).replace(/;/g, ',').replace(/글\s*\.\s*그림/g, '글·그림'));
  }

  // 소장검색 응답(result[]) — 제목에 <span> 강조 표시가 섞여 온다. 쪽수는 주지 않는다
  function parseNlSearch(data, query) {
    var rows = (data && Array.isArray(data.result)) ? data.result : [];
    var items = rows.map(function (r) {
      if (!r || typeof r !== 'object') return null;
      var title = stripTags(r.titleInfo || '')
        .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')   // 강조 표시를 지우며 생긴 괄호 안 빈칸을 정리
        .trim();
      if (!title) return null;
      if (r.typeName && !/^도서/.test(String(r.typeName).trim())) return null;   // 비도서(영상·음원)는 뺀다
      return {
        title: title,
        author: nlSearchAuthor(r.authorInfo || ''),
        publisher: nlPublisher(r.pubInfo),
        pages: 0,
        year: String(r.pubYearInfo || '').slice(0, 4),
        isbn: isbnOf(r.isbn || ''),
        lang: hasHangul(title) ? 'ko' : ''
      };
    }).filter(Boolean);
    return mapSearchItems(sortNlRows(items, query), 'nls');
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
      ? ['nl', 'nls', 'naver', 'google', 'openlibrary']
      : ['google', 'openlibrary', 'naver', 'nl', 'nls'];
    var seen = {}, seenIsbn = {}, baseOf = {};
    var out = [];
    var max = limit || 10;
    order.forEach(function (key) {
      mapSearchItems(g[key], key).forEach(function (it) {
        var k = titleKey(it.title);
        if (!k || seen[k]) return;
        if (it.isbn && seenIsbn[it.isbn]) return;
        // 한쪽 제목이 다른 쪽의 '대표 제목'이면 부제만 다른 같은 책이다
        // ('초등 1, 2학년 공부법' 과 '초등 1, 2학년 공부법 : 영어/수학/국어')
        var base = titleCore(it.title);
        if (baseOf[k]) return;
        if (base && base !== k && seen[base]) return;
        seen[k] = 1;
        if (base) baseOf[base] = 1;
        if (it.isbn) seenIsbn[it.isbn] = 1;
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
    studyCats().forEach(function (it) {
      if (it.group !== 'en' || it.noTime) return;
      var known = (it.keys || []).some(function (k) { return ENGLISH_CATS.indexOf(k) >= 0 || k === LEGACY_ENGLISH; });
      if (known) return;
      var em = 0;
      (it.keys || [it.id]).forEach(function (k) { em += cats[k] || 0; });
      if (em > 0) engRows.push({ category: it.id, minutes: em, days: 1, label: it.label });
    });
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
    STUDY_CATS.concat(allStudyCatKeys()).forEach(function (c) { perCat[c] = { minutes: 0, days: {} }; });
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
    // 내가 추가한 영어 항목도 영어 합계에 들어간다 (기본 5종에 없는 것만 따로 줄을 만든다)
    studyCats().forEach(function (it) {
      if (it.group !== 'en' || it.noTime) return;
      var known = (it.keys || []).some(function (k) { return ENGLISH_CATS.indexOf(k) >= 0 || k === LEGACY_ENGLISH; });
      if (known) return;
      var mins = 0;
      var daySet2 = {};
      (it.keys || [it.id]).forEach(function (k) {
        if (perCat[k]) {
          mins += perCat[k].minutes;
          Object.keys(perCat[k].days).forEach(function (d) { daySet2[d] = 1; });
        }
      });
      if (mins > 0) engRows.push({ category: it.id, minutes: mins, days: Object.keys(daySet2).length, label: it.label });
    });
    var englishStudy = sum(engRows, function (r) { return r.minutes; });

    var catList = Object.keys(perCat).filter(function (c) { return !isEnglishCat(c) && !isNoTimeCat(c); }).map(function (c) {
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

  /* ── 통계 그래프 (한 날 vs 안 한 날 · 월별 누적 · 독서 기록 · 단계별 표) ── */

  // 기간 안의 날 수 (양 끝 포함)
  function daysBetween(from, to) {
    if (!isValidIso(from) || !isValidIso(to) || String(to) < String(from)) return 0;
    return Math.round((dateObj(to) - dateObj(from)) / 86400000) + 1;
  }

  // 아직 오지 않은 날은 기간에서 뺀다 (이번 달·이번 학년도 그래프가 앞날에 끌려가지 않게)
  function periodUpToToday(from, to) {
    var t = todayStr();
    var f = isValidIso(from) ? from : t;
    var e = isValidIso(to) ? String(to) : t;
    if (e > t) e = t;
    return { from: f, to: e, totalDays: daysBetween(f, e) };
  }

  // 영역별 '한 날 / 안 한 날' 그래프 줄 — 순서와 색은 앱 전체에서 같게 쓴다
  var PRACTICE_ROWS = [
    { key: 'passive', label: '흘려듣기', color: '#86B39A', cats: ['흘듣'], listen: 'passive' },
    { key: 'focus', label: '집중듣기', color: '#2F6A52', cats: ['집듣'], listen: 'focus' },
    { key: 'enbook', label: '영어책읽기', color: '#4E8C6E', cats: ['영어책'], bookLang: 'en' },
    { key: 'kobook', label: '한글책읽기', color: '#D9704F', cats: ['한글책읽기'], bookLang: 'ko' },
    { key: 'reading', label: '리딩', color: '#4F8A8B', cats: ['리딩'] },
    { key: 'voca', label: '보카', color: '#6E6FA8', cats: ['보카'] },
    { key: 'subject', label: '교과', color: '#B9863F', cats: ['교과'] },
    { key: 'coding', label: '코딩·AI', color: '#3D7A80', cats: ['코딩·AI'] },
    { key: 'math', label: '수학', color: '#5A7FA8', cats: ['수학'] },
    { key: 'calc', label: '연산', color: '#8E6FA8', cats: ['연산'] },
    { key: 'arts', label: '음미체', color: '#C97B9A', cats: ['음미체'] },
    { key: 'hanja', label: '한자', color: '#8A6A4F', cats: ['한자'] },
    { key: 'legacy', label: '영어(예전)', color: '#A79B8F', cats: [LEGACY_ENGLISH] }
  ];

  // 내가 추가한 항목은 그래프 줄을 하나씩 더 만든다 (기본 항목 줄은 그대로)
  function customPracticeRows() {
    return studyCats().filter(function (it) { return it.custom && !it.noTime; }).map(function (it) {
      return { key: 'c_' + it.id, label: it.label, color: it.color, cats: [it.id] };
    });
  }

  // 기간 중 영역마다 며칠 했고 며칠 안 했는지 (책을 담아 둔 날도 읽은 날로 센다)
  function practiceChart(from, to) {
    var rg = periodUpToToday(from, to);
    var total = rg.totalDays;
    var rowsDef = PRACTICE_ROWS.concat(customPracticeRows());
    var days = {};
    var mins = {};
    rowsDef.forEach(function (r) { days[r.key] = {}; mins[r.key] = 0; });

    function mark(key, iso, minutes) {
      if (!days[key]) return;
      if (minutes > 0) {
        days[key][iso] = 1;
        mins[key] += minutes;
      }
    }

    var rowByCat = {};
    rowsDef.forEach(function (r) {
      (r.cats || []).forEach(function (c) { rowByCat[c] = r.key; });
    });

    state.study.forEach(function (s) {
      if (!inRange(s.date, rg.from, rg.to)) return;
      var key = rowByCat[s.category] || rowByCat[catIdOf(s.category)];
      if (key) mark(key, s.date, Number(s.minutes) || 0);
    });
    state.listening.forEach(function (l) {
      if (!inRange(l.date, rg.from, rg.to)) return;
      var key = l.type === 'passive' ? 'passive' : 'focus';
      mark(key, l.date, Number(l.minutes) || 0);
    });
    state.books.forEach(function (b) {
      if (!isValidIso(b.date) || !inRange(b.date, rg.from, rg.to)) return;
      rowsDef.forEach(function (r) {
        if (r.bookLang && r.bookLang === b.lang && days[r.key]) days[r.key][b.date] = 1;
      });
    });

    var rows = rowsDef.map(function (r) {
      var done = Object.keys(days[r.key]).length;
      return {
        key: r.key, label: r.label, color: r.color,
        days: done, rest: Math.max(0, total - done),
        pct: total ? Math.round(done / total * 100) : 0,
        minutes: mins[r.key]
      };
    }).filter(function (r) { return r.days > 0; });

    return { from: rg.from, to: rg.to, totalDays: total, rows: rows };
  }

  // 학습 영역을 월별 그래프 키로
  var CAT_KEY = {
    '흘듣': 'passive', '집듣': 'focus', '영어책': 'enbook', '리딩': 'reading', '보카': 'voca',
    '영어': 'legacy', '한글책읽기': 'kobook', '교과': 'subject', '코딩·AI': 'coding', '수학': 'math',
    '연산': 'calc', '음미체': 'arts', '한자': 'hanja'
  };
  var MONTH_KEYS = ['passive', 'focus', 'enbook', 'reading', 'voca', 'legacy', 'kobook', 'subject', 'coding', 'math', 'calc', 'arts', 'hanja'];
  var ENGLISH_KEYS = ['passive', 'focus', 'enbook', 'reading', 'voca', 'legacy'];
  var OTHER_KEYS = ['kobook', 'subject', 'coding', 'math', 'calc', 'arts', 'hanja'];

  // 학년도 3월~2월, 달마다 영역별 분(minutes)
  function studyMonthly(year) {
    var rg = academicYearRange(year);
    var months = [];
    var byYm = {};
    var t = todayStr();
    var curYm = monthKey(t);
    var custom = studyCats().filter(function (it) { return it.custom && !it.noTime; });
    var monthKeys = MONTH_KEYS.concat(custom.map(function (it) { return 'c_' + it.id; }));
    var enKeys = ENGLISH_KEYS.concat(custom.filter(function (it) { return it.group === 'en'; }).map(function (it) { return 'c_' + it.id; }));
    var otherKeys = OTHER_KEYS.concat(custom.filter(function (it) { return it.group !== 'en'; }).map(function (it) { return 'c_' + it.id; }));
    for (var i = 0; i < 12; i++) {
      var d = new Date(rg.year, 2 + i, 1);
      var ym = d.getFullYear() + '-' + pad(d.getMonth() + 1);
      var values = {};
      monthKeys.forEach(function (k) { values[k] = 0; });
      var row = {
        ym: ym, month: d.getMonth() + 1, label: (d.getMonth() + 1) + '월',
        days: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
        values: values
      };
      months.push(row);
      byYm[ym] = row;
    }
    state.study.forEach(function (s) {
      var row = byYm[monthKey(s.date)];
      var key = CAT_KEY[s.category];
      if (!key) {
        var it = catById(s.category);
        if (it && it.custom) key = 'c_' + it.id;
      }
      if (!row || !key || row.values[key] == null) return;
      row.values[key] += Number(s.minutes) || 0;
    });
    state.listening.forEach(function (l) {
      var row = byYm[monthKey(l.date)];
      if (!row) return;
      row.values[l.type === 'passive' ? 'passive' : 'focus'] += Number(l.minutes) || 0;
    });
    months.forEach(function (m) {
      m.english = sum(enKeys, function (k) { return m.values[k]; });
      m.other = sum(otherKeys, function (k) { return m.values[k]; });
      m.total = m.english + m.other;
      // 그 달에서 이미 지난 날 수 (앞날로 평균을 나누지 않는다)
      m.elapsedDays = m.ym < curYm ? m.days : (m.ym === curYm ? Number(t.slice(8, 10)) : 0);
    });
    var totalMinutes = sum(months, function (m) { return m.total; });
    var elapsed = sum(months, function (m) { return m.elapsedDays; });
    return {
      year: rg.year, from: rg.from, to: rg.to, months: months,
      totalMinutes: totalMinutes,
      elapsedDays: elapsed,
      avgPerDay: elapsed ? Math.round(totalMinutes / elapsed) : 0
    };
  }

  // 학년도 3월~2월, 달마다 완료한 책 권수·쪽수 (한글책·영어책)
  function monthlyBookStats(year) {
    var rg = academicYearRange(year);
    var months = [];
    var byYm = {};
    for (var i = 0; i < 12; i++) {
      var d = new Date(rg.year, 2 + i, 1);
      var ym = d.getFullYear() + '-' + pad(d.getMonth() + 1);
      var row = {
        ym: ym, month: d.getMonth() + 1, label: (d.getMonth() + 1) + '월',
        ko: { books: 0, pages: 0 }, en: { books: 0, pages: 0 }
      };
      months.push(row);
      byYm[ym] = row;
    }
    state.books.forEach(function (b) {
      if (b.status !== 'done') return;
      var row = byYm[monthKey(b.date)];
      if (!row) return;
      var g = b.lang === 'en' ? row.en : row.ko;
      g.books += 1;
      g.pages += Math.max(0, Number(b.pages) || 0);
    });
    var total = { ko: { books: 0, pages: 0 }, en: { books: 0, pages: 0 } };
    months.forEach(function (m) {
      ['ko', 'en'].forEach(function (k) {
        total[k].books += m[k].books;
        total[k].pages += m[k].pages;
      });
    });
    return { year: rg.year, from: rg.from, to: rg.to, months: months, total: total };
  }

  // 그 달에 완료한 책 목록
  function booksInMonth(ym, lang) {
    return state.books.filter(function (b) {
      return b.status === 'done' && monthKey(b.date) === String(ym) && (!lang || b.lang === lang);
    }).sort(byDateDesc);
  }

  // 학년도 분기 (3~5월 · 6~8월 · 9~11월 · 12~2월)
  function academicQuarters(year) {
    var y = Number(year) || academicYearOf(todayStr());
    var lastFeb = new Date(y + 1, 2, 0).getDate();
    return [
      { key: 'q1', label: '3~5월', short: '3~5', from: y + '-03-01', to: y + '-05-31' },
      { key: 'q2', label: '6~8월', short: '6~8', from: y + '-06-01', to: y + '-08-31' },
      { key: 'q3', label: '9~11월', short: '9~11', from: y + '-09-01', to: y + '-11-30' },
      { key: 'q4', label: '12~2월', short: '12~2', from: y + '-12-01', to: (y + 1) + '-02-' + pad(lastFeb) }
    ];
  }

  // 단계별 분석표: 기간(열)마다 단계별 책 권수·쪽수, 빈 단계는 그대로 두어 흐름이 보이게
  function levelTable(lang, ranges) {
    var lg = lang === 'en' ? 'en' : 'ko';
    var cols = (ranges || []).map(function (r) {
      return { key: String((r && r.key) || ''), label: String((r && r.label) || ''), from: r && r.from, to: r && r.to };
    });
    function zero() { return { books: 0, pages: 0 }; }
    var map = {};
    var order = [];
    LEVELS[lg].slice().reverse().forEach(function (lv) {
      map[lv] = { level: lv, cells: cols.map(zero), books: 0, pages: 0 };
      order.push(lv);
    });
    var extra = { level: '', cells: cols.map(zero), books: 0, pages: 0 };
    state.books.forEach(function (b) {
      if (b.status !== 'done' || b.lang !== lg) return;
      var idx = -1;
      for (var i = 0; i < cols.length; i++) {
        if (inRange(b.date, cols[i].from, cols[i].to)) { idx = i; break; }
      }
      if (idx < 0) return;
      var row = (b.level && map[b.level]) ? map[b.level] : extra;
      var pg = Math.max(0, Number(b.pages) || 0);
      row.cells[idx].books += 1;
      row.cells[idx].pages += pg;
      row.books += 1;
      row.pages += pg;
    });
    var totals = { level: '', cells: cols.map(zero), books: 0, pages: 0 };
    order.map(function (lv) { return map[lv]; }).concat([extra]).forEach(function (r) {
      r.cells.forEach(function (c, i) {
        totals.cells[i].books += c.books;
        totals.cells[i].pages += c.pages;
      });
      totals.books += r.books;
      totals.pages += r.pages;
    });
    return {
      lang: lg, cols: cols,
      rows: order.map(function (lv) { return map[lv]; }),
      extra: extra, hasExtra: extra.books > 0, totals: totals
    };
  }

  // '한글책 : 영어책' 비율을 1 : X.X 꼴로
  function bookRatio(ko, en) {
    var a = Number(ko) || 0;
    var b = Number(en) || 0;
    if (!a && !b) return '–';
    if (!a) return '0 : 1';
    if (!b) return '1 : 0';
    return '1 : ' + (Math.round(b / a * 10) / 10).toFixed(1);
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

  /* 학습노트 쓰기 한 판을 통째로 저장 — 그날의 학습 줄을 지우고 새로 담는다.
     items: [{ category, minutes, memo, html, photos }]  (저장은 부르는 쪽에서 save())
     다른 화면(한 번에 입력·하나씩 추가)에서 만든 그날 기록도 함께 지워지므로,
     쓰기 화면은 그날의 모든 영역 카드를 늘 그려 두고 그대로 되돌려 담는다. */
  function applyStudyNote(date, items) {
    var d = isValidIso(date) ? date : todayStr();
    var keep = state.study.filter(function (s) { return s.date !== d; });
    var added = 0;
    (items || []).forEach(function (it) {
      if (!it || !isValidStudyCat(it.category)) return;
      var entry = normStudy({
        date: d,
        category: it.category,
        minutes: isNoTimeCat(it.category) ? 0 : it.minutes,
        memo: it.memo,
        html: it.html,
        photos: it.photos
      });
      if (!entry.minutes && !entry.memo && !entry.photos.length) return;
      keep.push(entry);
      added += 1;
    });
    state.study = keep;
    return added;
  }

  /* ── 🔗 외부 학습 앱 기록 받기 (공통 브릿지) ──────────────────────
     다른 학습 웹앱(AI·코딩 놀이터, 그림·글씨·글쓰기 스튜디오, 한자 앱 등)이 남긴 기록을
     localStorage 'readingPortfolio.externalInbox.v1' 또는 URL 의 ?importStudy=… 로 받아
     지금 프로필의 학습노트(studyLogs)에 합친다. 같은 id(extId)는 한 번만 담는다.
     인박스 모양: [{ id, date, category, title, minutes, score, memo, sourceApp, createdAt }] */

  var EXT_INBOX_KEY = 'readingPortfolio.externalInbox.v1';

  // 외부 앱이 보낸 과목 이름을 이 프로필의 학습 항목으로 이어 준다
  function extCategoryId(cat, cats) {
    var raw = String(cat == null ? '' : cat).replace(/\s+/g, ' ').trim();
    if (!raw) return '교과';
    var list = studyCatList(cats || state.studyCats);
    var i, j;
    function pick(it) {   // 예전 '영어(예전)' 항목으로 들어가면 지금 쓰는 '영어책'으로
      return it.legacy ? '영어책' : it.id;
    }
    for (i = 0; i < list.length; i++) {
      if (list[i].id === raw || list[i].label === raw) return pick(list[i]);
      if ((list[i].keys || []).indexOf(raw) >= 0) return pick(list[i]);
    }
    // 내가 만든 항목 이름을 먼저 본다 — 예: '코딩 실습' 항목이 있으면 '코딩' 은 그 항목으로 (기본 '코딩·AI' 보다 우선)
    for (var pass = 0; pass < 2; pass++) {
      for (j = 0; j < list.length; j++) {   // 항목 이름과 서로 들어 있으면 (예: '코딩 실습' ↔ '코딩')
        var it = list[j];
        if (pass === 0 ? !it.custom : it.custom) continue;
        var lb = String(it.label || '');
        if (lb && !it.legacy && (lb.indexOf(raw) >= 0 || raw.indexOf(lb) >= 0)) return it.id;
      }
    }
    var KEY = [
      [/한자|漢字/, '한자'],
      [/흘려듣기|흘듣|패시브/, '흘듣'],
      [/집중듣기|집듣/, '집듣'],
      [/영어|english|phonics|파닉스|리딩|보카|단어/i, '영어책'],
      [/연산|계산|암산/, '연산'],
      [/수학|사고력|경시|문제집/, '수학'],
      [/한글책|독서|책읽기|읽기/, '한글책읽기'],
      [/그림|미술|음악|체육|운동|악기|그리기/, '음미체'],
      [/코딩|프로그래밍|컴퓨|소프트웨어|인공지능|\bai\b|coding|sw/i, CODING_AI_CAT],
      [/글쓰기|글씨|국어|교과|논술|받아쓰기|창의/, '교과']
    ];
    for (var k = 0; k < KEY.length; k++) if (KEY[k][0].test(raw)) return KEY[k][1];
    return '교과';
  }

  // 외부 앱이 보낸 영상 항목 — [{ level:'JD4', title, seconds, stars, reaction, note }]
  function normExtItems(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.slice(0, 40).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var lv = String(it.level == null ? '' : it.level).toUpperCase().slice(0, 4);
      if (!/^JD[3-6]$/.test(lv)) lv = 'ADD';
      out.push({
        level: lv,
        title: String(it.title == null ? '' : it.title).replace(/\s+/g, ' ').trim().slice(0, 80),
        seconds: clamp(Math.round(num(it.seconds) || 0), 0, 86400),
        // v71: 예전에 'rating' 이라는 이름으로 들어온 별점도 받아 준다
        stars: clamp(Math.round(num(it.stars != null ? it.stars : it.rating) || 0), 0, 5),
        reaction: String(it.reaction == null ? '' : it.reaction).replace(/\s+/g, ' ').trim().slice(0, 20),
        note: String(it.note == null ? '' : it.note).replace(/\s+/g, ' ').trim().slice(0, 100)
      });
    });
    return out;
  }

  function normExternalRecord(r) {
    if (!r || typeof r !== 'object') return null;
    var id = String(r.id == null ? '' : r.id).trim().slice(0, 64);
    var date = isValidIso(r.date) ? r.date : todayStr();
    var title = String(r.title == null ? '' : r.title).replace(/\s+/g, ' ').trim().slice(0, 80);
    var sourceApp = String(r.sourceApp == null ? '' : r.sourceApp).replace(/\s+/g, ' ').trim().slice(0, 40);
    var rawCat = String(r.category == null ? '' : r.category).trim().slice(0, 30);
    var minutes = clamp(Math.round(num(r.minutes) || 0), 0, 1440);
    var score = (r.score == null || r.score === '') ? ''
      : ((typeof r.score === 'number' && isFinite(r.score)) ? Math.round(r.score * 100) / 100 : String(r.score).replace(/\s+/g, ' ').trim().slice(0, 20));
    var memo = String(r.memo == null ? '' : r.memo).trim().slice(0, 500);
    var createdAt = String(r.createdAt || '').slice(0, 40);
    var items = normExtItems(r.items);
    if (!id && !title && !minutes && !memo && !items.length) return null;
    var out = { id: id, date: date, category: rawCat, title: title, minutes: minutes, score: score, memo: memo, sourceApp: sourceApp, createdAt: createdAt };
    if (items.length) out.items = items;
    return out;
  }

  function escExt(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  // '5분 12초' / '1시간 05분 12초'
  function fmtExtSec(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), ss = sec % 60;
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    if (h > 0) return h + '시간 ' + p2(m) + '분 ' + p2(ss) + '초';
    return m + '분 ' + p2(ss) + '초';
  }

  /* 외부 기록의 항목(items)을 학습노트 카드의 [JD4] 칩 줄로 그린다 — 책벌레의 [J4] 칩과 같은 모양.
     글자만 읽어도(htmlToText) 메모와 같은 글이 되도록 ' · '·'—' 를 글자로 넣어 둔다. */
  function extItemsHtml(r) {
    if (!r || !Array.isArray(r.items) || !r.items.length) return '';
    var head = [];
    if (r.sourceApp) head.push('[' + escExt(r.sourceApp) + ']');
    if (r.title) head.push(escExt(r.title));
    if (r.score !== '' && r.score != null) head.push('점수 ' + escExt(String(r.score)));
    if (r.memo) head.push(escExt(String(r.memo).split('\n')[0]));
    var rows = ['<div class="nrow ext-head"><b>' + head.join(' · ') + '</b></div>'];
    r.items.forEach(function (it) {
      var tag = it.level === 'ADD' ? '[추가]' : ('[' + it.level + ']');
      var bits = [];
      bits.push('<span class="ntag">' + escExt(tag) + '</span>');
      bits.push('<span class="bt">' + escExt(it.title) + '</span>');
      bits.push('<span>—</span>');
      bits.push('<span class="nl">' + escExt(fmtExtSec(it.seconds)) + '</span>');
      if (it.stars) { bits.push('<span>·</span>'); bits.push('<span class="nstar">⭐' + it.stars + '</span>'); }
      if (it.reaction) { bits.push('<span>·</span>'); bits.push('<span class="nchip">' + escExt(it.reaction) + '</span>'); }
      if (it.note) { bits.push('<span>·</span>'); bits.push('<span class="nmemo">소감: ' + escExt(it.note) + '</span>'); }
      rows.push('<div class="nrow ext-row">' + bits.join(' ') + '</div>');
    });
    return rows.join('');
  }

  // reading-portfolio 가 외부 기록을 학습노트로 담을 때 만드는 글 (english-listen 의 composeEntryMemo 와 같은 모양)
  function buildExtMemo(r) {
    var parts = [];
    if (r.sourceApp) parts.push('[' + r.sourceApp + ']');
    if (r.title) parts.push(r.title);
    if (r.score !== '') parts.push('점수 ' + r.score);
    if (r.memo) parts.push(r.memo);
    return parts.join(' · ').slice(0, 1000);
  }

  /* ── 외부 흘려듣기 TV 기록 → 책벌레 > 흘려듣기(들은목록) ──
     같은 extId 를 가진 듣기 기록이 있으면 그 자리에서 고치고(새 줄 없음), 없으면 하나 만든다.
     제목·날짜·시간(분)·평균 별점(⭐1~5 → 1~5점)·영상 항목(items: 단계·초·별점·소감)을 그대로 담는다. */
  function isPassiveExtRecord(r) {
    if (!r) return false;
    if (extCategoryId(r.category) === '흘듣') return true;
    if (/^englisten-/i.test(String(r.id || ''))) return true;
    return /흘려듣기/.test(String(r.sourceApp || ''));
  }

  function extRating(score) {
    var sc = Number(score);
    if (!isFinite(sc) || sc <= 0) return 0;
    return clamp(Math.round(sc), 1, 5);
  }

  /* ── v71: 흘려듣기 '0분' 버그 고치기 ─────────────────────────────
     흘려듣기 TV 기록은 본 시간(초)을 items[].seconds 에 담는다. 그런데 분으로 바꿀 때
     반올림해 0분이 되거나(30초 미만), 학습노트 검색에서 고른 영상은 minutes 0 으로만 담겨
     들은목록에 '0분'으로 보였다. 항목 초 · 같은 날 학습노트 시간에서 시간을 되살린다. */
  function extItemsMinutes(items) {
    var sec = 0;
    (items || []).forEach(function (it) { sec += Math.max(0, Number(it && it.seconds) || 0); });
    if (sec <= 0) return 0;
    return Math.max(1, Math.round(sec / 60));
  }

  // 영상 항목들에 별점이 있으면 평균(반올림) — 점수(score)가 없을 때 별점 표시를 살린다
  function extItemsRating(items) {
    var list = (items || []).filter(function (it) { return it && Number(it.stars) > 0; });
    if (!list.length) return 0;
    var s = list.reduce(function (a, it) { return a + Number(it.stars); }, 0);
    return clamp(Math.round(s / list.length), 1, 5);
  }

  // 흘려듣기 기록 하나의 보여 줄 시간(분) — minutes 가 0 이어도 항목 초가 있으면 그걸로
  function listeningMinutesOf(l) {
    if (!l) return 0;
    var m = Math.max(0, Math.round(Number(l.minutes) || 0));
    if (m > 0) return m;
    return extItemsMinutes(l.items);
  }

  function extListeningFor(prev, src) {
    var items = normExtItems(src.items || []);   // 별점 이름(rating)도 stars 로 맞춰 둔 항목으로 계산
    var bits = [];
    if (src.title) bits.push(src.title);
    if (items.length) bits.push('영상 ' + items.length + '편');
    if (src.score !== '' && src.score != null) bits.push('평균 ⭐' + src.score);
    if (src.sourceApp) bits.push(src.sourceApp);
    var mins = Math.max(0, Math.round(Number(src.minutes) || 0));
    if (!mins) mins = extItemsMinutes(items) || (prev ? Math.max(0, Math.round(Number(prev.minutes) || 0)) : 0);
    var rating = extRating(src.score) || extItemsRating(items) || (prev ? extRating(prev.rating) : 0);
    return normListening({
      id: prev ? prev.id : undefined,
      type: 'passive',
      minutes: mins,
      title: src.title || (prev && prev.title) || '영어 흘려듣기',
      date: src.date,
      rating: rating,
      memo: bits.join(' · ').slice(0, 300),
      status: 'done',
      extId: src.extId || (prev && prev.extId) || '',
      level: (prev && prev.level) || '',
      category: (prev && prev.category) || '',
      items: items
    });
  }

  function sameListening(a, b) {
    if (!a || !b) return false;
    return a.type === b.type && (a.minutes || 0) === (b.minutes || 0) && a.title === b.title && a.date === b.date &&
      (a.rating || 0) === (b.rating || 0) && (a.memo || '') === (b.memo || '') &&
      (a.extId || '') === (b.extId || '') &&
      JSON.stringify(a.items || []) === JSON.stringify(b.items || []);
  }

  // r(또는 학습노트 항목)을 듣기 기록으로 제자리 생성/갱신한다. 바뀐 게 있으면 true
  function upsertExtListening(src, out) {
    if (!src || !src.extId) return false;
    var cur = null;
    for (var i = 0; i < state.listening.length; i++) {
      if (state.listening[i] && state.listening[i].extId === src.extId) { cur = state.listening[i]; break; }
    }
    var next = extListeningFor(cur, src);
    if (!next.minutes && !(next.items || []).length) return false;
    if (cur) {
      if (sameListening(cur, next)) return false;
      state.listening[state.listening.indexOf(cur)] = next;
      if (out) out.listeningUpdated = (out.listeningUpdated || 0) + 1;
      return true;
    }
    state.listening.push(next);
    if (out) out.listeningAdded = (out.listeningAdded || 0) + 1;
    return true;
  }

  // 예전(v62)에 학습노트에만 들어간 외부 흘려듣기 기록을 듣기 기록으로도 옮긴다 (여러 번 불러도 안전)
  function migrateExternalListening(st) {
    if (!st || !Array.isArray(st.study) || !Array.isArray(st.listening)) return 0;
    var have = {};
    st.listening.forEach(function (l) { if (l && l.extId) have[l.extId] = 1; });
    var moved = 0;
    st.study.forEach(function (s) {
      if (!s || !s.extId || have[s.extId]) return;
      if (s.category !== '흘듣' && !/흘려듣기/.test(String(s.sourceApp || ''))) return;
      var rec = extListeningFor(null, {
        extId: s.extId, date: s.date, minutes: s.minutes || 0, title: s.title || '',
        score: s.score == null ? '' : s.score, sourceApp: s.sourceApp || '', items: s.items || []
      });
      if (!rec.minutes && !(rec.items || []).length) return;
      st.listening.push(rec);
      have[s.extId] = 1;
      moved += 1;
    });
    return moved;
  }

  /* ── v71: 흘려듣기 기록 시간 0분 되살리기 ────────────────────────
     ① items[].seconds 합이 있으면 분으로 (1초라도 있으면 최소 1분)
     ② 그래도 0이면 같은 날 학습노트 ‘흘듣’ 카드에 적은 시간에서 — 그 날 이미 시간이 잡힌 기록의 합을 뺌
        남은 시간을 학습노트 [JD#] 줄에 이름이 맞는 기록에 나눠 넣는다. */
  function parseJDVideoLines(text) {
    var out = [];
    String(text == null ? '' : text).split(/\r?\n/).forEach(function (raw) {
      var line = String(raw).replace(/\u00a0/g, ' ').trim();
      var m = line.match(/^\[(JD\d{1,2})\]\s*(.+)$/i);
      if (!m) return;
      var rest = m[2].replace(/\s*\d+(?:\.\d+)?\s*점\s*$/, '').replace(/\s*[·—-]\s*$/, '').trim();
      if (rest) out.push({ level: m[1].toUpperCase(), title: rest });
    });
    return out;
  }

  function fillListeningMinutesFromStudy(st, date) {
    if (!st || !Array.isArray(st.listening) || !Array.isArray(st.study)) return 0;
    var rows = st.listening.filter(function (l) { return l && l.type === 'passive' && l.date === date; });
    if (!rows.length) return 0;
    var changed = 0;
    // ① 영상 항목의 초에서 살릴 수 있는 것은 먼저 살린다
    rows.forEach(function (l) {
      if (Number(l.minutes) > 0) return;
      var m = extItemsMinutes(l.items);
      if (m > 0) { l.minutes = m; changed += 1; }
    });
    var zero = rows.filter(function (l) { return !(Number(l.minutes) > 0); });
    if (!zero.length) return changed;
    // ② 같은 날 학습노트의 흘려듣기 시간
    var studyMin = 0;
    var lines = [];
    st.study.forEach(function (s) {
      if (!s || s.date !== date) return;
      if (String(s.category || '') !== '흘듣') return;
      studyMin += Math.max(0, Math.round(Number(s.minutes) || 0));
      lines = lines.concat(parseJDVideoLines([s.title || '', s.memo || ''].filter(Boolean).join('\n')));
    });
    if (studyMin <= 0) return changed;
    var used = 0;
    rows.forEach(function (l) { if (Number(l.minutes) > 0) used += Number(l.minutes); });
    var remain = studyMin - used;
    if (remain <= 0) return changed;
    function titleMatch(l) {
      var k = titleKey(l.title);
      if (!k) return false;
      return lines.some(function (x) {
        var lk = titleKey(x.title);
        if (!lk) return false;
        return lk === k || lk.indexOf(k) >= 0 || k.indexOf(lk) >= 0;
      });
    }
    var targets = zero.filter(titleMatch);
    if (!targets.length) {
      var lvHits = zero.filter(function (l) {
        var lv = String(l.level || '').toUpperCase();
        return lv && lines.some(function (x) { return x.level === lv; });
      });
      if (lvHits.length === 1) targets = lvHits;
    }
    if (!targets.length && zero.length === 1) targets = zero;
    if (!targets.length) return changed;
    var base = Math.floor(remain / targets.length), rem = remain % targets.length;
    targets.forEach(function (l, i) {
      var add = base + (i < rem ? 1 : 0);
      if (add > 0) { l.minutes = add; changed += 1; }
    });
    return changed;
  }

  // 앱을 열 때 — 시간이 0인 흘려듣기 기록이 있는 날짜만 골라 되살린다 (여러 번 불러도 안전)
  var listeningMinutesBackfillPending = false;
  function migrateListeningMinutes(st) {
    if (!st || !Array.isArray(st.listening)) return 0;
    var dates = {};
    st.listening.forEach(function (l) {
      if (l && l.type === 'passive' && !(Number(l.minutes) > 0)) dates[l.date] = 1;
    });
    var changed = 0;
    Object.keys(dates).forEach(function (d) { changed += fillListeningMinutesFromStudy(st, d); });
    if (changed) listeningMinutesBackfillPending = true;
    return changed;
  }

  function hasPendingListeningBackfill() { return !!listeningMinutesBackfillPending; }

  /* ── v70: 학습노트의 단계 줄([J2]·[JK7] 등) → 책벌레 책·집중듣기 기록 ──────────────
     외부 기록(?importStudy=…)이나 학습노트 메모에는 '[J2] 제목 (1~128쪽) 5점' 처럼
     단계 태그가 붙은 줄이 들어온다. 이 줄을 읽어 state.books(영어책·한글책)와
     state.listening(type:'focus')에 제자리(extId)로 담아 My기록·책단계분석에 반영한다.
     [JD3] 같은 흘려듣기 태그는 여기서 다루지 않는다(흘려듣기는 upsertExtListening). */

  var studyBookBackfillPending = false;

  function shortHash(str) {
    var s = String(str == null ? '' : str), h = 5381, i;
    for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  // 한 줄에서 [J#]·[JK#] 태그를 찾는다 — [JD#] 는 J 뒤에 D 가 있어 여기서 걸리지 않는다
  var LEVEL_TAG_LINE = /^\s*\[((?:JK|J)\d{1,2})\]\s*(.+)$/i;
  var LEVEL_TAG_SPLIT = /\s+\/\s+(?=\[(?:JK|J)\d)/i;
  var LEVEL_TAG_START = /^\s*\[(?:JK|J)\d{1,2}\]/i;

  /* text 안의 [J1]~[J10] · [JK0]~[JK10] 줄을 구조로 뽑는다.
     결과: [{ level, lang, title, rating, pages, startPage, endPage, rangeText, note }]
     · title: 끝의 'N점' 과 '(1~128쪽)'·'(51~200쪽)'·'(N쪽)' 을 뗀 제목
     · rating: 끝의 N점(0~5) 이 있으면 정수, 없으면 0
     · pages: (시작~끝쪽) 이면 끝-시작+1, (N쪽) 이면 N, 없으면 0 (임의로 만들지 않음)
     · note: 태그 줄 뒤에 이어지는 사람이 적은 메모 줄
     defaultLang 을 주면 그 언어의 태그(J=영어 en, JK=한글 ko)만 담는다. */
  function parseLevelBookLines(text, defaultLang, opts) {
    var O = opts || {};
    var only = O.allLangs ? '' : (O.lang || defaultLang || '');
    var onlyLang = (only === 'en' || only === 'ko') ? only : '';
    var out = [];
    var src = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    if (!src.replace(/\s+/g, '')) return out;
    var cur = null;
    src.split('\n').forEach(function (raw) {
      var line = String(raw == null ? '' : raw).replace(/\u00a0/g, ' ').trim();
      if (!line) return;
      var chunks = line.split(LEVEL_TAG_SPLIT);
      var anyTag = false;
      chunks.forEach(function (chunk) {
        var m = chunk.match(LEVEL_TAG_LINE);
        if (!m) return;
        anyTag = true;
        var lv = String(m[1]).toUpperCase();
        var isKo = lv.indexOf('JK') === 0;
        var lang = isKo ? 'ko' : 'en';
        if (LEVELS[lang].indexOf(lv) < 0) { cur = null; return; }
        if (onlyLang && lang !== onlyLang) { cur = null; return; }
        var rest = String(m[2] || '');
        var rating = 0, pages = 0, startPage = 0, endPage = 0, rangeText = '';
        for (var pass = 0; pass < 3; pass++) {
          var did = false;
          // 끝의 'N점' — 앞 글자가 숫자·점이면(예: '10점') 점수로 보지 않는다
          var rm = rest.match(/([0-5](?:\.\d+)?)\s*점\s*$/);
          if (rm && (rm.index === 0 || !/[0-9.]/.test(rest.charAt(rm.index - 1)))) {
            if (!rating) rating = clamp(Math.round(Number(rm[1])), 0, 5);
            rest = rest.slice(0, rm.index).trim();
            did = true;
            continue;
          }
          // 끝의 '(시작~끝쪽)'
          var pm = rest.match(/[\(（]\s*(\d{1,4})\s*[~〜\-–—]\s*(\d{1,4})\s*쪽\s*[\)）]\s*$/);
          if (pm) {
            startPage = Number(pm[1]); endPage = Number(pm[2]);
            rangeText = '(' + pm[1] + '~' + pm[2] + '쪽)';
            pages = (endPage >= startPage && startPage > 0) ? (endPage - startPage + 1) : 0;
            rest = rest.slice(0, pm.index).trim();
            did = true;
            continue;
          }
          // 끝의 '(N쪽)'
          var sm = rest.match(/[\(（]\s*(\d{1,4})\s*쪽\s*[\)）]\s*$/);
          if (sm) {
            pages = Number(sm[1]); startPage = 1; endPage = pages;
            rangeText = '(' + sm[1] + '쪽)';
            rest = rest.slice(0, sm.index).trim();
            did = true;
            continue;
          }
          if (!did) break;
        }
        var title = rest.replace(/\s+/g, ' ').trim();
        if (!title) return;
        cur = {
          level: lv, lang: lang, title: title, rating: rating,
          pages: pages, startPage: startPage, endPage: endPage, rangeText: rangeText, note: ''
        };
        out.push(cur);
      });
      if (!anyTag) {
        // [JD3] 처럼 이 파서가 다루지 않는 태그 줄은 앞 책의 메모로 붙이지 않고 끊는다
        if (/^\s*\[/.test(line)) { cur = null; return; }
        if (cur) cur.note = (cur.note ? cur.note + ' ' : '') + line;
      }
    });
    return out;
  }

  /* 학습노트 한 줄에서 태그가 붙은 책 텍스트를 모은다.
     · 요즘(합친 기록): memo 안에 '[J2] 제목 5점' 줄들이 그대로 있다
     · 예전(처음 12/27 링크): title 칸에 '[J4] 제목', memo 칸에 '(시리즈) 5점' 이 나뉘어 있다 → 합쳐서 한 줄로 */
  function studyTagText(s) {
    var memo = String((s && s.memo) || '').replace(/\r\n?/g, '\n');
    var title = String((s && s.title) || '').trim();
    if (title && LEVEL_TAG_START.test(title)) {
      if (LEVEL_TAG_START.test(memo)) return memo;
      return title + (memo.trim() ? ' ' + memo.replace(/^\s+/, '') : '');
    }
    return memo;
  }

  // 이 기기의 기록·책장·책 목록·한글책 베스트 목록에서 같은 제목의 책 정보(영역·쪽수 등)를 찾아 빈 칸만 채운다
  // excludeExtId: 지금 채우려는 책 자신의 기록은 빼고 찾는다(사용자가 고친 쪽수가 다시 원천값으로 되돌아가지 않게)
  function findBookMetaInState(st, title, lang, excludeExtId) {
    var k = titleKey(title);
    if (!k) return null;
    var core = titleCore(title);
    var lg = lang === 'en' ? 'en' : (lang === 'ko' ? 'ko' : '');
    var out = { category: '', pages: 0, author: '', publisher: '', isbn: '', audioMinutes: 0, level: '' };
    var found = false;
    function matchTitle(t) {
      var tk = titleKey(t);
      if (!tk) return false;
      if (tk === k) return true;
      var tc = titleCore(t);
      return !!(core && tc && (tc === core || tk === core || tc === k));
    }
    function take(e) {
      if (!e) return;
      if (excludeExtId && e.extId === excludeExtId) return;
      var el = e.lang === 'en' ? 'en' : (e.lang === 'ko' ? 'ko' : '');
      if (lg && el && el !== lg) return;
      found = true;
      if (!out.category && CATEGORIES.indexOf(e.category) >= 0) out.category = e.category;
      if (!out.pages && Number(e.pages) > 0) out.pages = Math.round(Number(e.pages));
      if (!out.author && e.author) out.author = String(e.author).trim();
      if (!out.publisher && e.publisher) out.publisher = String(e.publisher).trim();
      if (!out.isbn && e.isbn) out.isbn = normIsbn(e.isbn);
      if (!out.audioMinutes && Number(e.audioMinutes) > 0) out.audioMinutes = Math.round(Number(e.audioMinutes));
      if (!out.level && e.level) out.level = normLevel(e.level, lg || (el || 'ko'));
    }
    function scan(list) { (list || []).forEach(function (e) { if (e && matchTitle(e.title)) take(e); }); }
    scan(st.books); scan(st.shelf); scan(st.catalog);
    krBestEntries().forEach(function (b) {
      if (matchTitle(b.title)) take(b);
      else if (b.key) {
        var baseKey = b.key.replace(/시리즈$/, '');
        if (baseKey && baseKey.length >= 4 && k.indexOf(baseKey) >= 0) take(b);
      }
    });
    if (!out.audioMinutes) {
      var ea = enAudioFind(title);
      if (!ea) {
        var bare = String(title || '').replace(/\s*[\(（][^()（）]{1,40}[\)）]\s*$/, '').trim();
        if (bare && bare !== title) ea = enAudioFind(bare);
      }
      if (ea) out.audioMinutes = ea.minutes;
    }
    return (found || out.audioMinutes) ? out : null;
  }

  function extBookSig(src) {
    return shortHash([src.date || '', src.lang || '', src.level || '', src.title || '', src.pages || 0,
      src.rating || 0, src.category || '', src.memo || '', src.startPage || 0, src.endPage || 0].join('|'));
  }

  // 단계 줄 하나 → 책벌레 책 기록 제자리 생성/갱신 (바뀐 게 있으면 true)
  function upsertExtBook(st, src, out) {
    if (!st || !src || !src.extId || !src.title) return false;
    if (!Array.isArray(st.books)) st.books = [];
    var cur = null, ci = -1;
    for (var i = 0; i < st.books.length; i++) {
      if (st.books[i] && st.books[i].extId === src.extId) { cur = st.books[i]; ci = i; break; }
    }
    var sig = src.extSig || extBookSig(src);
    if (cur && cur.extSig === sig) return false;
    var next = normBook({
      id: cur ? cur.id : undefined,
      lang: src.lang === 'en' ? 'en' : 'ko',
      isbn: (cur && cur.isbn) || src.isbn || '',
      title: src.title,
      series: (cur && cur.series) || src.series || '',
      author: (cur && cur.author) || src.author || '',
      publisher: (cur && cur.publisher) || src.publisher || '',
      pages: (src.pages > 0) ? src.pages : ((cur && cur.pages) || 0),
      level: src.level,
      category: src.category || (cur && cur.category) || '',
      status: 'done',
      rating: src.rating != null ? src.rating : (cur ? cur.rating : 0),
      date: src.date,
      memo: src.memo || (cur ? cur.memo : ''),
      highlight: cur ? !!cur.highlight : false,
      startPage: (src.startPage || 0) || (cur ? cur.startPage : 0),
      endPage: (src.endPage || 0) || (cur ? cur.endPage : 0),
      coverMode: cur ? cur.coverMode : '',
      audioMinutes: (cur && cur.audioMinutes) || src.audioMinutes || 0,
      extId: src.extId,
      extSig: sig
    });
    if (cur) {
      st.books[ci] = next;
      if (out) out.booksUpdated = (out.booksUpdated || 0) + 1;
    } else {
      st.books.push(next);
      if (out) out.booksAdded = (out.booksAdded || 0) + 1;
    }
    return true;
  }

  function extFocusSig(src) {
    return shortHash(['f', src.date || '', src.level || '', src.title || '', src.minutes || 0,
      src.rating || 0, src.memo || '', src.category || ''].join('|'));
  }

  function extFocusFor(prev, src, sig) {
    return normListening({
      id: prev ? prev.id : undefined,
      type: 'focus',
      minutes: src.minutes,
      title: src.title,
      date: src.date,
      rating: src.rating,
      memo: src.memo || (prev ? prev.memo : ''),
      status: 'done',
      startPage: (src.startPage || 0) || (prev ? prev.startPage : 0),
      endPage: (src.endPage || 0) || (prev ? prev.endPage : 0),
      level: src.level,
      category: src.category || (prev && prev.category) || '',
      extId: src.extId,
      extSig: sig
    });
  }

  // 단계 줄 하나 → 집중듣기 기록(type:'focus') 제자리 생성/갱신 (바뀐 게 있으면 true)
  function upsertExtFocus(st, src, out) {
    if (!st || !src || !src.extId || !src.title) return false;
    if (!Array.isArray(st.listening)) st.listening = [];
    var cur = null, ci = -1;
    for (var i = 0; i < st.listening.length; i++) {
      if (st.listening[i] && st.listening[i].type === 'focus' && st.listening[i].extId === src.extId) { cur = st.listening[i]; ci = i; break; }
    }
    var sig = src.extSig || extFocusSig(src);
    if (cur && cur.extSig === sig) return false;
    var next = extFocusFor(cur, src, sig);
    if (cur) {
      st.listening[ci] = next;
      if (out) out.focusUpdated = (out.focusUpdated || 0) + 1;
    } else {
      st.listening.push(next);
      if (out) out.focusAdded = (out.focusAdded || 0) + 1;
    }
    return true;
  }

  /* 학습노트 한 줄(영어책·한글책읽기·집듣)을 읽어 책·집중듣기 기록으로 담는다.
     extId 는 날짜·언어·제목으로 정해지므로 다시 불러와도·다시 불러와도 같은 줄은 제자리에서 갱신된다. */
  function syncStudyRecordToBooks(st, s, out) {
    if (!st || !s) return false;
    var cat = String(s.category || '');
    if (cat !== '영어책' && cat !== '한글책읽기' && cat !== '집듣') return false;
    var lang = cat === '한글책읽기' ? 'ko' : 'en';
    var text = studyTagText(s);
    if (!text) return false;
    var items = parseLevelBookLines(text, lang, { allLangs: false });
    if (!items.length) return false;
    var date = isValidIso(s.date) ? s.date : todayStr();
    var changed = false;
    if (cat === '집듣') {
      // 집중듣기 한 줄에 책이 여러 권이면 그 줄의 시간을 고르게 나눈다(나머지는 앞 줄부터 1분씩)
      var total = Math.max(0, Math.round(num(s.minutes) || 0));
      var n = items.length, baseMin = Math.floor(total / n), rem = total % n;
      items.forEach(function (it, idx) {
        if (it.lang !== 'en') return;
        var mins = baseMin + (idx < rem ? 1 : 0);
        var meta = findBookMetaInState(st, it.title, 'en');
        var src = {
          extId: 'xf:' + date + ':' + shortHash(titleKey(it.title)),
          date: date, title: it.title, level: it.level, rating: it.rating, minutes: mins,
          memo: [it.rangeText, it.note].filter(Boolean).join(' · '),
          category: (meta && meta.category) || '',
          startPage: it.startPage, endPage: it.endPage
        };
        src.extSig = extFocusSig(src);
        if (upsertExtFocus(st, src, out)) changed = true;
      });
    } else {
      items.forEach(function (it) {
        if (it.lang !== lang) return;
        var extId = 'xb:' + date + ':' + lang + ':' + shortHash(titleKey(it.title));
        var meta = findBookMetaInState(st, it.title, lang, extId);
        var pages = it.pages > 0 ? it.pages : ((meta && meta.pages) || 0);
        var src = {
          extId: extId,
          date: date, lang: lang, title: it.title, level: it.level, rating: it.rating,
          pages: pages, startPage: it.startPage, endPage: it.endPage,
          category: (meta && meta.category) || '',
          memo: [it.rangeText, it.note].filter(Boolean).join(' · '),
          author: (meta && meta.author) || '', publisher: (meta && meta.publisher) || '',
          isbn: (meta && meta.isbn) || '', audioMinutes: (meta && meta.audioMinutes) || 0
        };
        src.extSig = extBookSig(src);
        if (upsertExtBook(st, src, out)) changed = true;
      });
    }
    return changed;
  }

  // 예전(v69 까지)에 학습노트에 글자로만 들어간 단계 줄을 책·집중듣기 기록으로 채운다 (여러 번 불러도 안전)
  function migrateStudyBooks(st) {
    if (!st || !Array.isArray(st.study) || !Array.isArray(st.books) || !Array.isArray(st.listening)) return 0;
    var out = { booksAdded: 0, booksUpdated: 0, focusAdded: 0, focusUpdated: 0 };
    st.study.forEach(function (s) {
      if (!s) return;
      if (s.category !== '영어책' && s.category !== '한글책읽기' && s.category !== '집듣') return;
      try { syncStudyRecordToBooks(st, s, out); } catch (e) { /* 한 줄이 잘못돼도 나머지 기록은 그대로 진행 */ }
    });
    var n = (out.booksAdded || 0) + (out.booksUpdated || 0) + (out.focusAdded || 0) + (out.focusUpdated || 0);
    if (n) studyBookBackfillPending = true;
    return n;
  }

  function hasPendingStudyBackfill() { return !!studyBookBackfillPending; }

  // 외부 기록 목록을 지금 프로필의 학습노트(studyLogs)에 합친다.
  // 같은 id(extId)는 새 줄을 만들지 않고 그 줄을 그 자리에서 고친다(내용이 같으면 건너뜀).
  // 흘려듣기 기록은 책벌레 > 흘려듣기(들은목록)에도 같은 extId 로 들어간다.
  // 저장(save)은 부르는 쪽에서 한다.
  function importExternalStudy(list) {
    var out = { ok: true, added: 0, updated: 0, skipped: 0, listeningAdded: 0, listeningUpdated: 0,
      booksAdded: 0, booksUpdated: 0, focusAdded: 0, focusUpdated: 0, items: [] };
    if (!Array.isArray(list)) {
      return { ok: false, added: 0, updated: 0, skipped: 0, listeningAdded: 0, listeningUpdated: 0,
        booksAdded: 0, booksUpdated: 0, focusAdded: 0, focusUpdated: 0, items: [], message: '받은 기록이 없어요.' };
    }
    var byExt = {};
    state.study.forEach(function (s) { if (s && s.extId) byExt[s.extId] = s; });
    list.forEach(function (raw) {
      var r = normExternalRecord(raw);
      if (!r) return;
      var cat = extCategoryId(r.category);
      if (isNoTimeCat(cat)) r.minutes = 0;
      var memo = buildExtMemo(r);
      if (!r.minutes && !memo) return;
      // 📻 흘려듣기 기록이면 책벌레 들은목록에도 제자리 생성·갱신
      if (isPassiveExtRecord(r)) {
        upsertExtListening({ extId: r.id, date: r.date, minutes: r.minutes, title: r.title, score: r.score, sourceApp: r.sourceApp, items: r.items || [] }, out);
      }
      var html = (r.items && r.items.length) ? extItemsHtml(r) : '';
      // 저장되는 html 은 cleanStudyHtml 을 거친 모양(따옴표·기호가 바로잡힘)이라 비교도 같은 모양으로
      var htmlClean = html ? cleanStudyHtml(html) : '';
      var wantMemo = html ? htmlToText(html) : memo;
      var items = r.items || [];
      if (r.id && byExt[r.id]) {
        var e = byExt[r.id];
        var same = e.date === r.date && e.category === cat && (e.minutes || 0) === r.minutes &&
          (e.memo || '') === wantMemo && (e.title || '') === r.title &&
          String(e.score == null ? '' : e.score) === String(r.score) && (e.sourceApp || '') === r.sourceApp &&
          (e.html || '') === htmlClean && JSON.stringify(e.items || []) === JSON.stringify(items);
        if (same) {
          out.skipped += 1;
          // 학습노트 줄은 그대로여도 책·집중듣기 기록이 아직 없으면 이 자리에서 채운다
          syncStudyRecordToBooks(state, e, out);
          return;
        }
        var idx = state.study.indexOf(e);
        var upd = normStudy({
          id: e.id, date: r.date, category: cat, minutes: r.minutes, memo: memo, html: html, photos: e.photos,
          extId: r.id, title: r.title, score: r.score, sourceApp: r.sourceApp, items: items
        });
        state.study[idx] = upd;
        byExt[r.id] = upd;
        out.updated += 1;
        out.items.push(upd);
        syncStudyRecordToBooks(state, upd, out);
        return;
      }
      var entry = normStudy({
        date: r.date, category: cat, minutes: r.minutes, memo: memo, html: html,
        extId: r.id || uid('ext'), title: r.title, score: r.score, sourceApp: r.sourceApp, items: items
      });
      state.study.push(entry);
      if (r.id) byExt[r.id] = entry;
      out.added += 1;
      out.items.push(entry);
      syncStudyRecordToBooks(state, entry, out);
    });
    // v71: 시간 0으로 들어온 흘려듣기 기록은 항목 초·방금 담긴 학습노트 시간에서 되살린다
    try { migrateListeningMinutes(state); } catch (e) { /* 한 줄이 잘못돼도 가져오기는 그대로 */ }
    return out;
  }

  function readExternalInbox() {
    try {
      var raw = localStorage.getItem(EXT_INBOX_KEY);
      if (!raw) return [];
      var o = JSON.parse(raw);
      if (Array.isArray(o)) return o;
      if (o && Array.isArray(o.items)) return o.items;
      if (o && typeof o === 'object' && (o.id || o.title)) return [o];
      return [];
    } catch (e) { return []; }
  }

  function clearExternalInbox() {
    try { localStorage.removeItem(EXT_INBOX_KEY); } catch (e) { /* 무시 */ }
  }

  // ?importStudy=… 값 — 1/true 같은 깃발이거나, JSON·base64url 로 담긴 기록 목록
  function parseExternalQuery(val) {
    var s = String(val == null ? '' : val).trim();
    if (!s || /^(1|true|yes|on)$/i.test(s)) return { flag: true, records: [] };
    var dec = s;
    try { dec = decodeURIComponent(s); } catch (e0) { dec = s; }
    var attempt = function (txt) {
      try {
        var o = JSON.parse(txt);
        if (Array.isArray(o)) return o;
        if (o && Array.isArray(o.records)) return o.records;
        if (o && Array.isArray(o.items)) return o.items;
        if (o && typeof o === 'object') return [o];
      } catch (e) { /* 다음 방식 */ }
      return null;
    };
    var got = attempt(dec);
    if (got) return { flag: true, records: got };
    var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    try {
      // base64url → 글자(UTF-8). atob 없이도 되게 작은 디코더를 쓴다
      var b64 = String(dec).replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '');
      var bin = '', i = 0;
      while (i < b64.length) {
        var a = B64.indexOf(b64.charAt(i++)), b = i < b64.length ? B64.indexOf(b64.charAt(i++)) : -1;
        var c = i < b64.length ? B64.indexOf(b64.charAt(i++)) : -1;
        var d = i < b64.length ? B64.indexOf(b64.charAt(i++)) : -1;
        if (a < 0 || b < 0) break;
        bin += String.fromCharCode((a << 2) | (b >> 4));
        if (c >= 0) bin += String.fromCharCode(((b & 15) << 4) | (c >> 2));
        if (c >= 0 && d >= 0) bin += String.fromCharCode(((c & 3) << 6) | d);
      }
      var pct = '';
      for (var k = 0; k < bin.length; k++) pct += '%' + ('00' + bin.charCodeAt(k).toString(16)).slice(-2);
      var txt = decodeURIComponent(pct);
      got = attempt(txt);
      if (got) return { flag: true, records: got };
    } catch (e1) { /* 깃발로만 */ }
    return { flag: true, records: [] };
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

  var CSV_HEADERS = ['기록', '언어', '날짜', '제목', '시리즈', '지은이', '출판사', '쪽수', '단계', '영역', '유형', '상태', '별점', '시간(분)', '메모', 'ISBN', '오디오'];

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildCSV() {
    var rows = [CSV_HEADERS];
    state.books.slice().sort(byDateDesc).forEach(function (b) {
      rows.push(['책벌레', LANGS[b.lang], b.date, b.title, b.series, b.author, b.publisher,
        b.pages || '', b.level, b.category, '', STATUS[b.status], b.rating || '', '', b.memo, b.isbn || '', '']);
    });
    state.listening.slice().sort(byDateDesc).forEach(function (l) {
      rows.push(['듣기', '', l.date, l.title, '', '', '', '', '', '', LISTEN_TYPES[l.type],
        '', l.rating || '', l.minutes || '', l.memo, '', '']);
    });
    state.study.slice().sort(byDateDesc).forEach(function (s) {
      rows.push(['학습노트', '', s.date, '', '', '', '', '', '', s.category, '', '', '',
        s.minutes || '', s.memo, '', '']);
    });
    state.shelf.slice().sort(function (a, b) {
      return a.lang === b.lang ? (a.level || '').localeCompare(b.level || '') || a.title.localeCompare(b.title)
        : a.lang.localeCompare(b.lang);
    }).forEach(function (s) {
      rows.push(['책장', LANGS[s.lang], '', s.title, '', s.author, '', s.pages || '', s.level, s.category, '', '', '', '', '', s.isbn || '', s.audio ? 'O' : '']);
    });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  function byDateDesc(a, b) { return String(b.date).localeCompare(String(a.date)); }

  // 지금 프로필 하나만 내보내기 (예전 파일과 같은 모양 + 프로필 이름)
  function buildJSON() {
    var p = activeProfile();
    return JSON.stringify({
      app: 'reading-portfolio',
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      profile: { id: p.id, name: p.name },
      settings: state.settings,
      books: state.books,
      listening: state.listening,
      study: state.study,
      studyCats: state.studyCats,
      plans: state.plans,
      quest: state.quest,
      shelf: state.shelf,
      catalog: state.catalog,
      wish: state.wish
    }, null, 2);
  }

  // 이 기기의 모든 프로필을 한 번에 내보내기 (프로필을 통째로 옮길 때)
  function buildFullJSON() {
    return JSON.stringify({
      app: 'reading-portfolio',
      kind: 'full',
      version: 2,
      exportedAt: new Date().toISOString(),
      active: store.active,
      profiles: store.items.map(function (p) {
        return { id: p.id, name: p.name, updatedAt: p.updatedAt || null, state: p.state };
      })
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
    isbn: ['isbn', '국제표준도서번호', 'isbn13', 'isbn10', '도서번호'],
    audio: ['오디오', 'audio', '오디오있음', '오디오유무', '음원', 'cd']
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
    if (/^ko$/i.test(s)) return 'ko';
    if (/^en$/i.test(s)) return 'en';
    // 단계 표기 — JK는 한글책, J는 영어책
    var lv = String(level || '').toUpperCase().replace(/\s+/g, '');
    if (/^JK\d/.test(lv)) return 'ko';
    if (/^J\d/.test(lv)) return 'en';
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
    if (/코딩|프로그래밍|컴퓨터|컴퓨|소프트웨어|인공지능|^ai|coding/i.test(s)) return CODING_AI_CAT;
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
      var audioRaw = pick(r, map, 'audio');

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
        // 제목 앞에 [JK8]·[J3] 단계가 붙어 있으면 단계 칸으로 옮긴다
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
          isbn: isbnRaw,
          audio: audioRaw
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
          category: parseCategory(pick(r, map, 'category'), ''),
          audio: pick(r, map, 'audio')
        });
      }
    }

    var known = {};
    var inRecords = {};
    state.catalog.forEach(function (c) { known[titleKey(c.title)] = c; });
    state.books.forEach(function (b) { inRecords[titleKey(b.title)] = 1; });
    state.shelf.forEach(function (sh) { inRecords[titleKey(sh.title)] = 1; });
    var added = 0, merged = 0;
    var audioByTitle = {};
    entries.forEach(function (e) {
      var t = titleKey(e && e.title);
      if (t && parseAudio(e.audio)) audioByTitle[t] = 1;
    });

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
        if (!cur.audio && parseAudio(e.audio)) cur.audio = true;
        merged++;
      } else {
        var c = normCatalog({
          lang: (e.lang === 'en' || e.lang === 'ko') ? e.lang : parseLang(e.lang, e.level),
          title: title,
          series: e.series,
          author: e.author,
          publisher: e.publisher,
          pages: e.pages,
          isbn: e.isbn,
          level: e.level,
          category: e.category,
          audio: e.audio
        });
        state.catalog.push(c);
        known[k] = c;
        added++;
      }
    });

    // 파일에 🎧 오디오 표시가 있으면 제목이 같은 책장 책에도 켜 준다 (기록은 그대로)
    var audioFilled = 0;
    state.shelf.forEach(function (s) {
      if (!s.audio && audioByTitle[titleKey(s.title)]) { s.audio = true; audioFilled++; }
    });

    if (added || merged || audioFilled) save();
    return { ok: true, added: added, merged: merged, audio: audioFilled };
  }


  function importJSON(text) {
    var raw;
    try { raw = JSON.parse(String(text).replace(/^\ufeff/, '')); } catch (e) {
      return { ok: false, message: 'JSON 파일 형식이 올바르지 않아요.' };
    }
    if (!raw || typeof raw !== 'object') return { ok: false, message: 'JSON 파일에 기록이 없어요.' };

    // 모든 프로필 백업이면 프로필을 통째로 되살린다
    if (Array.isArray(raw.profiles) && raw.profiles.length) {
      store = normalizeStore({ active: raw.active, items: raw.profiles });
      var ai = activeIndex();
      if (ai < 0) { ai = 0; store.active = store.items[0].id; }
      state = store.items[ai].state;
      mirrorSyncConfig();
      writeProfiles();
      return { ok: true, profiles: store.items.length };
    }

    // 한 프로필 백업(예전 파일 포함)이면 지금 프로필의 기록을 바꾼다
    var next = normalizeLoaded(raw);
    var idx = activeIndex();
    var keepName = idx >= 0 ? store.items[idx].name : DEFAULT_PROFILE_NAME;
    var nm = normProfileName(raw.profile && raw.profile.name);
    if (nm && idx >= 0) store.items[idx].name = nm;
    next.settings.profile = nm || keepName;
    setState(next);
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
    var id = activeProfile().id;
    try {
      var own = id ? localStorage.getItem(SYNC_KEY + '.' + id) : null;
      if (own != null) return normalizeSyncConfig(JSON.parse(own));
      // 예전(한 프로필 시절) 설정은 첫 프로필이 그대로 물려받는다
      var base = localStorage.getItem(SYNC_KEY);
      return normalizeSyncConfig(base ? JSON.parse(base) : null);
    } catch (e) {
      return defaultSyncConfig();
    }
  }

  // 프로필마다 자기 시트 주소·암호를 따로 둔다. 예전 코드·백업과 맞추기 위해 기본 칸에도 같이 적는다
  function saveSyncConfig(cfg) {
    var c = normalizeSyncConfig(cfg);
    var id = activeProfile().id;
    try {
      if (id) localStorage.setItem(SYNC_KEY + '.' + id, JSON.stringify(c));
      localStorage.setItem(SYNC_KEY, JSON.stringify(c));
    } catch (e) {
      console.warn('동기화 설정을 저장하지 못했습니다.', e);
    }
    return c;
  }

  function clearSyncConfig() {
    var id = activeProfile().id;
    try {
      if (id) localStorage.removeItem(SYNC_KEY + '.' + id);
      localStorage.removeItem(SYNC_KEY);
    } catch (e) { /* 무시 */ }
    return defaultSyncConfig();
  }

  // 프로필을 옮길 때는 그 프로필의 설정을 기본 칸에도 그대로 옮겨 둔다 (섞이지 않게)
  function mirrorSyncConfig() {
    var id = activeProfile().id;
    try {
      var own = id ? localStorage.getItem(SYNC_KEY + '.' + id) : null;
      localStorage.setItem(SYNC_KEY, own != null ? own : JSON.stringify(defaultSyncConfig()));
    } catch (e) { /* 무시 */ }
  }

  // 예전 기록을 첫 프로필로 옮길 때 동기화 설정도 함께 물려준다
  function migrateSyncConfig(profileId) {
    if (!profileId) return;
    try {
      var key = SYNC_KEY + '.' + profileId;
      if (localStorage.getItem(key) != null) return;
      var base = localStorage.getItem(SYNC_KEY);
      if (base != null) localStorage.setItem(key, base);
    } catch (e) { /* 무시 */ }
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
      // 시트에는 글자만 넘긴다 — 학습노트의 글자 모양(HTML)과 사진(dataURL)은
      // 시트 한 칸 한도를 넘기고 사람이 읽을 표에도 필요 없어 뺀다
      studyLogs: state.study.map(function (s) {
        return {
          id: s.id, date: s.date, category: s.category,
          minutes: s.minutes, memo: String(s.memo || '').slice(0, 2000)
        };
      }),
      // 학습 항목 설정과 학습계획도 함께 보낸다 (시트의 _sync_state 원본 JSON 에 그대로 들어간다)
      studyCats: state.studyCats,
      studyPlans: state.plans,
      // 🎮 퀘스트·쿠폰 보관함·게임시간 통장·스트릭·책걸이 상장도 함께 (원본 JSON 에 그대로)
      quest: state.quest,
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
      studyCats: data.studyCats || data.categories,
      plans: data.studyPlans || data.plans,
      quest: data.quest,
      shelf: data.shelf,
      catalog: data.catalog,
      updatedAt: updatedAt || data.updatedAt || null
    });
    next.settings.bookSearchProxyUrl = keepProxy;
    if (!next.updatedAt) next.updatedAt = new Date().toISOString();
    setState(next);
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
    var keepName = activeProfile().name;
    var fresh = defaultState();
    fresh.settings.profile = keepName;
    setState(fresh);
    save();
  }

  /* ── 🤝 친구 비교 (서버 없이 코드·링크로만 주고받기) ─────────────
     내 기록에서 친구에게 보여 줄 숫자만 골라 짧은 코드(RP1:…)와 링크로 만든다.
     담는 것: 이번 주·이번 달(권수·쪽수·영어 듣기), 전체 권수·쪽수, 나무 진행률,
              최근 읽은 책 20권의 종류·제목·지은이·단계·쪽수·ISBN.
     담지 않는 것: 읽은 날짜·별점·메모·아이 이름(닉네임으로 정한 이름만).
     받은 친구 카드는 이 기기(rp_compare_friends_v1)에만 저장한다. */

  var FRIENDS_KEY = 'rp_compare_friends_v1';
  var COMPARE_PREFIX = 'RP1:';
  var COMPARE_SHARE_BASE = 'https://jamsusim.github.io/reading-portfolio/';
  var COMPARE_MAX_BOOKS = 20;
  var COMPARE_MAX_FRIENDS = 30;
  var COMPARE_BOOK_FIELDS = ['kind', 'title', 'author', 'level', 'pages', 'isbn'];

  var B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function utf8Bytes(str) {
    var s = String(str == null ? '' : str);
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xDC00 && s.charCodeAt(i + 1) <= 0xDFFF) {
        var cp = 0x10000 + ((c - 0xD800) << 10) + (s.charCodeAt(i + 1) - 0xDC00);
        i++;
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else if (c >= 0xD800 && c <= 0xDFFF) {
        out.push(0xEF, 0xBF, 0xBD);   // 짝이 없는 반쪽 글자는 물음표로
      } else {
        out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return out;
  }

  function bytesUtf8(bytes) {
    var list = bytes || [];
    var n = list.length;
    var out = '';
    var i = 0;
    while (i < n) {
      var c = list[i++] & 255;
      if (c < 0x80) {
        out += String.fromCharCode(c);
      } else if (c >= 0xC2 && c < 0xE0) {
        if (i >= n) break;
        out += String.fromCharCode(((c & 31) << 6) | (list[i++] & 63));
      } else if (c >= 0xE0 && c < 0xF0) {
        if (i + 1 >= n) break;
        out += String.fromCharCode(((c & 15) << 12) | ((list[i] & 63) << 6) | (list[i + 1] & 63));
        i += 2;
      } else if (c >= 0xF0) {
        if (i + 2 >= n) break;
        var cp = ((c & 7) << 18) | ((list[i] & 63) << 12) | ((list[i + 1] & 63) << 6) | (list[i + 2] & 63);
        i += 3;
        cp -= 0x10000;
        out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023));
      }
    }
    return out;
  }

  // 주소에 넣어도 안전한 글자만 쓰는 base64 (+, /, = 대신 - 와 _)
  function b64urlOf(bytes) {
    var list = bytes || [];
    var n = list.length;
    var out = '';
    var i = 0;
    while (i < n) {
      var b1 = list[i++] & 255;
      var has2 = i < n;
      var b2 = has2 ? (list[i++] & 255) : 0;
      var has3 = i < n;
      var b3 = has3 ? (list[i++] & 255) : 0;
      out += B64URL.charAt(b1 >> 2);
      out += B64URL.charAt(((b1 & 3) << 4) | (b2 >> 4));
      if (has2) out += B64URL.charAt(((b2 & 15) << 2) | (b3 >> 6));
      if (has3) out += B64URL.charAt(b3 & 63);
    }
    return out;
  }

  function bytesOfB64url(s) {
    var str = String(s == null ? '' : s).replace(/[\s=]/g, '');
    var out = [];
    var buf = 0;
    var bits = 0;
    for (var i = 0; i < str.length; i++) {
      var v = B64URL.indexOf(str.charAt(i));
      if (v < 0) return null;
      buf = (buf << 6) | v;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out.push((buf >> bits) & 255);
        buf = buf & ((1 << bits) - 1);
      }
    }
    return out;
  }

  function compareName(v) {
    return String(v == null ? '' : v)
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ').trim().slice(0, 20);
  }

  function compareCount(v, max) {
    var n = Math.round(num(v));
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(max == null ? 1000000 : max, n);
  }

  // 친구에게 보여 줄 책 한 권 — 여섯 칸만. 날짜·별점·메모는 아예 만들지 않는다
  function compareBook(b) {
    var it = b || {};
    if (Object.prototype.toString.call(it) === '[object Array]') {
      it = { kind: it[0], title: it[1], author: it[2], level: it[3], pages: it[4], isbn: it[5] };
    }
    var title = String(it.title == null ? '' : it.title).trim().slice(0, 120);
    if (!title) return null;
    var kind = (it.kind === 'en' || it.lang === 'en') ? 'en' : 'ko';
    var pages = Math.round(num(it.pages));
    if (!isFinite(pages) || pages < 0 || pages > 5000) pages = 0;
    return {
      kind: kind,
      title: title,
      author: String(it.author == null ? '' : it.author).trim().slice(0, 60),
      level: normLevel(it.level, kind),
      pages: pages,
      isbn: normIsbn(it.isbn)
    };
  }

  // 내 기록을 비교 카드로 (지금 프로필 기준)
  function buildComparePayload(opts) {
    var o = opts || {};
    var today = isValidIso(o.today) ? o.today : todayStr();
    var w = weekSummary(today);
    var m = monthSummary(monthKey(today));
    var st = bookStats();
    var goalKo = Math.max(1, Math.round(num(state.settings.goalKo) || 300));
    var goalEn = Math.max(1, Math.round(num(state.settings.goalEn) || 1000));
    var recent = state.books.filter(function (b) { return b.status === 'done'; })
      .sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date)) || String(a.title).localeCompare(String(b.title));
      })
      .slice(0, COMPARE_MAX_BOOKS)
      .map(compareBook)
      .filter(Boolean);

    return {
      v: 1,
      name: compareName(o.name != null ? o.name : activeProfile().name) || DEFAULT_PROFILE_NAME,
      updatedAt: typeof o.updatedAt === 'string' && o.updatedAt ? o.updatedAt : new Date().toISOString(),
      week: { books: w.booksDone, pages: w.pagesDone, enMin: w.totalListen },
      month: { books: m.booksDone, pages: m.pagesDone, enMin: m.totalListen },
      total: { koBooks: st.koBooks, enBooks: st.enBooks, pages: st.koPages + st.enPages },
      treePct: {
        ko: Math.min(100, Math.round(st.koBooks / goalKo * 100)),
        en: Math.min(100, Math.round(st.enBooks / goalEn * 100))
      },
      recentBooks: recent
    };
  }

  function compareCompact(p) {
    var c = p || {};
    return {
      v: 1,
      n: c.name,
      u: c.updatedAt,
      w: [c.week.books, c.week.pages, c.week.enMin],
      m: [c.month.books, c.month.pages, c.month.enMin],
      t: [c.total.koBooks, c.total.enBooks, c.total.pages],
      p: [c.treePct.ko, c.treePct.en],
      b: (c.recentBooks || []).map(function (x) {
        return [x.kind, x.title, x.author, x.level, x.pages, x.isbn];
      })
    };
  }

  // 어떤 모양(짧은 코드·예전 모양)으로 와도 반듯하게 풀어 낸다. 이상하면 null
  function normalizeComparePayload(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var v = Math.round(num(raw.v));
    if (v !== 1) return null;
    var w = raw.week != null ? raw.week : raw.w;
    var m = raw.month != null ? raw.month : raw.m;
    var t = raw.total != null ? raw.total : raw.t;
    var tp = raw.treePct != null ? raw.treePct : raw.p;
    w = w || {}; m = m || {}; t = t || {}; tp = tp || {};
    if (Object.prototype.toString.call(w) === '[object Array]') w = { books: w[0], pages: w[1], enMin: w[2] };
    if (Object.prototype.toString.call(m) === '[object Array]') m = { books: m[0], pages: m[1], enMin: m[2] };
    if (Object.prototype.toString.call(t) === '[object Array]') t = { koBooks: t[0], enBooks: t[1], pages: t[2] };
    if (Object.prototype.toString.call(tp) === '[object Array]') tp = { ko: tp[0], en: tp[1] };
    var books = Array.isArray(raw.recentBooks) ? raw.recentBooks : (Array.isArray(raw.b) ? raw.b : []);
    var list = books.slice(0, COMPARE_MAX_BOOKS).map(compareBook).filter(Boolean);
    return {
      v: 1,
      name: compareName(raw.name != null ? raw.name : raw.n) || '친구',
      updatedAt: String(raw.updatedAt != null ? raw.updatedAt : (raw.u || '')).slice(0, 40),
      week: { books: compareCount(w.books, 9999), pages: compareCount(w.pages, 999999), enMin: compareCount(w.enMin, 999999) },
      month: { books: compareCount(m.books, 9999), pages: compareCount(m.pages, 9999999), enMin: compareCount(m.enMin, 9999999) },
      total: {
        koBooks: compareCount(t.koBooks, 99999), enBooks: compareCount(t.enBooks, 99999),
        pages: compareCount(t.pages, 99999999)
      },
      treePct: {
        ko: Math.min(100, compareCount(tp.ko, 100)),
        en: Math.min(100, compareCount(tp.en, 100))
      },
      recentBooks: list
    };
  }

  // 친구에게 보낼 짧은 코드 — RP1:… (주소에 넣어도 깨지지 않는 글자만)
  function compareEncode(p) {
    var payload = normalizeComparePayload(p);
    if (!payload) return '';
    return COMPARE_PREFIX + b64urlOf(utf8Bytes(JSON.stringify(compareCompact(payload))));
  }

  // 코드나 링크에서 카드 풀기 — { ok, payload, message }
  function compareDecode(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return { ok: false, message: '친구가 보낸 코드나 링크를 붙여 넣어 주세요.' };
    var code = raw;
    var m = raw.match(/compare=([^&#\s]+)/);
    if (m) {
      try { code = decodeURIComponent(m[1]); } catch (e) { code = m[1]; }
    }
    code = code.replace(/\s+/g, '');
    var idx = code.toUpperCase().indexOf(COMPARE_PREFIX);
    if (idx > 0) code = code.slice(idx);
    if (code.toUpperCase().indexOf(COMPARE_PREFIX) !== 0) {
      return { ok: false, message: '비교 코드는 RP1: 로 시작해요. 링크를 그대로 붙여 넣어도 돼요.' };
    }
    var bytes = bytesOfB64url(code.slice(COMPARE_PREFIX.length));
    if (!bytes || !bytes.length) return { ok: false, message: '비교 코드를 읽지 못했어요. 코드가 잘리지 않았는지 확인해 주세요.' };
    var obj;
    try { obj = JSON.parse(bytesUtf8(bytes)); } catch (e) { return { ok: false, message: '비교 코드를 읽지 못했어요. 코드가 잘리지 않았는지 확인해 주세요.' }; }
    var payload = normalizeComparePayload(obj);
    if (!payload) return { ok: false, message: '이 코드는 이 앱의 비교 카드가 아니에요.' };
    return { ok: true, payload: payload, code: compareEncode(payload) };
  }

  function compareUrl(code) {
    var c = String(code == null ? '' : code);
    if (c.indexOf(COMPARE_PREFIX) !== 0) c = compareEncode(c);
    if (!c) return '';
    return COMPARE_SHARE_BASE + '?compare=' + encodeURIComponent(c);
  }

  // 주소(window.location.search 등)에서 compare 값을 찾는다
  function compareFromUrl(search) {
    var s = String(search == null ? '' : search);
    var m = s.match(/[?&]?compare=([^&#\s]+)/);
    if (!m) return '';
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  /* ── 친구 카드 보관 (이 기기에만) ────────── */

  function friendStore() {
    try {
      var raw = localStorage.getItem(FRIENDS_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object' || !Array.isArray(o.friends)) return { friends: [] };
      return o;
    } catch (e) {
      return { friends: [] };
    }
  }

  function normFriend(raw) {
    var f = raw || {};
    var payload = normalizeComparePayload(f.payload || f);
    if (!payload) return null;
    return {
      name: payload.name,
      code: typeof f.code === 'string' ? f.code : compareEncode(payload),
      payload: payload,
      savedAt: typeof f.savedAt === 'string' ? f.savedAt : new Date().toISOString()
    };
  }

  function friends() {
    return friendStore().friends.map(normFriend).filter(Boolean);
  }

  function saveFriends(list) {
    var out = (list || []).map(normFriend).filter(Boolean).slice(0, COMPARE_MAX_FRIENDS);
    try {
      localStorage.setItem(FRIENDS_KEY, JSON.stringify({ version: 1, friends: out }));
    } catch (e) {
      return false;
    }
    return true;
  }

  // 받은 코드·링크를 친구로 저장 (같은 이름이면 새 카드로 바꾼다)
  function saveFriend(text) {
    var dec = compareDecode(text);
    if (!dec.ok) return dec;
    var list = friends();
    var payload = dec.payload;
    var code = dec.code || compareEncode(payload);
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === payload.name) { idx = i; break; }
    }
    var entry = { name: payload.name, code: code, payload: payload, savedAt: new Date().toISOString() };
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
    if (!saveFriends(list)) return { ok: false, message: '이 기기에 비교 카드를 저장하지 못했어요.' };
    return { ok: true, payload: payload, name: payload.name, updated: idx >= 0, friends: friends() };
  }

  function removeFriend(name) {
    var target = compareName(name);
    var list = friends().filter(function (f) { return f.name !== target; });
    saveFriends(list);
    return friends();
  }

  // 친구가 읽은 책을 내 책장에 담기 (같은 책은 한 번만)
  function addToShelf(book) {
    var it = compareBook(book);
    if (!it) return { ok: false, message: '담을 책 정보가 없어요.' };
    var key = titleKey(it.title);
    var dup = state.shelf.some(function (s) { return titleKey(s.title) === key; });
    if (dup) return { ok: true, added: false, message: '이미 내 책장에 있는 책이에요' };
    state.shelf.push(normShelf({
      lang: it.kind, level: it.level, category: '기타', title: it.title,
      author: it.author, pages: it.pages, isbn: it.isbn,
      audio: parseAudio(it.audio) || normAudioMinutes(it.audioMinutes) > 0,
      audioMinutes: it.audioMinutes
    }));
    save();
    return { ok: true, added: true, message: '내 책장에 담았어요' };
  }

  /* ── 데모 데이터 (가상의 제목, 실제 기록 아님) ── */
  /* ══ 📅 학습계획 & 포트폴리오 분석 ══════════════════════════
     학습계획: 기간·사용 항목·날짜별 항목 시간표·세부계획·스스로 평가.
     결과분석: 기간 안의 실제 책벌레(듣기)·학습노트 기록을 항목별로 모아 계획과 비교한다.
     같은 날 학습노트에 흘듣/집듣 시간이 있고 책벌레 듣기 기록도 있으면 둘을 더하지 않고
     학습노트 시간을 쓴다(학습노트의 '책벌레 불러오기'가 듣기 기록을 그대로 옮겨 오기 때문). */

  function planDays(from, to) {
    var f = isValidIso(from) ? from : todayStr();
    var t = isValidIso(to) ? to : f;
    if (t < f) { var sw = f; f = t; t = sw; }
    var out = [];
    var d = dateObj(f);
    var end = dateObj(t);
    var guard = 0;
    while (d <= end && guard < 400) {
      out.push(toDateStr(d));
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      guard++;
    }
    return out;
  }

  // 월요일~일요일 한 주씩, 계획 기간에 들어온 날만 묶는다
  function planWeeks(from, to) {
    var days = planDays(from, to);
    var weeks = [];
    var cur = null;
    var curKey = '';
    days.forEach(function (iso) {
      var mk = weekStart(iso);
      if (!cur || curKey !== mk) {
        cur = { index: weeks.length + 1, mon: mk, days: [] };
        weeks.push(cur);
        curKey = mk;
      }
      cur.days.push(iso);
    });
    weeks.forEach(function (w) {
      w.from = w.days[0];
      w.to = w.days[w.days.length - 1];
      w.start = w.from;
      w.end = w.to;
    });
    return weeks;
  }

  // 기간 빠른 선택: 7·30·60·90일 · 이번달 · 다음달
  function planPresetRange(preset, today) {
    var t = isValidIso(today) ? today : todayStr();
    var p = String(preset || '7');
    if (p === 'month' || p === 'thisMonth') {
      var ym = monthKey(t);
      return { from: ym + '-01', to: ym + '-' + pad(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate()) };
    }
    if (p === 'nextMonth') {
      var d = dateObj(t.slice(0, 8) + '01');
      var ny = d.getFullYear(), nm = d.getMonth() + 1;
      var nd = new Date(ny, nm, 1);
      var ym2 = nd.getFullYear() + '-' + pad(nd.getMonth() + 1);
      return { from: ym2 + '-01', to: ym2 + '-' + pad(new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate()) };
    }
    var n = parseInt(p, 10);
    if (!(n > 0)) n = 7;
    n = Math.min(n, 180);
    return { from: t, to: shiftDays(t, n - 1) };
  }

  function normPlan(p, cats) {
    var raw = (p && typeof p === 'object') ? p : {};
    var from = isValidIso(raw.from) ? raw.from : todayStr();
    var to = isValidIso(raw.to) ? raw.to : shiftDays(from, 6);
    if (to < from) { var sw = from; from = to; to = sw; }
    // 너무 긴 기간은 180일까지만
    if (daysBetween(from, to) > 180) to = shiftDays(from, 179);
    var catList = studyCatList(cats || (state && state.studyCats));
    var usable = catList.filter(function (it) { return !it.noTime && it.group !== 'memo'; });
    var chosen = [];
    (Array.isArray(raw.cats) ? raw.cats : []).forEach(function (c) {
      var id = String(c);
      var hit = usable.filter(function (it) { return it.id === id || (it.keys || []).indexOf(id) >= 0; })[0];
      if (hit && chosen.indexOf(hit.id) < 0) chosen.push(hit.id);
    });
    if (!chosen.length) {
      chosen = usable.filter(function (it) { return it.on && !it.legacy; }).map(function (it) { return it.id; });
    }
    var cells = {};
    var src = (raw.cells && typeof raw.cells === 'object') ? raw.cells : {};
    planDays(from, to).forEach(function (iso) {
      var row = src[iso];
      if (!row || typeof row !== 'object') return;
      var outRow = {};
      chosen.forEach(function (cid) {
        var m = clamp(Math.round(num(row[cid])), 0, 1440);
        if (m > 0) outRow[cid] = m;
      });
      if (Object.keys(outRow).length) cells[iso] = outRow;
    });
    return {
      id: raw.id || uid('pl'),
      title: String(raw.title == null ? '' : raw.title).trim().slice(0, 60),
      from: from, to: to,
      cats: chosen,
      cells: cells,
      detail: String(raw.detail == null ? '' : raw.detail).slice(0, 2000),
      evalText: String(raw.evalText == null ? '' : raw.evalText).slice(0, 2000),
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  function getPlan(id) {
    return (state.plans || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  function savePlan(raw) {
    var p = normPlan(raw);
    if (!p.title) p.title = '학습계획';
    p.updatedAt = new Date().toISOString();
    var list = Array.isArray(state.plans) ? state.plans : (state.plans = []);
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === p.id) { idx = i; break; }
    if (idx >= 0) list[idx] = p; else list.push(p);
    save();
    return { ok: true, id: p.id, plan: p };
  }

  function deletePlan(id) {
    state.plans = (state.plans || []).filter(function (p) { return p.id !== id; });
    save();
    return { ok: true };
  }

  function savePlanEval(id, text) {
    var p = getPlan(id);
    if (!p) return { ok: false, message: '계획을 찾지 못했어요.' };
    p.evalText = String(text == null ? '' : text).slice(0, 2000);
    p.updatedAt = new Date().toISOString();
    save();
    return { ok: true };
  }

  // 그 날을 포함하는 계획 (여러 개면 가장 최근에 만든 것)
  function planOnDate(iso) {
    if (!isValidIso(iso)) return null;
    var hits = (state.plans || []).filter(function (p) { return inRange(iso, p.from, p.to); });
    if (!hits.length) return null;
    hits.sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); });
    return hits[0];
  }

  // 일괄 채우기: 한 주를 1일차와 같게 / 1주차와 같게(같은 요일끼리)
  function planFillDay1(plan) {
    var p = normPlan(plan);
    var days = planDays(p.from, p.to);
    var cells = {};
    if (!days.length) return cells;
    var src = p.cells[days[0]] || {};
    if (Object.keys(src).length) {
      days.forEach(function (iso) { cells[iso] = Object.assign({}, src); });
    }
    return cells;
  }

  function planFillWeekDay1(plan, weekIndex) {
    var p = normPlan(plan);
    var days = planDays(p.from, p.to);
    var weeks = planWeeks(p.from, p.to);
    var cells = {};
    Object.keys(p.cells).forEach(function (iso) { cells[iso] = Object.assign({}, p.cells[iso]); });
    var w = weeks[weekIndex];
    if (!w || !days.length) return cells;
    var src = p.cells[days[0]] || {};
    w.days.forEach(function (iso) {
      if (Object.keys(src).length) cells[iso] = Object.assign({}, src); else delete cells[iso];
    });
    return cells;
  }

  function planFillWeek1(plan, weekIndex) {
    var p = normPlan(plan);
    var weeks = planWeeks(p.from, p.to);
    var cells = {};
    Object.keys(p.cells).forEach(function (iso) { cells[iso] = Object.assign({}, p.cells[iso]); });
    var w1 = weeks[0], w = weeks[weekIndex];
    if (!w1 || !w || w1 === w) return cells;
    var byDow = {};
    w1.days.forEach(function (iso) { byDow[dateObj(iso).getDay()] = p.cells[iso] || null; });
    w.days.forEach(function (iso) {
      var src = byDow[dateObj(iso).getDay()];
      if (src && Object.keys(src).length) cells[iso] = Object.assign({}, src); else delete cells[iso];
    });
    return cells;
  }

  /* 날짜·항목별 실제 시간(분). 학습노트 기록 먼저, 책벌레 듣기는 그 날 그 항목 학습노트 시간이 없을 때만 더한다. */
  function recordMinutesByCatDay(from, to) {
    var byDay = {};
    var lsByKey = {};
    state.study.forEach(function (s) {
      if (!s || !inRange(s.date, from, to)) return;
      var m = Number(s.minutes) || 0;
      if (!(m > 0) || isNoTimeCat(s.category)) return;
      var id = catIdOf(s.category);
      var row = byDay[s.date] || (byDay[s.date] = {});
      row[id] = (row[id] || 0) + m;
    });
    state.listening.forEach(function (l) {
      if (!l || !inRange(l.date, from, to)) return;
      var m = Number(l.minutes) || 0;
      if (!(m > 0)) return;
      var catId = l.type === 'passive' ? '흘듣' : '집듣';
      var k = l.date + '|' + catId;
      lsByKey[k] = (lsByKey[k] || 0) + m;
    });
    Object.keys(lsByKey).forEach(function (k) {
      var p = k.split('|');
      var iso = p[0], catId = p[1];
      var row = byDay[iso] || (byDay[iso] = {});
      if (!row[catId]) row[catId] = lsByKey[k];
    });
    return byDay;
  }

  // 계획에 쓸 수 있는 항목(켜 둔 항목 중 시간을 재는 것)
  function planCatItems() {
    return studyCats().filter(function (it) { return it.on && !it.noTime && it.group !== 'memo'; });
  }

  function planReport(plan) {
    var p = normPlan(plan);
    var days = planDays(p.from, p.to);
    var totalDays = days.length;
    var weeks = planWeeks(p.from, p.to);
    var byDay = recordMinutesByCatDay(p.from, p.to);
    var catItems = p.cats.map(function (id) {
      return catById(id) || { id: id, label: id, color: '#A79B8F', group: 'other' };
    });
    var enItems = catItems.filter(function (it) { return it.group === 'en'; });
    var otherItems = catItems.filter(function (it) { return it.group !== 'en'; });

    function dayVal(iso, cid) { return (byDay[iso] && byDay[iso][cid]) || 0; }
    function planVal(iso, cid) { return (p.cells[iso] && p.cells[iso][cid]) || 0; }
    function sumList(list, fn) { return sum(list, fn); }

    var catRows = catItems.map(function (it) {
      var actual = sumList(days, function (iso) { return dayVal(iso, it.id); });
      var planned = sumList(days, function (iso) { return planVal(iso, it.id); });
      return {
        id: it.id, label: it.label, color: it.color, group: it.group, isSub: false,
        actual: actual, avg: totalDays ? Math.floor(actual / totalDays) : 0,
        planned: planned, pct: planned > 0 ? Math.round(actual / planned * 100) : null
      };
    });

    function subRow(list, id, label, dailyOf) {
      var actual = 0, planned = 0;
      list.forEach(function (it) {
        actual += sumList(days, function (iso) { return dailyOf(iso, it.id); });
        planned += sumList(days, function (iso) { return planVal(iso, it.id); });
      });
      return {
        id: id, label: label, isSub: true,
        actual: actual, avg: totalDays ? Math.floor(actual / totalDays) : 0,
        planned: planned, pct: planned > 0 ? Math.round(actual / planned * 100) : null
      };
    }
    var enSummary = subRow(enItems, '_en', '영어 합계', dayVal);
    var otherSummary = subRow(otherItems, '_other', '영어 외 합계', dayVal);
    var totalSummary = subRow(catItems, '_total', '합계', dayVal);

    var tableRows = [];
    catRows.filter(function (r) { return r.group === 'en'; }).forEach(function (r) { tableRows.push(r); });
    if (enItems.length) tableRows.push(enSummary);
    catRows.filter(function (r) { return r.group !== 'en'; }).forEach(function (r) { tableRows.push(r); });
    if (otherItems.length) tableRows.push(otherSummary);
    tableRows.push(totalSummary);

    var weekReports = weeks.map(function (w, wi) {
      var wDays = w.days;
      function wRowFor(it) {
        var daily = {};
        var actual = 0, planned = 0;
        wDays.forEach(function (iso) {
          var a = dayVal(iso, it.id);
          daily[iso] = a;
          actual += a;
          planned += planVal(iso, it.id);
        });
        return {
          id: it.id, label: it.label, color: it.color, group: it.group, isSub: false, daily: daily,
          actual: actual, avg: wDays.length ? Math.floor(actual / wDays.length) : 0,
          planned: planned, pct: planned > 0 ? Math.round(actual / planned * 100) : null
        };
      }
      function wSub(list, id, label) {
        var daily = {};
        var actual = 0, planned = 0;
        wDays.forEach(function (iso) {
          var a = 0;
          list.forEach(function (it) { a += dayVal(iso, it.id); planned += planVal(iso, it.id); });
          daily[iso] = a;
          actual += a;
        });
        return {
          id: id, label: label, isSub: true, daily: daily,
          actual: actual, avg: wDays.length ? Math.floor(actual / wDays.length) : 0,
          planned: planned, pct: planned > 0 ? Math.round(actual / planned * 100) : null
        };
      }
      var rows = catItems.map(wRowFor);
      var wEn = wSub(enItems, '_en', '영어 합계');
      var wOther = wSub(otherItems, '_other', '영어 외 합계');
      var wTotal = wSub(catItems, '_total', '합계');
      var wTable = [];
      rows.filter(function (r) { return r.group === 'en'; }).forEach(function (r) { wTable.push(r); });
      if (enItems.length) wTable.push(wEn);
      rows.filter(function (r) { return r.group !== 'en'; }).forEach(function (r) { wTable.push(r); });
      if (otherItems.length) wTable.push(wOther);
      wTable.push(wTotal);
      return {
        index: wi + 1, start: w.start, end: w.end, from: w.from, to: w.to, days: wDays,
        rows: wTable, total: wTotal
      };
    });

    return {
      id: p.id, title: p.title, from: p.from, to: p.to, totalDays: totalDays,
      days: days, weeks: weeks, categories: catRows, rows: tableRows,
      en: enSummary, other: otherSummary, total: totalSummary,
      weekReports: weekReports, detail: p.detail, evalText: p.evalText,
      cells: p.cells
    };
  }

  function planAchievement(plan) {
    var rep = planReport(plan);
    return {
      pct: rep.total.planned > 0 ? Math.round(rep.total.actual / rep.total.planned * 100) : null,
      actual: rep.total.actual, planned: rep.total.planned,
      days: rep.totalDays, title: rep.title, from: rep.from, to: rep.to
    };
  }

  function minutesLabel(min) {
    var m = Math.max(0, Math.round(Number(min) || 0));
    if (!m) return '–';
    var h = Math.floor(m / 60), mm = m % 60;
    if (h && mm) return h + 'h ' + (mm < 10 ? '0' : '') + mm + 'm';
    if (h) return h + 'h';
    return mm + 'm';
  }

  /* ── 포트폴리오 분석 (영상의 영역별 · 월간 · 일 평균 · 그래프 · 책단계분석) ── */

  function pfPeriodRange(preset, today) {
    var t = isValidIso(today) ? today : todayStr();
    var p = String(preset || 'recent');
    if (p === 'lastMonth') {
      var d = new Date(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 2, 1);
      var ym = d.getFullYear() + '-' + pad(d.getMonth() + 1);
      return { from: ym + '-01', to: ym + '-' + pad(new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) };
    }
    if (p === 'thisMonth') {
      return planPresetRange('month', t);
    }
    if (isValidIso(preset)) {
      // 직접 기간
      return { from: p, to: isValidIso(today) ? today : shiftDays(p, 13) };
    }
    return { from: shiftDays(t, -13), to: t };
  }

  function pfMonthBounds(ym) {
    var y = Number(String(ym).slice(0, 4));
    var m = Number(String(ym).slice(5, 7));
    var last = new Date(y, m, 0).getDate();
    return { from: ym + '-01', to: ym + '-' + pad(last), days: last };
  }

  // 학년도 3월~2월: 달마다 항목별 시간(분) · 기록일수
  function pfMonthRows(year) {
    var rg = academicYearRange(year);
    var cats = studyCats().filter(function (it) { return !it.noTime && it.group !== 'memo' && !it.legacy; });
    var months = [];
    var curYm = monthKey(todayStr());
    for (var i = 0; i < 12; i++) {
      var d = new Date(rg.year, 2 + i, 1);
      var ym = d.getFullYear() + '-' + pad(d.getMonth() + 1);
      var b = pfMonthBounds(ym);
      var byDay = recordMinutesByCatDay(b.from, b.to);
      var values = {};
      cats.forEach(function (it) { values[it.id] = 0; });
      var recDays = 0;
      Object.keys(byDay).forEach(function (iso) {
        var row = byDay[iso];
        var totalDay = 0;
        Object.keys(row).forEach(function (cid) {
          var v = row[cid] || 0;
          if (values[cid] != null) values[cid] += v;
          totalDay += v;
        });
        if (totalDay > 0) recDays += 1;
      });
      var en = 0, total = 0;
      cats.forEach(function (it) {
        var v = values[it.id] || 0;
        total += v;
        if (it.group === 'en') en += v;
      });
      months.push({
        ym: ym, month: d.getMonth() + 1, label: (d.getMonth() + 1) + '월',
        recordDays: recDays, values: values, en: en, total: total,
        elapsed: ym <= curYm
      });
    }
    return { year: rg.year, from: rg.from, to: rg.to, months: months, cats: cats };
  }

  // 영역별 타임라인: 기간 안 기록을 날짜(최신순) → 영역별로 묶어 돌려준다
  function pfTimeline(from, to, filter) {
    var f = filter == null ? '' : String(filter);
    var dateSet = {};
    state.study.forEach(function (s) {
      if (inRange(s.date, from, to) && ((Number(s.minutes) || 0) > 0 || s.memo)) dateSet[s.date] = 1;
    });
    state.listening.forEach(function (l) { if (inRange(l.date, from, to)) dateSet[l.date] = 1; });
    state.books.forEach(function (b) { if (isValidIso(b.date) && inRange(b.date, from, to)) dateSet[b.date] = 1; });
    var order = {};
    studyCats().forEach(function (it, i) { order[it.id] = i; });
    var out = [];
    Object.keys(dateSet).sort().reverse().forEach(function (iso) {
      var groups = {};
      function g(cat) {
        var id = catIdOf(cat);
        if (!groups[id]) {
          var it = catById(id) || { id: id, label: id, color: '#A79B8F', group: 'other' };
          groups[id] = {
            id: id, label: it.label, color: it.color, group: it.group, noTime: !!it.noTime,
            minutes: 0, studyMinutes: 0, listenMinutes: 0, notes: [], listens: [], books: []
          };
        }
        return groups[id];
      }
      state.study.filter(function (s) { return s.date === iso; }).forEach(function (s) {
        var grp = g(s.category);
        if ((Number(s.minutes) || 0) > 0) { grp.minutes += Number(s.minutes); grp.studyMinutes += Number(s.minutes); }
        grp.notes.push({ id: s.id, minutes: Number(s.minutes) || 0, memo: String(s.memo || '').slice(0, 400) });
      });
      state.listening.filter(function (l) { return l.date === iso; }).forEach(function (l) {
        var grp = g(l.type === 'passive' ? '흘듣' : '집듣');
        var m = Number(l.minutes) || 0;
        grp.listenMinutes += m;
        if (!grp.studyMinutes) grp.minutes += m;
        grp.listens.push({ type: l.type, title: l.title || '', minutes: m });
      });
      state.books.filter(function (b) { return b.date === iso; }).forEach(function (b) {
        var grp = g(b.lang === 'en' ? '영어책' : '한글책읽기');
        grp.books.push({ id: b.id, lang: b.lang, title: b.title || '', level: b.level || '', pages: b.pages || 0, status: b.status });
      });
      var arr = Object.keys(groups).map(function (k) { return groups[k]; }).filter(function (grp) {
        if (grp.noTime && !grp.notes.length) return false;
        if (grp.minutes <= 0 && !grp.notes.length && !grp.listens.length && !grp.books.length) return false;
        if (f === 'en') return grp.group === 'en';
        if (f && f !== 'all') return grp.id === f;
        return true;
      }).sort(function (a, b) {
        return (order[a.id] == null ? 99 : order[a.id]) - (order[b.id] == null ? 99 : order[b.id]);
      });
      if (arr.length) out.push({ iso: iso, groups: arr });
    });
    return out;
  }

  function fillDemo() {
    var t = todayStr();
    var d = function (n) { return shiftDays(t, -n); };
    var demoBooks = [
      { lang: 'ko', title: '구름을 먹은 고양이', series: '상상그림책', author: '글쓴이1', publisher: '햇살출판', pages: 32, level: 'JK1', category: '창작', status: 'done', rating: 5, date: d(2), memo: '그림이 따뜻해서 두 번 읽음' },
      { lang: 'ko', title: '우리 동네 지도 만들기', series: '', author: '글쓴이2', publisher: '파란숲', pages: 48, level: 'JK3', category: '사회', status: 'done', rating: 4, date: d(5), memo: '' },
      { lang: 'ko', title: '물방울의 여행', series: '과학이야기', author: '글쓴이3', publisher: '별빛책', pages: 40, level: 'JK2', category: '과학', status: 'done', rating: 5, date: d(9), memo: '실험 해 보고 싶다고 함' },
      { lang: 'ko', title: '숫자 도둑을 잡아라', series: '', author: '글쓴이4', publisher: '수수께끼책방', pages: 56, level: 'JK4', category: '수학', status: 'reading', rating: 0, date: d(1), memo: '' },
      { lang: 'ko', title: '옛날 사람들은 어떻게 살았을까', series: '역사 첫걸음', author: '글쓴이5', publisher: '햇살출판', pages: 72, level: 'JK5', category: '인문/역사', status: 'done', rating: 4, date: d(12), memo: '' },
      { lang: 'en', title: 'The Little Blue Bird', series: 'Ready Readers', author: 'A. Writer', publisher: 'Sunny Books', pages: 24, level: 'J2', category: '리더스북', status: 'done', rating: 5, date: d(3), memo: '소리 내어 읽기 성공' },
      { lang: 'en', title: 'A Trip to the Moon', series: '', author: 'B. Writer', publisher: 'Star Press', pages: 32, level: 'J3', category: '과학', status: 'done', rating: 4, date: d(6), memo: '' },
      { lang: 'en', title: 'The Secret Garden Door', series: 'Green Chapter', author: 'C. Writer', publisher: 'Leaf Books', pages: 64, level: 'J5', category: '챕터북', status: 'done', rating: 5, date: d(8), memo: '다음 편도 있다고 함' },
      { lang: 'en', title: 'Where Do Rainbows Go?', series: '', author: 'D. Writer', publisher: 'Sky Books', pages: 28, level: 'J1', category: '창작', status: 'done', rating: 3, date: d(11), memo: '' },
      { lang: 'en', title: 'My First Cook Book', series: '', author: 'E. Writer', publisher: 'Kitchen Kids', pages: 40, level: 'J4', category: '기타', status: 'reading', rating: 0, date: d(4), memo: '' }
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
      { lang: 'ko', level: 'JK1', category: '창작', title: '구름을 먹은 고양이', author: '글쓴이1', pages: 32 },
      { lang: 'ko', level: 'JK2', category: '과학', title: '물방울의 여행', author: '글쓴이3', pages: 40 },
      { lang: 'ko', level: 'JK3', category: '사회', title: '우리 동네 지도 만들기', author: '글쓴이2', pages: 48 },
      { lang: 'ko', level: 'JK4', category: '수학', title: '숫자 도둑을 잡아라', author: '글쓴이4', pages: 56 },
      { lang: 'en', level: 'J1', category: '창작', title: 'Where Do Rainbows Go?', author: 'D. Writer', pages: 28 },
      { lang: 'en', level: 'J2', category: '리더스북', title: 'The Little Blue Bird', author: 'A. Writer', pages: 24 },
      { lang: 'en', level: 'J3', category: '과학', title: 'A Trip to the Moon', author: 'B. Writer', pages: 32 },
      { lang: 'en', level: 'J5', category: '챕터북', title: 'The Secret Garden Door', author: 'C. Writer', pages: 64 }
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
    STUDY_CAT_DEFS: STUDY_CAT_DEFS,
    defaultStudyCats: defaultStudyCats, normStudyCats: normStudyCats, studyCats: studyCats,
    catById: catById, catIdOf: catIdOf, catLabelOf: catLabelOf, studyCatUsage: studyCatUsage,
    addStudyCat: addStudyCat, updateStudyCat: updateStudyCat, deleteStudyCat: deleteStudyCat,
    resetStudyCats: resetStudyCats, syncStudyColors: syncStudyColors,
    planDays: planDays, planWeeks: planWeeks, planPresetRange: planPresetRange, normPlan: normPlan,
    getPlan: getPlan, savePlan: savePlan, deletePlan: deletePlan, savePlanEval: savePlanEval,
    planOnDate: planOnDate, planFillDay1: planFillDay1, planFillWeekDay1: planFillWeekDay1,
    planFillWeek1: planFillWeek1, planReport: planReport, planAchievement: planAchievement,
    planCatItems: planCatItems, minutesLabel: minutesLabel, recordMinutesByCatDay: recordMinutesByCatDay,
    QUEST_PERFECT_COIN: QUEST_PERFECT_COIN, QUEST_PERFECT_MIN: QUEST_PERFECT_MIN,
    QUEST_BIG_CHEST_MULT: QUEST_BIG_CHEST_MULT, QUEST_BIG_TICKET_MULT: QUEST_BIG_TICKET_MULT,
    QUEST_CERT_COIN: QUEST_CERT_COIN, QUEST_CERT_BIG_CHEST: QUEST_CERT_BIG_CHEST,
    QUEST_MAX_DAY: QUEST_MAX_DAY, QUEST_STREAK_MILESTONES: QUEST_STREAK_MILESTONES,
    QUEST_HABIT_PRESETS: QUEST_HABIT_PRESETS, QUEST_TARGET_PRESETS: QUEST_TARGET_PRESETS,
    QUEST_ROUTINE_PRESET: QUEST_ROUTINE_PRESET, QUEST_TIME_MODES: QUEST_TIME_MODES,
    QUEST_DEFAULT_CERT_MSG: QUEST_DEFAULT_CERT_MSG,
    defaultQuestRewards: defaultQuestRewards, defaultQuestShop: defaultQuestShop, defaultQuestState: defaultQuestState,
    normQuestState: normQuestState, questState: questState, questDay: questDay, questAdd: questAdd,
    questApplyRoutine: questApplyRoutine, questRemove: questRemove, questMarkDone: questMarkDone,
    questGrantChests: questGrantChests, questOpenChest: questOpenChest, addQuestCoupon: addQuestCoupon,
    isDoubleCoupon: isDoubleCoupon, questTimeUsable: questTimeUsable, questGameMinutes: questGameMinutes,
    questGameMinutesLocked: questGameMinutesLocked, questSetTimeMode: questSetTimeMode,
    questUsableCoupons: questUsableCoupons, questUsedCoupons: questUsedCoupons,
    questUseCoupon: questUseCoupon, questSpendGameTime: questSpendGameTime, questBuyShop: questBuyShop,
    questAddCertificate: questAddCertificate, questRemoveCertificate: questRemoveCertificate,
    questStreakNow: questStreakNow, questNextMilestone: questNextMilestone,
    questSetRewards: questSetRewards, questSetShop: questSetShop, questPushHistory: questPushHistory,
    pfPeriodRange: pfPeriodRange, pfMonthBounds: pfMonthBounds, pfMonthRows: pfMonthRows, pfTimeline: pfTimeline,
    LISTEN_TYPES: LISTEN_TYPES,
    STATUS: STATUS,
    RATES: RATES,
    WD: WD,
    get state() { return state; },
    load: load, save: save, resetAll: resetAll, setState: setState,
    PROFILES_KEY: PROFILES_KEY, MAX_PROFILES: MAX_PROFILES, DEFAULT_PROFILE_NAME: DEFAULT_PROFILE_NAME,
    normProfileName: normProfileName, profiles: profiles, activeProfile: activeProfile,
    switchProfile: switchProfile, addProfile: addProfile, renameProfile: renameProfile,
    deleteProfile: deleteProfile,
    uid: uid, esc: esc, num: num, clamp: clamp, sum: sum, groupBy: groupBy, parseMinutes: parseMinutes,
    todayStr: todayStr, shiftDays: shiftDays, dateObj: dateObj, toDateStr: toDateStr,
    isValidIso: isValidIso, weekdayName: weekdayName, monthKey: monthKey, monthLabel: monthLabel,
    fmtDate: fmtDate, fmtDateShort: fmtDateShort, fmtMin: fmtMin, fmtMinShort: fmtMinShort,
    bookStats: bookStats, daySummary: daySummary, monthSummary: monthSummary,
    daysBetween: daysBetween, periodUpToToday: periodUpToToday,
    PRACTICE_ROWS: PRACTICE_ROWS, practiceChart: practiceChart,
    CAT_KEY: CAT_KEY, ENGLISH_KEYS: ENGLISH_KEYS, OTHER_KEYS: OTHER_KEYS,
    studyMonthly: studyMonthly, monthlyBookStats: monthlyBookStats, booksInMonth: booksInMonth,
    academicQuarters: academicQuarters, levelTable: levelTable, bookRatio: bookRatio,
    rangeSummary: rangeSummary, weekSummary: weekSummary, weekStart: weekStart,
    academicYearOf: academicYearOf, academicYearRange: academicYearRange,
    academicYearSummary: academicYearSummary, levelBreakdown: levelBreakdown,
    catalog: catalog, catalogAll: catalogEntries, searchCatalog: searchCatalog, findCatalog: findCatalog, titleKey: titleKey,
    krBestEntries: krBestEntries, krBestInfo: krBestInfo, krBestFind: krBestFind, krBestLibs: krBestLibs,
    KR_LIBS: KR_LIBS, krLibChar: krLibChar, krLibName: krLibName,
    enAudioEntries: enAudioEntries, enAudioInfo: enAudioInfo, enAudioFind: enAudioFind,
    lookupAudioMinutes: lookupAudioMinutes, fmtAudio: fmtAudio, normAudioMinutes: normAudioMinutes,
    normPageNum: normPageNum, normCoverMode: normCoverMode,
    wishItems: wishItems, wishCount: wishCount, isWished: isWished, toggleWish: toggleWish, normWish: normWish,
    titleCore: titleCore, matchCatalogMeta: matchCatalogMeta,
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
    mergeIsbnResults: mergeIsbnResults, normIsbn: normIsbn, isbnLang: isbnLang, isbn10to13: isbn10to13,
    proxySearchUrl: proxySearchUrl, parseGoogleBooks: parseGoogleBooks,
    parseOpenLibrary: parseOpenLibrary, parseNaverProxy: parseNaverProxy,
    GBOOKS_KEY_STORE: GBOOKS_KEY_STORE,
    normGBooksKey: normGBooksKey, loadGBooksKey: loadGBooksKey, saveGBooksKey: saveGBooksKey, clearGBooksKey: clearGBooksKey,
    NL_CERT_KEY: NL_CERT_KEY, NL_SEOJI_URL: NL_SEOJI_URL, NL_SEARCH_URL: NL_SEARCH_URL,
    normNlCert: normNlCert, loadNlCert: loadNlCert, saveNlCert: saveNlCert,
    nlSeojiUrl: nlSeojiUrl, nlSearchUrl: nlSearchUrl, nlAuthor: nlAuthor,
    nlPublisher: nlPublisher, nlPageCount: nlPageCount, nlTitle: nlTitle,
    nlSearchAuthor: nlSearchAuthor,
    parseNlSeoji: parseNlSeoji, parseNlSearch: parseNlSearch, sortNlRows: sortNlRows,
    mergeSearchResults: mergeSearchResults, normSearchItem: normSearchItem,
    guessLang: guessLang, cleanAuthor: cleanAuthor, isbnOf: isbnOf, stripTags: stripTags,
    addStudyBatch: addStudyBatch, addBooksForDay: addBooksForDay, saveDayBatch: saveDayBatch,
    applyStudyNote: applyStudyNote, cleanStudyHtml: cleanStudyHtml, htmlToText: htmlToText,
    normPhotoList: normPhotoList,
    EXT_INBOX_KEY: EXT_INBOX_KEY, extCategoryId: extCategoryId, normExternalRecord: normExternalRecord, normExtItems: normExtItems, extItemsHtml: extItemsHtml, fmtExtSec: fmtExtSec,
    ENJOY_AREAS: ENJOY_AREAS, extRating: extRating, isPassiveExtRecord: isPassiveExtRecord, upsertExtListening: upsertExtListening, migrateExternalListening: migrateExternalListening,
    extItemsMinutes: extItemsMinutes, extItemsRating: extItemsRating, listeningMinutesOf: listeningMinutesOf,
    parseJDVideoLines: parseJDVideoLines, fillListeningMinutesFromStudy: fillListeningMinutesFromStudy, migrateListeningMinutes: migrateListeningMinutes,
    hasPendingListeningBackfill: hasPendingListeningBackfill,
    parseLevelBookLines: parseLevelBookLines, syncStudyRecordToBooks: syncStudyRecordToBooks, migrateStudyBooks: migrateStudyBooks,
    hasPendingStudyBackfill: hasPendingStudyBackfill, upsertExtBook: upsertExtBook, upsertExtFocus: upsertExtFocus,
    videoEntries: videoEntries, videoSearch: videoSearch, videoInfo: videoInfo,
    searchCatalogSmart: searchCatalogSmart,
    CODING_AI_CAT: CODING_AI_CAT, migrateCodingAiStudy: migrateCodingAiStudy,
    importExternalStudy: importExternalStudy, readExternalInbox: readExternalInbox,
    clearExternalInbox: clearExternalInbox, parseExternalQuery: parseExternalQuery,
    importCatalogText: importCatalogText,
    booksOn: booksOn, listeningOn: listeningOn, studyOn: studyOn,
    normBook: normBook, normListening: normListening, normStudy: normStudy, normShelf: normShelf,
    normCatalog: normCatalog, normLevel: normLevel,
    buildCSV: buildCSV, buildJSON: buildJSON, buildFullJSON: buildFullJSON,
    importCSV: importCSV, importJSON: importJSON,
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
    dataCounts: dataCounts, hasRecords: hasRecords,
    FRIENDS_KEY: FRIENDS_KEY, COMPARE_PREFIX: COMPARE_PREFIX, COMPARE_SHARE_BASE: COMPARE_SHARE_BASE,
    COMPARE_MAX_BOOKS: COMPARE_MAX_BOOKS, COMPARE_BOOK_FIELDS: COMPARE_BOOK_FIELDS,
    buildComparePayload: buildComparePayload, normalizeComparePayload: normalizeComparePayload,
    compareBook: compareBook, compareEncode: compareEncode, compareDecode: compareDecode,
    compareUrl: compareUrl, compareFromUrl: compareFromUrl,
    friends: friends, saveFriend: saveFriend, removeFriend: removeFriend, saveFriends: saveFriends,
    addToShelf: addToShelf,
    b64urlOf: b64urlOf, bytesOfB64url: bytesOfB64url, utf8Bytes: utf8Bytes, bytesUtf8: bytesUtf8
  };
})(window);
