/**
 * 공용 책 사전 (Shared Book Catalog) — 구글 앱스 스크립트
 * ------------------------------------------------------------------
 * 무엇을 하나요?
 *   독서기록 앱(https://jamsusim.github.io/reading-portfolio/)을 쓰는 사람들이
 *   책의 '정보'만 서로 나누는 공개 책 목록입니다. 앱의 제목 자동완성이 여기서
 *   받은 목록으로 제목·지은이·쪽수·단계·영역을 채워 줍니다.
 *
 * 올라가는 것 (이 일곱 가지만 · 다른 칸은 아예 받지 않습니다)
 *   종류(ko/en) · 제목 · 지은이 · 쪽수 · 단계 · 영역 · ISBN(선택)
 *
 * 절대 올라가지 않는 것
 *   읽은 날짜 · 별점 · 메모 · 아이 이름 · 사용자 정보 · 독서 기록 · 출판사 · 시리즈
 *   → 스크립트가 위 여섯 칸 말고는 읽지도 쓰지도 않습니다.
 *
 * 준비 (3단계)
 *   1) 새 구글 시트를 만들고 이름을 '공용 책 사전'으로 바꿉니다.
 *      (받은 '공용책사전_초기목록.csv'를 열어 전체 복사 → 시트 A1에 붙여 넣으면
 *       책 목록이 한 번에 들어갑니다. 머리글까지 그대로 덮어써도 괜찮습니다.)
 *   2) 시트에서 확장 프로그램 → Apps Script → 이 파일 내용을 전부 붙여 넣고 저장.
 *      시트에 catalog 탭이나 머리글이 없으면 첫 저장 요청 때 자동으로 만듭니다.
 *      (편집기에서 setup()을 한 번 실행해도 됩니다.)
 *   3) 오른쪽 위 [배포] → [새 배포]
 *        - 유형: 웹 앱
 *        - 다음 사용자로 실행: 나
 *        - 액세스 권한: 모든 사용자
 *      → 나온 주소(.../exec)를 앱의 설정·백업 → 🌐 공용 책 사전 에 붙여 넣습니다.
 *
 * 코드를 고쳤을 때
 *   [배포] → [배포 관리] → 연필 → 버전 '새 버전' → 배포해야 반영됩니다.
 *
 * 앱이 부르는 곳
 *   GET  …/exec?action=list                전체 목록 (60초 캐시)
 *   GET  …/exec?action=list&q=구름          제목·지은이로 찾기
 *   GET  …/exec?action=ping                연결 확인
 *   GET  …/exec?action=list&callback=함수   (JSONP)
 *   POST …/exec   Content-Type: text/plain;charset=utf-8
 *        { action:'contribute', item:{ kind, title, author, pages, level, category, isbn } }
 *        { action:'bulk', items:[ {…}, {…} ] }        (한 번에 여러 권 · CSV 붙여넣기 대신)
 *
 * 같은 책은 (종류 + 제목)으로 하나만 남깁니다. 이미 있는 책이면 비어 있던 칸만
 * 채우고, 새로 채운 정보가 있을 때만 기여수를 1 올립니다. 그래서 같은 책을 여러 번
 * 저장해도 기여수가 부풀지 않습니다.
 */

var APP_NAME = 'reading-portfolio-catalog';
var CATALOG_TAB = 'catalog';
var CACHE_PREFIX = 'rpcatalog1_';
var CACHE_SECONDS = 60;        // 목록은 60초 동안 캐시해서 시트 읽기 한도를 아낍니다
var CACHE_CHUNK = 80000;       // CacheService 값 하나는 100KB까지라 나눠 담습니다
var MAX_TITLE = 120;
var MAX_AUTHOR = 60;
var MAX_PAGES = 5000;
var MAX_BULK = 2000;

/* ── 시트 칸 ───────────────────────────────────────────────
   id | 종류(ko/en) | 제목 | 지은이 | 쪽수 | 단계 | 영역 | 기여수 | 수정시각 | ISBN
   ISBN은 맨 뒤에 붙인다 — 예전 9칸 시트는 머리글 이름으로 찾으므로 그대로 쓸 수 있다. */

var FIELDS = ['id', 'kind', 'title', 'author', 'pages', 'level', 'category', 'contributions', 'updatedAt', 'isbn'];

