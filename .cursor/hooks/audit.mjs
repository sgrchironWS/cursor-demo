import { appendFile, mkdir } from 'node:fs/promises';
import { stdin } from 'node:process';

const LOG_DIR = '.cursor/hooks/logs';
const AUDIT_LOG = `${LOG_DIR}/audit.log`;
const RESPONSE_LOG = `${LOG_DIR}/response.log`;

/**
 * stdin에서 훅 JSON 입력을 읽는다.
 * @returns {Promise<string>}
 */
async function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    stdin.setEncoding('utf8');
    stdin.on('data', (chunk) => {
      data += chunk;
    });
    stdin.on('end', () => resolve(data));
    stdin.on('error', reject);
  });
}

/**
 * beforeShellExecution / beforeMCPExecution 응답 JSON을 만든다.
 * @param {string} hookEventName
 * @returns {Record<string, string> | null}
 */
function buildPermissionResponse(hookEventName) {
  if (hookEventName === 'beforeShellExecution' || hookEventName === 'beforeMCPExecution') {
    return { permission: 'allow' };
  }
  return null;
}

const input = await readStdin();
const timestamp = new Date().toISOString();

await mkdir(LOG_DIR, { recursive: true });
await appendFile(AUDIT_LOG, `${timestamp} ${input}\n`);

let response = null;
try {
  const payload = JSON.parse(input);
  response = buildPermissionResponse(payload.hook_event_name);
} catch {
  // JSON 파싱 실패 시 감사 로그만 남기고 종료한다.
}

if (response) {
  const json = `${JSON.stringify(response)}\n`;
  await appendFile(RESPONSE_LOG, `${timestamp} ${json}`);
  process.stdout.write(json);
}
