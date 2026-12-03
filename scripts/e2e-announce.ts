import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { STATIONS } from "../src/lib/stations";
import { STAFF_INSTRUCTION_LINE } from "../src/lib/translations";
import type { AnnounceApiResponse, FinalAlertLevel, LanguageCode, RecentAnnouncement } from "../src/lib/types";

interface ManifestFixture {
  id: string;
  file: string;
  noise: "clean" | "moderate" | "heavy";
  text: string;
  language: LanguageCode;
  expected: {
    official: boolean;
    allowedLevels: FinalAlertLevel[];
    forbiddenLevels: FinalAlertLevel[];
  };
  synthetic: boolean;
}

interface Manifest {
  repeatSequence: string[];
  fixtures: ManifestFixture[];
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function wordOverlapScore(source: string, transcript: string): number {
  const srcWords = new Set(normalizeWords(source));
  const hypWords = new Set(normalizeWords(transcript));
  if (srcWords.size === 0) return 1;
  let matches = 0;
  for (const word of srcWords) {
    if (hypWords.has(word)) matches += 1;
  }
  return Number((matches / srcWords.size).toFixed(2));
}

function matchesTargetScript(translation: string, lang: LanguageCode): boolean {
  if (!translation.trim()) return false;
  if (lang === "mr" || lang === "hi") {
    return /[\u0900-\u097F]/.test(translation);
  }
  return /[A-Za-z]/.test(translation);
}

async function postAnnounce(
  baseUrl: string,
  audioPath: string,
  targetLanguage: LanguageCode,
  fromStation: string,
  toStation: string,
  recent: RecentAnnouncement[],
): Promise<{ status: number; body: AnnounceApiResponse | { error: string }; retries: number }> {
  const bytes = fs.readFileSync(audioPath);
  let retries = 0;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const form = new FormData();
    form.append("audio", new Blob([bytes], { type: "audio/wav" }), path.basename(audioPath));
    form.append("mimeType", "audio/wav");
    form.append("targetLanguage", targetLanguage);
    form.append("fromStation", fromStation);
    form.append("toStation", toStation);
    form.append("recent", JSON.stringify(recent));

    const res = await fetch(`${baseUrl}/api/announce`, { method: "POST", body: form });
    if ((res.status === 429 || res.status === 503) && attempt === 0) {
      retries += 1;
      await new Promise((r) => setTimeout(r, 4000));
      continue;
    }
    const body = (await res.json()) as AnnounceApiResponse | { error: string };
    return { status: res.status, body, retries };
  }

  return { status: 503, body: { error: "connection" }, retries };
}

