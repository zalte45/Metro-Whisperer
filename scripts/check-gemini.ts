import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error("ERROR: GEMINI_API_KEY is missing in .env or environment.");
    process.exit(1);
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const ai = new GoogleGenAI({ apiKey });

  const startedAt = Date.now();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: "Reply with the single word: READY",
      config: { temperature: 0 },
    });
    const latencyMs = Date.now() - startedAt;
    const reply = (response.text ?? "").trim();
    console.log(`OK model=${model} latencyMs=${latencyMs} reply=${JSON.stringify(reply)}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const lower = message.toLowerCase();

    if (
      lower.includes("api key") ||
      lower.includes("permission") ||
      lower.includes("unauthorized") ||
      lower.includes("403") ||
      lower.includes("401")
    ) {
      console.error("ERROR: Gemini API key is invalid, missing, or lacks permission.");
      process.exit(1);
    }

    if (
      lower.includes("not found") ||
      lower.includes("404") ||
      lower.includes("is not supported") ||
      lower.includes("503") ||
      lower.includes("unavailable")
    ) {
      console.error(`Model "${model}" is currently unavailable (${message}).`);
      try {
        const pager = await ai.models.list();
        const available: string[] = [];
        for await (const m of pager) {
          if (m.supportedActions?.includes("generateContent") && m.name) {
            available.push(m.name.replace(/^models\//, ""));
          }
        }
        console.error("Available models supporting generateContent:");
        for (const name of available) {
          console.error(`  - ${name}`);
        }
        if (available.length > 0) {
          console.error(
            `You can wait for ${model} or set GEMINI_MODEL in .env to an available model (for example, GEMINI_MODEL=gemini-3.6-flash).`,
          );
        }
      } catch {
        console.error("Could not list available models.");
      }
      process.exit(1);
    }

    console.error(`ERROR calling Gemini (${model}): ${message}`);
    process.exit(1);
  }
}

void main();
