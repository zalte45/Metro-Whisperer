import { beforeEach, describe, expect, it, vi } from "vitest";

const { analyzeMock } = vi.hoisted(() => ({
  analyzeMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/gemini/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/gemini/client")>(
    "@/lib/gemini/client",
  );
  return {
    ...actual,
    analyzeAnnouncementAudio: (...args: unknown[]) => analyzeMock(...args),
  };
});

import { GeminiConnectionError } from "@/lib/gemini/client";
import { UNCLEAR_HEADLINE } from "@/lib/translations";
import { POST } from "@/app/api/announce/route";

function buildValidForm(overrides: Record<string, string | Blob | null> = {}): FormData {
  const form = new FormData();
  const audio = overrides.audio === undefined ? new Blob([new Uint8Array(64)], { type: "audio/webm" }) : overrides.audio;
  if (audio !== null) form.append("audio", audio);
  if (overrides.mimeType !== null) form.append("mimeType", (overrides.mimeType as string) ?? "audio/webm");
  if (overrides.targetLanguage !== null) form.append("targetLanguage", (overrides.targetLanguage as string) ?? "en");
  if (overrides.fromStation !== null) form.append("fromStation", (overrides.fromStation as string) ?? "Civil Court");
  if (overrides.toStation !== null) form.append("toStation", (overrides.toStation as string) ?? "Maan");
  if (overrides.recent !== undefined && overrides.recent !== null) {
    form.append("recent", overrides.recent as string);
  }
  return form;
}

describe("POST /api/announce", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = "AIzaTestSecretKeyValue123456";
  });

  it("returns 400 for missing audio file", async () => {
    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm({ audio: null }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for non-audio MIME type", async () => {
    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm({
        audio: new Blob(["hello"], { type: "text/plain" }),
        mimeType: "text/plain",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for files larger than 5 MB", async () => {
    const bigBuffer = new Uint8Array(5 * 1024 * 1024 + 10);
    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm({
        audio: new Blob([bigBuffer], { type: "audio/webm" }),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid targetLanguage", async () => {
    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm({ targetLanguage: "fr" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 503 with { error: 'connection' } and no secret/stack when Gemini fails", async () => {
    analyzeMock.mockRejectedValueOnce(new GeminiConnectionError("Timeout AIzaTestSecretKeyValue123456"));
    const consoleErrSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm(),
    });
    const res = await POST(req);
    const json = await res.json();
    const serialized = JSON.stringify(json);

    expect(res.status).toBe(503);
    expect(json).toEqual({ error: "connection" });
    expect(serialized).not.toContain("AIzaTestSecretKeyValue123456");
    expect(serialized).not.toContain("at ");

    consoleErrSpy.mockRestore();
  });

  it("returns unclear with HTTP 200 when Gemini returns invalid JSON", async () => {
    analyzeMock.mockResolvedValueOnce({
      parsed: null,
      parseFailed: true,
      latencyMs: 215,
    });

    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm({ targetLanguage: "en" }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.show).toBe(true);
    expect(json.level).toBe("unclear");
    expect(json.translation).toBe(UNCLEAR_HEADLINE.en);
  });

  it("does not log audio content, transcripts, or API key", async () => {
    const secretTranscript = "SECRET_TRANSCRIPT_SHIVAJINAGAR_999";
    analyzeMock.mockResolvedValueOnce({
      parsed: {
        is_official_announcement: true,
        original_text: secretTranscript,
        original_language: "en",
        translation: secretTranscript,
        level: "routine",
        confidence: "high",
        same_as_previous: false,
        stations_mentioned: ["Shivajinagar"],
        affects_my_journey: false,
      },
      parseFailed: false,
      latencyMs: 145,
    });

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const req = new Request("http://localhost/api/announce", {
      method: "POST",
      body: buildValidForm(),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(JSON.stringify(json)).not.toContain("AIzaTestSecretKeyValue123456");

    const allLogs = [
      ...logSpy.mock.calls.flat(),
      ...infoSpy.mock.calls.flat(),
      ...errSpy.mock.calls.flat(),
    ].join(" ");

    expect(allLogs).not.toContain(secretTranscript);
    expect(allLogs).not.toContain("AIzaTestSecretKeyValue123456");

    logSpy.mockRestore();
    infoSpy.mockRestore();
    errSpy.mockRestore();
  });
});
