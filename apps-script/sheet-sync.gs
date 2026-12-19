/**
 * 독서기록 앱 ↔ 구글 시트 실시간 동기화 (Google Apps Script)
 *
 * 무엇을 하나요?
 *   앱(폰·PC)이 기록을 바꿀 때마다 이 스크립트에 보내고, 스크립트가 구글 시트에
 *   사람이 읽을 수 있는 표로 적어 둡니다. 앱을 새로 열면 시트의 기록을 다시 받아 갑니다.
 *   그래서 폰에서 적은 기록이 PC에도, PC에서 적은 기록이 폰에도 그대로 보입니다.
 *
 * 안전장치
 *   - 웹 앱은 '모든 사용자'로 배포해야 앱(브라우저)이 부를 수 있습니다.
 *     그래서 아래 SYNC_PIN 에 '나만 아는 암호'를 꼭 적어 주세요. 암호가 맞지 않으면
 *     아무것도 읽거나 쓰지 않습니다.
 *   - 이 파일에는 시트 주소(ID)도, 개인 기록도 들어 있지 않습니다.
 *     스크립트가 붙어 있는 시트를 스스로 찾아 씁니다(SpreadsheetApp.getActiveSpreadsheet).
 *   - 시트 공유 범위는 '이 스크립트를 붙인 시트'의 공유 설정을 그대로 따릅니다.
 *     아이 기록이라면 시트 공유를 '링크가 있는 사람(보기)' 이상으로 열어 두지 마세요.
 *
 * 준비 (3단계)
 *   1) 기록 시트를 엽니다 → 확장 프로그램 → Apps Script
 *   2) 이 파일 내용을 전부 붙여 넣고, 아래 SYNC_PIN 의 '여기에_비밀번호_입력'을
 *      나만 아는 암호로 바꿉니다(앱의 '동기화 암호'와 똑같이). 저장(Ctrl+S).
 *   3) 오른쪽 위 [배포] → [새 배포]
 *        - 유형: 웹 앱
 *        - 설명: 독서기록 동기화
 *        - 다음 사용자로 실행: 나
 *        - 액세스 권한: 모든 사용자
 *      → [배포] 후 나온 주소(.../exec)를 복사해 앱의
 *        설정·백업 → 구글 시트 실시간 동기화 → 웹 앱 주소 칸에 붙여 넣고
 *        같은 암호를 적은 뒤 [연결 시험 및 불러오기]를 누릅니다.
 *
 * 코드를 고쳤을 때
 *   [배포] → [배포 관리] → 연필 → 버전 '새 버전' → 배포해야 반영됩니다.
 *
 * 시트에 만들어지는 탭
 *   books · listening · studyLogs · shelf · catalog · settings  (사람이 읽는 표)
 *   _sync_state                                                (앱이 쓰는 원본 JSON 백업)
 *   → 이 탭들은 스크립트가 매번 새로 씁니다. 손으로 고친 내용은 다음 동기화 때 덮어써집니다.
 *     원래 쓰던 다른 탭(예: 직접 만든 기록장·요약표)은 건드리지 않습니다.
 */

var SYNC_PIN = '여기에_비밀번호_입력';   // ← 앱의 '동기화 암호'와 똑같이 바꿔 주세요
var APP_NAME = 'reading-portfolio-sync';
var STATE_TAB = '_sync_state';
var CHUNK = 40000;   // 한 칸에 넣을 수 있는 글자 수(구글 시트 한도 50,000)보다 조금 작게

/* ── 시트에 적는 칸 순서 (사람이 읽기 좋은 이름) ─────────── */

var BOOK_FIELDS = [
  ['id', '아이디'], ['lang', '언어'], ['title', '제목'], ['series', '시리즈'],
  ['author', '지은이'], ['publisher', '출판사'], ['pages', '쪽수'], ['level', '단계'],
  ['category', '영역'], ['status', '상태'], ['rating', '별점'], ['date', '날짜'], ['memo', '메모'],
  ['isbn', 'ISBN'], ['startPage', '시작쪽'], ['endPage', '끝쪽'], ['coverMode', '표지']
];
var LISTEN_FIELDS = [
  ['id', '아이디'], ['type', '종류'], ['date', '날짜'], ['title', '제목'],
  ['minutes', '시간(분)'], ['rating', '별점'], ['memo', '메모'],
  ['startPage', '시작쪽'], ['endPage', '끝쪽'], ['coverMode', '표지'], ['status', '상태']
];
var STUDY_FIELDS = [
  ['id', '아이디'], ['date', '날짜'], ['category', '영역'], ['minutes', '시간(분)'], ['memo', '메모']
];
var SHELF_FIELDS = [
  ['id', '아이디'], ['lang', '언어'], ['level', '단계'], ['category', '영역'], ['title', '제목'],
  ['author', '지은이'], ['pages', '쪽수'], ['isbn', 'ISBN'], ['audio', '오디오'], ['audioMinutes', '오디오(분)']
];
var CATALOG_FIELDS = [
  ['id', '아이디'], ['lang', '언어'], ['title', '제목'], ['series', '시리즈'], ['author', '지은이'],
  ['publisher', '출판사'], ['pages', '쪽수'], ['level', '단계'], ['category', '영역'], ['isbn', 'ISBN'],
  ['audio', '오디오'], ['audioMinutes', '오디오(분)']
];