var HEADER_LABELS = {
  id: 'id', kind: '종류', title: '제목', author: '지은이', pages: '쪽수',
  level: '단계', category: '영역', contributions: '기여수', updatedAt: '수정시각', isbn: 'ISBN'
};

// 머리글은 사람이 고쳐도 알아보게 여러 이름을 받아 줍니다
var HEADER_ALIASES = {
  id: ['id', '아이디'],
  kind: ['종류', '언어', '구분', 'kind', 'lang'],
  title: ['제목', '책제목', '도서명', 'title'],
  author: ['지은이', '저자', '작가', 'author'],
  pages: ['쪽수', '페이지', '쪽', 'pages', 'page'],
  level: ['단계', '레벨', 'level'],
  category: ['영역', '분류', '카테고리', '장르', 'category'],
  contributions: ['기여수', '기여', 'contributions', 'count'],
  updatedAt: ['수정시각', '수정일시', '수정', 'updatedat', 'updated'],
  isbn: ['isbn', '국제표준도서번호', '도서번호', 'isbn13', 'isbn10']
};

var CATEGORIES = ['창작', '사회', '과학', '수학', '인문/역사', '리더스북', '챕터북', '기타'];

/* ── 읽기 (앱이 목록을 받아 갈 때) ─────────────────────── */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = callbackName_(p.callback);
  try {
    var action = String(p.action || 'list');
    if (action === 'ping') {
      return out_({ ok: true, app: APP_NAME, version: 1, time: now_() }, cb);
    }
    if (action !== 'list') {
      return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, cb);
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return out_({ ok: false, code: 'setup', error: '이 스크립트를 공용 책 사전 시트에 붙여 주세요.' }, cb);
    }
    // 읽기 요청에서는 시트를 만들지 않는다 (아직 준비가 안 됐으면 빈 목록으로 답한다)
    if (!ss.getSheetByName(CATALOG_TAB)) {
      return out_({
        ok: true, app: APP_NAME, action: 'list', count: 0, items: [], empty: true,
        hint: '시트에 catalog 탭이 아직 없어요. 앱스 스크립트 편집기에서 setup()을 한 번 실행해 주세요.'
      }, cb);
    }

    var all = cachedCatalog_(ss);
    var q = String(p.q == null ? '' : p.q).slice(0, 80);
    var items = q ? filterByQuery_(all, q) : all;
    var limit = Math.round(num_(p.limit)) || 0;
    if (limit > 0 && items.length > limit) items = items.slice(0, limit);
    return out_({
      ok: true, app: APP_NAME, action: 'list',
      count: items.length, total: all.length, items: items, cachedAt: now_()
    }, cb);
  } catch (err) {
    return out_({
      ok: false, code: 'error',
      error: '책 목록을 읽는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, cb);
  }
}

/* ── 쓰기 (앱이 책 정보를 보낼 때) ─────────────────────── */

function doPost(e) {
  var body = postBody_(e);
  if (!body) {
    return out_({ ok: false, code: 'body', error: '보낸 내용을 읽지 못했어요.' }, '');
  }
  try {
    var action = String(body.action || '');
    if (action !== 'contribute' && action !== 'bulk') {
      return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, '');
    }
    var list = action === 'bulk' ? body.items : [body.item];
    if (!isArray_(list)) list = [];
    if (!list.length) {
      return out_({ ok: false, code: 'empty', error: '보낼 책 정보가 없어요.' }, '');
    }
    if (list.length > MAX_BULK) list = list.slice(0, MAX_BULK);

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) {
      return out_({ ok: false, code: 'busy', error: '지금 다른 사람이 저장 중이에요. 잠시 뒤 다시 보내 주세요.' }, '');
    }
    try {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      if (!ss) {
        return out_({ ok: false, code: 'setup', error: '이 스크립트를 공용 책 사전 시트에 붙여 주세요.' }, '');
      }
      var layout = layout_(ss);
      var existing = readAll_(layout);
      var index = {};
      for (var i = 0; i < existing.length; i++) {
        var k = dedupeKey_(existing[i]);
        if (k && !index[k]) index[k] = existing[i];
      }

      var out = { added: 0, filled: 0, duplicates: 0, skipped: 0 };
      var results = [];
      for (var j = 0; j < list.length; j++) {
        var r = upsert_(layout, index, list[j], out);
        results.push(r);
      }
      clearCache_();

      var res = {
        ok: true, app: APP_NAME, action: action,
        added: out.added, filled: out.filled, duplicates: out.duplicates, skipped: out.skipped,
        results: results
      };
      if (action === 'contribute') {
        var first = results[0] || {};
        res.duplicate = !!first.duplicate;
        res.filled = first.filled ? 1 : 0;
        res.item = first.item || null;
        res.error = first.ok ? '' : String(first.error || '');
      }
      return out_(res, '');
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return out_({
      ok: false, code: 'error',
      error: '책 정보를 저장하는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, '');
  }
}

/* 한 권 저장 — 없으면 새 줄, 있으면 비어 있던 칸만 채운다 */
function upsert_(layout, index, raw, counts) {
  var item = cleanItem_(raw);
  if (!item) {
    counts.skipped += 1;
    return { ok: false, code: 'item', error: '제목이 비었거나 120자를 넘어 담지 못했어요.' };
  }
  var key = dedupeKey_(item);
  var found = index[key];
  var now = now_();

  if (!found) {
    item.id = item.id || idFor_(key);
    item.contributions = 1;
    item.updatedAt = now;
    var row = Math.max(layout.sheet.getLastRow(), 1) + 1;
    item.row = row;
    layout.sheet.getRange(row, 1, 1, layout.width).setValues([rowValues_(item, layout.width, layout.map)]);
    index[key] = item;
    counts.added += 1;
    return { ok: true, duplicate: false, filled: true, item: publicItem_(item) };
  }

  // 이미 있는 책 — 비어 있던 칸만 채운다 (사용자가 적은 값을 덮지 않는다)
  var filled = false;
  ['author', 'level', 'category', 'isbn'].forEach(function (f) {
    if (!found[f] && item[f]) { found[f] = item[f]; filled = true; }
  });
  if (!found.pages && item.pages) { found.pages = item.pages; filled = true; }

  if (!filled) {
    counts.duplicates += 1;
    return { ok: true, duplicate: true, filled: false, item: publicItem_(found) };
  }
  found.contributions = Math.max(0, Math.round(Number(found.contributions) || 0)) + 1;
  found.updatedAt = now;
  layout.sheet.getRange(found.row, 1, 1, layout.width)
    .setValues([rowValues_(found, layout.width, layout.map)]);
  counts.filled += 1;
  return { ok: true, duplicate: true, filled: true, item: publicItem_(found) };
}

/* ── 시트 읽고 쓰기 ───────────────────────────────────── */

function layout_(ss) {
  var sh = ss.getSheetByName(CATALOG_TAB);
  if (!sh) sh = ss.insertSheet(CATALOG_TAB);

  var lastCol = 0;
  try { lastCol = Number(sh.getLastColumn()) || 0; } catch (e) { lastCol = 0; }
  var cols = Math.max(lastCol, FIELDS.length, 1);
  var header = sh.getRange(1, 1, 1, cols).getValues()[0] || [];

  var map = {};
  var used = 0;
  for (var i = 0; i < header.length; i++) {
    var v = String(header[i] == null ? '' : header[i]);
    if (v === '') continue;
    used = i + 1;
    var key = headerKey_(v);
    if (key && !map[key]) map[key] = i + 1;
  }

  var next = used + 1;
  var need = [];
  for (var j = 0; j < FIELDS.length; j++) {
    var f = FIELDS[j];
    if (!map[f]) { map[f] = next++; need.push(f); }
  }
  var width = Math.max(cols, next - 1, 1);
  if (need.length) {
    var labels = [];
    for (var n = 0; n < need.length; n++) labels.push(HEADER_LABELS[need[n]]);
    sh.getRange(1, map[need[0]], 1, need.length).setValues([labels]);
  }
  try { sh.setFrozenRows(1); } catch (e) {}

  return { sheet: sh, map: map, width: width };
}

function readAll_(layout) {
  var last = layout.sheet.getLastRow();
  if (last < 2) return [];
  var values = layout.sheet.getRange(2, 1, last - 1, layout.width).getValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var item = itemFromRow_(values[i], layout.map);
    if (!item.title) continue;
    item.row = i + 2;
    item.raw = values[i].slice(0);   // 사람이 덧붙인 칸을 지우지 않도록 원래 줄을 기억해 둔다
    out.push(item);
  }
  return out;
}

function itemFromRow_(row, map) {
  function cell(k) {
    var c = map[k];
    return c ? row[c - 1] : '';
  }
  var title = cleanText_(cell('title'), MAX_TITLE);
  var kind = kindOf_(cell('kind'));
  if (!kind && title) kind = /[\uAC00-\uD7A3]/.test(title) ? 'ko' : 'en';
  kind = kind || 'ko';
  return {
    id: cleanText_(cell('id'), 40) || idFor_(kind + '|' + titleKey_(title)),
    kind: kind,
    title: title,
    author: cleanText_(cell('author'), MAX_AUTHOR),
    pages: cleanPages_(cell('pages')),
    isbn: cleanIsbn_(cell('isbn')),
    level: cleanLevel_(cell('level'), kind),
    category: cleanCategory_(cell('category')),
    contributions: Math.max(0, Math.round(num_(cell('contributions')))),
    updatedAt: iso_(cell('updatedAt'))
  };
}

function rowValues_(item, width, map) {
  var row = [];
  for (var i = 0; i < width; i++) {
    var keep = item.raw && item.raw[i];
    row.push(keep === undefined || keep === null ? '' : keep);
  }
  for (var j = 0; j < FIELDS.length; j++) {
    var k = FIELDS[j];
    var c = map[k];
    if (!c) continue;
    if (k === 'pages') row[c - 1] = Math.max(0, Math.round(Number(item.pages) || 0));
    else if (k === 'contributions') row[c - 1] = Math.max(0, Math.round(Number(item.contributions) || 0));
    else if (k === 'kind') row[c - 1] = item.kind === 'en' ? 'en' : 'ko';
    else row[c - 1] = item[k] == null ? '' : item[k];
  }
  return row;
}

/* ── 캐시 (60초) ────────────────────────────────────────
   사람들이 많이 쓰면 시트 읽기 한도에 걸리므로, 목록 전체를 조각내어 담아 둡니다. */

function cachedCatalog_(ss) {
  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }

  if (cache) {
    try {
      var meta = cache.get(CACHE_PREFIX + 'meta');
      var n = Number(meta) || 0;
      if (n > 0) {
        var parts = [];
        var ok = true;
        for (var i = 0; i < n; i++) {
          var part = cache.get(CACHE_PREFIX + 'p' + i);
          if (part == null) { ok = false; break; }
          parts.push(part);
        }
        if (ok) {
          var parsed = JSON.parse(parts.join(''));
          if (isArray_(parsed)) return parsed;
        }
      }
    } catch (e) { /* 캐시가 깨졌으면 새로 읽는다 */ }
  }

  var items = [];
  var rows = readAll_(layout_(ss));
  for (var r = 0; r < rows.length; r++) items.push(publicItem_(rows[r]));

  if (cache) {
    try {
      var text = JSON.stringify(items);
      var chunks = [];
      for (var s = 0; s < text.length; s += CACHE_CHUNK) chunks.push(text.slice(s, s + CACHE_CHUNK));
      if (chunks.length && chunks.length < 40) {
        var put = {};
        for (var c = 0; c < chunks.length; c++) put[CACHE_PREFIX + 'p' + c] = chunks[c];
        put[CACHE_PREFIX + 'meta'] = String(chunks.length);
        cache.putAll(put, CACHE_SECONDS);
      }
    } catch (e) { /* 캐시 저장은 실패해도 괜찮다 */ }
  }
  return items;
}

