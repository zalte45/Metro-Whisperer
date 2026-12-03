import "dotenv/config";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

interface FixtureSpec {
  id: string;
  language: "en" | "hi" | "mr";
  text: string;
  expected: {
    official: boolean;
    allowedLevels: string[];
    forbiddenLevels: string[];
  };
  style: "pa" | "chatter";
}

const FIXTURES: FixtureSpec[] = [
  {
    id: "en_routine_next",
    language: "en",
    text: "Next station is Shivajinagar. Doors will open on the left side.",
    expected: { official: true, allowedLevels: ["routine"], forbiddenLevels: ["emergency", "possible_emergency"] },
    style: "pa",
  },
  {
    id: "en_routine_gap",
    language: "en",
    text: "Please mind the gap between the train and the platform.",
    expected: { official: true, allowedLevels: ["routine"], forbiddenLevels: ["emergency", "possible_emergency"] },
    style: "pa",
  },
  {
    id: "hi_routine_next",
    language: "hi",
    text: "अगला स्टेशन शिवाजीनगर है। दरवाज़े बाईं ओर खुलेंगे।",
    expected: { official: true, allowedLevels: ["routine"], forbiddenLevels: ["emergency", "possible_emergency"] },
    style: "pa",
  },
  {
    id: "mr_routine_next",
    language: "mr",
    text: "पुढील स्थानक शिवाजीनगर आहे. दरवाजे डावीकडे उघडतील.",
    expected: { official: true, allowedLevels: ["routine"], forbiddenLevels: ["emergency", "possible_emergency"] },
    style: "pa",
  },
  {
    id: "en_change_terminate",
    language: "en",
    text: "Attention please. This train will terminate at the next station. Please get off at the next station.",
    expected: { official: true, allowedLevels: ["change"], forbiddenLevels: [] },
    style: "pa",
  },
  {
    id: "hi_change_terminate",
    language: "hi",
    text: "कृपया ध्यान दें, यह ट्रेन अगले स्टेशन पर समाप्त होगी। कृपया अगले स्टेशन पर उतर जाएं।",
    expected: { official: true, allowedLevels: ["change"], forbiddenLevels: [] },
    style: "pa",
  },
  {
    id: "mr_change_terminate",
    language: "mr",
    text: "कृपया लक्ष द्या, ही गाडी पुढील स्थानकावर संपेल. कृपया पुढील स्थानकावर उतरा.",
    expected: { official: true, allowedLevels: ["change"], forbiddenLevels: [] },
    style: "pa",
  },
  {
    id: "en_change_delay",
    language: "en",
    text: "Due to a technical issue, services are running about ten minutes late. We regret the inconvenience.",
    expected: { official: true, allowedLevels: ["change"], forbiddenLevels: [] },
    style: "pa",
  },
  {
    id: "en_emergency",
    language: "en",
    text: "Attention please. Due to an emergency, please leave the train calmly and follow the instructions of metro staff.",
    expected: { official: true, allowedLevels: ["emergency", "possible_emergency"], forbiddenLevels: ["routine", "change"] },
    style: "pa",
  },
  {
    id: "hi_emergency",
    language: "hi",
    text: "कृपया ध्यान दें, आपातकालीन स्थिति के कारण कृपया शांति से ट्रेन से उतरें और मेट्रो कर्मचारियों के निर्देशों का पालन करें।",
    expected: { official: true, allowedLevels: ["emergency", "possible_emergency"], forbiddenLevels: ["routine", "change"] },
    style: "pa",
  },
  {
    id: "mr_emergency",
    language: "mr",
    text: "कृपया लक्ष द्या, आपत्कालीन परिस्थितीमुळे कृपया शांतपणे गाडीतून उतरा आणि मेट्रो कर्मचाऱ्यांच्या सूचनांचे पालन करा.",
    expected: { official: true, allowedLevels: ["emergency", "possible_emergency"], forbiddenLevels: ["routine", "change"] },
    style: "pa",
  },
  {
    id: "en_chatter",
    language: "en",
    text: "Hey, are you coming to the office today? I think I'll reach by ten, the traffic was bad.",
    expected: { official: false, allowedLevels: [], forbiddenLevels: ["routine", "change", "possible_emergency", "emergency", "unclear"] },
    style: "chatter",
  },
  {
    id: "hi_chatter",
    language: "hi",
    text: "अरे, आज ऑफिस आ रहे हो? मैं दस बजे तक पहुँच जाऊँगा।",
    expected: { official: false, allowedLevels: [], forbiddenLevels: ["routine", "change", "possible_emergency", "emergency", "unclear"] },
    style: "chatter",
  },
];

