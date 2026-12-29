# RepForward

Every rep moves you forward. No pressure, just progress.

A zero-login, mobile-only fitness companion for beginners and their friends, built for the SKG Real Estate Developers LLP AI Product Development and Agentic AI Internship, Round 2.

## Run

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev            # local development
npm test               # agent unit tests
npm run build          # type-check and production build into dist/
npm run preview        # serve the build
npm run build:single   # one self-contained preview/index.html
```

## Deploy (free, no login for visitors)

- **Netlify Drop:** drag the `dist` folder onto https://app.netlify.com/drop, then claim the site with a free account so the link stays up.
- **Vercel:** push to GitHub, import the repo, framework "Vite". No environment variables needed.

Use an HTTPS link: the camera, offline mode and clipboard need it.

## What is inside

| Tab | What it does |
| --- | --- |
| Today | 10-minute Flex Rep, streak and freezes, Arcade teaser, squad strip, 5-week heatmap, milestones |
| Train | Plan by time and equipment, player, setup cards, swap move, muscle map, FormLens, music links |
| Squad | Co-op demo raid with fair scoring, friend streaks, "Spot me", coverage map, story card PNG, Arcade Drop status |
| Fuel | Indian food chips, text and voice logging, protein band, water, and a link to the Arcade Vault |
| Coach | Orchestrator and five agents, prompt chips, reasoning, decision log |

Desktop (1100px and wider) adds demo controls outside the phone frame. Keys: `1`-`5` tabs, `Space` timer, `M` Flex Rep.

## Agents

All in `src/agents/`, deterministic TypeScript, running in the browser. No language model is called by default.

- `orchestrator.ts` routes each message by intent and logs the decision
- `coachNova.ts` movement-pattern planner and swaps
- `comebackKai.ts` streak freezes and fresh starts
- `squadPulse.ts` effort = minutes / own target, clamped to 0.2-1.5, capped per day
- `formLens.ts` joint angles from pose landmarks, rep counting, one cue at a time
- `nutriSnap.ts` alias and quantity parser over a local food table
- `safetyGuard.ts` blocks medical claims, crash diets and shaming language; surfaces a pain advisory
- `optionalProxy.ts` optional: set `VITE_AGENT_API_URL` to your own server endpoint (`POST {message, agent}` returning `{text}`). Keep API keys on that server only. This path is not tested against a live server.

## Three quick live edits

1. Flex duration: `FLEX_MINUTES` in `coachNova.ts` (then update the two unit expectations if needed)
2. Fair-effort formula: `effortShare` in `squadPulse.ts`
3. New food: add a row in `scripts/build_foods.mjs` with chip flag `1`, run `node scripts/build_foods.mjs`

## Honest limits

- The squad and Arcade rewards are simulated demo data on one device. There is no real multi-user sync, live waitlist, stock, voucher, or shipping.
- Arcade demo milestones: day 7 consistency badge, day 30 hand gripper, day 70 shaker, day 100 gym bag kit, and day 150 lifting belt with wrist wraps.
- Food values are rough portion estimates informed by IFCT 2017, not measured or copied values.
- FormLens downloads its WASM and pose model from public CDNs on first camera use. Its cues are simple geometry and not a professional assessment. Test it on a real phone.
- Session time is credited from the active workout timer. Logged sets are saved even when a session is shorter than five minutes.
- Not medical advice. Arcade Vault tickets are local demo previews only; no real prizes, partner offers, or claims exist.

## Credits

[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense), [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) (MIT), [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache-2.0), NIN IFCT 2017 (reference only), Manrope (OFL), Lucide (ISC), React, Vite, Tailwind CSS, Zustand (MIT), idb-keyval (Apache-2.0), qrcode (MIT). Gilroy is used only if already installed on the device; it is not bundled.

## Round 2 checklist

- [ ] Public link opens in a private window on a phone and a laptop
- [ ] Camera form check tried on a real phone
- [ ] Source on GitHub plus ZIP
- [ ] Demo video, 3 minutes or less
- [ ] One-page note and AI notes, in your own words
- [ ] One Drive folder named with your full name, "Anyone with the link: Viewer"
- [ ] Email to discovertalent.team@gmail.com, subject "AI Product Intern Round 2 - Your full name", before 30 Dec 2026, 11:59 PM IST
