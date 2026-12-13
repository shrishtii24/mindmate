
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#101323",
      color: "#f3f4fb",
      padding: "24px"
    }}>
      <form onSubmit={handleLogin} style={{
        width: "100%",
        maxWidth: "420px",
        padding: "32px",
        borderRadius: "18px",
        background: "#171c2d",
        border: "1px solid #2b334b"
      }}>
        <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>
          Welcome Back
        </h1>

        <p style={{ color: "#9ba4ba", marginBottom: "24px" }}>
          Log in to your MINDMATE account.
        </p>

        <label>Email address</label>
        <input
          required
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          style={inputStyle}
        />

        <label>Password</label>
        <input
          required
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Your password"
          autoComplete="current-password"
          style={inputStyle}
        />

        {error && (
          <p role="alert" style={{ color: "#ff9b9b" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Logging in..." : "Log In"}
        </button>

        <p style={{ color: "#9ba4ba", marginTop: "20px" }}>
          Don't have an account?{" "}
          <Link href="/signup" style={{ color: "#9b8cff" }}>
            Sign up
          </Link>
        </p>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "12px",
  margin: "8px 0 18px",
  borderRadius: "8px",
  border: "1px solid #39425c",
  background: "#101323",
  color: "#f3f4fb",
  boxSizing: "border-box",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "13px",
  border: "none",
  borderRadius: "8px",
  background: "#9b8cff",
  color: "#101323",
  fontWeight: 700,
  cursor: "pointer",
};
