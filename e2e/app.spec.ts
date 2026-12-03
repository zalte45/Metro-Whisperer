import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

function makeTinyWavBuffer(): Buffer {
  const sampleRate = 8000;
  const numSamples = 8000; // 1 second silent PCM
  const pcm = Buffer.alloc(numSamples * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function installDeviceStubs(page: Page) {
  await page.addInitScript(() => {
    const win = window as unknown as {
      __vibrateCalls: unknown[];
      __wakeLockCalls: number;
    };
    win.__vibrateCalls = [];
    win.__wakeLockCalls = 0;

    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: (pattern: number | number[]) => {
        win.__vibrateCalls.push(pattern);
        return true;
      },
    });

    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          win.__wakeLockCalls += 1;
          return {
            released: false,
            release: async () => undefined,
          };
        },
      },
    });
  });
}

async function completeOnboarding(page: Page, languageLabel = "English") {
  await page.goto("/");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("radio", { name: new RegExp(languageLabel) }).click();
  await page.getByRole("button", { name: /Continue in/i }).click();
  await page.getByRole("button", { name: "Start journey" }).click();
}

async function uploadDemoAudio(page: Page) {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  const wav = makeTinyWavBuffer();
  await page.getByLabel("Upload demo audio file").setInputFiles({
    name: "sample.wav",
    mimeType: "audio/wav",
    buffer: wav,
  });
}

