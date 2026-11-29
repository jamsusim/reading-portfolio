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
 */

var CLIENT_ID = '여기에_Client_ID';
var CLIENT_SECRET = '여기에_Client_Secret';
var DISPLAY = 8;   // 한 번에 받아 올 책 수 (최대 100)

function doGet(e) {
  var q = (e && e.parameter && e.parameter.q) ? String(e.parameter.q) : '';
  if (!q) return reply({ source: 'naver', query: '', items: [] });

  if (!CLIENT_ID || CLIENT_ID.indexOf('여기에') === 0 ||
      !CLIENT_SECRET || CLIENT_SECRET.indexOf('여기에') === 0) {
    return reply({ source: 'naver', error: 'Client ID / Secret 을 코드에 먼저 넣어 주세요.', items: [] });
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
    return reply({ source: 'naver', error: '네이버 응답 ' + code + ' · ' + body.slice(0, 160), items: [] });
  }

  // 네이버 응답을 그대로 돌려준다 (앱이 알아서 읽습니다)
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// 브라우저에서 바로 열어 확인할 때
function test() {
  var out = doGet({ parameter: { q: '해리 포터' } });
  Logger.log(out.getContent());
}
