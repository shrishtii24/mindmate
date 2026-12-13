
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace("/");
        router.refresh();
      } else {
        setSuccess(
          "Account created! Please check your email for a confirmation link before logging in."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#101323",
      color: "#f3f4fb",
      padding: "24px"
    }}>
      <form onSubmit={handleSignup} style={{
        width: "100%",
        maxWidth: "420px",
        padding: "32px",
        borderRadius: "18px",
        background: "#171c2d",
        border: "1px solid #2b334b"
      }}>
        <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>
          Join MINDMATE
        </h1>

        <p style={{ color: "#9ba4ba", marginBottom: "24px" }}>
          Create your personal wellness account.
        </p>

        <label>Full name</label>
        <input
          required
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Your name"
          autoComplete="name"
          style={inputStyle}
        />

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
          minLength={8}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          style={inputStyle}
        />

        {error && (
          <p role="alert" style={{ color: "#ff9b9b" }}>{error}</p>
        )}

        {success && (
          <p role="status" style={{ color: "#65d8c5" }}>{success}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Creating account..." : "Create account"}
        </button>

        <p style={{ color: "#9ba4ba", marginTop: "20px" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#9b8cff" }}>
            Log in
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