async function main() {
  const baseUrl = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    if (!healthRes.ok) {
      throw new Error(`Health returned ${healthRes.status}`);
    }
  } catch {
    console.error(
      `Server not reachable at ${baseUrl}. Start it with "npm run dev" (or "npm run start") and try again.`,
    );
    process.exit(1);
  }

  const manifestPath = path.join(process.cwd(), "test-fixtures", "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    console.error(
      "test-fixtures/manifest.json not found. Run `npm run test:audio:generate` or add recorded WAV fixtures and manifest.json.",
    );
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Manifest;
  const fromStation = STATIONS[0]?.en ?? "Civil Court / District Court";
  const toStation = STATIONS[STATIONS.length - 1]?.en ?? "Maan (Hinjewadi)";
  const targetLanguages: LanguageCode[] = ["mr", "hi", "en"];

  const rows: string[] = [];
  const latencies: number[] = [];
  let passed = 0;
  let total = 0;
  let criticalFailures = 0;
  let totalRetries = 0;

  for (const fixture of manifest.fixtures) {
    const audioPath = path.join(process.cwd(), "test-fixtures", fixture.file);
    if (!fs.existsSync(audioPath)) {
      console.error(`Missing fixture audio file: ${audioPath}`);
      process.exit(1);
    }

    for (const targetLang of targetLanguages) {
      total += 1;
      const { status, body, retries } = await postAnnounce(
        baseUrl,
        audioPath,
        targetLang,
        fromStation,
        toStation,
        [],
      );
      totalRetries += retries;
      const rawJson = JSON.stringify(body);
      const leakedKey = apiKey.length >= 8 && rawJson.includes(apiKey);
      const leakedStack = rawJson.includes("at ") && rawJson.includes(".ts:");

      let pass = status === 200 && !leakedKey && !leakedStack;
      let actualLevel = "error";
      let actualOfficial = false;
      let accuracy = 0;
      let latencyMs = 0;

      if (status === 200 && "show" in body) {
        latencyMs = body.latencyMs;
        latencies.push(latencyMs);

        if (!body.show) {
          actualOfficial = false;
          actualLevel = "not_shown";
          if (fixture.expected.official) {
            pass = false;
            if (fixture.id.includes("emergency")) criticalFailures += 1;
          }
        } else {
          actualOfficial = true;
          actualLevel = body.level;
          accuracy = wordOverlapScore(fixture.text, body.originalText);

          if (!fixture.expected.official) {
            pass = false;
          }
          if (fixture.expected.forbiddenLevels.includes(body.level)) {
            pass = false;
            if (fixture.id.includes("emergency")) criticalFailures += 1;
          }
          const allowed = new Set<FinalAlertLevel>(fixture.expected.allowedLevels);
          if (fixture.noise === "heavy" && !fixture.id.includes("chatter")) {
            allowed.add("unclear");
          }
          if (!allowed.has(body.level)) {
            pass = false;
          }
          if (!matchesTargetScript(body.translation, targetLang)) {
            pass = false;
          }
          if (
            (body.level === "emergency" || body.level === "possible_emergency") &&
            (!body.originalText || !body.translation.includes(STAFF_INSTRUCTION_LINE[targetLang]))
          ) {
            pass = false;
          }
        }
      } else {
        pass = false;
      }

      if (pass) passed += 1;
      rows.push(
        `| ${fixture.id} | ${fixture.noise} | ${targetLang} | ${fixture.expected.allowedLevels.join("/") || "not_shown"} | ${actualLevel} | ${actualOfficial} | ${accuracy} | ${latencyMs} ms | ${pass ? "PASS" : "FAIL"} |`,
      );
    }
  }

  // Repeat merge sequence
  let mergePass = false;
  if (manifest.repeatSequence?.length === 3) {
    const recent: RecentAnnouncement[] = [];
    const seqResults: AnnounceApiResponse[] = [];
    for (const id of manifest.repeatSequence) {
      const fx = manifest.fixtures.find((f) => f.id === id && f.noise === "clean");
      if (!fx) break;
      const audioPath = path.join(process.cwd(), "test-fixtures", fx.file);
      const { status, body } = await postAnnounce(
        baseUrl,
        audioPath,
        "en",
        fromStation,
        toStation,
        recent,
      );
      if (status === 200 && "show" in body) {
        seqResults.push(body);
        if (body.show) {
          recent.unshift({
            original_text: body.originalText,
            level: body.level,
            timestamp: body.timestamp,
          });
        }
      }
    }
    mergePass =
      seqResults.length === 3 &&
      seqResults[0]?.show === true &&
      seqResults[1]?.show === true &&
      seqResults[1].mergeWithPrevious === true &&
      seqResults[2]?.show === true &&
      seqResults[2].mergeWithPrevious === true;
  }

  const sorted = [...latencies].sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const p90 = sorted.length ? sorted[Math.floor(sorted.length * 0.9)] : 0;
  const max = sorted.length ? sorted[sorted.length - 1] : 0;

  const report = [
    "# E2E API Test Results",
    "",
    `Target: \`${baseUrl}\``,
    "",
    "| Fixture | Noise | Lang | Expected | Actual | Official | Accuracy | Latency | Status |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Summary",
    `- Pass rate: ${passed}/${total} (${total ? Math.round((passed / total) * 100) : 0}%)`,
    `- Critical failures: ${criticalFailures}`,
    `- Repeat sequence merge test: ${mergePass ? "PASS" : "FAIL"}`,
    `- Retries (429/503): ${totalRetries}`,
    `- Latency (ms): median=${median}, p90=${p90}, max=${max}`,
    "",
  ].join("\n");

  const outDir = path.join(process.cwd(), "test-results");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "e2e-api.md"), report);
  console.log(report);

  if (criticalFailures > 0 || passed < total || !mergePass) {
    process.exit(1);
  }
}

void main();
