
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "../auth.module.css";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoIcon}>✳</span>
          mindmate<span className={styles.logoDot}>.</span>
        </Link>

        <Link href="/" className={styles.headerLink}>
          ← Back to home
        </Link>
      </header>

      <section className={styles.main}>
        <div className={styles.intro}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            YOUR SPACE. YOUR PACE.
          </div>

          <h1 className={styles.heading}>
            Welcome
            <br />
            <span>back to you.</span>
          </h1>

          <p className={styles.description}>
            Your personal wellness space is waiting. Sign in to
            continue your journey of emotional awareness,
            reflection, and growth.
          </p>

          <div className={styles.benefits}>
            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>✦</span>
              Your personal AI wellness companion
            </div>

            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>♡</span>
              Your mood history and reflections
            </div>

            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>❀</span>
              Your journey towards mindful habits
            </div>
          </div>
        </div>

        <div className={styles.formCard}>
          <div className={styles.formTop}>
            <h2 className={styles.formTitle}>Welcome back!</h2>
            <p className={styles.formSubtitle}>
              Enter your details to access your MINDMATE account.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleLogin}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="email">
                Email address
              </label>
              <input
                className={styles.input}
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="password">
                Password
              </label>
              <input
                className={styles.input}
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className={`${styles.message} ${styles.error}`}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in to MINDMATE →"}
            </button>
          </form>

          <div className={styles.divider} />

          <p className={styles.switchText}>
            Don't have an account?{" "}
            <Link href="/signup" className={styles.switchLink}>
              Create account
            </Link>
          </p>

          <p className={styles.privacyNote}>
            Your wellness journey is personal. Keep your login
            details private and secure.
          </p>
        </div>
      </section>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} MINDMATE. Made with care for your well-being.
      </footer>
    </main>
  );
}
