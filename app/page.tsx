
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
  const [selfReportedFeeling, setSelfReportedFeeling] = useState("");
  const [selfReportedEnergy, setSelfReportedEnergy] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userLoading, setUserLoading] = useState(true);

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
  const [chatError, setChatError] = useState("");

  const [mood, setMood] = useState("Okay");
  const [intensity, setIntensity] = useState(5);
  const [note, setNote] = useState("");

  const [journal, setJournal] = useState<string[]>([]);
  const [journalText, setJournalText] = useState("");
  const [journalLoading, setJournalLoading] = useState(true);
  const [journalSaving, setJournalSaving] = useState(false);
  const [journalError, setJournalError] = useState("");

  const [activityCount, setActivityCount] = useState(0);

  // Load the saved grounding completion status.
  const [groundingCompleted, setGroundingCompleted] = useState(
    () => readStore("mm_grounding_completed", false)
  );

  const [helpful, setHelpful] = useState("");

  const [breathing, setBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState("Ready");

  const [cameraOn, setCameraOn] = useState(false);
  const [visionStatus, setVisionStatus] = useState(
    "Camera is off. Start only when you are comfortable."
  );
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [smileCue, setSmileCue] = useState("Not measured");
  const [expressionCue, setExpressionCue] = useState("Waiting for face detection");
  const [expressionStrength, setExpressionStrength] = useState(0);
  const [cameraConsent, setCameraConsent] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<"user" | "environment">("user");
  const [faceVisible, setFaceVisible] = useState(false);
  const [loadingVision, setLoadingVision] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastUiUpdateRef = useRef(0);

  useEffect(() => {
    setActivityCount(readStore("mm_activities", 0));
    setChat(readStore("mm_chat", chat));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the currently authenticated Supabase user.
  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error) throw error;

        if (!cancelled && user) {
          const displayName =
            user.user_metadata?.display_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split("@")[0] ||
            "MINDMATE User";

          setUserName(displayName);
          setUserEmail(user.email ?? "");
        }
      } catch (error) {
        console.error("Unable to load MINDMATE account details:", error);
      } finally {
        if (!cancelled) setUserLoading(false);
      }
    }

    loadUser();

    return () => {
      cancelled = true;
    };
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
                { day: "numeric", month: "short" }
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

  // Save the Grounding Exercise completion status.
  useEffect(() => {
    localStorage.setItem(
      "mm_grounding_completed",
      JSON.stringify(groundingCompleted)
    );
  }, [groundingCompleted]);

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
    setChatError("");
    setIsSending(true);

    let assistantText = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: next.slice(-8)
        })
      });

      if (!response.ok) {
        let errorMessage = "Unable to contact the AI service.";

        try {
          const data = await response.json();
          errorMessage = data.error || errorMessage;
        } catch {
          // Keep the default error message.
        }

        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error("The AI service did not return a response stream.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      setChat([
        ...next,
        { role: "assistant", text: "" }
      ]);

      while (true) {
        const { done, value: chunk } = await reader.read();

        if (done) break;

        assistantText += decoder.decode(chunk, {
          stream: true
        });

        setChat([
          ...next,
          {
            role: "assistant",
            text: assistantText
          }
        ]);
      }

      assistantText += decoder.decode();

      if (!assistantText.trim()) {
        throw new Error("The AI returned an empty response. Please try again.");
      }

      setChat([
        ...next,
        {
          role: "assistant",
          text: assistantText.trim()
        }
      ]);

    } catch (error) {
      console.error("MINDMATE frontend chat error:", error);

      setChat(next);

      setChatError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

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

  const startCamera = async (
    facingMode: "user" | "environment" = cameraFacingMode
  ) => {
    if (!cameraConsent) {
      setVisionStatus("Please confirm the camera privacy notice first.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVisionStatus("Camera access is not supported by this browser. Use HTTPS or localhost.");
      return;
    }

    try {
      setLoadingVision(true);
      setVisionStatus("Requesting camera permission…");

      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error("Camera preview is unavailable.");
      }

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setCameraFacingMode(facingMode);
      setCameraOn(true);
      setVisionStatus("Camera active. Preparing face landmark detection…");

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      const detectorOptions = {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU" as const
        },
        runningMode: "VIDEO" as const,
        numFaces: 1,
        outputFaceBlendshapes: true
      };

      try {
        landmarkerRef.current = await FaceLandmarker.createFromOptions(
          vision,
          detectorOptions
        );
      } catch {
        landmarkerRef.current = await FaceLandmarker.createFromOptions(
          vision,
          {
            ...detectorOptions,
            baseOptions: {
              ...detectorOptions.baseOptions,
              delegate: "CPU"
            }
          }
        );
      }

      setVisionStatus("Camera active. Looking for a face…");

      const loop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const detector = landmarkerRef.current;

        if (
          video &&
          canvas &&
          detector &&
          video.readyState >= 2 &&
          video.videoWidth > 0
        ) {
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
          setFaceVisible(points.length > 0);

          if (ctx && points.length > 0) {
            ctx.fillStyle = "#75e6d0";

            for (const point of points) {
              ctx.beginPath();
              ctx.arc(
                point.x * canvas.width,
                point.y * canvas.height,
                2,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }

            const minX = Math.min(...points.map(point => point.x)) * canvas.width;
            const maxX = Math.max(...points.map(point => point.x)) * canvas.width;
            const minY = Math.min(...points.map(point => point.y)) * canvas.height;
            const maxY = Math.max(...points.map(point => point.y)) * canvas.height;

            const padding = 20;

            const x = Math.max(0, minX - padding);
            const y = Math.max(0, minY - padding);
            const width = Math.min(canvas.width - x, maxX - minX + padding * 2);
            const height = Math.min(canvas.height - y, maxY - minY + padding * 2);

            ctx.strokeStyle = "#75e6d0";
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.roundRect(x, y, width, height, 18);
            ctx.stroke();
          }

          const now = performance.now();

          if (now - lastUiUpdateRef.current >= 500) {
            lastUiUpdateRef.current = now;

            if (points.length === 0) {
              setSmileCue("No face detected");
              setExpressionCue("Waiting for face detection");
              setExpressionStrength(0);
              setVisionStatus(
                "No face visible. Move into the frame and check your lighting."
              );
            } else {
              const categories =
                result.faceBlendshapes?.[0]?.categories ?? [];

              const getScore = (name: string) =>
                categories.find(item => item.categoryName === name)?.score ?? 0;

              const smile =
                (getScore("mouthSmileLeft") +
                  getScore("mouthSmileRight")) / 2;

              const frown =
                (getScore("mouthFrownLeft") +
                  getScore("mouthFrownRight")) / 2;

              const browDown =
                (getScore("browDownLeft") +
                  getScore("browDownRight")) / 2;

              const raisedBrow = getScore("browInnerUp");

              const blinking =
                (getScore("eyeBlinkLeft") +
                  getScore("eyeBlinkRight")) / 2;

              let cue = "Neutral-looking expression";
              let strength = 0;

              if (smile > 0.45) {
                cue = "Smiling expression";
                strength = smile;
              } else if (frown > 0.40) {
                cue = "Frowning expression";
                strength = frown;
              } else if (browDown > 0.50) {
                cue = "Lowered eyebrows";
                strength = browDown;
              } else if (raisedBrow > 0.45) {
                cue = "Raised eyebrows";
                strength = raisedBrow;
              } else if (blinking > 0.65) {
                cue = "Eyes appear closed or blinking";
                strength = blinking;
              }

              setSmileCue(smile > 0.45 ? "Smile movement detected" : "No strong smile cue");
              setExpressionCue(cue);
              setExpressionStrength(Math.round(strength * 100));

              setVisionStatus(
                "Face detected. Facial-expression signals are being analyzed locally."
              );
            }
          }
        }

        if (streamRef.current?.active) {
          rafRef.current = requestAnimationFrame(loop);
        }
      };

      loop();
    } catch (error) {
      cancelAnimationFrame(rafRef.current);

      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;

      landmarkerRef.current?.close();
      landmarkerRef.current = null;

      setCameraOn(false);
      setFaceVisible(false);
      setLandmarkCount(0);

      setVisionStatus(
        error instanceof Error
          ? `Could not start camera: ${error.message}`
          : "Could not start camera. Check browser permissions."
      );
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
    setFaceVisible(false);
    setLandmarkCount(0);
    setSmileCue("—");
    setExpressionCue("Camera stopped");
    setExpressionStrength(0);
    setVisionStatus("Camera stopped.");
  };

  const switchCamera = async () => {
    const nextMode =
      cameraFacingMode === "user" ? "environment" : "user";

    await startCamera(nextMode);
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
            Open AI Companion <ChevronRight size={16} />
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

  const renderProfile = () => (
    <div className="stack">
      <Panel>
        <div className="panel-head">
          <div>
            <div className="eyebrow">YOUR ACCOUNT</div>
            <h2>My Profile</h2>
            <p className="muted">Your MINDMATE account information.</p>
          </div>
          <div className="profile-avatar" style={{ width: 64, height: 64, fontSize: 26 }}>
            {userName ? userName.charAt(0).toUpperCase() : "M"}
          </div>
        </div>
        <div className="grid two" style={{ marginTop: 24 }}>
          <div className="panel" style={{ padding: 20 }}>
            <div className="eyebrow">FULL NAME</div>
            <h3 style={{ marginTop: 8 }}>{userLoading ? "Loading…" : userName || "Name not available"}</h3>
          </div>
          <div className="panel" style={{ padding: 20 }}>
            <div className="eyebrow">EMAIL ADDRESS</div>
            <h3 style={{ marginTop: 8, overflowWrap: "anywhere" }}>{userLoading ? "Loading…" : userEmail || "Email not available"}</h3>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
          <button className="primary" onClick={() => setSection("Home")}>
            Back to dashboard <ChevronRight size={16} />
          </button>
          <button className="secondary" onClick={handleLogout}>
            Log Out
          </button>
        </div>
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

        {isSending && chat[chat.length - 1]?.role === "user" && (
          <div className="bubble-row assistant">
            <div className="avatar">
              <Brain size={17} />
            </div>
            <div className="bubble">
              MINDMATE is connecting…
            </div>
          </div>
        )}

        {chatError && (
          <div
            role="alert"
            style={{
              padding: "12px",
              marginTop: "10px",
              borderRadius: "10px",
              background: "rgba(255, 100, 100, 0.08)",
              color: "#d97777",
              fontSize: "14px"
            }}
          >
            {chatError}
            <button
              type="button"
              className="text-btn"
              onClick={() => setChatError("")}
              style={{ marginLeft: "10px" }}
            >
              Dismiss
            </button>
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
          type="button"
          className={groundingCompleted ? "completed-btn full" : "secondary full"}
          onClick={() => {
            if (!groundingCompleted) {
              setGroundingCompleted(true);
              setActivityCount(count => count + 1);
            }
          }}
          disabled={groundingCompleted}
        >
          {groundingCompleted ? (
            <>
              <Check size={17} />
              Completed
            </>
          ) : (
            <>
              <Check size={17} />
              Mark as completed
            </>
          )}
        </button>

        {groundingCompleted && (
          <p className="success-text">
            Well done! You completed your grounding exercise.
          </p>
        )}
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

  const renderVision = () => {
    const suggestion =
      selfReportedFeeling === "Stressed"
        ? "Try a gentle breathing exercise. Breathe comfortably and take a short pause."
        : selfReportedFeeling === "Low"
        ? "Consider writing down one thing that has been on your mind or reaching out to someone you trust."
        : selfReportedFeeling === "Overwhelmed"
        ? "Try the 5–4–3–2–1 grounding exercise. Focus on your surroundings one step at a time."
        : selfReportedEnergy === "Low"
        ? "Consider taking a gentle break, drinking some water, or doing a small activity at your own pace."
        : selfReportedEnergy === "High"
        ? "You could use your energy for a short walk, a creative activity, or something you enjoy."
        : selfReportedFeeling === "Calm" || selfReportedFeeling === "Happy"
        ? "Take a moment to appreciate how you're feeling. You could record this moment in your journal."
        : "Choose how you're feeling and your energy level to receive a wellness suggestion.";

    return (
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
                No video or face image is uploaded or saved by this feature.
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
                onClick={() => startCamera()}
              >
                {loadingVision ? "Starting…" : "Start camera check-in"}
              </button>
            ) : (
              <>
                <button
                  className="secondary"
                  onClick={switchCamera}
                  disabled={loadingVision}
                >
                  <Camera size={16} />
                  Switch camera
                </button>

                <button className="danger" onClick={stopCamera}>
                  <X size={16} />
                  Stop camera
                </button>
              </>
            )}
          </div>

          <div className="camera-status">
            <span className={`camera-status-dot ${faceVisible ? "active" : ""}`} />
            <b>
              {!cameraOn
                ? "Camera off"
                : faceVisible
                ? "Face visible"
                : "Looking for a face…"}
            </b>
          </div>

          <p className="muted">{visionStatus}</p>
        </Panel>

        <div className="grid two">
          <Panel>
            <div className="eyebrow">LANDMARK VISUALIZATION</div>
            <div className="metric">{landmarkCount || "—"}</div>
            <p className="muted">
              Facial landmarks detected in the current camera frame.
            </p>
            <p className="tiny muted">
              This represents visible facial geometry, not an emotional state.
            </p>
          </Panel>

          <Panel>
            <div className="eyebrow">FACIAL EXPRESSION SIGNAL</div>

            <div className="metric small-metric">
              {expressionCue}
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 8
              }}>
                <span className="muted">Signal strength</span>
                <b>{expressionStrength}%</b>
              </div>

              <div style={{
                height: 8,
                borderRadius: 20,
                background: "rgba(128,128,128,0.2)",
                overflow: "hidden"
              }}>
                <div style={{
                  width: `${expressionStrength}%`,
                  height: "100%",
                  borderRadius: 20,
                  background: "#75e6d0",
                  transition: "width 0.3s ease"
                }} />
              </div>
            </div>

            <p className="tiny muted">
              This is a facial-expression model score, not a measure of
              emotional intensity or a confirmed emotional state.
            </p>
          </Panel>
        </div>

        <Panel>
          <div className="eyebrow">PERSONAL SELF-REFLECTION</div>
          <h2>How are you feeling today?</h2>
          <p className="muted">
            Your feelings are personal. Choose the description that feels
            closest to your experience. There are no right or wrong answers.
          </p>

          <div className="mood-options">
            {["Calm", "Happy", "Stressed", "Low", "Overwhelmed"].map(value => (
              <button
                type="button"
                key={value}
                className={`mood-option ${
                  selfReportedFeeling === value ? "selected" : ""
                }`}
                onClick={() => setSelfReportedFeeling(value)}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="eyebrow" style={{ marginTop: "24px" }}>
            YOUR ENERGY LEVEL
          </div>

          <div className="mood-options">
            {["Low", "Moderate", "High"].map(value => (
              <button
                type="button"
                key={value}
                className={`mood-option ${
                  selfReportedEnergy === value ? "selected" : ""
                }`}
                onClick={() => setSelfReportedEnergy(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="eyebrow">YOUR WELLNESS SUGGESTION</div>
          <h2>A small step for yourself</h2>

          <p className="muted">{suggestion}</p>

          <p className="tiny muted">
            This suggestion is based only on your self-reported choices.
            It is not a medical assessment or diagnosis.
          </p>
        </Panel>
      </div>
    );
  };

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
      case "My Profile":
        return renderProfile();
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
            <button
              type="button"
              onClick={() => setSection("My Profile")}
              aria-label="View my profile"
              title="View my profile"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flex: 1,
                minWidth: 0,
                padding: 0,
                border: 0,
                background: "transparent",
                color: "inherit",
                textAlign: "left",
                cursor: "pointer"
              }}
            >
              <div className="profile-avatar">
                {userName ? userName.charAt(0).toUpperCase() : "M"}
              </div>
              <div className="profile-details" style={{ minWidth: 0 }}>
                <b>
                  {userLoading ? "Loading account…" : userName || "My Account"}
                </b>
                <small style={{
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}>
                  {userLoading ? "Please wait" : userEmail || "Not signed in"}
                </small>
                <small style={{ opacity: 0.8 }}>View profile</small>
              </div>
            </button>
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