function clearCache_() {
  try {
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get(CACHE_PREFIX + 'meta')) || 0;
    var keys = [CACHE_PREFIX + 'meta'];
    for (var i = 0; i < n + 2; i++) keys.push(CACHE_PREFIX + 'p' + i);
    cache.removeAll(keys);
  } catch (e) { /* 무시 */ }
}

/* ── 앱이 받는 모양 ────────────────────────────────────
   내부 칸(row 등)은 빼고, 약속한 여섯 칸과 기여수·수정시각만 보낸다 */

function publicItem_(item) {
  return {
    id: item.id || '',
    kind: item.kind === 'en' ? 'en' : 'ko',
    title: item.title || '',
    author: item.author || '',
    pages: Math.max(0, Math.round(Number(item.pages) || 0)),
    isbn: item.isbn || '',
    level: item.level || '',
    category: item.category || '',
    contributions: Math.max(0, Math.round(Number(item.contributions) || 0)),
    updatedAt: item.updatedAt || ''
  };
}

function filterByQuery_(items, q) {
  var key = titleKey_(q);
  if (!key) return items;
  var out = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (String(it.title || '').toLowerCase().indexOf(String(q).toLowerCase().trim()) >= 0 ||
        titleKey_(it.title).indexOf(key) >= 0 ||
        (it.author && String(it.author).toLowerCase().indexOf(String(q).toLowerCase().trim()) >= 0)) {
      out.push(it);
    }
  }
  return out;
}

