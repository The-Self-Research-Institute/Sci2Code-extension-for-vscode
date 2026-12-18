
import { submissionsUrl } from "./submitRequirement";

const DEFAULT_TIMEOUT_MS = 20_000;


export interface SubmissionItem {
  workPackageId: string;
  title: string;
 
  status: string;
  workPackageUrl?: string;

  createdAt?: string;
  featureArea?: string;
 
  attachmentUploaded: boolean | null;
 
  available: boolean;
}

export type SubmissionsOutcome =
  | { kind: "loaded"; liveStatus: boolean; submissions: SubmissionItem[] }
  | { kind: "failed"; message: string }
  | { kind: "unreachable"; message: string };


export type PageSubmission = Omit<SubmissionItem, "workPackageUrl"> & { hasLink: boolean };
export type PageSubmissionsOutcome =
  | { kind: "loaded"; liveStatus: boolean; submissions: PageSubmission[] }
  | Exclude<SubmissionsOutcome, { kind: "loaded" }>;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const isWebLink = (value: string): boolean => /^https?:\/\//i.test(value);

export function mySubmissionsUrl(baseUrl: string, zoteroUserId: string): string {
  return `${submissionsUrl(baseUrl)}?zoteroUserId=${encodeURIComponent(zoteroUserId)}`;
}


function readItem(raw: unknown): SubmissionItem | undefined {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const workPackageId =
    typeof source.workPackageId === "number" ? String(source.workPackageId) : text(source.workPackageId);
  if (!workPackageId) {
    return undefined;
  }
  const workPackageUrl = text(source.workPackageUrl);
  return {
    workPackageId,
    title: text(source.title) || `Work package #${workPackageId}`,
    status: text(source.status),
    workPackageUrl: isWebLink(workPackageUrl) ? workPackageUrl : undefined,
    createdAt: text(source.createdAt) || undefined,
    featureArea: text(source.featureArea) || undefined,
    attachmentUploaded: typeof source.attachmentUploaded === "boolean" ? source.attachmentUploaded : null,
    available: source.available !== false,
  };
}


export function interpretSubmissions(status: number, body: unknown): SubmissionsOutcome {
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (status >= 200 && status < 300 && Array.isArray(data.submissions)) {
    const submissions = data.submissions
      .map(readItem)
      .filter((item): item is SubmissionItem => item !== undefined);
    return { kind: "loaded", liveStatus: data.liveStatus === true, submissions };
  }
  if (status === 404) {
    return {
      kind: "unreachable",
      message: "OntoCode at this address can't list submissions (HTTP 404). Check the OntoCode address in Sci2Code settings.",
    };
  }
  const message = text(data.message);
  return { kind: "failed", message: message || `OntoCode returned HTTP ${status}.` };
}


export function forPage(outcome: SubmissionsOutcome): PageSubmissionsOutcome {
  if (outcome.kind !== "loaded") {
    return outcome;
  }
  const submissions = outcome.submissions.map(({ workPackageUrl, ...rest }) => ({ ...rest, hasLink: !!workPackageUrl }));
  return { ...outcome, submissions };
}

export interface FetchSubmissionsOptions {
  baseUrl: string;
  zoteroUserId: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export async function fetchMySubmissions(options: FetchSubmissionsOptions): Promise<SubmissionsOutcome> {
  let url: string;
  try {
    url = mySubmissionsUrl(options.baseUrl, options.zoteroUserId);
  } catch (e) {
    return { kind: "unreachable", message: (e as Error).message };
  }
  const doFetch = options.fetchFn ?? fetch;
  let response: Response;
  try {
    response = await doFetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (e) {
    const timedOut = (e as Error)?.name === "TimeoutError";
    return {
      kind: "unreachable",
      message: timedOut ? "OntoCode took too long to answer." : `Couldn't connect to OntoCode at ${options.baseUrl}.`,
    };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  return interpretSubmissions(response.status, body);
}