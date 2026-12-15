
// MINDMATE - STAGE 3 TERMINAL TEST
// No Supabase login or email verification required.

const moods = [
  { mood: "Happy", intensity: 3, day: "2026-12-09", note: "Had a productive day" },
  { mood: "Stressed", intensity: 8, day: "2026-12-10", note: "Exams and deadlines" },
  { mood: "Anxious", intensity: 7, day: "2026-12-11", note: "Worried about my future" },
  { mood: "Happy", intensity: 2, day: "2026-12-12", note: "Spent time with friends" },
  { mood: "Calm", intensity: 3, day: "2026-12-13", note: "Relaxed and exercised" },
  { mood: "Stressed", intensity: 6, day: "2026-12-14", note: "Too much workload" },
  { mood: "Happy", intensity: 2, day: "2026-12-15", note: "Completed my tasks" }
];

// 1. Average mood intensity
const average =
  moods.reduce((sum, item) => sum + item.intensity, 0) / moods.length;

// 2. Most common mood
const moodCounts = {};

moods.forEach(item => {
  moodCounts[item.mood] = (moodCounts[item.mood] || 0) + 1;
});

const mostCommonMood = Object.entries(moodCounts)
  .sort((a, b) => b[1] - a[1])[0];

// 3. Daily mood trend
const trend = moods.map(item => ({
  date: item.day,
  mood: item.mood,
  intensity: item.intensity
}));

// 4. Simple personalised suggestions
const suggestions = [];

if (average >= 7) {
  suggestions.push("Try a guided breathing exercise.");
}

if (moodCounts["Stressed"] >= 2) {
  suggestions.push("Consider breaking large tasks into smaller steps.");
}

if (moodCounts["Happy"] >= 2) {
  suggestions.push("Notice which activities may be supporting your wellbeing.");
}

if (suggestions.length === 0) {
  suggestions.push("Continue checking in with yourself regularly.");
}

// TERMINAL OUTPUT
console.log("\n====================================");
console.log("       MINDMATE STAGE 3 TEST");
console.log("====================================");

console.log("\n1. TOTAL MOOD CHECK-INS:", moods.length);

console.log("\n2. AVERAGE INTENSITY:", average.toFixed(2), "/ 10");

console.log("\n3. MOST COMMON MOOD:");
console.log(mostCommonMood[0], "-", mostCommonMood[1], "times");

console.log("\n4. MOOD FREQUENCY:");
console.table(moodCounts);

console.log("\n5. MOOD TREND:");
console.table(trend);

console.log("\n6. PERSONALISED SUGGESTIONS:");
suggestions.forEach((suggestion, index) => {
  console.log(`${index + 1}. ${suggestion}`);
});

console.log("\n====================================");
console.log("       STAGE 3 TEST COMPLETED");
console.log("====================================\n");
