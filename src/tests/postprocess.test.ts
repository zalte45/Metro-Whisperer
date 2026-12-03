import { describe, expect, it } from "vitest";
import { postprocessAnnouncement } from "@/lib/postprocess";
import { STATIONS, type Station } from "@/lib/stations";
import { STAFF_INSTRUCTION_LINE } from "@/lib/translations";
import type { GeminiAnnouncementOutput } from "@/lib/types";

function makeOutput(
  overrides: Partial<GeminiAnnouncementOutput> = {},
): GeminiAnnouncementOutput {
  return {
    is_official_announcement: true,
    original_text: "Next station is Shivajinagar.",
    original_language: "en",
    translation: "Next station is Shivajinagar.",
    level: "routine",
    confidence: "high",
    same_as_previous: false,
    stations_mentioned: ["Shivajinagar"],
    affects_my_journey: false,
    ...overrides,
  };
}

describe("postprocessAnnouncement", () => {
  it("hides non-official clips without emergency content", () => {
    const result = postprocessAnnouncement({
      input: makeOutput({
        is_official_announcement: false,
        original_text: "Hey, see you at ten.",
        translation: "Hey, see you at ten.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 250,
    });

    expect(result).toEqual({ show: false, latencyMs: 250 });
  });

  it("never suppresses emergency keywords even when is_official_announcement is false", () => {
    const result = postprocessAnnouncement({
      input: makeOutput({
        is_official_announcement: false,
        level: "routine",
        original_text: "Please evacuate the train now!",
        translation: "Please evacuate the train now!",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 200,
    });

    expect(result.show).toBe(true);
    if (result.show) {
      expect(result.level).toBe("possible_emergency");
      expect(result.translation).toContain(STAFF_INSTRUCTION_LINE.en);
    }
  });

  it("maps routine, change, and unclear levels directly", () => {
    const routine = postprocessAnnouncement({
      input: makeOutput({ level: "routine" }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 120,
    });
    expect(routine.show).toBe(true);
    if (routine.show) expect(routine.level).toBe("routine");

    const change = postprocessAnnouncement({
      input: makeOutput({
        level: "change",
        affects_my_journey: true,
        translation: "This train will terminate at Shivajinagar.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 130,
    });
    expect(change.show).toBe(true);
    if (change.show) expect(change.level).toBe("change");

    const unclear = postprocessAnnouncement({
      input: makeOutput({
        level: "unclear",
        original_text: "[unclear]",
        translation: "",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 140,
    });
    expect(unclear.show).toBe(true);
    if (unclear.show) {
      expect(unclear.level).toBe("unclear");
      expect(unclear.translation).toBe("Couldn't understand. Please check with metro staff.");
    }
  });

  it("maps emergency + high confidence to emergency, and low confidence to possible_emergency", () => {
    const high = postprocessAnnouncement({
      input: makeOutput({
        level: "emergency",
        confidence: "high",
        translation: "Please leave the train at the next station.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 180,
    });
    expect(high.show).toBe(true);
    if (high.show) expect(high.level).toBe("emergency");

    const low = postprocessAnnouncement({
      input: makeOutput({
        level: "emergency",
        confidence: "low",
        translation: "Please [unclear] the train.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 190,
    });
    expect(low.show).toBe(true);
    if (low.show) {
      expect(low.level).toBe("possible_emergency");
      expect(low.headline).toBe(
        "Possible important announcement. Check displays or ask metro staff.",
      );
    }
  });

  it("triggers safety net for English, Hindi, and Marathi emergency keywords", () => {
    const enResult = postprocessAnnouncement({
      input: makeOutput({
        level: "routine",
        original_text: "Please evacuate the train immediately.",
        translation: "Please evacuate the train immediately.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 210,
    });
    expect(enResult.show && enResult.level).toBe("possible_emergency");

    const hiResult = postprocessAnnouncement({
      input: makeOutput({
        level: "routine",
        original_language: "hi",
        original_text: "कृपया सभी यात्री तुरंत खाली करें, आग लगी है।",
        translation: "कृपया सभी यात्री तुरंत खाली करें।",
      }),
      targetLanguage: "hi",
      recent: [],
      now: 100_000,
      latencyMs: 210,
    });
    expect(hiResult.show && hiResult.level).toBe("possible_emergency");

    const mrResult = postprocessAnnouncement({
      input: makeOutput({
        level: "routine",
        original_language: "mr",
        original_text: "आपत्कालीन परिस्थितीमुळे ट्रेनमधून उतरा.",
        translation: "कृपया लगेच बाहेर पडा.",
      }),
      targetLanguage: "mr",
      recent: [],
      now: 100_000,
      latencyMs: 210,
    });
    expect(mrResult.show && mrResult.level).toBe("possible_emergency");
  });

  it("never downgrades an emergency even when a lower-level repeat arrives", () => {
    const result = postprocessAnnouncement({
      input: makeOutput({
        level: "routine",
        same_as_previous: true,
        original_text: "Train stopped at platform 1.",
        translation: "Train stopped at platform 1.",
      }),
      targetLanguage: "en",
      recent: [
        {
          original_text: "लक्ष द्या: कृपया ट्रेनमधून उतरा.",
          level: "emergency",
          timestamp: 90_000,
        },
      ],
      now: 100_000,
      latencyMs: 150,
    });

    expect(result.show).toBe(true);
    if (result.show) {
      expect(result.mergeWithPrevious).toBe(true);
      expect(result.upgradePrevious).toBe(false);
      expect(result.level).toBe("emergency");
    }
  });

  it("merges repeats within 30 s, does not merge after 30 s, and upgrades on higher-level repeat", () => {
    const within30s = postprocessAnnouncement({
      input: makeOutput({
        same_as_previous: true,
        level: "routine",
        original_text: "अगला स्टेशन शिवाजीनगर है।",
        original_language: "hi",
      }),
      targetLanguage: "en",
      recent: [
        {
          original_text: "पुढील स्थानक शिवाजीनगर आहे.",
          level: "routine",
          timestamp: 80_000,
        },
      ],
      now: 105_000,
      latencyMs: 160,
    });
    expect(within30s.show).toBe(true);
    if (within30s.show) {
      expect(within30s.mergeWithPrevious).toBe(true);
      expect(within30s.upgradePrevious).toBe(false);
    }

    const after30s = postprocessAnnouncement({
      input: makeOutput({
        same_as_previous: true,
        level: "routine",
      }),
      targetLanguage: "en",
      recent: [
        {
          original_text: "पुढील स्थानक शिवाजीनगर आहे.",
          level: "routine",
          timestamp: 50_000,
        },
      ],
      now: 100_000,
      latencyMs: 160,
    });
    expect(after30s.show).toBe(true);
    if (after30s.show) {
      expect(after30s.mergeWithPrevious).toBe(false);
    }

    const upgraded = postprocessAnnouncement({
      input: makeOutput({
        same_as_previous: true,
        level: "change",
        translation: "This train will terminate at Shivajinagar.",
        affects_my_journey: true,
      }),
      targetLanguage: "en",
      recent: [
        {
          original_text: "पुढील स्थानक शिवाजीनगर आहे.",
          level: "routine",
          timestamp: 90_000,
        },
      ],
      now: 105_000,
      latencyMs: 170,
    });
    expect(upgraded.show).toBe(true);
    if (upgraded.show) {
      expect(upgraded.mergeWithPrevious).toBe(true);
      expect(upgraded.upgradePrevious).toBe(true);
      expect(upgraded.level).toBe("change");
    }

    // Non-official clip does not affect merging state (stays hidden, returns show: false).
    const nonOfficialBetween = postprocessAnnouncement({
      input: makeOutput({
        is_official_announcement: false,
        same_as_previous: true,
        original_text: "Hello there",
        translation: "Hello there",
      }),
      targetLanguage: "en",
      recent: [
        {
          original_text: "Next station is Shivajinagar.",
          level: "routine",
          timestamp: 95_000,
        },
      ],
      now: 105_000,
      latencyMs: 90,
    });
    expect(nonOfficialBetween.show).toBe(false);
  });

  it("fixes a misspelled station name while leaving non-station words unchanged", () => {
    const result = postprocessAnnouncement({
      input: makeOutput({
        stations_mentioned: ["Shivajnagar"],
        translation: "Next station is Shivajnagar, doors will open on the left.",
      }),
      targetLanguage: "en",
      recent: [],
      now: 100_000,
      latencyMs: 140,
    });

    expect(result.show).toBe(true);
    if (result.show) {
      expect(result.translation).toBe(
        "Next station is Shivajinagar, doors will open on the left.",
      );
      expect(result.correctedStations).toEqual([
        { from: "Shivajnagar", to: "Shivajinagar" },
      ]);
    }
  });

  it("handles empty mr/hi station fields safely without crashing or wrong replacements", () => {
    const mrResult = postprocessAnnouncement({
      input: makeOutput({
        stations_mentioned: ["Shivajinagar"],
        translation: "पुढील स्थानक Shivajinagar आहे.",
      }),
      targetLanguage: "mr",
      recent: [],
      now: 100_000,
      latencyMs: 140,
      stations: STATIONS,
    });

    expect(mrResult.show).toBe(true);
    if (mrResult.show) {
      expect(mrResult.translation).toBe("पुढील स्थानक Shivajinagar आहे.");
      expect(mrResult.correctedStations).toEqual([]);
    }

    const customStations: Station[] = [
      {
        id: "shivajinagar",
        en: "Shivajinagar",
        mr: "शिवाजीनगर",
        hi: "शिवाजीनगर",
        aliases: [],
        order: 2,
        verified: true,
      },
    ];

    const localizedResult = postprocessAnnouncement({
      input: makeOutput({
        stations_mentioned: ["शिवजीनगर"],
        translation: "पुढील स्थानक शिवजीनगर आहे.",
      }),
      targetLanguage: "mr",
      recent: [],
      now: 100_000,
      latencyMs: 140,
      stations: customStations,
    });

    expect(localizedResult.show).toBe(true);
    if (localizedResult.show) {
      expect(localizedResult.translation).toBe("पुढील स्थानक शिवाजीनगर आहे.");
    }
  });

  it("always appends the fixed staff instruction line in the target language for emergencies", () => {
    const targets = ["en", "hi", "mr"] as const;
    for (const lang of targets) {
      const result = postprocessAnnouncement({
        input: makeOutput({
          level: "emergency",
          confidence: "high",
          translation: "Please leave the train.",
        }),
        targetLanguage: lang,
        recent: [],
        now: 100_000,
        latencyMs: 150,
      });

      expect(result.show).toBe(true);
      if (result.show) {
        expect(result.staffInstructionLine).toBe(STAFF_INSTRUCTION_LINE[lang]);
        expect(result.translation.endsWith(STAFF_INSTRUCTION_LINE[lang])).toBe(true);
      }
    }
  });
});
