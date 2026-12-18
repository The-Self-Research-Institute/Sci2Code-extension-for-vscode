import * as vscode from "vscode";
import { randomBytes } from "crypto";
import { contextService } from "../services/contextService";
import { ZOTERO_CONTEXT } from "../system/constants";
import { ZoteroAuthenticationProvider } from "../providers/authProvider";
import { getUserDetails } from "../zotero/api";
import { getResearchFormHtml } from "./researchFormHtml";
import { fetchMySubmissions, forPage } from "./mySubmissions";

import {
  EvidencePdf,
  FieldErrors,
  MAX_PDF_BYTES,
  MAX_PDF_MB,
  Submitter,
  SubmitOutcome,
  checkPdf,
  cleanFields,
  submitRequirement,
  validateFields,
} from "./submitRequirement";

const VIEW_TYPE = "sci2code.researchForm";
const ONTOCODE_URL_SETTING = "ontocode.url";
const DEFAULT_ONTOCODE_URL = "http://localhost";
const OPEN_IN_OPENPROJECT = "Open in OpenProject";

const ACCOUNT_KEYS = new Set<string>([ZOTERO_CONTEXT.LOGGEDIN, ZOTERO_CONTEXT.USERID, ZOTERO_CONTEXT.USERNAME]);

interface ChosenPdf {
  uri: vscode.Uri;
  name: string;
  size: number;
}
export type ResearchView = "form" | "submissions";


type CreatedOutcome = Extract<SubmitOutcome, { kind: "created" | "createdPdfFailed" }>;

const isCreated = (outcome: SubmitOutcome): outcome is CreatedOutcome =>
  outcome.kind === "created" || outcome.kind === "createdPdfFailed";


export class ResearchFormPanel {
  private static current: ResearchFormPanel | undefined;

  private readonly disposables: vscode.Disposable[] = [];
  private pdf: ChosenPdf | undefined;
  private busy = false;
  private lastWorkPackageUrl: string | undefined;
  private accountTimer: NodeJS.Timeout | undefined;
 
  private submissionLinks = new Map<string, string>();

