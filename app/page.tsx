
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, BarChart3, Brain, Camera, Check, ChevronRight,
  CircleHelp, Flower2, Heart, Home, Leaf, LockKeyhole,
  MessageCircle, NotebookPen, Play, Plus, Send, ShieldAlert,
  Smile, Sparkle, Sparkles, Sun, Wind, X
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { createClient } from "@/lib/supabase/client";

type Mood = {
  id: string;
  day: string;
  createdAt: string;
  mood: string;
  intensity: number;
  note: string;
};

type Chat = {
  role: "user" | "assistant";
  text: string;
};


const initialMoods: Mood[] = [
  {
    id: "a",
    day: "Mon",
    mood: "Calm",
    intensity: 3,
    note: "Started the week slowly",
    createdAt: new Date("2026-12-14").toISOString(),
  },
  {
    id: "b",
    day: "Tue",
    mood: "Stressed",
    intensity: 7,
    note: "Deadlines felt heavy",
    createdAt: new Date("2026-12-15").toISOString(),
  },
  {
    id: "c",
    day: "Wed",
    mood: "Tired",
    intensity: 6,
    note: "Needed a break",
    createdAt: new Date("2026-12-16").toISOString(),
  },
  {
    id: "d",
    day: "Thu",
    mood: "Okay",
    intensity: 4,
    note: "Went for a walk",
    createdAt: new Date("2026-12-17").toISOString(),
  },
];


const nav = [
  ["Home", Home],
  ["AI Companion", MessageCircle],
  ["Mood Tracker", Smile],
  ["Insights", BarChart3],
  ["Wellness Studio", Wind],
  ["Vision Check-in", Camera],
  ["Thought Journal", NotebookPen],
  ["Growth Garden", Flower2],
  ["Crisis Support", ShieldAlert]
] as const;

function makeReply(input: string, history: Chat[]) {
  const t = input.toLowerCase();

  if (/kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|want to die/.test(t)) {
    return "I'm really sorry things feel this painful. I can't assess your safety through chat. If you may act on these thoughts or are in immediate danger, call emergency services (India: 112), visit the nearest emergency department, or contact someone you trust and ask them to stay with you. In India, Tele-MANAS is available at 14416. Are you in immediate danger right now?";
  }

  if (/exam|deadline|assignment|college|workload/.test(t)) {
    return "That sounds like a lot to carry. It may help to make the next step smaller rather than solve everything at once. Would you like to choose one task that can be done in 10 minutes?";
  }

  if (/lonely|alone|nobody|no one/.test(t)) {
    return "Feeling disconnected can be really hard. Thank you for putting it into words. Is there one person you might feel okay sending a simple message to today?";
  }

  if (/angry|frustrat|annoy/.test(t)) {
    return "It sounds frustrating. Before deciding what to do, try giving yourself a little space. What happened just before this feeling showed up?";
  }

  if (/sleep|tired|exhaust/.test(t)) {
    return "It sounds like your energy may be running low. If possible, consider a short pause, some water, and a gentler plan for the next hour.";
  }

  if (history.filter(x => x.role === "user").length > 1) {
    return "I'm here with you. What feels most important to talk through right now?";
  }

  return "Thanks for sharing that with me. I want to understand rather than jump to conclusions. What part of this has been weighing on you the most?";
}

