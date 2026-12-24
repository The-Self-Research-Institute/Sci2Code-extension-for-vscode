import * as assert from "assert";
import {
  fetchMySubmissions,
  forPage,
  interpretSubmissions,
  mySubmissionsUrl,
} from "../research/mySubmissions";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const listBody = {
  liveStatus: true,
  submissions: [
    {
      workPackageId: "6906",
      title: "Quick Log recurrence",
      status: "In progress",
      workPackageUrl: "https://projects.coretopia.com/work_packages/6906",
      createdAt: "2026-12-18T05:12:00Z",
      featureArea: "Quick Log",
      attachmentUploaded: true,
      available: true,
    },
    { workPackageId: 6905, title: "", status: "", available: false },
  ],
};

suite("My submissions", () => {
  test("mySubmissionsUrl adds the encoded Zotero ID to the submissions address", () => {
    assert.strictEqual(
      mySubmissionsUrl("http://localhost/", "1234567"),
      "http://localhost/api/v1/sci2code/submissions?zoteroUserId=1234567"
    );
    assert.strictEqual(
      mySubmissionsUrl("http://localhost", "a&b"),
      "http://localhost/api/v1/sci2code/submissions?zoteroUserId=a%26b"
    );
    assert.throws(() => mySubmissionsUrl("ftp://x", "1"));
  });

  test("interpretSubmissions reads the list and fills gaps", () => {
    const outcome = interpretSubmissions(200, listBody);
    assert.strictEqual(outcome.kind, "loaded");
    if (outcome.kind !== "loaded") {
      return;
    }
    assert.strictEqual(outcome.liveStatus, true);
    assert.strictEqual(outcome.submissions.length, 2);
    assert.deepStrictEqual(outcome.submissions[0], listBody.submissions[0]);
    const gone = outcome.submissions[1];
    assert.strictEqual(gone.workPackageId, "6905");
    assert.strictEqual(gone.title, "Work package #6905");
    assert.strictEqual(gone.attachmentUploaded, null);
    assert.strictEqual(gone.available, false);
  });

  test("interpretSubmissions drops entries without an id and links that aren't http(s)", () => {
    const outcome = interpretSubmissions(200, {
      liveStatus: false,
      submissions: [{ title: "no id" }, { workPackageId: "1", workPackageUrl: "javascript:alert(1)" }],
    });
    assert.ok(outcome.kind === "loaded");
    assert.strictEqual(outcome.liveStatus, false);
    assert.strictEqual(outcome.submissions.length, 1);
    assert.strictEqual(outcome.submissions[0].workPackageUrl, undefined);
  });

  test("interpretSubmissions reports errors", () => {
    assert.deepStrictEqual(interpretSubmissions(400, { message: "A numeric Zotero user ID is required." }), {
      kind: "failed",
      message: "A numeric Zotero user ID is required.",
    });
    assert.strictEqual(interpretSubmissions(404, {}).kind, "unreachable");
    assert.deepStrictEqual(interpretSubmissions(200, { success: true }), {
      kind: "failed",
      message: "OntoCode returned HTTP 200.",
    });
  });

  test("forPage replaces links with hasLink", () => {
    const outcome = forPage(interpretSubmissions(200, listBody));
    assert.ok(outcome.kind === "loaded");
    assert.strictEqual(outcome.submissions[0].hasLink, true);
    assert.strictEqual(outcome.submissions[1].hasLink, false);
    assert.ok(!("workPackageUrl" in outcome.submissions[0]));
    assert.ok(!JSON.stringify(outcome).includes("https://"));
  });

  test("fetchMySubmissions sends a GET to the list address", async () => {
    let calledUrl = "";
    let calledMethod = "";
    const outcome = await fetchMySubmissions({
      baseUrl: "http://localhost",
      zoteroUserId: "1234567",
      fetchFn: (async (url: string, init?: RequestInit) => {
        calledUrl = url;
        calledMethod = String(init?.method);
        return json(200, listBody);
      }) as typeof fetch,
    });
    assert.strictEqual(calledUrl, "http://localhost/api/v1/sci2code/submissions?zoteroUserId=1234567");
    assert.strictEqual(calledMethod, "GET");
    assert.strictEqual(outcome.kind, "loaded");
  });

  test("fetchMySubmissions reports a connection failure as unreachable", async () => {
    const outcome = await fetchMySubmissions({
      baseUrl: "http://localhost",
      zoteroUserId: "1234567",
      fetchFn: (async () => {
        throw new TypeError("fetch failed");
      }) as typeof fetch,
    });
    assert.deepStrictEqual(outcome, { kind: "unreachable", message: "Couldn't connect to OntoCode at http://localhost." });
  });
});