/* ── 앱이 부르는 곳 (읽기) ─────────────────────────────
   GET  …/exec?action=pull&pin=암호
   GET  …/exec?action=pull&pin=암호&callback=함수이름   (JSONP)
   GET  …/exec?action=ping&pin=암호                    (연결 확인)                */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = callbackName_(p.callback);
  var action = String(p.action || 'pull');

  if (!pinReady_()) {
    return out_({ ok: false, code: 'setup', error: '스크립트 맨 위 SYNC_PIN 에 동기화 암호를 먼저 적어 주세요.' }, cb);
  }
  if (!pinOk_(p.pin)) {
    return out_({ ok: false, code: 'pin', error: '동기화 암호가 맞지 않아요.' }, cb);
  }

  try {
    if (action === 'ping') {
      return out_({ ok: true, app: APP_NAME, version: 1, time: now_() }, cb);
    }
    if (action !== 'pull') {
      return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, cb);
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var saved = readState_(ss);
    return out_({
      ok: true,
      app: APP_NAME,
      action: 'pull',
      hasData: !!saved,
      updatedAt: saved ? saved.updatedAt : '',
      data: saved ? saved.data : null
    }, cb);
  } catch (err) {
    return out_({
      ok: false,
      code: 'error',
      error: '시트를 읽는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, cb);
  }
}

/* ── 앱이 보내는 곳 (쓰기) ─────────────────────────────
   POST …/exec   Content-Type: text/plain;charset=utf-8
   본문: { action:"push", pin:"암호", data:{ books, listening, studyLogs, shelf, catalog, settings, updatedAt } }
   (브라우저의 CORS 사전 요청을 피하려고 text/plain 으로 받습니다)          */

function doPost(e) {
  var body = postBody_(e);
  if (!body) {
    return out_({ ok: false, code: 'body', error: '보낸 내용을 읽지 못했어요.' }, '');
  }
  if (!pinReady_()) {
    return out_({ ok: false, code: 'setup', error: '스크립트 맨 위 SYNC_PIN 에 동기화 암호를 먼저 적어 주세요.' }, '');
  }
  if (!pinOk_(body.pin)) {
    return out_({ ok: false, code: 'pin', error: '동기화 암호가 맞지 않아요.' }, '');
  }
  if (String(body.action || '') !== 'push') {
    return out_({ ok: false, code: 'action', error: '알 수 없는 요청이에요.' }, '');
  }

  var data = body.data;
  if (!data || typeof data !== 'object') {
    return out_({ ok: false, code: 'body', error: '저장할 기록이 비어 있어요.' }, '');
  }

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var updatedAt = writeState_(ss, data);
    return out_({
      ok: true,
      app: APP_NAME,
      action: 'push',
      updatedAt: updatedAt,
      counts: countsOf_(data)
    }, '');
  } catch (err) {
    return out_({
      ok: false,
      code: 'error',
      error: '시트에 저장하는 중 문제가 생겼어요: ' + String((err && err.message) || err).slice(0, 140)
    }, '');
  }
}

/* ── 암호 ─────────────────────────────────────────── */

// 스크립트 속성(SYNC_PIN)이 있으면 그쪽을 먼저 쓴다 (코드를 안 고치고 암호를 바꿀 수 있게)
function pin_() {
  var fromProps = '';
  try {
    fromProps = PropertiesService.getScriptProperties().getProperty('SYNC_PIN') || '';
  } catch (err) { fromProps = ''; }
  return String(fromProps || SYNC_PIN || '');
}

function pinReady_() {
  var p = pin_();
  return !!p && p.indexOf('여기에') !== 0;
}

function pinOk_(v) {
  return pinReady_() && String(v == null ? '' : v) === pin_();
}

/* ── 쓰기 ─────────────────────────────────────────── */

