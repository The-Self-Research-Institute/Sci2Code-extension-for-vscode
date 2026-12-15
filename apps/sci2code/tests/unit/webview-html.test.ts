import { describe, expect, it } from 'vitest';

import { buildContentSecurityPolicy, renderWebviewHtml } from '../../src/webview/webview-html';

// Shape of the index.html produced by `vite build` with `base: './'`.
const viteIndexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <script type="module" crossorigin src="./assets/index-abc123.js"></script>
    <link rel="stylesheet" crossorigin href="./assets/index-def456.css">
  </head>
  <body><div id="root"></div></body>
</html>`;

const options = {
  html: viteIndexHtml,
  baseUri: 'https://file+.vscode-resource.vscode-cdn.net/ext/media/webview',
  cspSource: 'https://*.vscode-cdn.net',
  nonce: 'n0nce',
};

describe('renderWebviewHtml', () => {
  const html = renderWebviewHtml(options);

  it('injects the CSP before the <base> element, directly after <head>', () => {
    const csp = html.indexOf('http-equiv="Content-Security-Policy"');
    const base = html.indexOf('<base href=');
    expect(csp).toBeGreaterThan(html.indexOf('<head>'));
    expect(csp).toBeLessThan(base);
    expect(base).toBeLessThan(html.indexOf('<meta charset'));
  });

  it('points <base> at the webview resource URI so relative assets resolve', () => {
    expect(html).toContain(`<base href="${options.baseUri}/" />`);
    expect(html).toContain('src="./assets/index-abc123.js"');
  });

  it('adds the nonce to every script', () => {
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      expect(script).toContain('nonce="n0nce"');
    }
  });

  it('rejects documents without <head>', () => {
    expect(() => renderWebviewHtml({ ...options, html: '<html></html>' })).toThrow(/<head>/);
  });
});

describe('buildContentSecurityPolicy', () => {
  it('denies by default and only allows nonce scripts and webview resources', () => {
    const csp = buildContentSecurityPolicy(options.cspSource, 'abc');
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`script-src 'nonce-abc' ${options.cspSource}`);
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
  });
});
