import { getValidEmails } from './email.js';
import { startServer } from './server.js';

export { getValidEmails, startServer };

const port = Number(process.env.PORT) || 3000;
const server = startServer(port);

console.log(`서버가 http://localhost:${port} 에서 실행 중입니다.`);
console.log(`로그인 API: POST http://localhost:${port}/api/login`);

export { server };
