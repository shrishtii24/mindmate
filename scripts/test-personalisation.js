
console.log("\n====================================");
console.log("    MINDMATE PERSONALISATION TEST");
console.log("====================================\n");

// SAMPLE USER DATA
// Later, this will be replaced with real Supabase data.

const moods = [
  { mood: "Stressed", intensity: 8, note: "Exams are approaching" },
  { mood: "Anxious", intensity: 7, note: "Worried about assignments" },
  { mood: "Happy", intensity: 3, note: "Spent time with friends" },
  { mood: "Stressed", intensity: 8, note: "Project deadline" },
  { mood: "Tired", intensity: 6, note: "Not sleeping properly" },
  { mood: "Calm", intensity: 3, note: "Went for a walk" },
  { mood: "Stressed", intensity: 7, note: "Too much college work" }
];

const journalEntries = [
  "I am worried about my upcoming exams.",
  "I have multiple college assignments to complete.",
  "I am not getting enough sleep.",
  "I feel tired because of my workload.",
  "Spending time with friends made me happy."
];

// STEP 1: ANALYSE MOODS

const averageIntensity =
  moods.reduce((sum, item) => sum + item.intensity, 0) /
  moods.length;

const moodFrequency = {};

moods.forEach(item => {
  moodFrequency[item.mood] =
    (moodFrequency[item.mood] || 0) + 1;
});

const mostFrequentMood = Object.entries(moodFrequency)
  .sort((a, b) => b[1] - a[1])[0];

// STEP 2: FIND JOURNAL THEMES

const themeKeywords = {
  "Academic Pressure": [
    "exam", "assignment", "college", "study", "project"
  ],
  "Sleep and Energy": [
    "sleep", "tired", "exhausted", "rest"
  ],
  "Relationships": [
    "friend", "family", "relationship", "lonely"
  ],
  "Workload": [
    "workload", "deadline", "busy", "task"
  ]
};

const journalText = journalEntries.join(" ").toLowerCase();

const themeResults = Object.entries(themeKeywords)
  .map(([theme, keywords]) => {
    const count = keywords.reduce((total, word) => {
      const matches = journalText.match(
        new RegExp(`\\b${word}\\b`, "g")
      );

      return total + (matches ? matches.length : 0);
    }, 0);

    return { theme, count };
  })
  .filter(item => item.count > 0)
  .sort((a, b) => b.count - a.count);

// STEP 3: GENERATE PERSONALISED SUGGESTIONS

const recommendations = [];

if (averageIntensity >= 7) {
  recommendations.push({
    title: "Take a mindful pause",
    reason: "Your recent check-ins show higher reported intensity.",
    action: "Try a short guided breathing session."
  });
}

if (moodFrequency.Stressed >= 2) {
  recommendations.push({
    title: "Break tasks into smaller steps",
    reason: "Stress has appeared repeatedly in your check-ins.",
    action: "Choose one manageable task to work on first."
  });
}

if (themeResults.some(item => item.theme === "Academic Pressure")) {
  recommendations.push({
    title: "Create a simple study plan",
    reason: "Your journal frequently mentions academic responsibilities.",
    action: "Write down your top three priorities for today."
  });
}

if (themeResults.some(item => item.theme === "Sleep and Energy")) {
  recommendations.push({
    title: "Make space for rest",
    reason: "Your journal mentions sleep and tiredness.",
    action: "Consider a screen break and a consistent bedtime."
  });
}

if (recommendations.length === 0) {
  recommendations.push({
    title: "Keep checking in",
    reason: "There is not enough repeated information yet.",
    action: "Continue recording your mood and reflections."
  });
}

// STEP 4: DISPLAY PERSONALISATION REPORT

console.log("1. USER MOOD SUMMARY");
console.log("--------------------");
console.log("Total check-ins:", moods.length);
console.log("Average intensity:", averageIntensity.toFixed(2), "/10");
console.log("Most frequent mood:", mostFrequentMood[0]);

console.log("\n2. MOOD FREQUENCY");
console.table(moodFrequency);

console.log("\n3. JOURNAL THEME ANALYSIS");
console.table(themeResults);

console.log("\n4. PERSONALISED WELLNESS RECOMMENDATIONS");

recommendations.forEach((item, index) => {
  console.log(`\nRecommendation ${index + 1}: ${item.title}`);
  console.log("Why:", item.reason);
  console.log("Suggested action:", item.action);
});

console.log("\n====================================");
console.log(" PERSONALISATION TEST COMPLETED");
console.log("====================================\n");