  static show(context: vscode.ExtensionContext, view: ResearchView = "form"): void {
    if (ResearchFormPanel.current) {
      ResearchFormPanel.current.panel.reveal(vscode.ViewColumn.Active);
      ResearchFormPanel.current.post({ type: "view", view });
      return;
    }
    const panel = vscode.window.createWebviewPanel(VIEW_TYPE, "Research requirements", vscode.ViewColumn.Active, {
      enableScripts: true,
     
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "resources", "research")],
    });
    ResearchFormPanel.current = new ResearchFormPanel(panel, context, view);
  }

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    context: vscode.ExtensionContext,
    private readonly initialView: ResearchView
  ) {
    panel.iconPath = vscode.Uri.joinPath(context.extensionUri, "resources", "zotero.svg");
    panel.webview.html = getResearchFormHtml(panel.webview, context.extensionUri, randomBytes(18).toString("base64"));

    this.disposables.push(
      panel.webview.onDidReceiveMessage((message) => this.handleMessage(message)),
      panel.onDidDispose(() => this.dispose()),
      contextService.onDidChange((key) => {
        if (ACCOUNT_KEYS.has(key)) {
          clearTimeout(this.accountTimer);
          this.accountTimer = setTimeout(() => void this.postSubmitter(), 100);
        }
      })
    );
  }

  private dispose(): void {
    ResearchFormPanel.current = undefined;
    clearTimeout(this.accountTimer);
    this.disposables.forEach((d) => d.dispose());
  }

 

  private handleMessage(message: any): void {
    switch (message?.type) {
      case "ready":
        this.post({ type: "view", view: this.initialView });
        void this.postSubmitter();
        this.postPdf();
        break;
      case "connect":
        void vscode.commands.executeCommand("sci2code.login");
        break;
      case "pickPdf":
        void this.pickPdf();
        break;
      case "removePdf":
        this.setPdf(undefined);
        break;
      case "submit":
        void this.submit(message.fields);
        break;
      case "openWorkPackage":
        
        this.openWorkPackage(this.lastWorkPackageUrl);
        break;
      case "loadSubmissions":
        void this.loadSubmissions();
        break;
      case "openSubmission":
    
        this.openWorkPackage(this.submissionLinks.get(String(message.workPackageId)));
        break;
        
      case "openSettings":
        void vscode.commands.executeCommand("workbench.action.openSettings", `sci2code.${ONTOCODE_URL_SETTING}`);
        break;
    }
  }

 

  private post(message: Record<string, unknown>): void {
    void this.panel.webview.postMessage(message);
  }

  private async postSubmitter(): Promise<void> {
    this.post({ type: "submitter", submitter: (await this.resolveSubmitter()) ?? null });
  }

  private postPdf(): void {
    this.post({ type: "pdf", pdf: this.pdf ? { name: this.pdf.name, size: this.pdf.size } : null });
  }

 
  private postResult(outcome: SubmitOutcome): void {
    const hasLink = isCreated(outcome) && !!outcome.workPackageUrl;
    this.post({ type: "result", outcome: { ...outcome, workPackageUrl: undefined, hasLink } });
  }

  private reject(message: string, fieldErrors?: FieldErrors): void {
    this.postResult({ kind: "rejected", message, fieldErrors });
  }

 
  private async resolveSubmitter(): Promise<Submitter | undefined> {
    return this.submitterFromContext() ?? (await this.submitterFromZotero());
  }

  private submitterFromContext(): Submitter | undefined {
    if (contextService.getContext(ZOTERO_CONTEXT.LOGGEDIN) !== true) {
      return undefined;
    }
    const userId = contextService.getContext(ZOTERO_CONTEXT.USERID);
    const username = contextService.getContext(ZOTERO_CONTEXT.USERNAME);
    return userId && username ? { zoteroUserId: String(userId), zoteroUsername: String(username) } : undefined;
  }

  private async submitterFromZotero(): Promise<Submitter | undefined> {
    try {
      const session = await vscode.authentication.getSession(ZoteroAuthenticationProvider.id, [], {
        createIfNone: false,
        silent: true,
      });
      const response = session ? await getUserDetails(session.accessToken) : undefined;
      if (!response?.ok) {
        return undefined;
      }
      const details = (await response.json()) as { userID?: unknown; username?: unknown };
      const hasAccount = details.userID !== undefined && typeof details.username === "string" && details.username !== "";
      return hasAccount ? { zoteroUserId: String(details.userID), zoteroUsername: String(details.username) } : undefined;
    } catch (e) {
      console.error("[Sci2Code] Could not read the Zotero account for the research form:", e);
      return undefined;
    }
  }

  // ---- Evidence PDF -----------------------------------------------------------

  private setPdf(pdf: ChosenPdf | undefined): void {
    this.pdf = pdf;
    this.postPdf();
  }

  private async pickPdf(): Promise<void> {
    const [uri] =
      (await vscode.window.showOpenDialog({ canSelectMany: false, openLabel: "Attach PDF", filters: { PDF: ["pdf"] } })) ?? [];
    if (!uri) {
      return;
    }
    const { size } = await vscode.workspace.fs.stat(uri);
    if (size > MAX_PDF_BYTES) {
      this.post({ type: "pdfError", message: `That PDF is larger than ${MAX_PDF_MB} MB.` });
      return;
    }
    this.setPdf({ uri, name: uri.path.split("/").pop() || "evidence.pdf", size });
  }

  
  private async readChosenPdf(): Promise<EvidencePdf | string | undefined> {
    if (!this.pdf) {
      return undefined;
    }
    let pdf: EvidencePdf;
    try {
      pdf = { fileName: this.pdf.name, bytes: await vscode.workspace.fs.readFile(this.pdf.uri) };
    } catch {
      return "The PDF couldn't be read. Choose it again.";
    }
    return checkPdf(pdf) ?? pdf;
  }

  

  private async submit(rawFields: unknown): Promise<void> {
    if (this.busy) {
      return;
    }
    const fields = cleanFields(rawFields);
    const fieldErrors = validateFields(fields);
    if (Object.keys(fieldErrors).length > 0) {
      return this.reject("Fix the highlighted fields, then submit again.", fieldErrors);
    }

    const submitter = await this.resolveSubmitter();
    if (!submitter) {
      this.post({ type: "submitter", submitter: null });
      return this.reject("Connect Zotero before submitting. The submitter ID and username come from it.");
    }

    const pdf = await this.readChosenPdf();
    if (typeof pdf === "string") {
      return this.reject(pdf, { evidencePdf: pdf });
    }

    const outcome = await this.whileBusy(() =>
      submitRequirement({ baseUrl: this.ontocodeUrl(), submitter, fields, pdf })
    );
    if (isCreated(outcome)) {
      this.lastWorkPackageUrl = outcome.workPackageUrl;
      this.setPdf(undefined);
      void this.notifyCreated(outcome);
    }
    this.postResult(outcome);
  }

  
  private async whileBusy<T>(work: () => Promise<T>): Promise<T> {
    this.busy = true;
    this.post({ type: "busy", value: true });
    try {
      return await work();
    } finally {
      this.busy = false;
      this.post({ type: "busy", value: false });
    }
  }

  private ontocodeUrl(): string {
    return vscode.workspace.getConfiguration("sci2code").get<string>(ONTOCODE_URL_SETTING) || DEFAULT_ONTOCODE_URL;
  }

  private async loadSubmissions(): Promise<void> {
    const submitter = await this.resolveSubmitter();
    if (!submitter) {
      this.post({ type: "submissions", outcome: { kind: "notConnected" } });
      return;
    }
    this.post({ type: "submissionsLoading" });
    const outcome = await fetchMySubmissions({ baseUrl: this.ontocodeUrl(), zoteroUserId: submitter.zoteroUserId });
    this.submissionLinks = new Map();
    if (outcome.kind === "loaded") {
      for (const item of outcome.submissions) {
        if (item.workPackageUrl) {
          this.submissionLinks.set(item.workPackageId, item.workPackageUrl);
        }
      }
    }
    this.post({ type: "submissions", outcome: forPage(outcome) });
  }

 

  private async notifyCreated(outcome: CreatedOutcome): Promise<void> {
    const actions = outcome.workPackageUrl ? [OPEN_IN_OPENPROJECT] : [];
    const choice =
      outcome.kind === "created"
        ? await vscode.window.showInformationMessage(
            `Research requirement submitted as work package #${outcome.workPackageId}.`,
            ...actions
          )
        : await vscode.window.showWarningMessage(
            `Work package #${outcome.workPackageId} was created, but the evidence PDF wasn't attached.`,
            ...actions
          );
    if (choice === OPEN_IN_OPENPROJECT) {
      this.openWorkPackage(outcome.workPackageUrl);
    }
  }

  private openWorkPackage(url: string | undefined): void {
    if (url) {
      void vscode.env.openExternal(vscode.Uri.parse(url));
    }
  }
}