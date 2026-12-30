// JobsDB bookmarklet export — run in the owner's browser on a JobsDB search page.
// Setup: DevTools > Bookmarks > add bookmark, name "Export JobsDB JSON", URL =
//   javascript:  followed by this file's contents (newlines are fine in a bookmark).
// It reads only the rendered job cards, stores nothing, and downloads one JSON file.

(function () {
  "use strict";
  var CARDS = '[data-testid="job-card"], [data-automation="normalJob"]';

  function text(el) {
    if (!el) return null;
    var t = (el.innerText || el.textContent || "").replace(/[\u200b-\u200f\u2060\ufeff]/g, "").trim();
    return t || null;
  }

  function salaryOf(card) {
    var el = card.querySelector('[data-testid="job-salary"]');
    if (!el) return null;
    var label = el.getAttribute("aria-label") || text(el) || "";
    return label.replace(/^Salary:\s*/i, "").trim() || null;
  }

  function employmentOf(card) {
    var el = card.querySelector('[data-automation="employmentType"]');
    if (el) return text(el);
    var m = (card.innerText || "").match(/This is a ([^.]+?) job/i);
    return m ? m[1].trim() : null;
  }

  function companyUrlOf(card) {
    var a = card.querySelector('a[href*="/companies/"]');
    if (!a) return null;
    var href = a.getAttribute("href") || "";
    try { return new URL(href, location.origin).href; } catch (e) { return null; }
  }

  var seen = {};
  var jobs = [];
  document.querySelectorAll(CARDS).forEach(function (card) {
    var titleEl = card.querySelector('[data-automation="jobTitle"] a') || card.querySelector('a[href*="/job/"]');
    if (!titleEl) return;
    var href = titleEl.getAttribute("href") || "";
    var m = href.match(/\/job\/(\d+)/);
    if (!m) return;
    var id = m[1];
    if (seen[id]) return;
    seen[id] = true;

    var title = text(titleEl) || (card.getAttribute("aria-label") || "").replace(/^Job:\s*/i, "").trim() || null;
    jobs.push({
      id: id,
      title: title,
      company: text(card.querySelector('[data-automation="jobCompany"]')),
      companyUrl: companyUrlOf(card),
      location: text(card.querySelector('[data-automation="jobLocation"]')),
      date: text(card.querySelector('[data-automation="jobListingDate"] span')) ||
            text(card.querySelector('[data-automation="jobListingDate"]')),
      salary: salaryOf(card),
      employmentType: employmentOf(card),
      snippet: text(card.querySelector('[data-automation="jobShortDescription"]')),
      url: "https://hk.jobsdb.com/job/" + id,
    });
  });

  if (!jobs.length) {
    alert("No JobsDB job cards found on this page. Open a search result page first.");
    return;
  }

  var d = new Date();
  var stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  var blob = new Blob([JSON.stringify(jobs, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "jobsdb-export-" + stamp + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  console.log("JobsDB export: " + jobs.length + " postings -> " + a.download);
})();