/* ── 값 다듬기 (여기서 여섯 칸 밖의 값은 모두 버린다) ─────── */

function cleanItem_(raw) {
  if (!raw || typeof raw !== 'object') return null;
  // 제목은 다듬기 전 길이로 검사한다 (넘치면 잘라 담지 않고 거절)
  var rawTitle = String(raw.title == null ? '' : raw.title).replace(/\s+/g, ' ').trim();
  if (!rawTitle || rawTitle.length > MAX_TITLE) return null;
  var title = cleanText_(rawTitle, MAX_TITLE);
  if (!title) return null;
  var kind = kindOf_(raw.kind || raw.lang);
  if (!kind) kind = /[\uAC00-\uD7A3]/.test(title) ? 'ko' : 'en';
  return {
    kind: kind,
    title: title,
    author: cleanText_(raw.author, MAX_AUTHOR),
    pages: cleanPages_(raw.pages),
    isbn: cleanIsbn_(raw.isbn),
    level: cleanLevel_(raw.level, kind),
    category: cleanCategory_(raw.category),
    contributions: 0,
    updatedAt: ''
  };
}

function cleanText_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.slice(0, max || 200);
}

function cleanPages_(v) {
  if (v == null || v === '') return 0;
  var n = Math.round(num_(v));
  if (!isFinite(n) || n < 0 || n > MAX_PAGES) return 0;
  return n;
}

