import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Accessibility Audit & Reduced Motion", () => {

  async function expectNoSeriousOrCriticalA11yViolations(
    page: import("@playwright/test").Page,
    screenName: string,
  ) {
    const results = await new AxeBuilder({ page }).analyze();
    const minorOrModerate = results.violations.filter(
      (v) => v.impact !== "critical" && v.impact !== "serious",
    );
    if (minorOrModerate.length > 0) {
      console.log(
        `[axe minor/moderate on ${screenName}]:`,
        minorOrModerate.map((v) => `${v.id} (${v.impact}, ${v.nodes.length} nodes)`).join(", "),
      );
    }
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(
      blocking,
      `${screenName} had critical/serious axe violations: ${JSON.stringify(blocking, null, 2)}`,
    ).toEqual([]);
  }

  test("Welcome, Language, JourneySetup, LiveJourney, Captions, Settings, Emergency pass axe critical/serious", async ({
    page,
  }) => {
    await page.goto("/");
    await expectNoSeriousOrCriticalA11yViolations(page, "Welcome");

    await page.getByRole("button", { name: "Get started" }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "LanguageScreen");

    await page.getByRole("button", { name: /Continue in/i }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "JourneySetup");

    await page.getByRole("button", { name: "Start journey" }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "LiveJourney (idle)");

    // Trigger change alert via DemoPanel
    await page.getByRole("button", { name: "Settings" }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "Settings");

    await page.getByRole("button", { name: "Open", exact: true }).click();
    await page.getByRole("button", { name: "Journey change" }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "LiveJourney (change alert)");

    await page.getByRole("button", { name: "Captions" }).click();
    await expectNoSeriousOrCriticalA11yViolations(page, "CaptionHistory");

    // Emergency overlay + keyboard focus + Escape dismiss
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await page.getByRole("button", { name: "Confirmed emergency" }).click();

    const emergency = page.locator(".emergency-screen");
    await expect(emergency).toBeVisible();
    await expect(emergency).toBeFocused();
    await expectNoSeriousOrCriticalA11yViolations(page, "EmergencyScreen");

    await page.keyboard.press("Escape");
    await expect(emergency).toBeHidden();
  });

  test("prefers-reduced-motion disables animations and flash animation", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      permissions: ["microphone"],
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        value: undefined,
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: /Continue in/i }).click();
    await page.getByRole("button", { name: "Start journey" }).click();
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await page.getByRole("button", { name: "Routine caption" }).click();

    const flash = page.locator(".vibration-flash");
    if ((await flash.count()) > 0) {
      const animName = await flash.evaluate((el) => getComputedStyle(el).animationName);
      expect(animName).toBe("none");
    }

    await context.close();
  });
});
