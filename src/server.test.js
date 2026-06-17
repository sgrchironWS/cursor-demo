import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from './server.js';

/**
 * 테스트용 서버에 HTTP 요청을 보낸다.
 * @param {import('node:http').Server} server
 * @param {string} path
 * @param {unknown} body
 * @returns {Promise<{ status: number, json: unknown }>}
 */
function request(server, path, body) {
  const { port } = server.address();

  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            json: JSON.parse(Buffer.concat(chunks).toString('utf8')),
          });
        });
      },
    );

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

describe('POST /api/login', () => {
  /** @type {import('node:http').Server} */
  let server;

  before(() => {
    server = createServer();
    server.listen(0);
  });

  after(() => {
    server.close();
  });

  it('유효한 자격 증명이면 200을 반환한다', async () => {
    const { status, json } = await request(server, '/api/login', {
      email: 'user@example.com',
      password: 'secret',
    });

    assert.equal(status, 200);
    assert.deepEqual(json, { success: true });
  });

  it('잘못된 이메일이면 401을 반환한다', async () => {
    const { status, json } = await request(server, '/api/login', {
      email: 'invalid',
      password: 'secret',
    });

    assert.equal(status, 401);
    assert.equal(json.success, false);
    assert.equal(json.error, '유효하지 않은 이메일 형식입니다.');
  });

  it('비밀번호가 비어 있으면 401을 반환한다', async () => {
    const { status, json } = await request(server, '/api/login', {
      email: 'user@example.com',
      password: '',
    });

    assert.equal(status, 401);
    assert.equal(json.success, false);
    assert.equal(json.error, '비밀번호를 입력해주세요.');
  });

  it('잘못된 JSON이면 400을 반환한다', async () => {
    const { port } = server.address();

    const status = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/login',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': 5,
          },
        },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        },
      );

      req.on('error', reject);
      req.write('{bad}');
      req.end();
    });

    assert.equal(status, 400);
  });

  it('알 수 없는 경로면 404를 반환한다', async () => {
    const { port } = server.address();

    const status = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/unknown',
          method: 'GET',
        },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        },
      );

      req.on('error', reject);
      req.end();
    });

    assert.equal(status, 404);
  });
});
