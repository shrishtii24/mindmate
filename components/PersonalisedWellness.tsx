"use client";
import { useState } from "react";

type MoodRecord = {
  id: string;
  day: string;
  mood: string;
  intensity: number;
  note: string;
};

type Props = {
  moods: MoodRecord[];
  journal: string[];
};

const themeKeywords = [
  {
    name: "Academic pressure",
    keywords: ["exam", "assignment", "college", "study", "project", "deadline"]
  },
  {
    name: "Sleep and energy",
    keywords: ["sleep", "tired", "exhausted", "rest", "insomnia"]
  },
  {
    name: "Relationships",
    keywords: ["friend", "family", "relationship", "alone", "lonely"]
  },
  {
    name: "Workload",
    keywords: ["workload", "work", "task", "busy", "meeting", "pressure"]
  }
];

export default function PersonalisedWellness({
  moods,
  journal
}: Props) {
  const [demoMode, setDemoMode] = useState(false);

  // Gemini AI states
  const [aiSuggestions, setAiSuggestions] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const demoMoods: MoodRecord[] = [
    { id: "1", day: "Mon", mood: "Stressed", intensity: 8, note: "Exams approaching" },
    { id: "2", day: "Tue", mood: "Anxious", intensity: 7, note: "Assignment pressure" },
    { id: "3", day: "Wed", mood: "Happy", intensity: 3, note: "Met friends" },
    { id: "4", day: "Thu", mood: "Stressed", intensity: 8, note: "Project deadline" },
    { id: "5", day: "Fri", mood: "Tired", intensity: 6, note: "Poor sleep" },
    { id: "6", day: "Sat", mood: "Calm", intensity: 3, note: "Went for a walk" },
    { id: "7", day: "Sun", mood: "Stressed", intensity: 7, note: "College workload" }
  ];

  const demoJournal = [
    "I am worried about my upcoming exams and assignments.",
    "I am not getting enough sleep because of my workload.",
    "Spending time with friends made me happy."
  ];

  const displayedMoods =
    demoMode && moods.length === 0 ? demoMoods : moods;

  const displayedJournal =
    demoMode && journal.length === 0 ? demoJournal : journal;
  const generateAISuggestions = async () => {
  setAiLoading(true);
  setAiError("");
  setAiSuggestions("");

  try {
    const response = await fetch("/api/personalisation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        moods: displayedMoods,
        journal: displayedJournal,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to generate suggestions.");
    }

    setAiSuggestions(data.text);
  } catch (error) {
    setAiError(
      error instanceof Error
        ? error.message
        : "Something went wrong. Please try again."
    );
  } finally {
    setAiLoading(false);
  }
};
  const recentMoods = displayedMoods.slice(-7);

  const averageIntensity = recentMoods.length
    ? recentMoods.reduce((sum, item) => sum + item.intensity, 0) /
      recentMoods.length
    : 0;

  const moodCounts: Record<string, number> = {};

  recentMoods.forEach(item => {
    moodCounts[item.mood] = (moodCounts[item.mood] || 0) + 1;
  });

  const mostFrequentMood = Object.entries(moodCounts)
    .sort((a, b) => b[1] - a[1])[0];

  const journalText = displayedJournal.join(" ").toLowerCase();

  const detectedThemes = themeKeywords
    .map(theme => {
      const count = theme.keywords.reduce((total, keyword) => {
        const matches = journalText.match(
          new RegExp(`\\b${keyword}\\b`, "g")
        );

        return total + (matches ? matches.length : 0);
      }, 0);

      return { name: theme.name, count };
    })
    .filter(theme => theme.count > 0)
    .sort((a, b) => b.count - a.count);

  const recommendations: {
    title: string;
    reason: string;
    action: string;
  }[] = [];

  if (averageIntensity >= 7) {
    recommendations.push({
      title: "Take a mindful pause",
      reason: "Your recent check-ins show higher reported intensity.",
      action: "Try a short breathing exercise or take a quiet break."
    });
  }

  if ((moodCounts["Stressed"] || 0) >= 2) {
    recommendations.push({
      title: "Break tasks into smaller steps",
      reason: "Stress has appeared more than once in your recent check-ins.",
      action: "Choose one manageable task and focus on that first."
    });
  }

  if (detectedThemes.some(item => item.name === "Academic pressure")) {
    recommendations.push({
      title: "Make a simple study plan",
      reason: "Your journal mentions academic responsibilities.",
      action: "Write down your three most important tasks for today."
    });
  }

  if (detectedThemes.some(item => item.name === "Sleep and energy")) {
    recommendations.push({
      title: "Give yourself time to rest",
      reason: "Your journal mentions sleep or tiredness.",
      action: "Consider taking a screen break and keeping a regular bedtime."
    });
  }

  if (detectedThemes.some(item => item.name === "Relationships")) {
    recommendations.push({
      title: "Make space for connection",
      reason: "Relationships appear in your journal entries.",
      action: "Consider reaching out to someone you feel comfortable with."
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: "Continue your daily check-ins",
      reason: "There is not enough repeated information to identify a pattern yet.",
      action: "Record how you feel and add a reflection whenever you want."
    });
  }

  const hasData =
  displayedMoods.length > 0 || displayedJournal.length > 0;

  return (
    <section
      className="panel"
      style={{
        marginTop: "20px",
        padding: "24px",
        borderRadius: "18px"
      }}
    >
      <div className="eyebrow">STAGE 3 · PERSONALISATION</div>

      <h2 style={{ marginTop: "8px" }}>
        Your personalised wellness space
      </h2>

      <p className="muted">
        Suggestions based on the mood check-ins and journal entries
        you have chosen to share.
      </p>

      {!hasData ? (
        <div
          style={{
            padding: "20px",
            marginTop: "18px",
            borderRadius: "12px",
            background: "rgba(128,128,128,0.08)"
          }}
        >
          <h3>Let's get to know your patterns.</h3>
          <p className="muted">
            Add a mood check-in or journal entry to receive
            personalised suggestions here.
          </p>
           <button
           className="primary"
           onClick={() => setDemoMode(true)}
           style={{ marginTop: "12px" }}
           >
            Preview with sample data
            </button>
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "12px",
              marginTop: "20px"
            }}
          >
            <div className="metric-card">
              <span className="eyebrow">RECENT CHECK-INS</span>
              <div className="metric">{recentMoods.length}</div>
            </div>

            <div className="metric-card">
              <span className="eyebrow">AVERAGE INTENSITY</span>
              <div className="metric">
                {recentMoods.length
                  ? `${averageIntensity.toFixed(1)}/10`
                  : "—"}
              </div>
            </div>

            <div className="metric-card">
              <span className="eyebrow">MOST FREQUENT MOOD</span>
              <div className="metric small-metric">
                {mostFrequentMood?.[0] || "—"}
              </div>
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <h3>Suggested next steps</h3>

            <div style={{ display: "grid", gap: "12px" }}>
              {recommendations.map((item, index) => (
                <article
                  key={item.title}
                  style={{
                    padding: "16px",
                    borderRadius: "14px",
                    border: "1px solid rgba(128,128,128,0.2)",
                    background: "rgba(128,128,128,0.05)"
                  }}
                >
                  <div className="eyebrow">
                    RECOMMENDATION {index + 1}
                  </div>

                  <h3 style={{ margin: "8px 0" }}>
                    {item.title}
                  </h3>

                  <p className="muted">{item.reason}</p>

                  <p style={{ marginTop: "8px" }}>
                    <strong>Try this: </strong>
                    {item.action}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <h3>Journal themes noticed</h3>

            {detectedThemes.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {detectedThemes.map(theme => (
                  <span
                    key={theme.name}
                    style={{
                      padding: "9px 13px",
                      borderRadius: "30px",
                      background: "rgba(128,128,128,0.12)",
                      fontSize: "13px"
                    }}
                  >
                    {theme.name} · {theme.count}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted">
                Add more journal reflections to explore recurring themes.
              </p>
            )}
          </div>
        </>
      )}

      <p className="tiny muted" style={{ marginTop: "20px" }}>
        These are simple observations from your entries, not a diagnosis
        or a prediction. You decide which suggestions feel useful.
      </p>
    </section>
  );
}
