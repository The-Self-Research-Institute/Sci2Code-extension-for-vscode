import * as assert from "assert";
import {
  MAX_PDF_BYTES,
  SUBMISSIONS_PATH,
  checkPdf,
  cleanFields,
  interpretResponse,
  normaliseDoi,
  submissionsUrl,
  submitRequirement,
  validateFields,
} from "../research/submitRequirement";

const submitter = { zoteroUserId: "1234567", zoteroUsername: "kavi_bs" };
const goodFields = cleanFields({
  requirementTitle: " Quick Log recurrence ",
  requirementDescription: "Let a Quick Log entry repeat on a schedule.",
  researchPaperTitle: "Child Development",
  doi: "https://doi.org/10.1111/cdev.13890",
  featureArea: "Quick Log",
});
const pdfBytes = (body = "%PDF-1.7 test") => new TextEncoder().encode(body);

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

suite("Research requirement submission", () => {
  test("cleanFields trims, keeps only known fields and normalises the DOI", () => {
    const fields = cleanFields({ requirementTitle: "  T ", doi: "doi: 10.1/x", zoteroUserId: "spoofed", extra: 1 });
    assert.deepStrictEqual(fields, {
      requirementTitle: "T",
      requirementDescription: "",
      researchPaperTitle: "",
      doi: "10.1/x",
      featureArea: "",
    });
    assert.strictEqual(goodFields.doi, "10.1111/cdev.13890");
    assert.strictEqual(normaliseDoi("http://dx.doi.org/10.5555/abc"), "10.5555/abc");
  });

  test("validateFields requires title and description and checks DOI and feature area", () => {
    assert.deepStrictEqual(validateFields(goodFields), {});
    const errors = validateFields(cleanFields({ doi: "not-a-doi", featureArea: "Sleep" }));
    assert.ok(errors.requirementTitle);
    assert.ok(errors.requirementDescription);
    assert.ok(errors.doi);
    assert.ok(errors.featureArea);
    assert.ok(validateFields({ ...goodFields, requirementTitle: "x".repeat(256) }).requirementTitle);
  });

  test("checkPdf accepts a real PDF header and rejects others", () => {
    assert.strictEqual(checkPdf({ fileName: "a.pdf", bytes: pdfBytes() }), undefined);
    assert.ok(checkPdf({ fileName: "a.pdf", bytes: pdfBytes("hello") }));
    assert.ok(checkPdf({ fileName: "a.pdf", bytes: new Uint8Array() }));
    assert.ok(checkPdf({ fileName: "a.pdf", bytes: new Uint8Array(MAX_PDF_BYTES + 1) }));
  });

  test("submissionsUrl joins the address and rejects non-http addresses", () => {
    assert.strictEqual(submissionsUrl("http://localhost/"), "http://localhost" + SUBMISSIONS_PATH);
    assert.throws(() => submissionsUrl("ftp://example.com"));
    assert.throws(() => submissionsUrl("not a url"));
  });

  test("interpretResponse reports success only when a work package id comes back", () => {
    assert.deepStrictEqual(
      interpretResponse(201, { success: true, workPackageId: 4821, workPackageUrl: "https://op/wp/4821", attachmentUploaded: true }),
      { kind: "created", workPackageId: "4821", workPackageUrl: "https://op/wp/4821", pdfAttached: true }
    );
    assert.strictEqual(interpretResponse(200, { success: true }).kind, "failed");
    assert.strictEqual(interpretResponse(200, { success: false, message: "OpenProject down" }).kind, "failed");
    assert.strictEqual(interpretResponse(201, { success: true, workPackageId: "7", attachmentUploaded: false }).kind, "createdPdfFailed");
    assert.strictEqual(interpretResponse(201, { success: true, workPackageId: "7" }).kind, "created");
    const rejected = interpretResponse(400, { message: "Bad DOI", fieldErrors: { doi: "Bad DOI" } });
    assert.strictEqual(rejected.kind, "rejected");
    assert.strictEqual(interpretResponse(404, undefined).kind, "unreachable");
    assert.strictEqual(interpretResponse(502, "oops").kind, "failed");
  });

  test("submitRequirement posts multipart fields, the submitter and the PDF, but no API key", async () => {
    let seenUrl = "";
    let seenBody: FormData | undefined;
    const fetchFn = (async (url: string, init: RequestInit) => {
      seenUrl = url;
      seenBody = init.body as FormData;
      return json(201, { success: true, workPackageId: "4821", attachmentUploaded: true });
    }) as unknown as typeof fetch;

    const outcome = await submitRequirement({
      baseUrl: "http://localhost",
      submitter,
      fields: goodFields,
      pdf: { fileName: "evidence.pdf", bytes: pdfBytes() },
      fetchFn,
    });

    assert.strictEqual(outcome.kind, "created");
    assert.strictEqual(seenUrl, "http://localhost" + SUBMISSIONS_PATH);
    assert.ok(seenBody);
    assert.strictEqual(seenBody!.get("zoteroUserId"), "1234567");
    assert.strictEqual(seenBody!.get("zoteroUsername"), "kavi_bs");
    assert.strictEqual(seenBody!.get("requirementTitle"), "Quick Log recurrence");
    assert.strictEqual(seenBody!.get("doi"), "10.1111/cdev.13890");
    const file = seenBody!.get("evidencePdf") as File;
    assert.strictEqual(file.name, "evidence.pdf");
    assert.strictEqual(file.type, "application/pdf");
    const keys: string[] = [];
    seenBody!.forEach((_value, key) => keys.push(key));
    assert.ok(!keys.some((k) => /key|token|secret/i.test(k)), "no credential field is sent");
  });

  test("submitRequirement reports a network failure as unreachable", async () => {
    const fetchFn = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    const outcome = await submitRequirement({ baseUrl: "http://localhost", submitter, fields: goodFields, fetchFn });
    assert.strictEqual(outcome.kind, "unreachable");
  });
});