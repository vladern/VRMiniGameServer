import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { receiveReport } from '../src/infrastructure/reports/receive-report.js';

let folder: string;
let server: Server;
const post = (body: string, method = 'POST') =>
  fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, { method, body: method === 'GET' ? undefined : body }).then(({ status }) => status);

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'reports-'));
  server = createServer((request, response) => void receiveReport(request, response, folder));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
});
afterAll(async () => {
  server.close();
  await rm(folder, { recursive: true });
});

it('keeps a report as a file', async () => {
  const body = JSON.stringify({ id: '2026-12-29T10-28-36', seconds: 60 });
  expect(await post(body)).toBe(204);
  expect(await readFile(join(folder, 'relieve-2026-12-29T10-28-36.json'), 'utf8')).toBe(body);
});

it('takes nothing else', async () => {
  const before = await readdir(folder);
  expect(await post('not json')).toBe(400);
  expect(await post('null')).toBe(400);
  expect(await post(JSON.stringify({ id: '../../server' }))).toBe(400);
  expect(await post(JSON.stringify({ id: '2026-12-29T10-28-36', more: 'x'.repeat(200_000) }))).toBe(413);
  expect(await post('', 'GET')).toBe(405);
  expect(await readdir(folder)).toEqual(before);
});
