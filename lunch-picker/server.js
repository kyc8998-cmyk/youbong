/**
 * 로컬 개발 서버 (의존성 없음, Node 18+)
 *   - 정적 파일 제공 + /api/places 를 카카오 프록시(api/places.js)로 연결
 *   - .env 파일이 있으면 읽어서 환경변수로 사용 (KAKAO_REST_API_KEY)
 *
 *   node server.js            → http://localhost:8000
 *   PORT=3000 node server.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

// ── 아주 단순한 .env 로더 (KEY=VALUE 줄만 지원, 이미 설정된 환경변수는 덮어쓰지 않음)
const envPath = path.join(ROOT, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const placesHandler = require('./api/places.js');
const PORT = Number(process.env.PORT) || 8000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
// 서버 쪽 파일과 비밀 파일은 정적으로 내보내지 않음
const BLOCKED = [/^\/\.env/, /^\/api\//, /^\/server\.js$/, /^\/\.git/];

http
  .createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

    if (pathname === '/api/places') return placesHandler(req, res);
    if (BLOCKED.some((re) => re.test(pathname))) {
      res.writeHead(404);
      return res.end('Not Found');
    }

    const filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
    if (!filePath.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    fs.readFile(filePath, (err, buf) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not Found');
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
      res.end(buf);
    });
  })
  .listen(PORT, () => {
    const keyState = process.env.KAKAO_REST_API_KEY ? '설정됨 → 카카오 실데이터' : '없음 → 가상 데이터로 동작';
    console.log(`▶ http://localhost:${PORT}  (KAKAO_REST_API_KEY: ${keyState})`);
  });
