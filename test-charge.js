import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '20s', target: 20 },
    { duration: '40s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.30'],
  },
};

const BASE = 'http://localhost:3000';

export default function () {
  const r1 = http.get(`${BASE}/login`);
  check(r1, { 'login 200': (r) => r.status === 200 });
  http.get(`${BASE}/inbox`);
  http.get(`${BASE}/search?email=test@example.com`);
  if (Math.random() < 0.1) {
    http.get(`${BASE}/error`);
  }
  sleep(1);
}