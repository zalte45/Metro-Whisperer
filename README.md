# Metro Whisperer — Pune Metro Edition

> **"We don't predict when a metro journey goes wrong. We make sure passengers understand it when it does."**

Metro Whisperer is a mobile-first accessibility web app built for **Build with Gemini: Pune Metro Edition**. It listens to Pune Metro announcements through the phone's microphone and displays each one as a live caption in the passenger's language (**मराठी**, **हिंदी**, or **English**), paired with distinct vibration patterns and stronger alerts only when the journey changes or in an emergency.

**Safety principle:** **AI informs. Metro staff decide.** Metro Whisperer translates announcements faithfully and never invents safety advice, evacuation routes, or extra instructions.

---

## How Gemini Is Used

Gemini (`@google/genai`, server-side only) is the single model powering audio understanding end-to-end:
- **Multimodal Audio Input:** Raw recorded announcement clips (`audio/webm`, `audio/ogg`, `audio/mp4`, etc.) are sent directly to Gemini without intermediate Whisper or third-party translation models.
- **Official vs. Noise Filtering:** Gemini distinguishes official PA/staff announcements from passenger chatter, ads, music, and train noise.
- **Reasoning & Context:** Using the passenger's selected `FROM` and `TO` stations and the last 3 announcements, Gemini classifies urgency (`routine`, `change`, `emergency`, `unclear`), flags whether the announcement affects the passenger's trip, and merges repeated Marathi/Hindi/English announcements into one caption.
- **Server-Side Safety Post-Processing:** Deterministic rules in `src/lib/postprocess.ts` validate Gemini's JSON output with `zod`, correct misspelled station names via fuzzy matching, enforce an English/Hindi/Marathi emergency keyword safety net, never downgrade emergencies, and append the fixed `"Follow instructions from metro staff."` line in the target language.

---

## Architecture

```text
Phone Mic (Web Audio AnalyserNode + MediaRecorder)
   │  speech detected → [80 ms] buzz → record until 900 ms silence (max 15 s)
   ▼
POST /api/announce  (Next.js App Router, Node.js runtime, multipart/form-data)
   │  zod input validation (<= 5 MB, audio/* MIME)
   ▼
Google Gemini API (@google/genai, GEMINI_MODEL, temperature: 0, JSON schema)
   │  raw JSON validated with zod
   ▼
Server Post-Processing (src/lib/postprocess.ts)
   │  filter non-official · station correction · keyword safety net · 30s repeat merge
   ▼
Client UI (AlertCard / EmergencyScreen / CaptionHistory) + Vibration / Screen-Flash Fallback
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` (or `.env.local`) and add your Gemini API key:
   ```bash
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```
   Never commit `.env` or prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`.
3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Run checks & tests:**
   ```bash
   npx tsc --noEmit
   npm run lint
   npx vitest run
   npm run build
   ```

---

## Testing on an Android Phone

- Browsers allow microphone capture (`getUserMedia`) and Wake Lock **only over HTTPS** or on `localhost`.
- For local testing on Android over USB, use Chrome DevTools port forwarding (`chrome://inspect/#devices`) to forward `localhost:3000` to your phone, or deploy to Cloud Run for an HTTPS URL.
- Vibration patterns (`navigator.vibrate`) work directly in Chrome on Android; browsers without vibration support automatically display a visual screen-flash fallback (or a solid tint when `prefers-reduced-motion` is enabled).

---

## Demo Mode

Open **Settings → Demo mode / Demo controls & audio** to:
- Preview every alert level (`Routine`, `Journey change`, `Possible emergency`, `Confirmed emergency`, `Unclear`) with its vibration pattern.
- Simulate offline mode (`No connection. Captions paused.`).
- Upload any audio clip or pick a recording from `public/demo/` and send it directly through `/api/announce`.
- Toggle **Demo mode** to display Gemini `latencyMs` badges on live captions.

---

## Deploy to Google Cloud Run

The project uses `output: "standalone"` in `next.config.ts` and a multi-stage non-root `Dockerfile` listening on `PORT=8080`.

Recommended deployment using Google Cloud Secret Manager:
```bash
gcloud run deploy metro-whisperer \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-3.8-flash \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest
```

Simpler alternative using an environment variable (keep the key out of source control and Docker build layers):
> **Warning:** Anyone with Cloud Run console/config read access on the project can view plain environment variables; prefer Secret Manager for production.
```bash
gcloud run deploy metro-whisperer \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-3.8-flash,GEMINI_API_KEY=your_gemini_api_key_here
```

Cloud Run provides an `https://` URL automatically, which is required for phone microphone access.

---

## Privacy Statement

Audio is sent to Google Gemini only to create the caption. It is never stored by this app. No transcripts or audio clips are logged on the server or saved after you close the app.

---

## Known Limitations

- Requires an active internet connection to send clips to Gemini.
- Browser microphone listening pauses when the phone screen is turned off or the browser moves to the background (Wake Lock keeps the screen awake while the app is open).
- Hardware vibration (`navigator.vibrate`) works in Chrome on Android; iOS Safari and desktop browsers fall back to a visual screen flash.
- Station spellings in Marathi/Hindi and inter-station travel times in `src/lib/stations.ts` are marked `verified: false` pending field verification on the Civil Court ↔ Maan Pink Line.

---

## Future Work

- Offline fallback mode using on-device speech recognition for common pre-verified announcements.
- Native Android companion app for continuous background listening even with the screen locked.
- Complete verified station metadata and travel times across all Pune Metro lines (Purple, Aqua, and Pink Lines).
