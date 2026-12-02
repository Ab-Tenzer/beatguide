import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error plain ESM module
import { contentSecurityPolicy } from './csp.mjs';

describe('CSP', () => {
  it('matches the capabilities enabled for the Vercel deployment', () => {
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'config.json'), 'utf8'));
    const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
    const route = vercel.headers.find((rule: { source: string }) => rule.source === '/(.*)');
    const header = route?.headers.find((h: { key: string }) => h.key === 'Content-Security-Policy');
    expect(header?.value).toBeTypeOf('string');
    if (config.browserOnly !== true) {
      // Full OpenBand deployments retain the upstream integration allowlist.
      expect(header.value).toBe(contentSecurityPolicy());
      return;
    }

    // BeatGuide's browser-only site must not regain AI, plugin, relay or local-server access.
    const entries = (header.value as string).split(';').map((directive) => directive.trim().split(/\s+/)).filter(([name]) => name);
    const directives = new Map(entries.map(([name, ...sources]) => [name, sources]));
    expect(directives.size).toBe(entries.length); // Browsers ignore repeated directives after the first.
    expect(directives.get('connect-src')).toEqual(["'self'", 'blob:']);
    expect(directives.get('script-src')).toEqual(["'self'", "'wasm-unsafe-eval'", 'blob:']);
    expect(directives.get('worker-src')).toEqual(["'self'", 'blob:']);
    expect(directives.get('style-src')).toEqual(["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com']);
    expect(directives.get('font-src')).toEqual(["'self'", 'data:', 'https://fonts.gstatic.com']);
    expect(directives.get('img-src')).toEqual(["'self'", 'data:', 'blob:']);
    expect(directives.get('media-src')).toEqual(["'self'", 'data:', 'blob:']);
    for (const name of ['default-src', 'base-uri', 'frame-ancestors', 'form-action']) {
      expect(directives.get(name)).toEqual(["'self'"]);
    }
    expect(directives.get('object-src')).toEqual(["'none'"]);
  });

  it('keeps upstream service integrations explicitly allowlisted', () => {
    const connect = contentSecurityPolicy().split('; ').find((d: string) => d.startsWith('connect-src'));
    expect(connect).toContain('ws://127.0.0.1:*');
    expect(connect).toContain('https://api.anthropic.com');
    expect(connect).toContain('https://www.webaudiomodules.com');
    expect(connect).not.toMatch(/\shttps:(\s|$)/); // no blanket https:
    expect(contentSecurityPolicy({ collab: ['wss://rooms.example'] })).toContain('wss://rooms.example');
  });
});