function writeState_(ss, data) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    throw new Error('다른 곳에서 동시에 저장하고 있어요. 잠시 뒤 다시 시도해 주세요.');
  }
  try {
    var updatedAt = String(data.updatedAt || now_());
    writeTab_(ss, 'books', BOOK_FIELDS, data.books || []);
    writeTab_(ss, 'listening', LISTEN_FIELDS, data.listening || []);
    writeTab_(ss, 'studyLogs', STUDY_FIELDS, data.studyLogs || data.study || []);
    writeTab_(ss, 'shelf', SHELF_FIELDS, data.shelf || []);
    writeTab_(ss, 'catalog', CATALOG_FIELDS, data.catalog || []);
    writeSettings_(ss, data.settings || {});
    writeStateTab_(ss, data, updatedAt);
    return updatedAt;
  } finally {
    lock.releaseLock();
  }
}

function writeTab_(ss, name, fields, list) {
  var sheet = tab_(ss, name);
  sheet.clearContents();
  var head = fields.map(function (f) { return f[1]; });
  var rows = [head];
  (list || []).forEach(function (item) {
    if (!item) return;
    rows.push(fields.map(function (f) { return cellText_(f[0], item[f[0]]); }));
  });
  sheet.getRange(1, 1, rows.length, head.length).setValues(rows);
  sheet.setFrozenRows(1);
  return rows.length - 1;
}

function writeSettings_(ss, settings) {
  var sheet = tab_(ss, 'settings');
  sheet.clearContents();
  var rows = [
    ['항목', '값', '설명'],
    ['goalKo', Number(settings.goalKo) || 300, '한글책 목표(권)'],
    ['goalEn', Number(settings.goalEn) || 1000, '영어책 목표(권)'],
    ['profile', String(settings.profile || ''), '앱에 표시할 이름(선택)']
  ];
  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  sheet.setFrozenRows(1);
}

// 앱이 그대로 되살릴 수 있는 원본 JSON — 긴 글은 여러 줄로 나눠 적는다
function writeStateTab_(ss, data, updatedAt) {
  var sheet = tab_(ss, STATE_TAB);
  sheet.clearContents();
  var text = JSON.stringify(data);
  sheet.getRange(1, 1, 1, 3).setValues([['reading-portfolio-sync', updatedAt, text.length]]);
  var chunks = [];
  for (var i = 0; i < text.length; i += CHUNK) chunks.push([text.slice(i, i + CHUNK)]);
  if (!chunks.length) chunks.push(['']);
  sheet.getRange(2, 1, chunks.length, 1).setValues(chunks);
  var extra = sheet.getLastRow() - (chunks.length + 1);
  if (extra > 0) sheet.getRange(chunks.length + 2, 1, extra, 1).clearContent();
}

/* ── 읽기 ─────────────────────────────────────────── */

function readState_(ss) {
  var backup = readStateTab_(ss);
  if (backup && backup.data) return backup;

  // 백업 탭이 없거나 망가졌으면 사람이 보는 표에서 다시 만든다
  var books = readTab_(ss, 'books', BOOK_FIELDS);
  var listening = readTab_(ss, 'listening', LISTEN_FIELDS);
  var study = readTab_(ss, 'studyLogs', STUDY_FIELDS);
  var shelf = readTab_(ss, 'shelf', SHELF_FIELDS);
  var catalog = readTab_(ss, 'catalog', CATALOG_FIELDS);
  if (!books.length && !listening.length && !study.length && !shelf.length && !catalog.length) return null;

  var settings = readSettings_(ss);
  var data = {
    app: 'reading-portfolio',
    version: 1,
    updatedAt: backup ? backup.updatedAt || '' : '',
    settings: settings,
    books: books,
    listening: listening,
    studyLogs: study,
    shelf: shelf,
    catalog: catalog
  };
  return { updatedAt: data.updatedAt, data: data };
}

function readStateTab_(ss) {
  var sheet = ss.getSheetByName(STATE_TAB);
  if (!sheet) return null;
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var head = sheet.getRange(1, 1, 1, 3).getValues()[0];
  if (String(head[0]) !== 'reading-portfolio-sync') return null;
  var updatedAt = String(head[1] || '');
  var total = Number(head[2]) || 0;
  var parts = sheet.getRange(2, 1, last - 1, 1).getValues();
  var text = parts.map(function (r) { return String(r[0] || ''); }).join('');
  if (total && text.length > total) text = text.slice(0, total);
  try {
    var data = JSON.parse(text);
    if (!data || typeof data !== 'object') return null;
    return { updatedAt: updatedAt || String(data.updatedAt || ''), data: data };
  } catch (err) {
    return null;
  }
}

