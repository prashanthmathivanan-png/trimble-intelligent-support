export const DASHBOARD_SCOPES = {
  ME: "me",
  COMPANY: "company",
};

/** Demo stand-in for the signed-in user when requester email is missing. */
export const DEMO_VIEWER_EMAIL = "you@dealer.com";

const TEAM_EMAILS = [
  "m.rossi@geo.eu",
  "j.smith@survey.com",
  "l.chen@build.cn",
  "p.nair@terra.in",
  "a.kumar@dealer.com",
];

const hashString = (value = "") => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const pick = (arr, seed) => arr[seed % arr.length];

const isOwnedByViewer = (row, viewerEmail) => {
  if (row.draftId || row.isSubmitting || row.requestType === "Draft" || row.requestType === "Submitting...") {
    return true;
  }
  if (row.contactEmail && row.contactEmail !== "--" && row.contactEmail === viewerEmail) {
    return true;
  }
  const key = row.caseNumber || row.caseId || row.draftId || row.subject || "";
  return hashString(String(key)) % 4 !== 0;
};

export const annotateOwnership = (rows, viewerEmail = DEMO_VIEWER_EMAIL) =>
  rows.map((row) => ({
    ...row,
    _ownedByViewer: isOwnedByViewer(row, viewerEmail),
  }));

/**
 * Expand loaded rows into a deterministic company dataset (personal ⊆ company).
 */
export const buildCompanyDataset = (sourceRows, viewerEmail = DEMO_VIEWER_EMAIL) => {
  const personal = annotateOwnership(sourceRows, viewerEmail);
  const extras = [];
  const templates = personal.filter((r) => !r.draftId && r.caseNumber && r.caseNumber !== "--");
  const extraCount = Math.max(12, Math.ceil(personal.length * 1.35));

  for (let i = 0; i < extraCount; i += 1) {
    const template = templates[i % Math.max(templates.length, 1)] || personal[i % Math.max(personal.length, 1)];
    if (!template) continue;
    const seed = hashString(`${template.caseNumber}-${i}`);
    const email = pick(TEAM_EMAILS, seed);
    const ageDays = 3 + (seed % 45);
    const submittedAt =
      template.submittedAt ||
      new Date(Date.now() - ageDays * 86400000).toISOString();
    extras.push({
      ...template,
      caseNumber: `9${3000000 + seed % 900000}`,
      contactEmail: email,
      requester: email,
      subject: template.subject ? `${template.subject} (team)` : `Team case ${i + 1}`,
      submittedAt,
      _ownedByViewer: false,
      _syntheticTeam: true,
    });
  }

  const company = [...personal, ...extras];
  const seen = new Set();
  return company.filter((row) => {
    const key = row.draftId || row.caseNumber;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const applyDashboardScope = (sourceRows, scope, viewerEmail = DEMO_VIEWER_EMAIL) => {
  const companyRows = buildCompanyDataset(sourceRows, viewerEmail);
  if (scope === DASHBOARD_SCOPES.COMPANY) {
    return companyRows;
  }
  return companyRows.filter((row) => row._ownedByViewer);
};
