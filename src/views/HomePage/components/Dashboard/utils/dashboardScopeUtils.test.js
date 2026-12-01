import { describe, it, expect } from "vitest";
import {
  applyDashboardScope,
  buildCompanyDataset,
  DASHBOARD_SCOPES,
} from "./dashboardScopeUtils";

const sampleRows = [
  {
    caseNumber: "10001",
    requestType: "Support Ticket",
    status: "In Progress",
    contactEmail: "you@dealer.com",
    submittedAt: "2026-01-10T12:00:00.000Z",
  },
  {
    caseNumber: "10002",
    requestType: "Dealer Warranty Claim",
    status: "Need Info",
    contactEmail: "you@dealer.com",
    submittedAt: "2026-01-05T12:00:00.000Z",
  },
  { draftId: "d1", requestType: "Draft", status: "--", contactEmail: "--" },
];

describe("dashboardScopeUtils", () => {
  it("builds a company dataset at least as large as personal rows", () => {
    const company = buildCompanyDataset(sampleRows);
    const mine = applyDashboardScope(sampleRows, DASHBOARD_SCOPES.ME);
    expect(company.length).toBeGreaterThanOrEqual(mine.length);
    expect(company.length).toBeGreaterThanOrEqual(sampleRows.length);
  });

  it("marks ownership and filters to me scope", () => {
    const mine = applyDashboardScope(sampleRows, DASHBOARD_SCOPES.ME);
    expect(mine.every((row) => row._ownedByViewer)).toBe(true);
    expect(mine.length).toBeLessThanOrEqual(sampleRows.length);
  });

  it("returns company totals >= personal totals", () => {
    const personal = applyDashboardScope(sampleRows, DASHBOARD_SCOPES.ME);
    const company = applyDashboardScope(sampleRows, DASHBOARD_SCOPES.COMPANY);
    expect(company.length).toBeGreaterThanOrEqual(personal.length);
  });

});