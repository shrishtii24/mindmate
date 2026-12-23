
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "../auth.module.css";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: name.trim(),
            },
          },
        });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
      } else {
        setSuccess(
          "Your account has been created! Please check your email and click the confirmation link to activate your account."
        );
      }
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
            BEGIN YOUR WELLNESS JOURNEY
          </div>

          <h1 className={styles.heading}>
            A little step
            <br />
            <span>towards yourself.</span>
          </h1>

          <p className={styles.description}>
            Create your MINDMATE account and discover a welcoming
            space to understand your emotions, reflect on your
            thoughts, and make time for yourself.
          </p>

          <div className={styles.benefits}>
            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>✦</span>
              Talk with your AI wellness companion
            </div>

            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>♡</span>
              Track your moods and personal growth
            </div>

            <div className={styles.benefit}>
              <span className={styles.benefitIcon}>❀</span>
              Build mindful everyday habits
            </div>
          </div>
        </div>

        <div className={styles.formCard}>
          <div className={styles.formTop}>
            <h2 className={styles.formTitle}>Create your account</h2>
            <p className={styles.formSubtitle}>
              Your journey towards a more mindful you starts here.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSignup}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="name">
                Your name
              </label>
              <input
                className={styles.input}
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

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
                Create password
              </label>
              <input
                className={styles.input}
                id="password"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            {error && (
              <div className={`${styles.message} ${styles.error}`}>
                {error}
              </div>
            )}

            {success && (
              <div className={`${styles.message} ${styles.success}`}>
                {success}
              </div>
            )}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create my account →"}
            </button>
          </form>

          <div className={styles.divider} />

          <p className={styles.switchText}>
            Already have an account?{" "}
            <Link href="/login" className={styles.switchLink}>
              Log in
            </Link>
          </p>

          <p className={styles.privacyNote}>
            By creating an account, you can begin using your
            personal MINDMATE wellness space.
          </p>
        </div>
      </section>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} MINDMATE. Made with care for your well-being.
      </footer>
    </main>
  );
}