function readTab_(ss, name, fields) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return [];
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var values = sheet.getRange(1, 1, last, fields.length).getValues();
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var item = {};
    var any = false;
    for (var j = 0; j < fields.length; j++) {
      var key = fields[j][0];
      var v = row[j];
      if (key === 'lang') v = langOf_(v);
      else if (key === 'status') v = statusOf_(v);
      else if (key === 'type') v = typeOf_(v);
      else if (key === 'audio') v = /^(o|on|y|yes|v|1|true|있음|오디오|유|🎧)$/i.test(String(v == null ? '' : v).trim()) ? true : '';
      else if (key === 'pages' || key === 'minutes' || key === 'rating' || key === 'startPage' || key === 'endPage' || key === 'audioMinutes') v = Math.round(num_(v));
      else if (key === 'date') v = String(v == null ? '' : v).slice(0, 10);
      else v = String(v == null ? '' : v);
      item[key] = v;
      if (v !== '' && v !== 0) any = true;
    }
    if (any) out.push(item);
  }
  return out;
}

function readSettings_(ss) {
  var sheet = ss.getSheetByName('settings');
  var out = { goalKo: 300, goalEn: 1000, profile: '' };
  if (!sheet || sheet.getLastRow() < 2) return out;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  values.forEach(function (row) {
    var k = String(row[0] || '');
    if (k === 'goalKo') out.goalKo = Math.max(1, Math.round(num_(row[1]) || 300));
    if (k === 'goalEn') out.goalEn = Math.max(1, Math.round(num_(row[1]) || 1000));
    if (k === 'profile') out.profile = String(row[1] || '').slice(0, 40);
  });
  return out;
}

/* ── 작은 도우미 ──────────────────────────────────── */

function tab_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function countsOf_(data) {
  return {
    books: (data.books || []).length,
    listening: (data.listening || []).length,
    study: (data.studyLogs || data.study || []).length,
    shelf: (data.shelf || []).length,
    catalog: (data.catalog || []).length
  };
}

function cellText_(key, v) {
  if (key === 'lang') return v === 'en' ? '영어책' : (v === 'ko' ? '한글책' : '');
  if (key === 'status') return v === 'reading' ? '읽는중' : (v === 'done' ? '완료' : '');
  if (key === 'type') return v === 'passive' ? '흘려듣기' : (v === 'focus' ? '집중듣기' : '');
  if (key === 'audio') return v ? 'O' : '';
  if (v === null || v === undefined) return '';
  return v;
}

function langOf_(v) {
  var s = String(v == null ? '' : v);
  if (/영어|english|^en$/i.test(s)) return 'en';
  if (/한글|국어|korean|^ko$/i.test(s)) return 'ko';
  return '';
}

function statusOf_(v) {
  var s = String(v == null ? '' : v);
  if (/읽는|중$/.test(s) && !/완료/.test(s)) return 'reading';
  if (/완료|done/i.test(s)) return 'done';
  return '';
}

function typeOf_(v) {
  var s = String(v == null ? '' : v);
  if (/흘려|passive/i.test(s)) return 'passive';
  if (/집중|focus/i.test(s)) return 'focus';
  return '';
}

function num_(v) {
  var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : 0;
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
    try { return { action: p.action || 'push', pin: p.pin, data: JSON.parse(p.data) }; } catch (err) { return null; }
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

/* ── 편집기에서 바로 확인하기 ─────────────────────── */

function test() {
  var log = [];
  log.push('암호가 정해졌나요? ' + (pinReady_() ? '예' : '아니요 — SYNC_PIN 을 바꿔 주세요'));
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  log.push('시트: ' + (ss ? ss.getName() : '없음'));
  var saved = ss ? readState_(ss) : null;
  if (saved) {
    log.push('저장된 기록: ' + JSON.stringify(countsOf_(saved.data)));
    log.push('마지막 저장 시각: ' + saved.updatedAt);
  } else {
    log.push('아직 동기화된 기록이 없습니다. 앱에서 [연결 시험 및 불러오기]를 눌러 보세요.');
  }
  Logger.log(log.join('\n'));
}

// 탭과 머리글만 미리 만들어 두고 싶을 때 한 번 실행
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  writeTab_(ss, 'books', BOOK_FIELDS, []);
  writeTab_(ss, 'listening', LISTEN_FIELDS, []);
  writeTab_(ss, 'studyLogs', STUDY_FIELDS, []);
  writeTab_(ss, 'shelf', SHELF_FIELDS, []);
  writeTab_(ss, 'catalog', CATALOG_FIELDS, []);
  writeSettings_(ss, { goalKo: 300, goalEn: 1000, profile: '' });
  Logger.log('탭과 머리글을 만들었습니다. 이제 배포하고 앱에서 연결해 보세요.');
}
