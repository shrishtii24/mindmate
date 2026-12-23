
# MINDMATE — AI Wellness Companion

**Your space to pause, reflect, and grow.**

MINDMATE is an AI-powered wellness companion designed to help individuals understand their emotional well-being, manage everyday stress, and build healthier mental wellness habits.

Built as a responsive **Next.js Progressive Web App (PWA)**, MINDMATE combines an interactive AI companion, mood tracking, journal-based insights, guided wellness activities, and self-reflection tools into one accessible platform.

**Live Demo:** [MINDMATE](https://mindmate-pwzb.vercel.app)

---

## Key Features

### 1. AI Wellness Companion
- Interactive AI companion that provides contextual and supportive responses.
- Helps users reflect on everyday challenges, exam pressure, stress, and difficult experiences.
- Runs on a local demo response engine without requiring an API key.

### 2. Mood Tracking & Check-ins
- Record daily moods through simple check-ins.
- Maintain a history of previous mood entries.
- Monitor personal mood patterns over time.

### 3. Emotion Insights & Stress-Theme Discovery
- Analyze journal entries to identify recurring themes and stress-related topics.
- Discover patterns related to deadlines, sleep, workload, and everyday challenges.
- Generate insights based on the user's own journal entries.

### 4. Wellness Studio
- Guided paced-breathing exercises.
- Grounding activities to help users reconnect with the present moment.
- Interactive wellness sessions designed to encourage relaxation and mindfulness.

### 5. Thought Reflection
- Guided reflection to help users explore their thoughts.
- Encourages positive reframing and self-awareness.
- Helps users approach everyday challenges with a clearer perspective.

### 6. Growth Garden & Activity Streak
- Encourages consistency through daily wellness activities.
- Tracks activity streaks and personal progress.
- Uses a visual growth-garden concept to make wellness habits engaging.

### 7. Camera-Based Facial Landmark Visualization
- Optional camera check-in powered by MediaPipe Face Landmarker.
- Displays facial landmarks and simple visible movement cues.
- Processes camera frames directly in the browser.
- Does not classify emotions, diagnose mental health conditions, or infer internal emotional states.

### 8. Crisis Support & Safety Access
- Quick access to crisis-support information.
- Safety messaging that encourages users to seek appropriate professional help.
- Reinforces that MINDMATE is not a replacement for professional mental health care.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | Component-based UI |
| JavaScript / TypeScript | Application development |
| CSS / Tailwind CSS | Responsive styling |
| MediaPipe Face Landmarker | Facial landmark visualization |
| Browser LocalStorage | Local mood and journal data storage |
| Progressive Web App (PWA) | Installable, mobile-friendly experience |
| Vercel | Deployment and hosting |

---

## Application Workflow

1. **User Interaction:** Users access MINDMATE through a responsive web interface.
2. **Mood Check-in:** Users record their current mood and maintain a personal history.
3. **AI Conversation:** Users interact with the wellness companion for supportive conversations.
4. **Journal Analysis:** Journal entries are analyzed to identify recurring themes and patterns.
5. **Wellness Activities:** Users explore breathing, grounding, and thought-reflection exercises.
6. **Progress Tracking:** The Growth Garden encourages consistency through activity streaks.
7. **Vision Check-in:** Users can optionally enable their camera to visualize facial landmarks.

---

## Privacy & Safety

MINDMATE is designed with privacy awareness and responsible AI principles.

- **Local Data Storage:** Mood and journal demo entries are stored in the browser's LocalStorage.
- **Camera Privacy:** Camera access is optional and user-initiated.
- **On-Device Processing:** Camera frames are processed in the browser and are not uploaded or stored by the application.
- **No Emotion Inference:** Facial landmarks are used only for visualization and simple visible movement cues.
- **No Diagnosis:** The application does not diagnose, treat, or predict mental health conditions.
- **Safety First:** MINDMATE is a wellness prototype, not a therapist or emergency service.

**Important:** LocalStorage is not encrypted or secure storage. Avoid entering real sensitive or personally identifiable information during the demo.

---

## Getting Started

Follow these steps to run MINDMATE locally.

### Prerequisites

- Node.js 18.17 or later
- npm
- A modern web browser

### Installation

**1. Clone the repository**

```bash
git clone <your-repository-url>
```

**2. Navigate to the project directory**

```bash
cd mindmate
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npm run dev
```

**5. Open the application**

Visit [http://localhost:3000](http://localhost:3000).

---

## Production Build

To create and run a production build:

```bash
npm run build
```

```bash
npm start
```

---

## Mobile & PWA Support

MINDMATE is designed as a responsive, PWA-style web application.

Users can:
- Access the application through mobile and desktop browsers.
- Install the application using the browser's **Add to Home Screen** or **Install App** option.
- Experience a mobile-friendly interface.

**Camera requirement:** Camera access requires HTTPS or localhost.

---

## Demo Walkthrough

1. Open MINDMATE and explore the dashboard.
2. Add a mood check-in.
3. Chat with the AI companion about exam pressure or a difficult day.
4. Write a journal entry mentioning recurring themes such as deadlines, sleep, or workload.
5. Visit Insights to explore identified themes.
6. Open Vision and grant camera permission to view facial landmarks.
7. Try a guided breathing or grounding session.
8. Mark the wellness activity as helpful and explore your Growth Garden.

---

## Future Enhancements

- Integration with a vetted Large Language Model (LLM) API for more contextual conversations.
- User authentication and secure cloud-based data persistence.
- Personalized wellness recommendations based on user preferences.
- Advanced mood and journaling analytics.
- More guided meditation, breathing, and mindfulness exercises.
- Multilingual support for improved accessibility.
- Enhanced accessibility and user experience.
- Clinician-reviewed crisis-support workflows.
- Stronger data protection, consent management, and user-controlled data deletion.

---

## Disclaimer

MINDMATE is an educational and hackathon wellness prototype. It is not a medical application, diagnostic tool, therapy service, or emergency response system.

Its AI companion provides demo-level supportive responses and should not be considered professional mental health advice. Users experiencing serious emotional distress should seek support from qualified professionals or appropriate emergency services.

---

## Project Information

- **Project Name:** MINDMATE — AI Wellness Companion
- **Project Type:** AI-Powered Wellness Web Application
- **Framework:** Next.js
- **Deployment:** Vercel
- **Development Purpose:** Hackathon Project

---

## Our Vision

We believe that taking care of mental well-being should feel simple, accessible, and encouraging.

MINDMATE is a step towards making self-reflection, emotional awareness, and everyday wellness a part of everyone's routine.

**Pause. Reflect. Understand. Grow.**
