"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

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

import {
  FaceLandmarker,
  FilesetResolver
} from "@mediapipe/tasks-vision";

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

type ExpressionScores = {
  smile: number;
  sadness: number;
  crying: number;
  tension: number;
  talking: number;
  neutral: number;
  surprise: number;
  anger: number;
  raisedEyebrows: number;
  loweredEyebrows: number;
  unevenEyebrows: number;
  wideEyes: number;
};

const EMPTY_SCORES: ExpressionScores = {
  smile: 0,
  sadness: 0,
  crying: 0,
  tension: 0,
  talking: 0,
  neutral: 0,
  surprise: 0,
  anger: 0,
  raisedEyebrows: 0,
  loweredEyebrows: 0,
  unevenEyebrows: 0,
  wideEyes: 0
};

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

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function blend(
  previous: ExpressionScores,
  next: ExpressionScores,
  factor = 0.35
): ExpressionScores {
  return {
    smile: previous.smile * (1 - factor) + next.smile * factor,
    sadness: previous.sadness * (1 - factor) + next.sadness * factor,
    crying: previous.crying * (1 - factor) + next.crying * factor,
    tension: previous.tension * (1 - factor) + next.tension * factor,
    talking: previous.talking * (1 - factor) + next.talking * factor,
    neutral: previous.neutral * (1 - factor) + next.neutral * factor,
    surprise: previous.surprise * (1 - factor) + next.surprise * factor,
    anger: previous.anger * (1 - factor) + next.anger * factor,
    raisedEyebrows: previous.raisedEyebrows * (1 - factor) + next.raisedEyebrows * factor,
    loweredEyebrows: previous.loweredEyebrows * (1 - factor) + next.loweredEyebrows * factor,
    unevenEyebrows: previous.unevenEyebrows * (1 - factor) + next.unevenEyebrows * factor,
    wideEyes: previous.wideEyes * (1 - factor) + next.wideEyes * factor
  };
}