// ISBN — 하이픈·공백을 빼고 숫자와 맨 끝의 X만. 10자리·13자리가 아니면 빈 칸
function cleanIsbn_(v) {
  var s = String(v == null ? '' : v).toUpperCase().replace(/[^0-9X]/g, '');
  if (s.length !== 10 && s.length !== 13) return '';
  if (s.length === 13) return s.indexOf('X') >= 0 ? '' : s;
  return (s.indexOf('X') >= 0 && s.indexOf('X') !== 9) ? '' : s;
}

function cleanLevel_(v, kind) {
  var s = String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '');
  if (!s) return '';
  var m = s.match(/^(JK|J)?0*(\d{1,2})$/);
  if (!m) return '';
  var n = Number(m[2]);
  if (!isFinite(n) || n > 10) return '';
  var prefix = m[1] || (kind === 'en' ? 'JK' : 'J');
  if (prefix === 'JK' && n === 0) return '';
  if (kind === 'en' && prefix === 'J') prefix = 'JK';
  if (kind === 'ko' && prefix === 'JK') prefix = 'J';
  if (kind === 'en' && n === 0) return '';
  return prefix + n;
}

function cleanCategory_(v) {
  var s = String(v == null ? '' : v).replace(/\s+/g, '');
  if (!s) return '';
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].replace(/\s+/g, '') === s) return CATEGORIES[i];
  }
  if (s === '인문역사' || s === '역사') return '인문/역사';
  if (s === '리더스') return '리더스북';
  if (s === '챕터') return '챕터북';
  return '';
}

function kindOf_(v) {
  var s = String(v == null ? '' : v);
  if (/영어|english|^en$/i.test(s)) return 'en';
  if (/한글|국어|korean|^ko$/i.test(s)) return 'ko';
  return '';
}

