import * as vscode from "vscode";
import { MAX_PDF_MB, MAX_TEXT_CHARS, MAX_TITLE_CHARS, SHW_FEATURE_AREAS } from "./submitRequirement";

const LOCK_ICON =
  '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface FieldOptions {
  required?: boolean;
  help?: string;
}

interface TextInputOptions extends FieldOptions {
  maxLength?: number;
  spellcheck?: boolean;
}


function field(id: string, label: string, control: string, options: FieldOptions = {}): string {
  const star = options.required ? ' <span class="req" aria-hidden="true">*</span>' : "";
  const help = options.help ? `<span class="help" id="${id}Help">${options.help}</span>` : "";
  return `<div class="field">
          <label for="${id}">${label}${star}</label>
          ${control}
          ${help}
          <span class="error" id="${id}Error"></span>
        </div>`;
}

function describedBy(id: string, options: FieldOptions): string {
  return options.help ? `${id}Help ${id}Error` : `${id}Error`;
}

function textInput(id: string, label: string, placeholder: string, options: TextInputOptions = {}): string {
  const required = options.required ? " required" : "";
  const maxLength = options.maxLength ? ` maxlength="${options.maxLength}"` : "";
  const spellcheck = options.spellcheck === false ? ' spellcheck="false"' : "";
  const control = `<input id="${id}" name="${id}" type="text"${maxLength}${required}${spellcheck} aria-describedby="${describedBy(id, options)}" placeholder="${escapeHtml(placeholder)}">`;
  return field(id, label, control, options);
}


function lockedInput(id: string, label: string): string {
  return `<div class="field">
          <label for="${id}">${label}</label>
          <div class="locked">${LOCK_ICON}<input id="${id}" type="text" disabled placeholder="Loading…"></div>
        </div>`;
}

export function getResearchFormHtml(webview: vscode.Webview, extensionUri: vscode.Uri, nonce: string): string {
  const asset = (file: string) =>
    webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "resources", "research", file));
  const areaOptions = SHW_FEATURE_AREAS.map((area) => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`).join("");
  const descriptionOptions: FieldOptions = {
    required: true,
    help: "The research or clinical need, the expected behaviour and the rationale.",
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${asset("research.css")}">
<title> Research requirements</title>
</head>
<body>
<main class="page">
  <header>
        <h1>SHW research requirements</h1>
    
  </header>

  <nav class="tabs" role="tablist" aria-label="Research requirements">
    <button type="button" role="tab" id="tabForm" aria-controls="form" aria-selected="true">New requirement</button>
    <button type="button" role="tab" id="tabSubmissions" aria-controls="submissionsView" aria-selected="false" tabindex="-1">My submissions</button>
  </nav>

  <div id="banner" class="banner" role="status" aria-live="polite" hidden></div>

  <form id="form" role="tabpanel" aria-labelledby="tabForm" novalidate>
    <section>
      <h2>Submitter &middot; from your Zotero connection</h2>
      <div class="grid">
        ${lockedInput("zoteroUserId", "Submitter ID (Zotero user ID)")}
        ${lockedInput("zoteroUsername", "Submitter username (Zotero)")}
      </div>
      <p class="help" id="submitterHelp">Filled in automatically and can't be edited. To use a different account, reconnect Zotero. Your Zotero API key is never sent.</p>
      <div id="notConnected" class="inline-note" hidden>
        <span>Zotero isn't connected. The submitter ID and username come from Zotero, so connect it first.</span>
        <button type="button" class="secondary" id="connect">Connect Zotero</button>
      </div>
    </section>

    <section>
      <h2>Requirement</h2>
      ${textInput("requirementTitle", "Requirement title", "e.g. Quick Log recurrence", { required: true, maxLength: MAX_TITLE_CHARS })}
      ${field(
        "requirementDescription",
        "Requirement description",
        `<textarea id="requirementDescription" name="requirementDescription" rows="6" maxlength="${MAX_TEXT_CHARS}" required aria-describedby="${describedBy("requirementDescription", descriptionOptions)}"></textarea>`,
        descriptionOptions
      )}
    </section>

    <section>
      <h2>Research evidence</h2>
      <div class="grid">
        ${textInput("researchPaperTitle", "Research paper title", "Full article title")}
        ${textInput("doi", "DOI", "10.xxxx/xxxxx", { spellcheck: false })}
        ${field(
          "featureArea",
          "SHW feature area",
          `<select id="featureArea" name="featureArea" aria-describedby="featureAreaError"><option value="">Choose an area</option>${areaOptions}</select>`
        )}
        <div class="field">
          <span class="label" id="pdfLabel">Evidence PDF (optional)</span>
          <div class="file" id="pdfBox">
            <button type="button" class="linklike" id="pickPdf" aria-describedby="pdfLabel pdfHelp">Choose PDF…</button>
            <span class="file-name" id="pdfName" hidden></span>
            <button type="button" class="linklike" id="removePdf" hidden>Remove</button>
          </div>
          <span class="help" id="pdfHelp">PDF only, up to ${MAX_PDF_MB} MB.</span>
          <span class="error" id="evidencePdfError"></span>
        </div>
      </div>
    </section>

    <footer class="actions">
      
      <button type="button" class="secondary" id="clear">Clear</button>
      <button type="submit" class="primary" id="submit">Submit to OpenProject</button>
    </footer>
    </form>

  <section id="submissionsView" class="submissions" role="tabpanel" aria-labelledby="tabSubmissions" hidden>
    <div class="list-head">
      <span class="muted" id="submissionsSummary" aria-live="polite"></span>
      <button type="button" class="secondary" id="refreshSubmissions">Refresh</button>
    </div>
    <div id="submissionsNote" class="inline-note" hidden></div>
    <ul id="submissionsList" class="submission-list"></ul>
  </section>
</main>
<script nonce="${nonce}" src="${asset("research.js")}"></script>
</body>
</html>`;
}