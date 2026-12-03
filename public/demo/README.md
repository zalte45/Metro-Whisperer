# Demo Announcement Recordings

Place real or recorded metro announcement audio files (`.wav`, `.mp3`, `.webm`, `.ogg`, `.m4a`) in this directory (`public/demo/`) so they appear automatically inside **Settings → Demo mode → Demo controls & audio**.

Recommended clips for hackathon judging:
- `routine-next-station.webm` — Normal next-station announcement (Marathi/Hindi/English)
- `change-terminate-early.webm` — Train terminating early or platform change
- `emergency-evacuate.webm` — Urgent instruction to leave the train
- `unclear-noisy.webm` — Heavy background noise / muffled PA announcement

Any file chosen in Demo mode is sent through the live `POST /api/announce` Gemini pipeline.
