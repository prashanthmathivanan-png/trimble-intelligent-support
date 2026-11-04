import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchCasePdfComments, fetchCasePdfEmails } from "./fetchCaseSideData";
import { CasesService } from "../../../services/CaseManagementServices/casesService";
import { EmailsService } from "../../../services/CaseManagementServices/emailsService";

vi.mock("../../../services/CaseManagementServices/casesService", () => ({
  CasesService: {
    getCaseComments: vi.fn(),
  },
}));

vi.mock("../../../services/CaseManagementServices/emailsService", () => ({
  EmailsService: {
    getCaseEmailThreads: vi.fn(),
    getCaseEmailThreadReplies: vi.fn(),
  },
}));

describe("fetchCaseSideData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty comments when case number is missing", async () => {
    await expect(fetchCasePdfComments("")).resolves.toEqual([]);
  });

  it("paginates comments", async () => {
    CasesService.getCaseComments
      .mockResolvedValueOnce({
        comments: [{ createdBy: "A", body: "First", createdAt: "2026-01-01" }],
        pagination: { hasNext: true, nextCursor: "c2" },
      })
      .mockResolvedValueOnce({
        comments: [{ createdBy: "B", body: "Second", createdAt: "2026-01-02" }],
        pagination: { hasNext: false, nextCursor: null },
      });

    const comments = await fetchCasePdfComments("CASE-1");
    expect(comments).toEqual([
      { author: "A", text: "First", createdAt: "2026-01-01" },
      { author: "B", text: "Second", createdAt: "2026-01-02" },
    ]);
  });

  it("stops comment pagination when the backend repeats a cursor", async () => {
    CasesService.getCaseComments
      .mockResolvedValueOnce({
        comments: [{ createdBy: "A", body: "First", createdAt: "2026-01-01" }],
        pagination: { hasNext: true, nextCursor: "c2" },
      })
      .mockResolvedValueOnce({
        comments: [{ createdBy: "B", body: "Second", createdAt: "2026-01-02" }],
        pagination: { hasNext: true, nextCursor: "c2" },
      });

    const comments = await fetchCasePdfComments("CASE-1");
    expect(comments).toHaveLength(2);
    expect(CasesService.getCaseComments).toHaveBeenCalledTimes(2);
  });

  it("fetches email threads and strips HTML bodies", async () => {
    EmailsService.getCaseEmailThreads.mockResolvedValue({
      threads: [
        {
          threadKey: "t1",
          subject: "Hello",
          fromName: "Sender",
          fromAddress: "a@b.com",
          createdAt: "2026-01-01",
        },
      ],
      pagination: { hasNext: false },
    });
    EmailsService.getCaseEmailThreadReplies.mockResolvedValue({
      replies: [
        {
          body: "<p>Hi&nbsp;there</p>",
          bodyType: "html",
          fromName: "Sender",
          fromAddress: "a@b.com",
          to: "receiver@example.com",
          createdAt: "2026-01-01",
        },
      ],
      pagination: { hasNext: false },
    });

    const emails = await fetchCasePdfEmails("CASE-1");
    expect(emails[0].subject).toBe("Hello");
    expect(emails[0].replies[0].body).toBe("Hi there");
    expect(emails[0].replies[0].fromAddress).toBe("a@b.com");
    expect(emails[0].replies[0].to).toBe("receiver@example.com");
    expect(emails[0].replies[0]).not.toHaveProperty("fromName");
  });

  it("decodes HTML entities once when stripping email bodies", async () => {
    EmailsService.getCaseEmailThreads.mockResolvedValue({
      threads: [{ threadKey: "t1", subject: "Entities", fromAddress: "a@b.com" }],
      pagination: { hasNext: false },
    });
    EmailsService.getCaseEmailThreadReplies.mockResolvedValue({
      replies: [
        {
          body: "<p>It&#39;s &quot;ok&quot; &amp;lt;tag&amp;gt;</p>",
          bodyType: "html",
          fromAddress: "a@b.com",
          to: "b@c.com",
          createdAt: "2026-01-01",
        },
      ],
      pagination: { hasNext: false },
    });

    const emails = await fetchCasePdfEmails("CASE-1");
    // Single decode: &#39;/&quot; become quotes; &amp;lt; becomes &lt; (not <).
    expect(emails[0].replies[0].body).toBe('It\'s "ok" &lt;tag&gt;');
  });
});
