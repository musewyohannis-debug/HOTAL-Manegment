// Runs the existing Express API (server.ts) on Netlify Server.
// Static pages and assets are served from the CDN; only /api/* reaches this server.
import type { Config } from '@netlify/server';
import { createApp } from '../../server.ts';

const app = createApp();

app.listen(Number(process.env.PORT) || 3000);

export const config: Config = {
  path: '/api/*',
};