function readStore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function Panel({
  children,
  className = ""
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export default function Page() {
  async function handleLogout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  window.location.href = "/login";
}
  const [section, setSection] = useState("Home");
  const [moods, setMoods] = useState<Mood[]>([]);
  const [moodsLoading, setMoodsLoading] = useState(true);
  const [moodSaving, setMoodSaving] = useState(false);
  const [moodError, setMoodError] = useState("");
  const [analyticsRange, setAnalyticsRange] = useState("7");

  const [chat, setChat] = useState<Chat[]>([
    {
      role: "assistant",
      text: "Hi, I'm MINDMATE. I'm here to listen without judgment. What's on your mind today?"
    }
  ]);

  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [mood, setMood] = useState("Okay");
  const [intensity, setIntensity] = useState(5);
  const [note, setNote] = useState("");

  const [journal, setJournal] = useState<string[]>([]);
  const [journalText, setJournalText] = useState("");
  const [journalLoading, setJournalLoading] = useState(true);
  const [journalSaving, setJournalSaving] = useState(false);
  const [journalError, setJournalError] = useState("");

  const [activityCount, setActivityCount] = useState(0);
  const [helpful, setHelpful] = useState("");

  const [breathing, setBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState("Ready");

  const [cameraOn, setCameraOn] = useState(false);
  const [visionStatus, setVisionStatus] = useState(
    "Camera is off. Start only when you are comfortable."
  );
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [smileCue, setSmileCue] = useState("Not measured");
  const [cameraConsent, setCameraConsent] = useState(false);
  const [loadingVision, setLoadingVision] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
  setActivityCount(readStore("mm_activities", 0));
  setChat(readStore("mm_chat", chat));
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

useEffect(() => {
  let cancelled = false;

  async function loadMoods() {
    setMoodsLoading(true);
    setMoodError("");

    try {
      const supabase = createClient();

      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in to view your moods.");

      const { data, error } = await supabase
        .from("moods")
        .select("id, mood, intensity, note, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      if (!cancelled) {
        setMoods(
          (data ?? []).map(item => ({
            id: item.id,
            createdAt: item.created_at,
            day: new Date(item.created_at).toLocaleDateString(
              "en-IN",
              { day: "numeric",
                month: "short"
               }
            ),
            mood: item.mood,
            intensity: item.intensity,
            note: item.note ?? "",
          }))
        );
      }
    } catch (error) {
      if (!cancelled) {
        setMoodError(
          error instanceof Error ? error.message : "Could not load moods."
        );
      }
    } finally {
      if (!cancelled) setMoodsLoading(false);
    }
  }

  loadMoods();

  return () => {
    cancelled = true;
  };
}, []);

useEffect(() => {
  let cancelled = false;

  async function loadJournal() {
    setJournalLoading(true);
    setJournalError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in to view your journal.");

      const { data, error } = await supabase
        .from("journal_entries")
        .select("id, content, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (!cancelled) {
        setJournal((data ?? []).map(item => item.content));
      }
    } catch (error) {
      if (!cancelled) {
        setJournalError(
          error instanceof Error
            ? error.message
            : "Could not load journal entries."
        );
      }
    } finally {
      if (!cancelled) setJournalLoading(false);
    }
  }

  loadJournal();

  return () => {
    cancelled = true;
  };
}, []);

  useEffect(() => {
    localStorage.setItem("mm_activities", String(activityCount));
  }, [activityCount]);

  useEffect(() => {
    localStorage.setItem("mm_chat", JSON.stringify(chat));
  }, [chat]);

  const filteredMoods = useMemo(() => {
  if (analyticsRange === "all") {
    return moods;
  }

  const days = Number(analyticsRange);
  const cutoff = new Date();

  cutoff.setDate(cutoff.getDate() - (days - 1));
  cutoff.setHours(0, 0, 0, 0);

  return moods.filter(item => {
    return new Date(item.createdAt) >= cutoff;
  });
}, [moods, analyticsRange]);

const chartData = useMemo(() => {
  return filteredMoods.map(item => ({
    day: item.day,
    intensity: item.intensity
  }));
}, [filteredMoods]);

const averageIntensity = filteredMoods.length
  ? (
      filteredMoods.reduce(
        (total, item) => total + item.intensity,
        0
      ) / filteredMoods.length
    ).toFixed(1)
  : "—";

const mostCommonMood = filteredMoods.length
  ? Object.entries(
      filteredMoods.reduce<Record<string, number>>(
        (counts, item) => {
          counts[item.mood] = (counts[item.mood] || 0) + 1;
          return counts;
        },
        {}
      )
    ).sort((a, b) => b[1] - a[1])[0][0]
  : "Not enough data";

  const themes = useMemo(() => {
    const journalContent = journal.join(" ").toLowerCase();

    const candidates = [
      {
        name: "Academic pressure",
        words: ["exam", "assignment", "deadline", "college", "study", "project"]
      },
      {
        name: "Sleep and energy",
        words: ["sleep", "tired", "exhausted", "insomnia", "energy"]
      },
      {
        name: "Relationships",
        words: ["friend", "family", "relationship", "alone", "lonely"]
      },
      {
        name: "Workload",
        words: ["work", "task", "busy", "meeting", "pressure"]
      }
    ];

    return candidates
      .map(({ name, words }) => ({
        name,
        count: words.reduce((total, word) => {
          const matches = journalContent.match(
            new RegExp(`\\b${word}\\b`, "g")
          );
          return total + (matches ? matches.length : 0);
        }, 0)
      }))
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [journal]);

  const sendMessage = async () => {
    const value = message.trim();

    if (!value || isSending) return;

    const next: Chat[] = [
      ...chat,
      { role: "user", text: value }
    ];

    setChat(next);
    setMessage("");

    const crisisPattern =
      /kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|want to die/i;

    if (crisisPattern.test(value)) {
      setChat([
        ...next,
        { role: "assistant", text: makeReply(value, next) }
      ]);
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: next.slice(-12)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to contact Gemini.");
      }

      if (typeof data.text !== "string" || !data.text.trim()) {
        throw new Error("Gemini returned an empty response.");
      }

      setChat(previous => [
        ...previous,
        { role: "assistant", text: data.text.trim() }
      ]);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong.";

      setChat(previous => [
        ...previous,
        {
          role: "assistant",
          text: `I couldn't connect right now. ${errorMessage}`
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const addMood = async () => {
  setMoodError("");
  setMoodSaving(true);

  try {
    const supabase = createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Please log in to save your mood.");

    const { data, error } = await supabase
      .from("moods")
      .insert({
        user_id: user.id,
        mood,
        intensity,
        note: note.trim() || null,
      })
      .select("id, mood, intensity, note, created_at")
      .single();

    if (error) throw error;

    setMoods(previous => [
      ...previous,
      {
        id: data.id,
        createdAt: data.created_at,
        day: new Date(data.created_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short"
        }),
        mood: data.mood,
        intensity: data.intensity,
        note: data.note ?? "",
      },
    ]);

    setNote("");
  } catch (error) {
    setMoodError(
      error instanceof Error ? error.message : "Could not save mood."
    );
  } finally {
    setMoodSaving(false);
  }
};

  const addJournal = async () => {
    const content = journalText.trim();

    if (!content || journalSaving) return;

    setJournalError("");
    setJournalSaving(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in to save your journal.");

      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: user.id,
          content,
        })
        .select("id, content, created_at")
        .single();

      if (error) throw error;

      setJournal(previous => [data.content, ...previous]);
      setJournalText("");
    } catch (error) {
      setJournalError(
        error instanceof Error
          ? error.message
          : "Could not save journal entry."
      );
    } finally {
      setJournalSaving(false);
    }
  };

  const startCamera = async () => {
    if (!cameraConsent) {
      setVisionStatus("Please confirm the camera privacy notice first.");
      return;
    }

    try {
      setLoadingVision(true);
      setVisionStatus("Requesting camera permission…");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setVisionStatus(
        "Camera active. Landmark processing stays in this browser."
      );

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      landmarkerRef.current = await FaceLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numFaces: 1
        }
      );

      setCameraOn(true);

      const loop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const detector = landmarkerRef.current;

        if (video && canvas && detector && video.readyState >= 2) {
          const result = detector.detectForVideo(
            video,
            performance.now()
          );

          const ctx = canvas.getContext("2d");

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          ctx?.clearRect(0, 0, canvas.width, canvas.height);

          const points = result.faceLandmarks?.[0] || [];
          setLandmarkCount(points.length);

          if (ctx && points.length) {
            ctx.fillStyle = "#75e6d0";

            for (const point of points) {
              ctx.beginPath();
              ctx.arc(
                point.x * canvas.width,
                point.y * canvas.height,
                1.5,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }

            const left = points[61];
            const right = points[291];
            const top = points[13];
            const bottom = points[14];

            if (left && right && top && bottom) {
              const width = Math.hypot(
                right.x - left.x,
                right.y - left.y
              );

              const height = Math.hypot(
                bottom.x - top.x,
                bottom.y - top.y
              );

              setSmileCue(
                width > 0
                  ? height / width < 0.22
                    ? "Mouth appears relatively closed"
                    : "Mouth movement visible"
                  : "Unavailable"
              );
            }
          }
        }

        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(loop);
        }
      };

      loop();
    } catch (error) {
      setVisionStatus(
        error instanceof Error
          ? `Could not start camera: ${error.message}`
          : "Could not start camera. Check browser permissions."
      );

      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    } finally {
      setLoadingVision(false);
    }
  };

    const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    landmarkerRef.current?.close();
    landmarkerRef.current = null;

    setCameraOn(false);
    setLandmarkCount(0);
    setVisionStatus("Camera stopped.");
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      landmarkerRef.current?.close();
    };
  }, []);

  const title =
    section === "Home"
      ? "A little space to check in with yourself."
      : section;

  const renderHome = () => (
    <div className="stack">
      <div className="hero">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> YOUR PERSONAL WELLNESS SPACE
          </div>
          <h1>
            Good to see you.
            <br />
            <span>How are you feeling today?</span>
          </h1>
          <p>There is no right or wrong answer. Start wherever you are.</p>
          <button
            className="primary"
            onClick={() => setSection("Mood Tracker")}
          >
            Check in now <ChevronRight size={17} />
          </button>
        </div>
        <div className="hero-orb">
          <Brain size={72} />
          <div className="orb-ring" />
        </div>
      </div>

      <div className="grid three">
        <Panel>
          <div className="metric-icon purple"><Smile /></div>
          <div className="muted">Latest mood</div>
          <div className="metric">{moods.at(-1)?.mood || "Not set"}</div>
          <small>Based on your check-ins</small>
        </Panel>

        <Panel>
          <div className="metric-icon teal"><Activity /></div>
          <div className="muted">Wellness activities</div>
          <div className="metric">{activityCount}</div>
          <small>Completed sessions</small>
        </Panel>

        <Panel>
          <div className="metric-icon peach"><Leaf /></div>
          <div className="muted">Journal entries</div>
          <div className="metric">{journal.length}</div>
          <small>Your private reflections</small>
        </Panel>
      </div>

      <div className="grid two">
        <Panel>
          <div className="panel-head">
            <div>
              <div className="eyebrow">YOUR COMPANION</div>
              <h2>Talk it out</h2>
            </div>
            <MessageCircle />
          </div>
          <p className="muted">
            Share what is on your mind. MINDMATE can help you reflect.
          </p>
          <button
            className="secondary full"
            onClick={() => setSection("AI Companion")}
          >
            Open AI companion <ChevronRight size={16} />
          </button>
        </Panel>

        <Panel>
          <div className="panel-head">
            <div>
              <div className="eyebrow">A MOMENT FOR YOU</div>
              <h2>Take a mindful pause</h2>
            </div>
            <Wind />
          </div>
          <p className="muted">
            Try a short guided breathing session when you want to slow down.
          </p>
          <button
            className="secondary full"
            onClick={() => setSection("Wellness Studio")}
          >
            Open wellness studio <ChevronRight size={16} />
          </button>
        </Panel>
      </div>

      <Panel>
        <div className="panel-head">
          <div>
            <div className="eyebrow">RECENT PATTERNS</div>
            <h2>Your mood over time</h2>
          </div>
          <button className="text-btn" onClick={() => setSection("Insights")}>
            View insights <ChevronRight size={15} />
          </button>
        </div>
        <MoodChart data={chartData} />
      </Panel>
    </div>
  );

  const renderChat = () => (
    <Panel className="chat-panel">
      <div className="panel-head">
        <div>
          <div className="eyebrow">MINDMATE AI</div>
          <h2>Your space to talk</h2>
        </div>
        <span className="online"><i /> Gemini AI</span>
      </div>

      <div className="notice">
        <LockKeyhole size={15} />
        When you send a message, it and recent chat messages are sent to
        Google Gemini to generate a reply. Chat history is also stored in
        this browser. Journal entries, mood history and camera data are not
        sent by this chat feature. Avoid sharing sensitive identifying
        information.
      </div>

      <div className="messages">
        {chat.map((item, index) => (
          <div
            key={index}
            className={`bubble-row ${item.role}`}
          >
            <div className="avatar">
              {item.role === "assistant"
                ? <Brain size={17} />
                : <Smile size={17} />}
            </div>
            <div className="bubble">{item.text}</div>
          </div>
        ))}

        {isSending && (
          <div className="bubble-row assistant">
            <div className="avatar"><Brain size={17} /></div>
            <div className="bubble">MINDMATE is thinking…</div>
          </div>
        )}
      </div>

      <div className="suggestions">
        {[
          "I'm stressed about exams",
          "I feel lonely lately",
          "I can't sleep well"
        ].map(suggestion => (
          <button
            key={suggestion}
            className="chip"
            disabled={isSending}
            onClick={() => setMessage(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="composer">
        <input
          value={message}
          onChange={event => setMessage(event.target.value)}
          onKeyDown={event =>
            event.key === "Enter" && !isSending && sendMessage()
          }
          placeholder="Share what's on your mind…"
          disabled={isSending}
        />
        <button
          className="send"
          onClick={sendMessage}
          aria-label="Send"
          disabled={isSending || !message.trim()}
        >
          {isSending ? "…" : <Send size={18} />}
        </button>
      </div>

      <p className="tiny muted">
        MINDMATE is a wellness prototype, not a mental health professional
        or emergency service.
      </p>
    </Panel>
  );

  const renderMood = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">DAILY CHECK-IN</div>
        <h2>How are you feeling?</h2>
        <p className="muted">Choose the option that feels closest right now.</p>

        <div className="mood-options">
          {[
            "Great", "Hopeful", "Calm", "Okay",
            "Tired", "Stressed", "Sad", "Frustrated"
          ].map(item => (
            <button
              key={item}
              className={`mood-option ${mood === item ? "selected" : ""}`}
              onClick={() => setMood(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <label className="field-label">Intensity: {intensity}/10</label>
        <input
          type="range"
          min="1"
          max="10"
          value={intensity}
          onChange={event => setIntensity(Number(event.target.value))}
        />

        <label className="field-label">
          Anything you want to add? (optional)
        </label>
        <textarea
          value={note}
          onChange={event => setNote(event.target.value)}
          placeholder="A few words about today…"
          rows={3}
        />

        <button
           className="primary full"
          onClick={addMood}
          disabled={moodSaving || moodsLoading}
        >
          <Check size={17} />
           {moodSaving ? "Saving..." : "Save check-in"}
        </button>
        {moodError && (
        <p className="tiny" role="alert">
           {moodError}
        </p>
        )}
      </Panel>

      <Panel>
        <div className="eyebrow">YOUR HISTORY</div>
        <h2>Recent check-ins</h2>
        {moods.slice().reverse().slice(0, 8).map(item => (
          <div className="history-row" key={item.id}>
            <div>
              <b>{item.mood}</b>
              <small>{item.day} · Intensity {item.intensity}/10</small>
              {item.note && <small>{item.note}</small>}
            </div>
            <div className="intensity-pill">{item.intensity}/10</div>
          </div>
        ))}
      </Panel>
    </div>
  );


  const renderInsights = () => (
   <div className="stack">

    <Panel>
      <div className="panel-head">
        <div>
          <div className="eyebrow">YOUR WELLNESS ANALYTICS</div>
          <h2>Mood overview</h2>
        </div>
        <BarChart3 />
      </div>

      <div className="mood-options">
        {[
          { label: "7 Days", value: "7" },
          { label: "30 Days", value: "30" },
          { label: "All Time", value: "all" }
        ].map(option => (
          <button
            key={option.value}
            className={`mood-option ${
              analyticsRange === option.value ? "selected" : ""
            }`}
            onClick={() => setAnalyticsRange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="grid three">
        <div className="metric-card">
          <div className="muted">Total check-ins</div>
          <div className="metric">
            {filteredMoods.length}
          </div>
        </div>

        <div className="metric-card">
          <div className="muted">Average intensity</div>
          <div className="metric">
            {averageIntensity}
            <small>/10</small>
          </div>
        </div>

        <div className="metric-card">
          <div className="muted">Most common mood</div>
          <div className="metric small-metric">
            {mostCommonMood}
          </div>
        </div>
      </div>
    </Panel>

    <Panel>
      <div className="eyebrow">MOOD HISTORY</div>
      <h2>Your self-reported intensity</h2>

      {filteredMoods.length > 0 ? (
        <MoodChart data={chartData} />
      ) : (
        <p className="muted">
          No mood check-ins found for this period.
          Start by recording your mood in Mood Tracker.
        </p>
      )}

      <p className="tiny muted">
        This chart displays the intensity you reported
        yourself. It does not measure stress or diagnose
        a mental health condition.
      </p>
    </Panel>

    <div className="grid two">
      <Panel>
        <div className="eyebrow">JOURNAL THEME EXPLORER</div>
        <h2>Recurring themes</h2>

        {themes.length ? (
          themes.map(theme => (
            <div className="theme-row" key={theme.name}>
              <span>{theme.name}</span>
              <b>{theme.count} mentions</b>
            </div>
          ))
        ) : (
          <p className="muted">
            Add journal entries to explore recurring themes.
          </p>
        )}
      </Panel>

      <Panel>
        <div className="eyebrow">PERSONALIZED REFLECTION</div>
        <h2>A gentle observation</h2>

        <p>
          {themes.length
            ? `Your journal mentions ${
                themes[0].name.toLowerCase()
              } most often among the themes this demo tracks. Does that feel relevant to you?`
            : "Your reflections can help you notice patterns over time."}
        </p>

        <button
          className="secondary full"
          onClick={() => setSection("Thought Journal")}
        >
          Add a journal entry
        </button>
      </Panel>
    </div>
  </div>
);


  const renderStudio = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">GUIDED BREATHING</div>
        <h2>Make room for a pause</h2>
        <p className="muted">
          A gentle paced-breathing activity. Stop if you feel uncomfortable
          or dizzy.
        </p>

        <div className={`breath-circle ${breathing ? "breathing" : ""}`}>
          <div>
            <Wind size={30} />
            <b>{breathPhase}</b>
            <small>Follow your natural pace</small>
          </div>
        </div>

        <div className="center">
          <button
            className="primary"
            onClick={() => {
              setBreathing(!breathing);
              setBreathPhase(breathing ? "Ready" : "Breathe in");
            }}
          >
            {breathing ? <X size={16} /> : <Play size={16} />}
            {breathing ? "Stop session" : "Start breathing"}
          </button>
        </div>

        <p className="tiny muted center">
          Demo animation only; it does not measure breathing or health.
        </p>
      </Panel>

      <Panel>
        <div className="eyebrow">GROUNDING EXERCISE</div>
        <h2>5–4–3–2–1 grounding</h2>
        <p className="muted">
          Notice what is around you, at your own pace.
        </p>

        {[
          ["5", "things you can see"],
          ["4", "things you can feel"],
          ["3", "things you can hear"],
          ["2", "things you can smell"],
          ["1", "thing you can taste"]
        ].map(([number, label]) => (
          <div className="ground-row" key={number}>
            <b>{number}</b>
            <span>{label}</span>
          </div>
        ))}

        <button
          className="secondary full"
          onClick={() => setActivityCount(count => count + 1)}
        >
          Mark as completed
        </button>
      </Panel>

      <Panel className="wide">
        <div className="eyebrow">ACTIVITY FEEDBACK</div>
        <h2>Did an activity help?</h2>
        <div className="mood-options">
          {["Not really", "A little", "Yes, helpful"].map(value => (
            <button
              className={`mood-option ${helpful === value ? "selected" : ""}`}
              onClick={() => setHelpful(value)}
              key={value}
            >
              {value}
            </button>
          ))}
        </div>
        {helpful && (
          <p className="success-text">
            Thanks for sharing. Your feedback can guide future suggestions.
          </p>
        )}
      </Panel>
    </div>
  );

  const renderVision = () => (
    <div className="stack">
      <Panel>
        <div className="panel-head">
          <div>
            <div className="eyebrow">OPTIONAL CAMERA CHECK-IN</div>
            <h2>MINDMATE Vision</h2>
          </div>
          <Camera />
        </div>

        <div className="privacy-box">
          <LockKeyhole size={18} />
          <div>
            <b>Your camera, your choice</b>
            <p>
              Camera access starts only after you press Start and grant
              browser permission. Face landmarks are processed locally.
              No video or face image is uploaded or saved by this demo.
              You can use every other feature without enabling the camera.
            </p>
          </div>
        </div>

        <label className="consent">
          <input
            type="checkbox"
            checked={cameraConsent}
            onChange={event => setCameraConsent(event.target.checked)}
          />
          I understand and consent to an optional, local camera check-in.
        </label>

        <div className="camera-frame">
          <video ref={videoRef} muted playsInline />
          <canvas ref={canvasRef} />
          {!cameraOn && (
            <div className="camera-placeholder">
              <Camera size={38} />
              <span>Camera preview appears here</span>
            </div>
          )}
        </div>

        <div className="camera-actions">
          {!cameraOn ? (
            <button
              className="primary"
              disabled={loadingVision || !cameraConsent}
              onClick={startCamera}
            >
              {loadingVision ? "Starting…" : "Start camera check-in"}
            </button>
          ) : (
            <button className="danger" onClick={stopCamera}>
              <X size={16} /> Stop camera
            </button>
          )}
        </div>

        <p className="muted">{visionStatus}</p>
      </Panel>

      <div className="grid two">
        <Panel>
          <div className="eyebrow">LANDMARK VISUALIZATION</div>
          <div className="metric">{landmarkCount || "—"}</div>
          <p className="muted">Face landmarks detected in the current frame.</p>
        </Panel>

        <Panel>
          <div className="eyebrow">VISIBLE MOVEMENT CUE</div>
          <div className="metric small-metric">{smileCue}</div>
          <p className="muted">
            A rough geometric mouth cue only. It is not an emotion label
            or reliable smile detector.
          </p>
        </Panel>
      </div>

      <Panel>
        <h3>What this feature can and cannot tell you</h3>
        <p className="muted">
          It can show that a face is visible and visualize facial landmarks.
          It cannot tell whether you are happy, sad, anxious, truthful,
          depressed or mentally unwell. Your own description of how you
          feel matters more than the camera output.
        </p>
      </Panel>
    </div>
  );

  const renderJournal = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">PRIVATE REFLECTION</div>
        <h2>Write without judgment</h2>
        <p className="muted">
          What has been on your mind today? Your entries stay in this
          browser in this demo.
        </p>

        <textarea
          rows={7}
          value={journalText}
          onChange={event => setJournalText(event.target.value)}
          placeholder="Today I noticed…"
        />

        <button
          className="primary full"
          onClick={addJournal}
          disabled={journalSaving || journalLoading || !journalText.trim()}
        >
        <Plus size={17} />
         {journalSaving ? "Saving..." : "Save reflection"}
        </button>

          {journalError && (
        <p className="tiny" role="alert">
         {journalError}
        </p>
)}
      </Panel>

      <Panel>
        <div className="eyebrow">YOUR ENTRIES</div>
        <h2>Journal history</h2>
        {journal.length ? journal.map((entry, index) => (
          <div className="journal-entry" key={index}>
            <p>{entry}</p>
            <small>Saved on this device</small>
          </div>
        )) : (
          <p className="muted">Your reflections will appear here.</p>
        )}
      </Panel>
    </div>
  );

  const renderReflect = () => (
    <ThoughtReflect
      onComplete={() => setActivityCount(count => count + 1)}
    />
  );

  const renderGarden = () => (
    <Panel className="garden-panel">
      <div className="eyebrow">YOUR WELLNESS GARDEN</div>
      <h2>Growth comes in small steps.</h2>

      <div className="garden-art">
        <div className="sun-art"><Sun /></div>
        {Array.from({
          length: Math.min(12, Math.max(2, activityCount + 2))
        }).map((_, index) => (
          <div
            className="flower"
            key={index}
            style={{
              left: `${8 + (index * 17) % 84}%`,
              height: `${40 + (index * 13) % 55}px`
            }}
          >
            <span>✿</span>
          </div>
        ))}
        <div className="ground-art" />
      </div>

      <div className="center">
        <div className="metric">{activityCount}</div>
        <p className="muted">Wellness activities completed</p>
        <button
          className="secondary"
          onClick={() => setSection("Wellness Studio")}
        >
          Try an activity
        </button>
      </div>

      <p className="tiny muted center">
        This garden celebrates participation, not a particular mood.
      </p>
    </Panel>
  );

  const renderCrisis = () => (
    <Panel>
      <div className="metric-icon peach"><Heart /></div>
      <h2>You deserve support from a person.</h2>
      <p className="muted">
        If you feel at risk of harming yourself or someone else, or you
        are in immediate danger, contact emergency services or go to
        the nearest emergency department. Please do not rely on this app
        for crisis response.
      </p>

      <div className="resource-card">
        <b>India emergency services</b>
        <strong>112</strong>
        <small>For immediate emergencies</small>
      </div>

      <div className="resource-card">
        <b>Tele-MANAS mental health support</b>
        <strong>14416</strong>
        <small>
          India's national tele-mental health service. Check current
          availability through official sources.
        </small>
      </div>

      <div className="resource-card">
        <b>Reach someone you trust</b>
        <p>
          Ask a trusted person to stay with you or help you connect
          to professional support.
        </p>
      </div>

      <p className="tiny muted">
        If you are outside India, use your local emergency number and
        local crisis services.
      </p>
    </Panel>
  );

  const renderSection = () => {
    switch (section) {
      case "Home":
        return renderHome();
      case "AI Companion":
        return renderChat();
      case "Mood Tracker":
        return renderMood();
      case "Insights":
        return renderInsights();
      case "Wellness Studio":
        return renderStudio();
      case "Vision Check-in":
        return renderVision();
      case "Thought Journal":
        return renderJournal();
      case "Thought Reframing":
        return renderReflect();
      case "Growth Garden":
        return renderGarden();
      case "Crisis Support":
        return renderCrisis();
      default:
        return renderHome();
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Brain /></div>
          <div>
            <b>MINDMATE</b>
            <small>WELLNESS COMPANION</small>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={`nav-item ${section === name ? "active" : ""}`}
              onClick={() => setSection(name)}
            >
              <Icon size={18} />
              <span>{name}</span>
              {name === "Vision Check-in" && (
                <span className="new-tag">NEW</span>
              )}
            </button>
          ))}

          <button
            className={`nav-item ${section === "Thought Reframing" ? "active" : ""}`}
            onClick={() => setSection("Thought Reframing")}
          >
            <Sparkle size={18} />
            <span>Thought Reframing</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="support-mini">
            <Heart size={17} />
            <b>Take it one step at a time.</b>
            <small>Your well-being matters.</small>
          </div>

        <div className="profile-mini">
          <div className="profile-avatar">M</div>
          <div>
          <b>My Account</b>
          <small>Signed in to MINDMATE</small>
        </div>
  <button
    type="button"
    onClick={handleLogout}
    className="logout-button"
  >
    Log Out
  </button>
</div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand">
            <Brain size={21} /> MINDMATE
          </div>

          <div className="breadcrumb">
            Workspace <span>/</span> {section}
          </div>

          <div className="top-actions">
            <span className="privacy-pill">
              <LockKeyhole size={13} /> Private demo
            </span>
            <button
              className="icon-btn"
              onClick={() => setSection("Crisis Support")}
              aria-label="Support"
            >
              <CircleHelp size={18} />
            </button>
          </div>
        </header>

        <div className="content">
          <div className="page-title">
            <div>
              <div className="eyebrow">MINDMATE / WELLNESS SPACE</div>
              <h1>{title}</h1>
            </div>

            <div className="date-label">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric"
              })}
            </div>
          </div>

          {renderSection()}

          <footer>
            Made with care · MINDMATE is a wellness companion prototype,
            not medical advice.
          </footer>
        </div>
      </main>

      <nav className="mobile-nav">
        {[
          ["Home", Home],
          ["AI Companion", MessageCircle],
          ["Mood Tracker", Smile],
          ["Insights", BarChart3],
          ["Vision Check-in", Camera]
        ].map(([name, Icon]) => {
          const NavIcon = Icon as typeof Home;
          const navName = name as string;

          return (
            <button
              key={navName}
              onClick={() => setSection(navName)}
              className={section === navName ? "selected" : ""}
            >
              <NavIcon size={18} />
              <small>
                {navName === "AI Companion"
                  ? "Chat"
                  : navName === "Mood Tracker"
                    ? "Mood"
                    : navName === "Vision Check-in"
                      ? "Vision"
                      : navName}
              </small>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function MoodChart({
  data
}: {
  data: { day: string; intensity: number }[];
}) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient
              id="moodFill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#8b7cf6"
                stopOpacity={0.35}
              />
              <stop
                offset="95%"
                stopColor="#8b7cf6"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#283047" />
          <XAxis dataKey="day" stroke="#8790a7" />
          <YAxis domain={[0, 10]} stroke="#8790a7" />

          <Tooltip
            contentStyle={{
              background: "#171c2d",
              border: "1px solid #303951",
              borderRadius: 12
            }}
          />

          <Area
            type="monotone"
            dataKey="intensity"
            stroke="#9b8cff"
            strokeWidth={3}
            fill="url(#moodFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ThoughtReflect({
  onComplete
}: {
  onComplete: () => void;
}) {
  const [thought, setThought] = useState("");
  const [evidence, setEvidence] = useState("");
  const [balanced, setBalanced] = useState("");

  return (
    <Panel>
      <div className="eyebrow">CBT-INSPIRED SELF-REFLECTION</div>
      <h2>Look at a thought from another angle</h2>
      <p className="muted">
        This is a reflection exercise, not therapy. You can skip any question.
      </p>

      <label className="field-label">
        1. What thought has been bothering you?
      </label>
      <textarea
        rows={2}
        value={thought}
        onChange={event => setThought(event.target.value)}
        placeholder="I keep thinking that…"
      />

      <label className="field-label">
        2. What facts support it, and what facts might not?
      </label>
      <textarea
        rows={3}
        value={evidence}
        onChange={event => setEvidence(event.target.value)}
        placeholder="What do I know for sure? What might I be assuming?"
      />

      <label className="field-label">
        3. Is there a kinder, more balanced way to describe the situation?
      </label>
      <textarea
        rows={3}
        value={balanced}
        onChange={event => setBalanced(event.target.value)}
        placeholder="A more balanced thought could be…"
      />

      <button
        className="primary"
        disabled={!thought.trim()}
        onClick={onComplete}
      >
        <Check size={16} /> Complete reflection
      </button>
    </Panel>
  );
}
