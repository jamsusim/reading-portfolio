/**
 * 네이버 책 검색 → 독서기록 앱 연결용 프록시 (Google Apps Script)
 *
 * 왜 필요한가요?
 *   네이버 책 검색 API는 브라우저에서 바로 부를 수 없고(보안 정책), Client Secret을
 *   웹페이지에 넣으면 누구나 볼 수 있습니다. 그래서 이 스크립트가 대신 네이버에 물어보고
 *   결과만 돌려줍니다. 앱에는 이 스크립트의 주소만 넣습니다.
 *
 * 준비
 *   1) https://developers.naver.com/apps/#/register 에서 애플리케이션 등록
 *      - 사용 API: '검색'
 *      - 서비스 환경: WEB (URL은 https://jamsusim.github.io)
 *   2) 발급된 Client ID / Client Secret 을 아래 두 줄에 붙여 넣기
 *   3) 저장(Ctrl+S)
 *
 * 배포
 *   4) 오른쪽 위 [배포] → [새 배포]
 *      - 유형: 웹 앱
 *      - 설명: 독서기록 책 검색
 *      - 다음 사용자로 실행: 나
 *      - 액세스 권한: 모든 사용자
 *   5) [배포] 후 나온 웹 앱 URL(.../exec)을 복사
 *
 * 앱에 연결
 *   6) 독서기록 앱 → 설정·백업 → 인터넷 책 검색 연결 → 주소 칸에 붙여 넣기 → 저장 → 연결 시험
 *
 * 코드를 고쳤을 때는 [배포] → [배포 관리] → 연필 → 버전 '새 버전' → 배포 해야 반영됩니다.
 *
 * ⚠️ Client ID / Secret 은 이 저장소(공개) 파일에 넣지 마세요. 아래 두 줄은 비워 둔 채로 두고,
 *    실제 키는 구글 앱스 스크립트 편집기 안에서만 채우세요.
 * ?callback=이름 으로 부르면 JSONP로도 답합니다(앱이 필요할 때만 사용).
 */

var CLIENT_ID = '여기에_Client_ID';
var CLIENT_SECRET = '여기에_Client_Secret';
var DISPLAY = 8;   // 한 번에 받아 올 책 수 (최대 100)

function doGet(e) {
  var p = (e && e.parameter) || {};
  var q = p.q ? String(p.q) : '';
  var cb = p.callback ? String(p.callback).replace(/[^A-Za-z0-9_$.]/g, '') : '';

  if (!q) return out(JSON.stringify({ source: 'naver', query: '', items: [] }), cb);

  if (!CLIENT_ID || CLIENT_ID.indexOf('여기에') === 0 ||
      !CLIENT_SECRET || CLIENT_SECRET.indexOf('여기에') === 0) {
    return out(JSON.stringify({ source: 'naver', items: [], error: 'Client ID / Secret 을 코드에 먼저 넣어 주세요.' }), cb);
  }

  var url = 'https://openapi.naver.com/v1/search/book.json?display=' + DISPLAY +
    '&query=' + encodeURIComponent(q);
  var res = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: {
      'X-Naver-Client-Id': CLIENT_ID,
      'X-Naver-Client-Secret': CLIENT_SECRET
    },
    muteHttpExceptions: true
  });

  var code = res.getResponseCode();
  var body = res.getContentText();
  if (code !== 200) {
    return out(JSON.stringify({
      source: 'naver', items: [],
      error: '네이버 응답 ' + code + ' · ' + body.slice(0, 160)
    }), cb);
  }

  // 네이버 응답을 그대로 돌려준다 (앱이 알아서 읽습니다)
  return out(body, cb);
}

function out(text, cb) {
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + text + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}

// 편집기에서 바로 확인할 때
function test() {
  Logger.log(doGet({ parameter: { q: '해리 포터' } }).getContent());
}
