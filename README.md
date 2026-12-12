# MINDMATE — AI Wellness Companion

A responsive Next.js Progressive Web App starter for a hackathon. It includes:
- AI companion demo with contextual, supportive responses (local demo engine; no API key required)
- Mood check-ins and local mood history
- Emotion insights and stress-theme discovery from user-written journal entries
- Wellness studio: paced breathing and grounding
- Thought-reflection flow
- Growth garden / activity streak
- Optional camera check-in using MediaPipe Face Landmarker for **facial landmark visualization only**
- Crisis-support quick access and safety messaging
- Local browser storage for demo data

## Important safety and privacy notes
MINDMATE is a wellness prototype, not a therapist, diagnostic tool, or emergency service.
The camera module detects facial landmarks and simple visible movement cues. It does **not** infer a person's true emotions, mental health, honesty, or risk. Facial expressions are not reliable proof of internal emotional states.
Camera use is user-initiated. Frames are processed in the browser and are not uploaded or stored by this app. The camera requires HTTPS or localhost.
Journal and mood demo data stay in the current browser's localStorage. This is not production-grade secure storage. Do not use real sensitive personal data in the hackathon demo.

## Run locally
Requirements: Node.js 18.17+.

```bash
npm install
npm run dev
```
Open http://localhost:3000

## Build
```bash
npm run build
npm start
```

## Mobile
This is a responsive PWA-style web app. Open the deployed HTTPS URL on Android/iOS and use the browser's "Add to Home Screen" / "Install app" option. For camera access, use HTTPS (localhost also works).

## Demo flow
1. Add a mood check-in.
2. Chat with MINDMATE about exam pressure or a difficult day.
3. Add a journal entry mentioning recurring themes (e.g. deadlines, sleep, workload).
4. Open Insights to see recurring themes from your own local demo entries.
5. Open Vision and grant camera permission to view face landmarks.
6. Try a breathing session and mark it helpful.

## Before public/production deployment
- Replace the local demo chat engine with a vetted LLM API behind a server-side route.
- Add authentication, database persistence, encryption, access controls, consent records, retention limits and deletion workflows.
- Add a clinician-reviewed crisis protocol and test it with qualified professionals.
- Perform accessibility, security, privacy and model evaluations.
- Never use facial analysis to diagnose, classify mental illness, or make consequential decisions.
