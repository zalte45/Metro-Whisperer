import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const fakeAudioFixture = path.join(
  process.cwd(),
  "test-fixtures",
  "audio",
  "en_change_terminate.wav",
);

const chromiumArgs = [
  "--use-fake-ui-for-media-stream",
  "--use-fake-device-for-media-stream",
  ...(fs.existsSync(fakeAudioFixture)
    ? [`--use-file-for-fake-audio-capture=${fakeAudioFixture}`]
    : []),
];

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: "http://localhost:3055",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "pixel-7",
      use: {
        ...devices["Pixel 7"],
        browserName: "chromium",
        permissions: ["microphone"],
        launchOptions: {
          args: chromiumArgs,
        },
      },
    },
  ],
  webServer: {
    command: "npm run dev -- -p 3055",
    url: "http://localhost:3055/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
