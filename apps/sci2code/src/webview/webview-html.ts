/**
 * Adapts the shared Vite `index.html` (built with relative asset URLs) for a VS Code webview.
 *
 * Browser-relative paths do not resolve inside a webview, so the document gets:
 *  - a `<base href>` pointing at the webview resource URI of the copied build, so `./assets/*`
 *    resolve through `webview.asWebviewUri()`;
 *  - a strict Content Security Policy that only allows scripts carrying a per-render nonce and
 *    resources from the webview resource origin;
 *  - the nonce on every `<script>` element.
 * The HTML is otherwise unchanged: the webview runs exactly the same bundle as the browser.
 */
export interface WebviewHtmlOptions {
  readonly html: string;
  /** `webview.asWebviewUri(<media/webview>)` */
  readonly baseUri: string;
  /** `webview.cspSource` */
  readonly cspSource: string;
  readonly nonce: string;
}

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function buildContentSecurityPolicy(cspSource: string, nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' ${cspSource}`,
    `style-src ${cspSource}`,
    `img-src ${cspSource} data:`,
    `font-src ${cspSource}`,
    "connect-src 'none'",
    `base-uri ${cspSource}`,
    "form-action 'none'",
  ].join('; ');
}

export function renderWebviewHtml({ html, baseUri, cspSource, nonce }: WebviewHtmlOptions): string {
  const head = /<head(\s[^>]*)?>/i.exec(html);
  if (!head) {
    throw new Error('Frontend index.html has no <head> element');
  }
  const base = baseUri.endsWith('/') ? baseUri : `${baseUri}/`;
  const injected =
    `\n    <meta http-equiv="Content-Security-Policy" content="${escapeAttribute(
      buildContentSecurityPolicy(cspSource, nonce),
    )}" />` + `\n    <base href="${escapeAttribute(base)}" />`;

  const insertAt = head.index + head[0].length;
  const withHead = html.slice(0, insertAt) + injected + html.slice(insertAt);
  return withHead.replace(/<script\b/gi, `<script nonce="${escapeAttribute(nonce)}"`);
}