function makeReply(input: string, history: Chat[]) {
  const t = input.toLowerCase();

  if (/kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|do not want to live|want to die|wish i were dead/i.test(t)) {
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

  if (history.filter(item => item.role === "user").length > 1) {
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
  children: ReactNode;
  className?: string;
}) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export default function Page() {
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userLoading, setUserLoading] = useState(true);
  const [section, setSection] = useState("Home");

  const [moods, setMoods] = useState<Mood[]>([]);
  const [moodsLoading, setMoodsLoading] = useState(true);
  const [moodSaving, setMoodSaving] = useState(false);
  const [moodError, setMoodError] = useState("");
  const [analyticsRange, setAnalyticsRange] = useState("7");
  const [mood, setMood] = useState("Okay");
  const [intensity, setIntensity] = useState(5);
  const [note, setNote] = useState("");

  const [chat, setChat] = useState<Chat[]>([
    {
      role: "assistant",
      text: "Hi, I'm MINDMATE. I'm here to listen without judgment. What's on your mind today?"
    }
  ]);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [journal, setJournal] = useState<string[]>([]);
  const [journalText, setJournalText] = useState("");
  const [journalLoading, setJournalLoading] = useState(true);
  const [journalSaving, setJournalSaving] = useState(false);
  const [journalError, setJournalError] = useState("");

  const [activityCount, setActivityCount] = useState(0);
  const [helpful, setHelpful] = useState("");
  const [breathing, setBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState("Ready");
  const [groundingCompleted, setGroundingCompleted] = useState(false);

  // Vision Check-in state
  const [selfReportedFeeling, setSelfReportedFeeling] = useState("");
  const [selfReportedEnergy, setSelfReportedEnergy] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [visionStatus, setVisionStatus] = useState(
    "Camera is off. Start only when you are comfortable."
  );
  const [landmarkCount, setLandmarkCount] = useState(0);
  const [cameraConsent, setCameraConsent] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] =
    useState<"user" | "environment">("user");
  const [faceVisible, setFaceVisible] = useState(false);
  const [loadingVision, setLoadingVision] = useState(false);
  const [expressionScores, setExpressionScores] =
    useState<ExpressionScores>(EMPTY_SCORES);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const cameraSessionRef = useRef(0);
  const lastDetectionTimeRef = useRef(0);
  const scoresRef = useRef<ExpressionScores>(EMPTY_SCORES);
  const jawHistoryRef = useRef<{ time: number; value: number }[]>([]);
  const statusRef = useRef("");

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  useEffect(() => {
    setActivityCount(readStore("mm_activities", 0));
    setChat(readStore("mm_chat", [
      {
        role: "assistant",
        text: "Hi, I'm MINDMATE. I'm here to listen without judgment. What's on your mind today?"
      }
    ]));
    setGroundingCompleted(readStore("mm_grounding_completed", false));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const supabase = createClient();
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error;

        if (!cancelled && user) {
          setUserName(
            user.user_metadata?.display_name ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split("@")[0] ||
            "MINDMATE User"
          );
          setUserEmail(user.email ?? "");
        }
      } catch (error) {
        console.error("Unable to load account details:", error);
      } finally {
        if (!cancelled) setUserLoading(false);
      }
    }

    loadUser();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadMoods() {
      setMoodsLoading(true);
      setMoodError("");

      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error("Please log in to view your moods.");

        const { data, error } = await supabase
          .from("moods")
          .select("id, mood, intensity, note, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (!cancelled) {
          setMoods((data ?? []).map(item => ({
            id: item.id,
            createdAt: item.created_at,
            day: new Date(item.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short"
            }),
            mood: item.mood,
            intensity: item.intensity,
            note: item.note ?? ""
          })));
        }
      } catch (error) {
        if (!cancelled) {
          setMoodError(error instanceof Error ? error.message : "Could not load moods.");
        }
      } finally {
        if (!cancelled) setMoodsLoading(false);
      }
    }

    loadMoods();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadJournal() {
      setJournalLoading(true);
      setJournalError("");

      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error("Please log in to view your journal.");

        const { data, error } = await supabase
          .from("journal_entries")
          .select("id, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (!cancelled) setJournal((data ?? []).map(item => item.content));
      } catch (error) {
        if (!cancelled) {
          setJournalError(error instanceof Error ? error.message : "Could not load journal entries.");
        }
      } finally {
        if (!cancelled) setJournalLoading(false);
      }
    }

    loadJournal();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    localStorage.setItem("mm_activities", String(activityCount));
  }, [activityCount]);

  useEffect(() => {
    localStorage.setItem("mm_chat", JSON.stringify(chat));
  }, [chat]);

  useEffect(() => {
    localStorage.setItem("mm_grounding_completed", JSON.stringify(groundingCompleted));
  }, [groundingCompleted]);

  const filteredMoods = useMemo(() => {
    if (analyticsRange === "all") return moods;
    const days = Number(analyticsRange);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (days - 1));
    cutoff.setHours(0, 0, 0, 0);
    return moods.filter(item => new Date(item.createdAt) >= cutoff);
  }, [moods, analyticsRange]);

  const chartData = useMemo(
    () => filteredMoods.map(item => ({ day: item.day, intensity: item.intensity })),
    [filteredMoods]
  );

  const averageIntensity = filteredMoods.length
    ? (filteredMoods.reduce((total, item) => total + item.intensity, 0) / filteredMoods.length).toFixed(1)
    : "—";

  const mostCommonMood = filteredMoods.length
    ? Object.entries(filteredMoods.reduce<Record<string, number>>((counts, item) => {
        counts[item.mood] = (counts[item.mood] || 0) + 1;
        return counts;
      }, {})).sort((a, b) => b[1] - a[1])[0][0]
    : "Not enough data";

  const themes = useMemo(() => {
    const content = journal.join(" ").toLowerCase();
    const candidates = [
      { name: "Academic pressure", words: ["exam", "assignment", "deadline", "college", "study", "project"] },
      { name: "Sleep and energy", words: ["sleep", "tired", "exhausted", "insomnia", "energy"] },
      { name: "Relationships", words: ["friend", "family", "relationship", "alone", "lonely"] },
      { name: "Workload", words: ["work", "task", "busy", "meeting", "pressure"] }
    ];

    return candidates.map(({ name, words }) => ({
      name,
      count: words.reduce((total, word) => {
        const matches = content.match(new RegExp(`\\b${word}\\b`, "g"));
        return total + (matches ? matches.length : 0);
      }, 0)
    })).filter(item => item.count > 0).sort((a, b) => b.count - a.count);
  }, [journal]);

  const sendMessage = async () => {
    const value = message.trim();
    if (!value || isSending) return;

    const next: Chat[] = [...chat, { role: "user", text: value }];
    setChat(next);
    setMessage("");

    const crisisPattern = /kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|do not want to live|want to die|wish i were dead/i;

    if (crisisPattern.test(value.toLowerCase())) {
      setChat([...next, { role: "assistant", text: makeReply(value, next) }]);
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-8) })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Unable to contact Gemini.");
      if (typeof data.text !== "string" || !data.text.trim()) {
        throw new Error("Gemini returned an empty response.");
      }

      setChat(previous => [...previous, { role: "assistant", text: data.text.trim() }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setChat(previous => [...previous, {
        role: "assistant",
        text: `I couldn't connect right now. ${message}`
      }]);
    } finally {
      setIsSending(false);
    }
  };

  const addMood = async () => {
    setMoodError("");
    setMoodSaving(true);

    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Please log in to save your mood.");

      const { data, error } = await supabase.from("moods").insert({
        user_id: user.id,
        mood,
        intensity,
        note: note.trim() || null
      }).select("id, mood, intensity, note, created_at").single();

      if (error) throw error;

      setMoods(previous => [...previous, {
        id: data.id,
        createdAt: data.created_at,
        day: new Date(data.created_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short"
        }),
        mood: data.mood,
        intensity: data.intensity,
        note: data.note ?? ""
      }]);
      setNote("");
    } catch (error) {
      setMoodError(error instanceof Error ? error.message : "Could not save mood.");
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
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Please log in to save your journal.");

      const { data, error } = await supabase.from("journal_entries").insert({
        user_id: user.id,
        content
      }).select("id, content, created_at").single();

      if (error) throw error;
      setJournal(previous => [data.content, ...previous]);
      setJournalText("");
    } catch (error) {
      setJournalError(error instanceof Error ? error.message : "Could not save journal entry.");
    } finally {
      setJournalSaving(false);
    }
  };

  // =============================================
  // VISION CHECK-IN: EXPRESSION ANALYSIS
  // =============================================

  const updateVisionStatus = (value: string) => {
    if (statusRef.current !== value) {
      statusRef.current = value;
      setVisionStatus(value);
    }
  };

  const stopCamera = () => {
    cameraSessionRef.current += 1;
    cancelAnimationFrame(rafRef.current);

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    if (videoRef.current) videoRef.current.srcObject = null;

    landmarkerRef.current?.close();
    landmarkerRef.current = null;

    setCameraOn(false);
    setLoadingVision(false);
    setFaceVisible(false);
    setLandmarkCount(0);
    setExpressionScores(EMPTY_SCORES);
    scoresRef.current = EMPTY_SCORES;
    jawHistoryRef.current = [];
    lastDetectionTimeRef.current = 0;
    updateVisionStatus("Camera stopped.");
  };

  const startCamera = async (
    facingMode: "user" | "environment" = cameraFacingMode
  ) => {
    if (!cameraConsent) {
      updateVisionStatus("Please confirm the camera privacy notice first.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      updateVisionStatus("Camera access requires HTTPS or localhost.");
      return;
    }

    const session = ++cameraSessionRef.current;

    try {
      setLoadingVision(true);
      setExpressionScores(EMPTY_SCORES);
      scoresRef.current = EMPTY_SCORES;
      jawHistoryRef.current = [];
      lastDetectionTimeRef.current = 0;

      updateVisionStatus("Requesting camera permission…");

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

      if (session !== cameraSessionRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is unavailable.");

      video.srcObject = stream;
      await video.play();

      if (session !== cameraSessionRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      setCameraFacingMode(facingMode);
      setCameraOn(true);
      updateVisionStatus("Loading facial landmark and blendshape models…");

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      if (session !== cameraSessionRef.current) return;

      const options = {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU" as const
        },
        runningMode: "VIDEO" as const,
        numFaces: 1,
        outputFaceBlendshapes: true
      };

      let detector: FaceLandmarker;

      try {
        detector = await FaceLandmarker.createFromOptions(vision, options);
      } catch (gpuError) {
        console.warn("GPU initialization failed; trying CPU.", gpuError);

        if (session !== cameraSessionRef.current) return;

        detector = await FaceLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: {
            modelAssetPath: options.baseOptions.modelAssetPath,
            delegate: "CPU"
          }
        });
      }

      if (session !== cameraSessionRef.current) {
        detector.close();
        return;
      }

      landmarkerRef.current = detector;
      updateVisionStatus("Face detection is ready. Position your face in the frame.");

      const loop = () => {
        if (session !== cameraSessionRef.current) return;

        const currentVideo = videoRef.current;
        const canvas = canvasRef.current;
        const currentDetector = landmarkerRef.current;

        if (
          currentVideo &&
          canvas &&
          currentDetector &&
          currentVideo.readyState >= 2 &&
          currentVideo.videoWidth > 0
        ) {
          const now = performance.now();

          // Analyze approximately 8–10 frames per second.
          if (now - lastDetectionTimeRef.current >= 110) {
            lastDetectionTimeRef.current = now;

            try {
              const result = currentDetector.detectForVideo(currentVideo, now);
              const width = currentVideo.videoWidth;
              const height = currentVideo.videoHeight;

              if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
              }

              const ctx = canvas.getContext("2d");
              if (ctx) ctx.clearRect(0, 0, width, height);

              const points = result.faceLandmarks?.[0] ?? [];
              setLandmarkCount(points.length);
              setFaceVisible(points.length > 0);

              if (points.length > 0 && ctx) {
                ctx.fillStyle = "#75e6d0";

                for (const point of points) {
                  ctx.beginPath();
                  ctx.arc(point.x * width, point.y * height, 1.8, 0, Math.PI * 2);
                  ctx.fill();
                }

                const xs = points.map(point => point.x * width);
                const ys = points.map(point => point.y * height);
                const minX = Math.min(...xs);
                const maxX = Math.max(...xs);
                const minY = Math.min(...ys);
                const maxY = Math.max(...ys);
                const pad = 20;

                ctx.strokeStyle = "#75e6d0";
                ctx.lineWidth = 3;
                ctx.strokeRect(
                  Math.max(0, minX - pad),
                  Math.max(0, minY - pad),
                  Math.min(width - Math.max(0, minX - pad), maxX - minX + pad * 2),
                  Math.min(height - Math.max(0, minY - pad), maxY - minY + pad * 2)
                );

                const categories = result.faceBlendshapes?.[0]?.categories ?? [];

                const score = (name: string) =>
                  categories.find(item => item.categoryName === name)?.score ?? 0;

                // Mouth movement
                const smile = (score("mouthSmileLeft") + score("mouthSmileRight")) / 2;
                const frown = (score("mouthFrownLeft") + score("mouthFrownRight")) / 2;
                const jawOpen = score("jawOpen");
                const mouthPress = (score("mouthPressLeft") + score("mouthPressRight")) / 2;

                // Eyebrow movement
                const browDownLeft = score("browDownLeft");
                const browDownRight = score("browDownRight");
                const browInnerUp = score("browInnerUp");
                const browOuterUpLeft = score("browOuterUpLeft");
                const browOuterUpRight = score("browOuterUpRight");

                const averageBrowDown = (browDownLeft + browDownRight) / 2;

                const averageBrowUp = (
                  browOuterUpLeft +
                  browOuterUpRight +
                  browInnerUp * 2
                ) / 4;

                const eyebrowDifference = Math.abs(
                  browOuterUpLeft - browOuterUpRight
                );

                // Eye movement
                const eyeWideLeft = score("eyeWideLeft");
                const eyeWideRight = score("eyeWideRight");
                const averageEyeWide = (eyeWideLeft + eyeWideRight) / 2;

                const eyeSquint = (
                  score("eyeSquintLeft") +
                  score("eyeSquintRight")
                ) / 2;

                const blink = (
                  score("eyeBlinkLeft") +
                  score("eyeBlinkRight")
                ) / 2;

                // Keep recent jaw movement values to estimate
                // repeated mouth opening and closing.
                const history = jawHistoryRef.current;
                history.push({ time: now, value: jawOpen });

                while (history.length && now - history[0].time > 1400) {
                  history.shift();
                }

                const jawValues = history.map(item => item.value);
                const jawRange = jawValues.length > 2
                  ? Math.max(...jawValues) - Math.min(...jawValues)
                  : 0;

                const jawAverage = jawValues.length
                  ? jawValues.reduce((a, b) => a + b, 0) / jawValues.length
                  : 0;

                const talking = clamp(
                  Math.max(0, jawRange - 0.04) * 190 +
                  Math.max(0, jawAverage - 0.12) * 55
                );

                // Approximate visual cue strengths.
                // These are not probabilities or emotion diagnoses.
                const smileScore = clamp(smile * 100);

                const sadnessScore = clamp(
                  (frown * 0.55 + browInnerUp * 0.30 + eyeSquint * 0.15) * 100
                );

                const cryingScore = clamp(
                  (
                    eyeSquint * 0.40 +
                    frown * 0.30 +
                    browInnerUp * 0.20 +
                    blink * 0.10
                  ) * 100
                );

                const tensionScore = clamp(
                  (
                    averageBrowDown * 0.35 +
                    averageEyeWide * 0.25 +
                    mouthPress * 0.25 +
                    eyeSquint * 0.15
                  ) * 100
                );

                const raisedEyebrowsScore = clamp(averageBrowUp * 100);

                const loweredEyebrowsScore = clamp(averageBrowDown * 100);

                const unevenEyebrowsScore = clamp(
                  Math.min(1, eyebrowDifference * 2) * 100
                );

                const wideEyesScore = clamp(averageEyeWide * 100);

                const surpriseScore = clamp(
                  (
                    averageBrowUp * 0.35 +
                    averageEyeWide * 0.40 +
                    jawOpen * 0.25
                  ) * 100
                );

                const angerScore = clamp(
                  (
                    averageBrowDown * 0.40 +
                    eyeSquint * 0.25 +
                    mouthPress * 0.20 +
                    frown * 0.15
                  ) * 100
                );

                const strongest = Math.max(
                  smileScore,
                  sadnessScore,
                  tensionScore,
                  surpriseScore,
                  angerScore
                );

                const neutralScore = clamp(100 - strongest);

                const nextScores: ExpressionScores = {
                  smile: smileScore,
                  sadness: sadnessScore,
                  crying: cryingScore,
                  tension: tensionScore,
                  talking,
                  neutral: neutralScore,
                  surprise: surpriseScore,
                  anger: angerScore,
                  raisedEyebrows: raisedEyebrowsScore,
                  loweredEyebrows: loweredEyebrowsScore,
                  unevenEyebrows: unevenEyebrowsScore,
                  wideEyes: wideEyesScore
                };

                const smoothed = blend(scoresRef.current, nextScores);
                scoresRef.current = smoothed;

                setExpressionScores({
                  smile: clamp(smoothed.smile),
                  sadness: clamp(smoothed.sadness),
                  crying: clamp(smoothed.crying),
                  tension: clamp(smoothed.tension),
                  talking: clamp(smoothed.talking),
                  neutral: clamp(smoothed.neutral),
                  surprise: clamp(smoothed.surprise),
                  anger: clamp(smoothed.anger),
                  raisedEyebrows: clamp(smoothed.raisedEyebrows),
                  loweredEyebrows: clamp(smoothed.loweredEyebrows),
                  unevenEyebrows: clamp(smoothed.unevenEyebrows),
                  wideEyes: clamp(smoothed.wideEyes)
                });

                updateVisionStatus(
                  "Face detected. Approximate facial movement indicators are updating."
                );
              } else {
                setExpressionScores(EMPTY_SCORES);
                scoresRef.current = EMPTY_SCORES;
                jawHistoryRef.current = [];
                updateVisionStatus("No face visible. Adjust your position or lighting.");
              }
            } catch (error) {
              console.error("Face analysis error:", error);
              updateVisionStatus("Face analysis encountered an error. Please restart the camera.");
            }
          }
        }

        if (session === cameraSessionRef.current && streamRef.current?.active) {
          rafRef.current = requestAnimationFrame(loop);
        }
      };

      lastDetectionTimeRef.current = 0;
      loop();
    } catch (error) {
      if (session !== cameraSessionRef.current) return;

      console.error("Unable to start camera:", error);
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;

      if (videoRef.current) videoRef.current.srcObject = null;

      landmarkerRef.current?.close();
      landmarkerRef.current = null;

      setCameraOn(false);
      setFaceVisible(false);
      setLandmarkCount(0);
      setExpressionScores(EMPTY_SCORES);
      scoresRef.current = EMPTY_SCORES;
      jawHistoryRef.current = [];

      updateVisionStatus(
        error instanceof Error
          ? `Could not start camera: ${error.message}`
          : "Could not start camera. Check browser permissions."
      );
    } finally {
      if (session === cameraSessionRef.current) setLoadingVision(false);
    }
  };

  const switchCamera = async () => {
    await startCamera(cameraFacingMode === "user" ? "environment" : "user");
  };

  useEffect(() => {
    return () => {
      cameraSessionRef.current += 1;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      landmarkerRef.current?.close();
    };
  }, []);

  const title = section === "Home"
    ? "A little space to check in with yourself."
    : section;

  const renderHome = () => (
    <div className="stack">
      <div className="hero">
        <div>
          <div className="eyebrow"><Sparkles size={14} /> YOUR PERSONAL WELLNESS SPACE</div>
          <h1>Good to see you.<br /><span>How are you feeling today?</span></h1>
          <p>There is no right or wrong answer. Start wherever you are.</p>
          <button className="primary" onClick={() => setSection("Mood Tracker")}>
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
            <div><div className="eyebrow">YOUR COMPANION</div><h2>Talk it out</h2></div>
            <MessageCircle />
          </div>
          <p className="muted">Share what is on your mind. MINDMATE can help you reflect.</p>
          <button className="secondary full" onClick={() => setSection("AI Companion")}>
            Open AI companion <ChevronRight size={16} />
          </button>
        </Panel>
        <Panel>
          <div className="panel-head">
            <div><div className="eyebrow">A MOMENT FOR YOU</div><h2>Take a mindful pause</h2></div>
            <Wind />
          </div>
          <p className="muted">Try a short guided breathing session when you want to slow down.</p>
          <button className="secondary full" onClick={() => setSection("Wellness Studio")}>
            Open wellness studio <ChevronRight size={16} />
          </button>
        </Panel>
      </div>

      <Panel>
        <div className="panel-head">
          <div><div className="eyebrow">RECENT PATTERNS</div><h2>Your mood over time</h2></div>
          <button className="text-btn" onClick={() => setSection("Insights")}>View insights <ChevronRight size={15} /></button>
        </div>
        <MoodChart data={chartData} />
      </Panel>
    </div>
  );

  const renderProfile = () => (
    <div className="stack">
      <Panel>
        <div className="panel-head">
          <div><div className="eyebrow">YOUR ACCOUNT</div><h2>My Profile</h2><p className="muted">Your MINDMATE account information.</p></div>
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
          <button className="primary" onClick={() => setSection("Home")}>Back to dashboard <ChevronRight size={16} /></button>
          <button className="secondary" onClick={handleLogout}>Log Out</button>
        </div>
      </Panel>
    </div>
  );

  const renderChat = () => (
    <Panel className="chat-panel">
      <div className="panel-head">
        <div><div className="eyebrow">MINDMATE AI</div><h2>Your space to talk</h2></div>
        <span className="online"><i /> Gemini AI</span>
      </div>
      <div className="notice">
        <LockKeyhole size={15} />
        When you send a message, it and recent chat messages are sent to Google Gemini to generate a reply. Chat history is stored in this browser. Journal entries and mood history are stored in Supabase. Camera data is not sent by this chat feature. Avoid sharing sensitive identifying information.
      </div>
      <div className="messages">
        {chat.map((item, index) => (
          <div key={index} className={`bubble-row ${item.role}`}>
            <div className="avatar">{item.role === "assistant" ? <Brain size={17} /> : <Smile size={17} />}</div>
            <div className="bubble">{item.text}</div>
          </div>
        ))}
        {isSending && <div className="bubble-row assistant"><div className="avatar"><Brain size={17} /></div><div className="bubble">MINDMATE is thinking…</div></div>}
      </div>
      <div className="suggestions">
        {["I'm stressed about exams", "I feel lonely lately", "I can't sleep well"].map(suggestion => (
          <button key={suggestion} className="chip" disabled={isSending} onClick={() => setMessage(suggestion)}>{suggestion}</button>
        ))}
      </div>
      <div className="composer">
        <input
          value={message}
          onChange={event => setMessage(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !isSending) sendMessage(); }}
          placeholder="Share what's on your mind…"
          disabled={isSending}
        />
        <button className="send" onClick={sendMessage} aria-label="Send" disabled={isSending || !message.trim()}>
          {isSending ? "…" : <Send size={18} />}
        </button>
      </div>
      <p className="tiny muted">MINDMATE is a wellness prototype, not a mental health professional or emergency service.</p>
    </Panel>
  );

  const renderMood = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">DAILY CHECK-IN</div>
        <h2>How are you feeling?</h2>
        <p className="muted">Choose the option that feels closest right now.</p>
        <div className="mood-options">
          {["Great", "Hopeful", "Calm", "Okay", "Tired", "Stressed", "Sad", "Frustrated"].map(item => (
            <button key={item} className={`mood-option ${mood === item ? "selected" : ""}`} onClick={() => setMood(item)}>{item}</button>
          ))}
        </div>
        <label className="field-label">Intensity: {intensity}/10</label>
        <input type="range" min="1" max="10" value={intensity} onChange={event => setIntensity(Number(event.target.value))} />
        <label className="field-label">Anything you want to add? (optional)</label>
        <textarea value={note} onChange={event => setNote(event.target.value)} placeholder="A few words about today…" rows={3} />
        <button className="primary full" onClick={addMood} disabled={moodSaving || moodsLoading}>
          <Check size={17} /> {moodSaving ? "Saving..." : "Save check-in"}
        </button>
        {moodError && <p className="tiny" role="alert">{moodError}</p>}
      </Panel>
      <Panel>
        <div className="eyebrow">YOUR HISTORY</div>
        <h2>Recent check-ins</h2>
        {moodsLoading ? <p className="muted">Loading your moods…</p> : moods.length ? moods.slice().reverse().slice(0, 8).map(item => (
          <div className="history-row" key={item.id}>
            <div><b>{item.mood}</b><small>{item.day} · Intensity {item.intensity}/10</small>{item.note && <small>{item.note}</small>}</div>
            <div className="intensity-pill">{item.intensity}/10</div>
          </div>
        )) : <p className="muted">Your saved mood check-ins will appear here.</p>}
      </Panel>
    </div>
  );

  const renderInsights = () => (
    <div className="stack">
      <Panel>
        <div className="panel-head"><div><div className="eyebrow">YOUR WELLNESS ANALYTICS</div><h2>Mood overview</h2></div><BarChart3 /></div>
        <div className="mood-options">
          {[{ label: "7 Days", value: "7" }, { label: "30 Days", value: "30" }, { label: "All Time", value: "all" }].map(option => (
            <button key={option.value} className={`mood-option ${analyticsRange === option.value ? "selected" : ""}`} onClick={() => setAnalyticsRange(option.value)}>{option.label}</button>
          ))}
        </div>
        <div className="grid three">
          <div className="metric-card"><div className="muted">Total check-ins</div><div className="metric">{filteredMoods.length}</div></div>
          <div className="metric-card"><div className="muted">Average intensity</div><div className="metric">{averageIntensity}<small>/10</small></div></div>
          <div className="metric-card"><div className="muted">Most common mood</div><div className="metric small-metric">{mostCommonMood}</div></div>
        </div>
      </Panel>
      <Panel>
        <div className="eyebrow">MOOD HISTORY</div>
        <h2>Your self-reported intensity</h2>
        {filteredMoods.length ? <MoodChart data={chartData} /> : <p className="muted">No mood check-ins found for this period. Start by recording your mood in Mood Tracker.</p>}
        <p className="tiny muted">This chart displays the intensity you reported yourself. It does not measure stress or diagnose a mental health condition.</p>
      </Panel>
      <div className="grid two">
        <Panel>
          <div className="eyebrow">JOURNAL THEME EXPLORER</div><h2>Recurring themes</h2>
          {themes.length ? themes.map(theme => <div className="theme-row" key={theme.name}><span>{theme.name}</span><b>{theme.count} mentions</b></div>) : <p className="muted">Add journal entries to explore recurring themes.</p>}
        </Panel>
        <Panel>
          <div className="eyebrow">PERSONALIZED REFLECTION</div><h2>A gentle observation</h2>
          <p>{themes.length ? `Your journal mentions ${themes[0].name.toLowerCase()} most often among the themes this demo tracks. Does that feel relevant to you?` : "Your reflections can help you notice patterns over time."}</p>
          <button className="secondary full" onClick={() => setSection("Thought Journal")}>Add a journal entry</button>
        </Panel>
      </div>
    </div>
  );

  const renderStudio = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">GUIDED BREATHING</div><h2>Make room for a pause</h2>
        <p className="muted">A gentle paced-breathing activity. Stop if you feel uncomfortable or dizzy.</p>
        <div className={`breath-circle ${breathing ? "breathing" : ""}`}>
          <div><Wind size={30} /><b>{breathPhase}</b><small>Follow your natural pace</small></div>
        </div>
        <div className="center">
          <button className="primary" onClick={() => {
            setBreathing(previous => !previous);
            setBreathPhase(breathing ? "Ready" : "Breathe in");
            if (!breathing) setActivityCount(count => count + 1);
          }}>
            {breathing ? <X size={16} /> : <Play size={16} />}
            {breathing ? "Stop session" : "Start breathing"}
          </button>
        </div>
        <p className="tiny muted center">Demo animation only; it does not measure breathing or health.</p>
      </Panel>
      <Panel>
        <div className="eyebrow">GROUNDING EXERCISE</div><h2>5–4–3–2–1 grounding</h2>
        <p className="muted">Notice what is around you, at your own pace.</p>
        {[["5", "things you can see"], ["4", "things you can feel"], ["3", "things you can hear"], ["2", "things you can smell"], ["1", "thing you can taste"]].map(([number, label]) => (
          <div className="ground-row" key={number}><b>{number}</b><span>{label}</span></div>
        ))}
        <button
          className="secondary full"
          onClick={() => {
            if (!groundingCompleted) setActivityCount(count => count + 1);
            setGroundingCompleted(true);
          }}
          disabled={groundingCompleted}
          style={groundingCompleted ? { background: "#d9f5e8", color: "#176b49", borderColor: "#8ad6b1", cursor: "default" } : {}}
        >
          {groundingCompleted ? "✓ Completed" : "Mark as completed"}
        </button>
      </Panel>
      <Panel className="wide">
        <div className="eyebrow">ACTIVITY FEEDBACK</div><h2>Did an activity help?</h2>
        <div className="mood-options">
          {["Not really", "A little", "Yes, helpful"].map(value => (
            <button className={`mood-option ${helpful === value ? "selected" : ""}`} onClick={() => setHelpful(value)} key={value}>{value}</button>
          ))}
        </div>
        {helpful && <p className="success-text">Thanks for sharing. Your feedback can guide future suggestions.</p>}
      </Panel>
    </div>
  );

  const expressionItems: {
    key: keyof ExpressionScores;
    label: string;
    description: string;
  }[] = [
    {
      key: "smile",
      label: "Smile-like movement",
      description: "Movement around the mouth corners."
    },
    {
      key: "raisedEyebrows",
      label: "Raised eyebrows",
      description: "Estimated upward movement of inner and outer eyebrows."
    },
    {
      key: "loweredEyebrows",
      label: "Lowered eyebrows",
      description: "Estimated downward movement around the eyebrows."
    },
    {
      key: "unevenEyebrows",
      label: "Uneven eyebrow movement",
      description: "Difference between left and right outer eyebrow movement."
    },
    {
      key: "wideEyes",
      label: "Wide-eye movement",
      description: "Estimated widening movement around the eyes."
    },
    {
      key: "surprise",
      label: "Shocked / surprised-like cues",
      description: "Combined eyebrow raising, eye widening and mouth opening."
    },
    {
      key: "sadness",
      label: "Sadness-associated cues",
      description: "A combination of frown, brow and eye movement. Not sadness detection."
    },
    {
      key: "crying",
      label: "Crying-like cues (experimental)",
      description: "Eye and mouth movement patterns; cannot detect tears or confirm crying."
    },
    {
      key: "tension",
      label: "Tension-like cues",
      description: "Possible brow, eye and mouth tension patterns; not nervousness detection."
    },
    {
      key: "talking",
      label: "Talking-like mouth activity",
      description: "Estimated from repeated mouth opening and closing. No audio is used."
    },
    {
      key: "neutral",
      label: "Neutral-expression estimate",
      description: "A rough visual estimate based on selected facial movement cues."
    },
    {
      key: "anger",
      label: "Frown / brow tension cues",
      description: "Possible brow, eye and mouth movement patterns; not anger detection."
    }
  ];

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
            <div><div className="eyebrow">OPTIONAL CAMERA CHECK-IN</div><h2>MINDMATE Vision</h2></div>
            <Camera />
          </div>

          <div className="privacy-box">
            <LockKeyhole size={18} />
            <div>
              <b>Your camera, your choice</b>
              <p>
                Camera access starts only after you press Start and grant browser permission.
                Face landmarks and facial movement cues are processed locally in your browser.
                This feature does not upload or save video or face images. Audio is not captured.
                You can use the other features without enabling the camera.
              </p>
            </div>
          </div>

          <label className="consent">
            <input type="checkbox" checked={cameraConsent} onChange={event => setCameraConsent(event.target.checked)} />
            I understand and consent to an optional, local camera check-in.
          </label>

          <div className="camera-frame">
            <video ref={videoRef} muted playsInline />
            <canvas ref={canvasRef} />
            {!cameraOn && (
              <div className="camera-placeholder">
                <Camera size={38} /><span>Camera preview appears here</span>
              </div>
            )}
          </div>

          <div className="camera-actions">
            {!cameraOn ? (
              <button className="primary" disabled={loadingVision || !cameraConsent} onClick={() => startCamera()}>
                {loadingVision ? "Starting…" : "Start camera check-in"}
              </button>
            ) : (
              <>
                <button className="secondary" onClick={switchCamera} disabled={loadingVision}>
                  <Camera size={16} /> Switch camera
                </button>
                <button className="danger" onClick={stopCamera}>
                  <X size={16} /> Stop camera
                </button>
              </>
            )}
          </div>

          <div className="camera-status">
            <span className={`camera-status-dot ${faceVisible ? "active" : ""}`} />
            <b>{!cameraOn ? "Camera off" : faceVisible ? "Face visible" : "Looking for a face…"}</b>
          </div>
          <p className="muted">{visionStatus}</p>
        </Panel>

        <Panel>
          <div className="panel-head">
            <div><div className="eyebrow">LIVE VISUAL INDICATORS</div><h2>Facial movement analysis</h2></div>
            <Activity />
          </div>

          <p className="muted">
            These percentages represent approximate strengths of visible facial movement cues.
            They are not probabilities that you are experiencing a particular emotion.
            Scores may overlap and do not add up to 100%. They cannot determine someone's
            actual feelings or mental-health state.
          </p>

          <div className="grid two">
            {expressionItems.map(item => {
              const value = cameraOn && faceVisible ? clamp(expressionScores[item.key]) : 0;

              return (
                <div className="metric-card" key={item.key} style={{ padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <b>{item.label}</b>
                    <strong style={{ fontSize: 20, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                      {cameraOn && faceVisible ? `${value}%` : "—"}
                    </strong>
                  </div>
                  <div style={{ height: 9, borderRadius: 20, background: "rgba(130,140,160,.2)", overflow: "hidden", margin: "12px 0 8px" }}>
                    <div style={{ height: "100%", width: `${value}%`, background: "#399b83", borderRadius: 20, transition: "width .2s ease" }} />
                  </div>
                  <small className="muted">{item.description}</small>
                </div>
              );
            })}
          </div>

          <div className="notice" style={{ marginTop: 18 }}>
            <CircleHelp size={17} />
            <span>
              These scores are heuristic visual cue strengths, not validated emotion measurements.
              Raised eyebrows do not necessarily mean surprise; lowered eyebrows do not necessarily
              mean anger. Crying-like cues do not detect tears. Talking-like activity is based only
              on jaw movement and is not speech recognition. Lighting, camera angle, facial
              differences, accessibility needs and movement can affect the estimates.
            </span>
          </div>

          <div className="grid two" style={{ marginTop: 18 }}>
            <div className="metric-card">
              <div className="eyebrow">FACE LANDMARKS</div>
              <div className="metric">{faceVisible ? landmarkCount : "—"}</div>
              <small className="muted">Facial points detected in the current frame.</small>
            </div>
            <div className="metric-card">
              <div className="eyebrow">CAMERA STATUS</div>
              <div className="metric small-metric">{cameraOn ? (faceVisible ? "Tracking" : "Searching") : "Off"}</div>
              <small className="muted">You can stop the camera at any time.</small>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="eyebrow">PERSONAL SELF-REFLECTION</div>
          <h2>How are you feeling today?</h2>
          <p className="muted">Your feelings are personal. Choose the description that feels closest to your experience.</p>
          <div className="mood-options">
            {["Calm", "Happy", "Stressed", "Low", "Overwhelmed"].map(value => (
              <button type="button" key={value} className={`mood-option ${selfReportedFeeling === value ? "selected" : ""}`} onClick={() => setSelfReportedFeeling(value)}>{value}</button>
            ))}
          </div>
          <div className="eyebrow" style={{ marginTop: 24 }}>YOUR ENERGY LEVEL</div>
          <div className="mood-options">
            {["Low", "Moderate", "High"].map(value => (
              <button type="button" key={value} className={`mood-option ${selfReportedEnergy === value ? "selected" : ""}`} onClick={() => setSelfReportedEnergy(value)}>{value}</button>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="eyebrow">YOUR WELLNESS SUGGESTION</div>
          <h2>A small step for yourself</h2>
          <p className="muted">{suggestion}</p>
          <p className="tiny muted">This suggestion is based only on your self-reported choices, not on camera scores. It is not a medical assessment or diagnosis.</p>
        </Panel>
      </div>
    );
  };

  const renderJournal = () => (
    <div className="grid two">
      <Panel>
        <div className="eyebrow">PRIVATE REFLECTION</div><h2>Write without judgment</h2>
        <p className="muted">What has been on your mind today? Your entries are saved to your MINDMATE account.</p>
        <textarea rows={7} value={journalText} onChange={event => setJournalText(event.target.value)} placeholder="Today I noticed…" />
        <button className="primary full" onClick={addJournal} disabled={journalSaving || journalLoading || !journalText.trim()}>
          <Plus size={17} /> {journalSaving ? "Saving..." : "Save reflection"}
        </button>
        {journalError && <p className="tiny" role="alert">{journalError}</p>}
      </Panel>
      <Panel>
        <div className="eyebrow">YOUR ENTRIES</div><h2>Journal history</h2>
        {journalLoading ? <p className="muted">Loading journal entries…</p> : journal.length ? journal.map((entry, index) => (
          <div className="journal-entry" key={index}><p>{entry}</p><small>Saved to your account</small></div>
        )) : <p className="muted">Your reflections will appear here.</p>}
      </Panel>
    </div>
  );

  const renderReflect = () => (
    <ThoughtReflect onComplete={() => setActivityCount(count => count + 1)} />
  );

  const renderGarden = () => (
    <Panel className="garden-panel">
      <div className="eyebrow">YOUR WELLNESS GARDEN</div><h2>Growth comes in small steps.</h2>
      <div className="garden-art">
        <div className="sun-art"><Sun /></div>
        {Array.from({ length: Math.min(12, Math.max(2, activityCount + 2)) }).map((_, index) => (
          <div className="flower" key={index} style={{ left: `${8 + (index * 17) % 84}%`, height: `${40 + (index * 13) % 55}px` }}><span>✿</span></div>
        ))}
        <div className="ground-art" />
      </div>
      <div className="center">
        <div className="metric">{activityCount}</div>
        <p className="muted">Wellness activities completed</p>
        <button className="secondary" onClick={() => setSection("Wellness Studio")}>Try an activity</button>
      </div>
      <p className="tiny muted center">This garden celebrates participation, not a particular mood.</p>
    </Panel>
  );

  const renderCrisis = () => (
    <Panel>
      <div className="metric-icon peach"><Heart /></div>
      <h2>You deserve support from a person.</h2>
      <p className="muted">
        If you feel at risk of harming yourself or someone else, or you are in immediate danger,
        contact emergency services or go to the nearest emergency department. Please do not rely on this app for crisis response.
      </p>
      <div className="resource-card"><b>India emergency services</b><strong>112</strong><small>For immediate emergencies</small></div>
      <div className="resource-card"><b>Tele-MANAS mental health support</b><strong>14416</strong><small>India's national tele-mental health service. Check current availability through official sources.</small></div>
      <div className="resource-card"><b>Reach someone you trust</b><p>Ask a trusted person to stay with you or help you connect to professional support.</p></div>
      <p className="tiny muted">If you are outside India, use your local emergency number and local crisis services.</p>
    </Panel>
  );

  const renderSection = () => {
    switch (section) {
      case "Home": return renderHome();
      case "My Profile": return renderProfile();
      case "AI Companion": return renderChat();
      case "Mood Tracker": return renderMood();
      case "Insights": return renderInsights();
      case "Wellness Studio": return renderStudio();
      case "Vision Check-in": return renderVision();
      case "Thought Journal": return renderJournal();
      case "Thought Reframing": return renderReflect();
      case "Growth Garden": return renderGarden();
      case "Crisis Support": return renderCrisis();
      default: return renderHome();
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Brain /></div>
          <div><b>MINDMATE</b><small>WELLNESS COMPANION</small></div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button key={name} className={`nav-item ${section === name ? "active" : ""}`} onClick={() => setSection(name)}>
              <Icon size={18} /><span>{name}</span>
              {name === "Vision Check-in" && <span className="new-tag">NEW</span>}
            </button>
          ))}
          <button className={`nav-item ${section === "Thought Reframing" ? "active" : ""}`} onClick={() => setSection("Thought Reframing")}>
            <Sparkle size={18} /><span>Thought Reframing</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="support-mini"><Heart size={17} /><b>Take it one step at a time.</b><small>Your well-being matters.</small></div>
          <div className="profile-mini">
            <button type="button" onClick={() => setSection("My Profile")} aria-label="View my profile" title="View my profile" style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0, padding: 0, border: 0, background: "transparent", color: "inherit", textAlign: "left", cursor: "pointer" }}>
              <div className="profile-avatar">{userName ? userName.charAt(0).toUpperCase() : "M"}</div>
              <div className="profile-details" style={{ minWidth: 0 }}>
                <b>{userLoading ? "Loading account…" : userName || "My Account"}</b>
                <small style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{userLoading ? "Please wait" : userEmail || "Not signed in"}</small>
                <small style={{ opacity: 0.8 }}>View profile</small>
              </div>
            </button>
            <button type="button" onClick={handleLogout} className="logout-button">Log Out</button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand"><Brain size={21} /> MINDMATE</div>
          <div className="breadcrumb">Workspace <span>/</span> {section}</div>
          <div className="top-actions">
            <span className="privacy-pill"><LockKeyhole size={13} /> Private demo</span>
            <button className="icon-btn" onClick={() => setSection("Crisis Support")} aria-label="Support"><CircleHelp size={18} /></button>
          </div>
        </header>
        <div className="content">
          <div className="page-title">
            <div><div className="eyebrow">MINDMATE / WELLNESS SPACE</div><h1>{title}</h1></div>
            <div className="date-label">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</div>
          </div>
          {renderSection()}
          <footer>Made with care · MINDMATE is a wellness companion prototype, not medical advice.</footer>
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
            <button key={navName} onClick={() => setSection(navName)} className={section === navName ? "selected" : ""}>
              <NavIcon size={18} />
              <small>{navName === "AI Companion" ? "Chat" : navName === "Mood Tracker" ? "Mood" : navName === "Vision Check-in" ? "Vision" : navName}</small>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function MoodChart({ data }: { data: { day: string; intensity: number }[] }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b7cf6" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#8b7cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#283047" />
          <XAxis dataKey="day" stroke="#8790a7" />
          <YAxis domain={[0, 10]} stroke="#8790a7" />
          <Tooltip contentStyle={{ background: "#171c2d", border: "1px solid #303951", borderRadius: 12 }} />
          <Area type="monotone" dataKey="intensity" stroke="#9b8cff" strokeWidth={3} fill="url(#moodFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ThoughtReflect({ onComplete }: { onComplete: () => void }) {
  const [thought, setThought] = useState("");
  const [evidence, setEvidence] = useState("");
  const [balanced, setBalanced] = useState("");

  return (
    <Panel>
      <div className="eyebrow">CBT-INSPIRED SELF-REFLECTION</div>
      <h2>Look at a thought from another angle</h2>
      <p className="muted">This is a reflection exercise, not therapy. You can skip any question.</p>
      <label className="field-label">1. What thought has been bothering you?</label>
      <textarea rows={2} value={thought} onChange={event => setThought(event.target.value)} placeholder="I keep thinking that…" />
      <label className="field-label">2. What facts support it, and what facts might not?</label>
      <textarea rows={3} value={evidence} onChange={event => setEvidence(event.target.value)} placeholder="What do I know for sure? What might I be assuming?" />
      <label className="field-label">3. Is there a kinder, more balanced way to describe the situation?</label>
      <textarea rows={3} value={balanced} onChange={event => setBalanced(event.target.value)} placeholder="A more balanced thought could be…" />
      <button className="primary" disabled={!thought.trim()} onClick={onComplete}><Check size={16} /> Complete reflection</button>
    </Panel>
  );
}