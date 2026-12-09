import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PORT = 3000;
const FLASK_PORT = process.env.FLASK_PORT || '5001';
const FLASK_BASE_URL = `http://127.0.0.1:${FLASK_PORT}`;

let flaskProcess: ChildProcess | null = null;
let isShuttingDown = false;

function startFlaskBackend(): void {
  if (flaskProcess || isShuttingDown) return;

  flaskProcess = spawn('python3', ['-u', '-m', 'backend.app'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      FLASK_PORT,
      PYTHONUNBUFFERED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  flaskProcess.stdout?.on('data', (chunk: Buffer) => {
    const line = chunk.toString().trim();
    if (line) console.log(`[flask] ${line}`);
  });

  flaskProcess.stderr?.on('data', (chunk: Buffer) => {
    const line = chunk.toString().trim();
    if (line) console.error(`[flask] ${line}`);
  });

  flaskProcess.on('exit', (code) => {
    flaskProcess = null;
    if (!isShuttingDown) {
      console.error(`[flask] exited with code ${code ?? 'unknown'}, restarting in 1s...`);
      setTimeout(startFlaskBackend, 1000);
    }
  });
}

async function waitForFlaskReady(timeoutMs = 10000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${FLASK_BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // Flask still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  console.warn('[server] Flask backend did not respond within startup window; continuing proxy.');
}

async function createServer(): Promise<void> {
  startFlaskBackend();
  await waitForFlaskReady();

  const app = express();
  app.set('trust proxy', 1);

  // Capture raw body for /api/* proxy forwarding without altering JSON bytes
  app.use('/api', express.raw({ type: '*/*', limit: '2mb' }));

  app.use('/api', async (req: Request, res: Response) => {
    const targetUrl = `${FLASK_BASE_URL}${req.originalUrl}`;

    const forwardHeaders: Record<string, string> = {};
    const contentType = req.header('content-type');
    if (contentType) forwardHeaders['content-type'] = contentType;
    const authorization = req.header('authorization');
    if (authorization) forwardHeaders['authorization'] = authorization;
    const accept = req.header('accept');
    if (accept) forwardHeaders['accept'] = accept;

    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
    const bodyBuffer =
      hasBody && Buffer.isBuffer(req.body) && req.body.length > 0
        ? new Uint8Array(req.body)
        : undefined;

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers: forwardHeaders,
        body: bodyBuffer,
      });

      const responseType = upstream.headers.get('content-type');
      if (responseType) {
        res.setHeader('Content-Type', responseType);
      }

      const payload = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status).send(payload);
    } catch (error) {
      console.error('[proxy] Error forwarding request to Flask:', error);
      res.status(502).json({
        error: 'Inventory backend service is temporarily unavailable.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Inventory server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    isShuttingDown = true;
    server.close();
    if (flaskProcess) {
      flaskProcess.kill('SIGTERM');
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void createServer();