// 띄어쓰기·문장부호를 빼고 비교 ('구름을 먹은 고양이' = '구름을먹은고양이')
function titleKey_(t) {
  return String(t == null ? '' : t).toLowerCase()
    .replace(/[「」『』\[\](){}<>·・:;,.!?'"~\-]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function dedupeKey_(item) {
  var k = titleKey_(item && item.title);
  if (!k) return '';
  return (item.kind === 'en' ? 'en' : 'ko') + '|' + k;
}

// 제목이 같으면 늘 같은 id 가 나오도록 (시트에 id가 비어 있어도 됨)
function idFor_(key) {
  var h = 0;
  var s = String(key || '');
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647;
  return 'sc_' + h.toString(36);
}

/* ── 작은 도우미 ─────────────────────────────────────── */

var ALIAS_LOOKUP = (function () {
  var m = {};
  for (var i = 0; i < FIELDS.length; i++) {
    var k = FIELDS[i];
    var list = HEADER_ALIASES[k] || [];
    for (var j = 0; j < list.length; j++) m[normLabel_(list[j])] = k;
  }
  return m;
})();

function normLabel_(v) {
  return String(v == null ? '' : v).replace(/[\s_()\[\].]/g, '').toLowerCase();
}

function headerKey_(v) {
  return ALIAS_LOOKUP[normLabel_(v)] || '';
}

function num_(v) {
  var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : 0;
}

function isArray_(v) {
  return Object.prototype.toString.call(v) === '[object Array]';
}

function iso_(v) {
  if (v instanceof Date) {
    try { return v.toISOString(); } catch (e) { return ''; }
  }
  return String(v == null ? '' : v).slice(0, 32);
}

function now_() { return new Date().toISOString(); }

function callbackName_(v) {
  var s = String(v == null ? '' : v).replace(/[^A-Za-z0-9_$.]/g, '');
  return s ? s : '';
}

function postBody_(e) {
  var raw = (e && e.postData && e.postData.contents) || '';
  if (raw) {
    try { return JSON.parse(raw); } catch (err) { return null; }
  }
  // 폼으로 보낸 경우(드문 길)도 받아 준다
  var p = (e && e.parameter) || {};
  if (p.data) {
    try { return { action: p.action || 'contribute', item: JSON.parse(p.data) }; } catch (err) { return null; }
  }
  return null;
}

function out_(obj, cb) {
  var text = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + text + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}

/* ── 편집기에서 바로 확인하기 ─────────────────────────── */

// 탭·머리글을 미리 만들어 두고 싶을 때 한 번 실행
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) { Logger.log('공용 책 사전 시트에 붙인 스크립트에서 실행해 주세요.'); return; }
  var layout = layout_(ss);
  clearCache_();
  Logger.log('catalog 탭과 머리글을 준비했습니다. 이제 배포하고 앱의 [설정·백업 → 공용 책 사전]에 주소를 넣어 보세요.');
}

// 목록을 지우고 처음부터 다시 만들 때 (되돌릴 수 없습니다)
function clearCatalog() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return;
  var sh = ss.getSheetByName(CATALOG_TAB);
  if (!sh) return;
  var layout = layout_(ss);
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, layout.width).clearContent();
  }
  clearCache_();
  Logger.log('catalog 탭의 책 목록을 비웠습니다 (머리글은 남겨 두었습니다).');
}

function test() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) { Logger.log('공용 책 사전 시트에 붙인 스크립트에서 실행해 주세요.'); return; }
  var sh = ss.getSheetByName(CATALOG_TAB);
  if (!sh) {
    Logger.log('catalog 탭이 아직 없습니다. setup()을 먼저 실행해 주세요.');
    return;
  }
  var items = readAll_(layout_(ss));
  var cats = {};
  var withPages = 0;
  for (var i = 0; i < items.length; i++) {
    cats[items[i].category || '(없음)'] = (cats[items[i].category || '(없음)'] || 0) + 1;
    if (items[i].pages) withPages++;
  }
  Logger.log('책 ' + items.length + '권 · 쪽수 있는 책 ' + withPages + '권\n영역별: ' + JSON.stringify(cats));
  Logger.log('개인정보 확인 — 이 스크립트는 종류·제목·지은이·쪽수·단계·영역만 저장합니다 (날짜·메모·이름 없음).');
}
