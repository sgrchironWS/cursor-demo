import http from 'node:http';
import { login } from './auth.js';

const DEFAULT_PORT = 3000;

/**
 * 요청 본문을 JSON으로 파싱한다.
 * @param {import('node:http').IncomingMessage} req
 * @returns {Promise<unknown>}
 */
async function parseJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.length === 0) {
    return {};
  }

  return JSON.parse(raw);
}

/**
 * JSON 응답을 전송한다.
 * @param {import('node:http').ServerResponse} res
 * @param {number} statusCode
 * @param {unknown} body
 */
function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

/**
 * POST /api/login 요청을 처리한다.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handleLogin(req, res) {
  let body;

  try {
    body = await parseJsonBody(req);
  } catch {
    sendJson(res, 400, { success: false, error: '잘못된 JSON 형식입니다.' });
    return;
  }

  const email = body?.email;
  const password = body?.password;
  const result = login(email, password);

  sendJson(res, result.success ? 200 : 401, result);
}

/**
 * HTTP 요청 라우터.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function handleRequest(req, res) {
  const { method, url } = req;

  if (method === 'POST' && url === '/api/login') {
    await handleLogin(req, res);
    return;
  }

  sendJson(res, 404, { success: false, error: '요청한 리소스를 찾을 수 없습니다.' });
}

/**
 * 로그인 API HTTP 서버를 생성한다.
 * @returns {import('node:http').Server}
 */
export function createServer() {
  return http.createServer(handleRequest);
}

/**
 * 로그인 API 서버를 시작한다.
 * @param {number} [port=3000] - 수신 포트
 * @returns {import('node:http').Server}
 */
export function startServer(port = DEFAULT_PORT) {
  const server = createServer();
  server.listen(port);
  return server;
}