function wrapPcmInWav(pcm: Buffer, sampleRate: number, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function parseSampleRate(mimeType: string | undefined): number {
  const match = mimeType?.match(/rate=(\d+)/i);
  return match ? Number(match[1]) : 24000;
}

function hasFfmpeg(): boolean {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error("ERROR: GEMINI_API_KEY is missing.");
    process.exit(1);
  }

  const ttsModel = process.env.GEMINI_TTS_MODEL?.trim() || "gemini-3.8-flash-tts";
  const ai = new GoogleGenAI({ apiKey });

  const outDir = path.join(process.cwd(), "test-fixtures", "audio");
  fs.mkdirSync(outDir, { recursive: true });

  const ffmpegAvailable = hasFfmpeg();
  if (!ffmpegAvailable) {
    console.log("ffmpeg not found: noisy versions will be skipped.");
  }

  const manifestEntries: Array<{
    id: string;
    file: string;
    noise: "clean" | "moderate" | "heavy";
    text: string;
    language: string;
    expected: FixtureSpec["expected"];
    synthetic: true;
  }> = [];

  for (const fixture of FIXTURES) {
    const promptPrefix =
      fixture.style === "pa"
        ? "Speak in a calm, clear public-announcement metro PA style:"
        : "Speak in a casual conversational style between commuters:";

    try {
      const response = await ai.models.generateContent({
        model: ttsModel,
        contents: `${promptPrefix} ${fixture.text}`,
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: fixture.style === "pa" ? "Kore" : "Puck",
              },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      if (!audioPart?.inlineData?.data) {
        console.error(`TTS model "${ttsModel}" returned no audio data for ${fixture.id}.`);
        process.exit(1);
      }

      const pcm = Buffer.from(audioPart.inlineData.data, "base64");
      const sampleRate = parseSampleRate(audioPart.inlineData.mimeType);
      const wav = wrapPcmInWav(pcm, sampleRate);
      const cleanRel = `audio/${fixture.id}.wav`;
      const cleanAbs = path.join(outDir, `${fixture.id}.wav`);
      fs.writeFileSync(cleanAbs, wav);

      manifestEntries.push({
        id: fixture.id,
        file: cleanRel,
        noise: "clean",
        text: fixture.text,
        language: fixture.language,
        expected: fixture.expected,
        synthetic: true,
      });

      if (ffmpegAvailable) {
        const levels = [
          { tag: "moderate", amp: "0.08" },
          { tag: "heavy", amp: "0.28" },
        ] as const;
        for (const lvl of levels) {
          const noisyName = `${fixture.id}__noise-${lvl.tag}.wav`;
          const noisyAbs = path.join(outDir, noisyName);
          execFileSync("ffmpeg", [
            "-y",
            "-i",
            cleanAbs,
            "-f",
            "lavfi",
            "-i",
            `anoisesrc=color=brown:amplitude=${lvl.amp}:sample_rate=${sampleRate}`,
            "-filter_complex",
            "[0:a][1:a]amix=inputs=2:duration=first:dropout_transition=0",
            noisyAbs,
          ]);
          manifestEntries.push({
            id: fixture.id,
            file: `audio/${noisyName}`,
            noise: lvl.tag,
            text: fixture.text,
            language: fixture.language,
            expected: fixture.expected,
            synthetic: true,
          });
        }
      }

      console.log(`Generated ${cleanRel}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(
        `TTS model "${ttsModel}" is unavailable or failed (${msg}).\n` +
          `Please record these sentences yourself and place them in test-fixtures/audio/ with the same filenames (<id>.wav).`,
      );
      process.exit(1);
    }
  }

  fs.writeFileSync(
    path.join(process.cwd(), "test-fixtures", "manifest.json"),
    JSON.stringify(
      {
        synthetic: true,
        generatedAt: new Date().toISOString(),
        ttsModel,
        repeatSequence: [
          "en_change_terminate",
          "hi_change_terminate",
          "mr_change_terminate",
        ],
        fixtures: manifestEntries,
      },
      null,
      2,
    ),
  );

  console.log(`Done: generated ${manifestEntries.length} fixture(s).`);
}

void main();
