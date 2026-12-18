(function () {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const FIELDS = ["requirementTitle", "requirementDescription", "researchPaperTitle", "doi", "featureArea"];
  const ERROR_FIELDS = FIELDS.concat(["evidencePdf"]);
  const SUBMIT_LABEL = "Submit to OpenProject";

  let connected = false;
  let busy = false;

  let view = "form";
  
  let submitterId = null;

  function send(type, payload) {
    vscode.postMessage(Object.assign({ type: type }, payload || {}));
  }

  function readFields() {
    const out = {};
    FIELDS.forEach(function (name) { out[name] = $(name).value; });
    return out;
  }

  
  function saveDraft() {
    vscode.setState({ fields: readFields() });
  }

  function restoreDraft() {
    const state = vscode.getState();
    if (state && state.fields) {
      FIELDS.forEach(function (name) {
        if (typeof state.fields[name] === "string") { $(name).value = state.fields[name]; }
      });
    }
  }

  function setError(name, message) {
    const el = $(name + "Error");
    const input = $(name);
    if (el) { el.textContent = message || ""; }
    if (input) {
      if (message) { input.setAttribute("aria-invalid", "true"); } else { input.removeAttribute("aria-invalid"); }
    }
    if (name === "evidencePdf") { $("pdfBox").classList.toggle("invalid", !!message); }
  }

  function clearErrors() {
    ERROR_FIELDS.forEach(function (name) { setError(name, ""); });
  }

  function showErrors(errors) {
    let first = null;
    ERROR_FIELDS.forEach(function (name) {
      const message = errors && errors[name];
      setError(name, message || "");
      if (message && !first) { first = name === "evidencePdf" ? $("pickPdf") : $(name); }
    });
    if (first) { first.focus(); }
  }

  function clientErrors(fields) {
    const errors = {};
    if (!fields.requirementTitle.trim()) { errors.requirementTitle = "Enter a requirement title."; }
    if (!fields.requirementDescription.trim()) { errors.requirementDescription = "Describe the requirement."; }
    return errors;
  }

  function updateSubmit() {
    $("submit").disabled = busy || !connected;
    $("submit").textContent = busy ? "Submitting…" : SUBMIT_LABEL;
  }

  function setBusy(value) {
    busy = value;
    document.body.classList.toggle("busy", value);
    FIELDS.forEach(function (name) { $(name).disabled = value; });
    ["clear", "pickPdf", "removePdf"].forEach(function (id) { $(id).disabled = value; });
    updateSubmit();
  }

  function hideBanner() {
    $("banner").hidden = true;
    $("banner").textContent = "";
  }

  function showBanner(tone, title, detail, actions) {
    const banner = $("banner");
    banner.className = "banner " + tone;
    banner.setAttribute("role", tone === "error" ? "alert" : "status");
    banner.textContent = "";
    const strong = document.createElement("strong");
    strong.textContent = title;
    banner.appendChild(strong);
    if (detail) {
      const p = document.createElement("p");
      p.textContent = detail;
      banner.appendChild(p);
    }
    if (actions && actions.length) {
      const row = document.createElement("div");
      row.className = "banner-actions";
      actions.forEach(function (action) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "linklike";
        button.textContent = action.label;
        button.addEventListener("click", action.run);
        row.appendChild(button);
      });
      banner.appendChild(row);
    }
    banner.hidden = false;
    banner.scrollIntoView({ block: "nearest" });
  }

  function resetRequirement() {
    FIELDS.forEach(function (name) { $(name).value = ""; });
    clearErrors();
    saveDraft();
  }

  function renderResult(outcome) {
    const openLink = outcome.hasLink
      ? [{ label: "Open in OpenProject", run: function () { send("openWorkPackage"); } }]
      : [];
    switch (outcome.kind) {
      case "created":
        resetRequirement();
        showBanner(
          "success",
          "Work package #" + outcome.workPackageId + " created",
          "In SHW Research Requirements." + (outcome.pdfAttached ? " Evidence PDF attached." : ""),
          openLink.concat([viewListAction])
        );
        break;
      case "createdPdfFailed":
        resetRequirement();
        showBanner(
          "warning",
          "Work package #" + outcome.workPackageId + " created, but the PDF wasn't attached",
          outcome.message + " Attach it to the work package in OpenProject. Don't submit again, or the requirement will be created twice.",
          openLink.concat([viewListAction])
        );
        break;
      case "rejected":
        showErrors(outcome.fieldErrors || {});
        showBanner("error", "The requirement wasn't submitted", outcome.message);
        break;
      case "unreachable":
        showBanner("error", "Couldn't reach OntoCode", outcome.message, [
          { label: "Open settings", run: function () { send("openSettings"); } }
        ]);
        break;
      default:
        showBanner("error", "The requirement wasn't submitted", outcome.message + " Your answers are still in the form.");
    }
  }

   function renderSubmitter(submitter) {
    const previousId = submitterId;
    submitterId = submitter ? submitter.zoteroUserId : "";
    if (view === "submissions" && previousId !== null && previousId !== submitterId) {
      send("loadSubmissions");
    }
    connected = !!submitter;
    $("zoteroUserId").value = submitter ? submitter.zoteroUserId : "";
    $("zoteroUsername").value = submitter ? submitter.zoteroUsername : "";
    $("zoteroUserId").placeholder = submitter ? "" : "Not connected";
    $("zoteroUsername").placeholder = submitter ? "" : "Not connected";
    $("notConnected").hidden = connected;
    $("submitterHelp").hidden = !connected;
    updateSubmit();
  }

  function formatSize(bytes) {
    return bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function renderPdf(pdf) {
    $("pdfName").hidden = !pdf;
    $("removePdf").hidden = !pdf;
    $("pickPdf").textContent = pdf ? "Change…" : "Choose PDF…";
    $("pdfName").textContent = pdf ? pdf.name + " · " + formatSize(pdf.size) : "";
    setError("evidencePdf", "");
  }

   

  const viewListAction = { label: "My submissions", run: function () { setView("submissions"); } };

  function setView(name) {
    view = name === "submissions" ? "submissions" : "form";
    const showList = view === "submissions";
    $("form").hidden = showList;
    $("submissionsView").hidden = !showList;
    [["tabForm", !showList], ["tabSubmissions", showList]].forEach(function (tab) {
      $(tab[0]).setAttribute("aria-selected", String(tab[1]));
      $(tab[0]).tabIndex = tab[1] ? 0 : -1;
    });
    hideBanner();
    if (showList) { send("loadSubmissions"); }
  }

  
  function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) { node.textContent = text; }
    return node;
  }

  function formatDate(value) {
    const date = value ? new Date(value) : null;
    return date && !isNaN(date.getTime())
      ? date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
      : "";
  }

  function showNote(tone, text, action) {
    const note = $("submissionsNote");
    note.className = "inline-note" + (tone === "error" ? " error" : "");
    note.textContent = "";
    note.appendChild(el("span", "", text));
    if (action) {
      const button = el("button", "secondary", action.label);
      button.type = "button";
      button.addEventListener("click", action.run);
      note.appendChild(button);
    }
    note.hidden = false;
  }

  function submissionItem(item) {
    const li = el("li", "submission" + (item.available ? "" : " gone"));
    const top = el("div", "submission-top");
    top.appendChild(el("span", "submission-id", "#" + item.workPackageId));
    top.appendChild(el("span", "submission-title", item.title));
    if (item.status) { top.appendChild(el("span", "status", item.status)); }
    li.appendChild(top);

    const pdf = item.attachmentUploaded === true ? "PDF attached" : item.attachmentUploaded === false ? "PDF not attached" : "";
    const meta = [formatDate(item.createdAt), item.featureArea, pdf].filter(Boolean);
    if (meta.length) { li.appendChild(el("div", "submission-meta muted", meta.join(" · "))); }

    if (!item.available) {
      li.appendChild(el("div", "submission-meta muted", "No longer in OpenProject"));
    } else if (item.hasLink) {
      const open = el("button", "linklike", "Open in OpenProject");
      open.type = "button";
      open.addEventListener("click", function () { send("openSubmission", { workPackageId: item.workPackageId }); });
      li.appendChild(open);
    }
    return li;
  }

  function renderList(outcome) {
    const items = outcome.submissions || [];
    $("submissionsSummary").textContent =
      items.length === 0 ? "You haven't submitted any requirements yet."
        : items.length === 1 ? "1 submission, newest first"
          : items.length + " submissions, newest first";
    if (!outcome.liveStatus && items.length) {
      showNote("warning", "OpenProject didn't answer, so statuses aren't shown and titles are as you submitted them.");
    }
    items.forEach(function (item) { $("submissionsList").appendChild(submissionItem(item)); });
  }

  function renderSubmissions(outcome) {
    $("refreshSubmissions").disabled = false;
    $("submissionsNote").hidden = true;
    $("submissionsList").textContent = "";
    $("submissionsSummary").textContent = "";
    switch (outcome.kind) {
      case "loaded":
        renderList(outcome);
        break;
      case "notConnected":
        showNote("warning", "Connect Zotero to see your submissions. They're listed by your Zotero user ID.",
          { label: "Connect Zotero", run: function () { send("connect"); } });
        break;
      case "unreachable":
        showNote("error", outcome.message, { label: "Open settings", run: function () { send("openSettings"); } });
        break;
      default:
        showNote("error", outcome.message || "Your submissions couldn't be loaded.",
          { label: "Try again", run: function () { send("loadSubmissions"); } });
    }
  }

  function showLoading() {
    $("refreshSubmissions").disabled = true;
    $("submissionsSummary").textContent = "Loading your submissions…";
  }


  window.addEventListener("message", function (event) {
    const message = event.data || {};
    switch (message.type) {
      case "submitter": renderSubmitter(message.submitter); break;
      case "pdf": renderPdf(message.pdf); break;
      case "pdfError": setError("evidencePdf", message.message); break;
      case "busy": setBusy(!!message.value); break;
      case "result": renderResult(message.outcome || {}); break;
      case "view": setView(message.view); break;
      case "submissionsLoading": showLoading(); break;
      case "submissions": renderSubmissions(message.outcome || {}); break;
    }
  });

  $("form").addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy || !connected) { return; }
    hideBanner();
    const fields = readFields();
    const errors = clientErrors(fields);
    if (Object.keys(errors).length) {
      showErrors(errors);
      return;
    }
    clearErrors();
    
    send("submit", { fields: fields });
  });

  FIELDS.forEach(function (name) {
    $(name).addEventListener("input", function () { setError(name, ""); saveDraft(); });
    $(name).addEventListener("change", saveDraft);
  });
  $("clear").addEventListener("click", function () { hideBanner(); resetRequirement(); send("removePdf"); });
  $("pickPdf").addEventListener("click", function () { send("pickPdf"); });
  $("removePdf").addEventListener("click", function () { send("removePdf"); });
  $("connect").addEventListener("click", function () { send("connect"); });
  $("tabForm").addEventListener("click", function () { setView("form"); });
  $("tabSubmissions").addEventListener("click", function () { setView("submissions"); });
  $("refreshSubmissions").addEventListener("click", function () { send("loadSubmissions"); });
  
  document.querySelector(".tabs").addEventListener("keydown", function (event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") { return; }
    setView(view === "form" ? "submissions" : "form");
    $(view === "form" ? "tabForm" : "tabSubmissions").focus();
  });


  restoreDraft();
  updateSubmit();
  send("ready");
})();