test.describe("Metro Whisperer UI E2E", () => {

  test("1. Onboarding flow selects Marathi and displays MR in app header", async ({ page }) => {
    await installDeviceStubs(page);
    await completeOnboarding(page, "मराठी");
    await expect(page.locator(".language-pill")).toHaveText("MR");
  });

  test("2. Live pipeline with fake mic audio fixture against real /api/announce", async ({
    browser,
  }) => {
    const fixturePath = path.join(
      process.cwd(),
      "test-fixtures",
      "audio",
      "en_change_terminate.wav",
    );
    const hasFixture = fs.existsSync(fixturePath);
    const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    test.skip(
      !hasFixture || !hasKey,
      "Skipped: test-fixtures/audio/en_change_terminate.wav not generated (TTS unavailable) or GEMINI_API_KEY missing.",
    );

    const context = await browser.newContext({
      permissions: ["microphone"],
    });
    const page = await context.newPage();
    await installDeviceStubs(page);
    await completeOnboarding(page, "English");

    await expect(page.getByText(/Announcement in progress/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/JOURNEY CHANGE/i)).toBeVisible({ timeout: 20_000 });

    const calls = await page.evaluate(
      () => (window as unknown as { __vibrateCalls: unknown[] }).__vibrateCalls,
    );
    expect(calls).toContainEqual([80]);
    expect(calls).toContainEqual([400, 200, 400, 200, 400]);
    await context.close();
  });

  test("3. Emergency flow opens overlay, vibrates repeatedly, returns to Journey on dismiss, and stays in history", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    await page.route("**/api/announce", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          show: true,
          level: "emergency",
          translation: "Please leave the train immediately.\nFollow instructions from metro staff.",
          originalText: "लक्ष द्या: कृपया ट्रेनमधून उतरा.",
          originalLanguage: "mr",
          affectsMyJourney: true,
          stationsMentioned: [],
          correctedStations: [],
          sameAsPrevious: false,
          mergeWithPrevious: false,
          upgradePrevious: false,
          staffInstructionLine: "Follow instructions from metro staff.",
          timestamp: Date.now(),
          latencyMs: 140,
        }),
      });
    });

    await completeOnboarding(page, "English");
    await uploadDemoAudio(page);

    const alertOverlay = page.locator(".emergency-screen");
    await expect(alertOverlay).toBeVisible();
    await expect(alertOverlay).toContainText("Please leave the train immediately.");
    await expect(alertOverlay).toContainText("लक्ष द्या: कृपया ट्रेनमधून उतरा.");
    await expect(alertOverlay).toContainText("Follow instructions from metro staff.");

    const vibCalls = await page.evaluate(
      () => (window as unknown as { __vibrateCalls: unknown[] }).__vibrateCalls,
    );
    expect(vibCalls).toContainEqual([700, 200, 700, 200, 700]);

    await page.getByRole("button", { name: "Dismiss alert" }).click();
    await expect(alertOverlay).toBeHidden();
    await expect(page.getByRole("button", { name: "Journey", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await page.getByRole("button", { name: "Captions" }).click();
    await expect(page.locator(".history-card")).toContainText("EMERGENCY");
    await expect(page.locator(".history-card")).toContainText(
      "Please leave the train immediately.",
    );
  });

  test("4. Possible emergency displays strong alert card and never downgrades to routine", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    await page.route("**/api/announce", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          show: true,
          level: "possible_emergency",
          translation: "Please [unclear] leave.\nFollow instructions from metro staff.",
          originalText: "कृपया [unclear] उतरा.",
          originalLanguage: "mr",
          affectsMyJourney: true,
          stationsMentioned: [],
          correctedStations: [],
          sameAsPrevious: false,
          mergeWithPrevious: false,
          upgradePrevious: false,
          headline: "Possible important announcement. Check displays or ask metro staff.",
          staffInstructionLine: "Follow instructions from metro staff.",
          timestamp: Date.now(),
          latencyMs: 165,
        }),
      });
    });

    await completeOnboarding(page, "English");
    await uploadDemoAudio(page);

    const card = page.locator(".possible-alert");
    await expect(card).toBeVisible();
    await expect(card).toContainText(
      "Possible important announcement. Check displays or ask metro staff.",
    );
    await expect(page.locator(".routine-card")).toHaveCount(0);
  });

  test("5. Not official clip shows nothing and does not vibrate", async ({ page }) => {
    await installDeviceStubs(page);
    await page.route("**/api/announce", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ show: false, latencyMs: 95 }),
      });
    });

    await completeOnboarding(page, "English");
    await uploadDemoAudio(page);

    await expect(page.getByText("Waiting for the first metro announcement")).toBeVisible();
    const vibCalls = await page.evaluate(
      () => (window as unknown as { __vibrateCalls: unknown[] }).__vibrateCalls,
    );
    expect(vibCalls).toEqual([]);
  });

  test("6. Settings (large text & high contrast) apply app-wide and persist across reload", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    await completeOnboarding(page, "English");
    await page.getByRole("button", { name: "Settings" }).click();

    await page.getByRole("switch", { name: "Larger text" }).click();
    await page.getByRole("switch", { name: "High contrast mode" }).click();

    await expect(page.locator("html")).toHaveClass(/large-text/);
    await expect(page.locator("html")).toHaveClass(/high-contrast/);

    await page.getByRole("button", { name: "Journey" }).click();
    const fontSize = await page.evaluate(() =>
      getComputedStyle(document.documentElement).fontSize,
    );
    expect(parseFloat(fontSize)).toBeGreaterThan(16);

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/large-text/);
    await expect(page.locator("html")).toHaveClass(/high-contrast/);
  });

  test("7. Offline banner appears when offline and disappears when back online", async ({
    page,
    context,
  }) => {
    await installDeviceStubs(page);
    await completeOnboarding(page, "English");

    await context.setOffline(true);
    await expect(page.getByText("No connection. Captions paused.")).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByText("No connection. Captions paused.")).toBeHidden();
  });

  test("8. Connection error (HTTP 503) displays banner while keeping listening active", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    await page.route("**/api/announce", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "connection" }),
      });
    });

    await completeOnboarding(page, "English");
    await uploadDemoAudio(page);

    await expect(
      page.getByText("Connection problem. Captions paused. Please check displays or ask metro staff."),
    ).toBeVisible();
    await expect(page.getByText("Listening for announcements")).toBeVisible();
  });

  test("9. Denied microphone permission shows Microphone permission needed state", async ({
    browser,
  }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: {
          getUserMedia: async () => {
            throw new DOMException("Permission denied", "NotAllowedError");
          },
        },
      });
    });

    await completeOnboarding(page, "English");
    await expect(page.getByText("Microphone permission needed").first()).toBeVisible();
    await context.close();
  });

  test("10. Caption history displays selected language, time, level, and expandable original text", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    await completeOnboarding(page, "हिंदी");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await page.getByRole("button", { name: "Routine caption" }).click();

    await page.getByRole("button", { name: "Captions" }).click();
    await expect(page.getByText("हिंदी में कैप्शन")).toBeVisible();
    await expect(page.locator(".history-card")).toContainText("ROUTINE");
    await page.locator(".history-details summary").click();
    await expect(page.locator(".history-details blockquote")).toBeVisible();
  });

  test("11. Privacy sheet opens and shows the privacy statement", async ({ page }) => {
    await installDeviceStubs(page);
    await completeOnboarding(page, "English");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: /Read privacy information/i }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(
      "Audio is sent to Google Gemini only to create the caption. It is never stored by this app.",
    );
  });

  test("12. Demo mode triggers every alert level and sends uploaded audio to /api/announce", async ({
    page,
  }) => {
    await installDeviceStubs(page);
    let announceCalls = 0;
    await page.route("**/api/announce", async (route) => {
      announceCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          show: true,
          level: "routine",
          translation: "Next station is Shivajinagar.",
          originalText: "Next station is Shivajinagar.",
          originalLanguage: "en",
          affectsMyJourney: false,
          stationsMentioned: ["Shivajinagar"],
          correctedStations: [],
          sameAsPrevious: false,
          mergeWithPrevious: false,
          upgradePrevious: false,
          timestamp: Date.now(),
          latencyMs: 112,
        }),
      });
    });

    await completeOnboarding(page, "English");

    for (const label of [
      "Routine caption",
      "Journey change",
      "Possible emergency",
      "Unclear audio",
      "Confirmed emergency",
    ]) {
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("button", { name: "Open", exact: true }).click();
      await page.getByRole("button", { name: label }).click();
      if (label === "Confirmed emergency") {
        await expect(page.locator(".emergency-screen")).toBeVisible();
        await page.getByRole("button", { name: "Dismiss alert" }).click();
      }
    }

    await uploadDemoAudio(page);
    await expect.poll(() => announceCalls).toBe(1);
    await expect(page.locator(".caption-main")).toContainText("Next station is Shivajinagar.");
  });
});
