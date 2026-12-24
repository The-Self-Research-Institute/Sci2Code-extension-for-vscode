export const SUBMISSIONS_PATH = "/api/v1/sci2code/submissions";
export const SHW_FEATURE_AREAS = ["Quick Log", "Symptoms", "Apple Health"] as const;
export const MAX_PDF_MB = 20;
export const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;
export const MAX_TITLE_CHARS = 255;
export const MAX_TEXT_CHARS = 20_000;
const DEFAULT_TIMEOUT_MS = 60_000;


export interface Submitter {
  zoteroUserId: string;
  zoteroUsername: string;
}


export interface RequirementFields {
  requirementTitle: string;
  requirementDescription: string;
  researchPaperTitle: string;
  doi: string;
  featureArea: string;
}

export interface EvidencePdf {
  fileName: string;
  bytes: Uint8Array;
}

export type FieldName = keyof RequirementFields | "evidencePdf";
export type FieldErrors = Partial<Record<FieldName, string>>;

export type SubmitOutcome =
  | { kind: "created"; workPackageId: string; workPackageUrl?: string; pdfAttached: boolean }
  | { kind: "createdPdfFailed"; workPackageId: string; workPackageUrl?: string; message: string }
  | { kind: "rejected"; message: string; fieldErrors?: FieldErrors }
  | { kind: "failed"; message: string }
  | { kind: "unreachable"; message: string };

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");


export function cleanFields(raw: unknown): RequirementFields {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    requirementTitle: text(source.requirementTitle),
    requirementDescription: text(source.requirementDescription),
    researchPaperTitle: text(source.researchPaperTitle),
    doi: normaliseDoi(text(source.doi)),
    featureArea: text(source.featureArea),
  };
}


export function normaliseDoi(value: string): string {
  return value
    .trim()
    .replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
}

export function validateFields(fields: RequirementFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.requirementTitle) {
    errors.requirementTitle = "Enter a requirement title.";
  } else if (fields.requirementTitle.length > MAX_TITLE_CHARS) {
    errors.requirementTitle = `Keep the title under ${MAX_TITLE_CHARS} characters.`;
  }
  if (!fields.requirementDescription) {
    errors.requirementDescription = "Describe the requirement.";
  } else if (fields.requirementDescription.length > MAX_TEXT_CHARS) {
    errors.requirementDescription = `Keep the description under ${MAX_TEXT_CHARS} characters.`;
  }
  if (fields.researchPaperTitle.length > MAX_TITLE_CHARS * 4) {
    errors.researchPaperTitle = "This paper title is too long.";
  }
  if (fields.doi && !/^10\.\d{4,9}\/\S+$/.test(fields.doi)) {
    errors.doi = "Enter a DOI like 10.1234/abcd, or leave it empty.";
  }
  if (fields.featureArea && !(SHW_FEATURE_AREAS as readonly string[]).includes(fields.featureArea)) {
    errors.featureArea = "Choose a feature area from the list.";
  }
  return errors;
}


export function checkPdf(pdf: EvidencePdf): string | undefined {
  if (pdf.bytes.byteLength === 0) {
    return "The PDF is empty.";
  }
  if (pdf.bytes.byteLength > MAX_PDF_BYTES) {
    return `The PDF is larger than ${MAX_PDF_MB} MB.`;
  }
  const head = String.fromCharCode(...pdf.bytes.subarray(0, 5));
  if (head !== "%PDF-") {
    return "This file is not a PDF.";
  }
  return undefined;
}


export function submissionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`"${baseUrl}" is not a valid OntoCode address.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("The OntoCode address must start with http:// or https://.");
  }
  return trimmed + SUBMISSIONS_PATH;
}

export function buildFormData(submitter: Submitter, fields: RequirementFields, pdf?: EvidencePdf): FormData {
  const form = new FormData();
  
  for (const [name, value] of Object.entries({ ...submitter, ...fields })) {
    form.append(name, value);
  }
  if (pdf) {
    form.append("evidencePdf", new Blob([pdf.bytes], { type: "application/pdf" }), pdf.fileName);
  }
  return form;
}



export function interpretResponse(status: number, body: unknown): SubmitOutcome {
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const message = typeof data.message === "string" && data.message.trim() ? data.message.trim() : "";
  const workPackageId =
    typeof data.workPackageId === "string" || typeof data.workPackageId === "number"
      ? String(data.workPackageId)
      : "";
  const workPackageUrl = typeof data.workPackageUrl === "string" ? data.workPackageUrl : undefined;

  if (status >= 200 && status < 300) {
    if (data.success === true && workPackageId) {
      if (data.attachmentUploaded === false) {
        return {
          kind: "createdPdfFailed",
          workPackageId,
          workPackageUrl,
          message: message || "The evidence PDF could not be attached.",
        };
      }
      return { kind: "created", workPackageId, workPackageUrl, pdfAttached: data.attachmentUploaded === true };
    }
    return {
      kind: "failed",
      message: message || "OntoCode answered, but did not confirm that a work package was created.",
    };
  }
  if (status === 400 || status === 413 || status === 415) {
    const fieldErrors =
      data.fieldErrors && typeof data.fieldErrors === "object" ? (data.fieldErrors as FieldErrors) : undefined;
    return {
      kind: "rejected",
      message: message || (status === 413 ? "The PDF is too large for OntoCode." : "OntoCode rejected the submission."),
      fieldErrors,
    };
  }
  if (status === 404) {
    return {
      kind: "unreachable",
      message: "OntoCode at this address has no research requirement endpoint (HTTP 404). Check the OntoCode address in Sci2Code settings.",
    };
  }
  return { kind: "failed", message: message || `OntoCode returned HTTP ${status}.` };
}

export interface SubmitOptions {
  baseUrl: string;
  submitter: Submitter;
  fields: RequirementFields;
  pdf?: EvidencePdf;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export async function submitRequirement(options: SubmitOptions): Promise<SubmitOutcome> {
  let url: string;
  try {
    url = submissionsUrl(options.baseUrl);
  } catch (e) {
    return { kind: "unreachable", message: (e as Error).message };
  }
  const doFetch = options.fetchFn ?? fetch;
  let response: Response;
  try {
    response = await doFetch(url, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: buildFormData(options.submitter, options.fields, options.pdf),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (e) {
    const timedOut = (e as Error)?.name === "TimeoutError";
    return {
      kind: "unreachable",
      message: timedOut
        ? "OntoCode took too long to answer. The work package may still have been created: check OpenProject before submitting again."
        : `Couldn't connect to OntoCode at ${url}.`,
    };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  return interpretResponse(response.status, body);
}
