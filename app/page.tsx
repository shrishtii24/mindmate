
import Link from "next/link";
import styles from "./landing.module.css";

const features = [
  {
    number: "01",
    icon: "✦",
    title: "AI Wellness Companion",
    description:
      "Talk freely with your personal AI companion. Express your thoughts, understand your emotions, and receive supportive wellness guidance.",
  },
  {
    number: "02",
    icon: "☻",
    title: "Mood Tracker",
    description:
      "Record your daily moods and discover how your emotions change over time with simple visual insights.",
  },
  {
    number: "03",
    icon: "◉",
    title: "Facial Emotion Check-in",
    description:
      "Use your camera for an optional facial-expression check-in and explore another way to reflect on how you feel.",
  },
  {
    number: "04",
    icon: "▤",
    title: "Thought Journal",
    description:
      "Write down your thoughts, explore recurring themes, and make space for reflection without judgement.",
  },
  {
    number: "05",
    icon: "↗",
    title: "Mood Analytics",
    description:
      "Understand your emotional patterns through mood history, trends, and personal progress insights.",
  },
  {
    number: "06",
    icon: "❀",
    title: "Wellness Studio",
    description:
      "Explore calming activities and practical techniques that can help you manage everyday stress.",
  },
];

const steps = [
  {
    number: "01",
    title: "Check in with yourself",
    description:
      "Share how you feel through a mood check-in, journal entry, or conversation.",
  },
  {
    number: "02",
    title: "Discover your patterns",
    description:
      "Explore your mood history and reflect on the thoughts and experiences behind it.",
  },
  {
    number: "03",
    title: "Grow at your own pace",
    description:
      "Use personalized reflections and wellness activities to build healthier everyday habits.",
  },
];

export default function HomePage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.navContainer}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoIcon}>✳</span>
            mindmate<span className={styles.logoDot}>.</span>
          </Link>

          <nav className={styles.navLinks}>
            <a href="#features">Features</a>
            <a href="#about">About</a>
            <a href="#how-it-works">How it works</a>
          </nav>

          <div className={styles.navActions}>
            <Link href="/login" className={styles.loginButton}>
              Log in
            </Link>
            <Link href="/signup" className={styles.navCta}>
              Get started <span>↗</span>
            </Link>
          </div>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroGlow} />

        <div className={styles.heroContent}>
          <div className={styles.eyebrow}>
            <span className={styles.statusDot} />
            YOUR PERSONAL MENTAL WELLNESS SPACE
          </div>

          <h1>
            Your mind matters.
            <br />
            <span>Make space for it.</span>
          </h1>

          <p className={styles.heroDescription}>
            Meet MINDMATE — your AI-powered mental wellness companion.
            Understand your emotions, reflect on your thoughts, and take
            small steps towards a healthier relationship with yourself.
          </p>

          <div className={styles.heroActions}>
            <Link href="/signup" className={styles.primaryButton}>
              Start your journey <span>→</span>
            </Link>
            <a href="#features" className={styles.secondaryButton}>
              Explore features <span>↓</span>
            </a>
          </div>

          <div className={styles.heroNote}>
            <span>✦</span> A little progress is still progress.
          </div>
        </div>

        <div className={styles.heroVisual}>
          <div className={`${styles.orbit} ${styles.orbitOne}`} />
          <div className={`${styles.orbit} ${styles.orbitTwo}`} />

          <div className={styles.mainVisualCard}>
            <div className={styles.visualTop}>
              <span className={styles.visualLabel}>YOUR DAILY CHECK-IN</span>
              <span className={styles.visualSparkle}>✦</span>
            </div>

            <div className={styles.sunIllustration}>☀</div>
            <p className={styles.visualQuestion}>How are you feeling today?</p>
            <p className={styles.visualSubtext}>
              Every feeling deserves a little attention.
            </p>

            <div className={styles.moodFaces}>
              <span>😔</span>
              <span>😐</span>
              <span className={styles.selectedMood}>🙂</span>
              <span>😊</span>
              <span>🥰</span>
            </div>

            <div className={styles.visualDivider} />

            <div className={styles.visualFooter}>
              <span>YOUR SPACE. YOUR PACE.</span>
              <span>♡</span>
            </div>
          </div>

          <div className={styles.floatingNote}>
            <span className={styles.floatingIcon}>✿</span>
            <div>
              <strong>Take a breath.</strong>
              <p>You are doing just fine.</p>
            </div>
          </div>

          <div className={styles.floatingBadge}>
            <span>✦</span> Small steps matter
          </div>
        </div>

        <div className={styles.heroBottom}>
          <span>01 — AWARENESS</span>
          <span>02 — REFLECTION</span>
          <span>03 — GROWTH</span>
        </div>
      </section>

      <section className={styles.introSection} id="about">
        <div className={styles.sectionLabel}>A LITTLE ABOUT US</div>

        <div className={styles.introGrid}>
          <h2>
            Mental wellness
            <br />
            is a journey,
            <br />
            <span>not a destination.</span>
          </h2>

          <div className={styles.introText}>
            <p>
              Life can get overwhelming. Between responsibilities, changing
              emotions, and everyday challenges, it is easy to forget to
              check in with yourself.
            </p>
            <p>
              MINDMATE brings reflection, emotional awareness, and wellness
              tools together in one welcoming digital space. It helps you
              understand your patterns and make time for your well-being.
            </p>
            <Link href="/signup" className={styles.textLink}>
              Get to know MINDMATE <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className={styles.featuresSection} id="features">
        <div className={styles.sectionLabel}>WHAT YOU CAN EXPLORE</div>

        <div className={styles.sectionHeading}>
          <div>
            <h2>
              Everything you need
              <br />
              to <span>check in with yourself.</span>
            </h2>
          </div>
          <p>
            Thoughtful tools to help you understand your emotions,
            reflect on your experiences, and make well-being part of
            your everyday routine.
          </p>
        </div>

        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article className={styles.featureCard} key={feature.number}>
              <div className={styles.featureCardTop}>
                <span className={styles.featureIcon}>{feature.icon}</span>
                <span className={styles.featureNumber}>{feature.number}</span>
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <div className={styles.featureArrow}>↗</div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.quoteSection}>
        <span className={styles.quoteMark}>“</span>
        <h2>
          You do not have to have
          <br />
          everything figured out.
        </h2>
        <p>Just begin by listening to yourself.</p>
        <span className={styles.quoteDecoration}>✳</span>
      </section>

      <section className={styles.stepsSection} id="how-it-works">
        <div className={styles.sectionLabel}>YOUR JOURNEY WITH MINDMATE</div>
        <h2>
          Three steps.
          <br />
          <span>One more mindful you.</span>
        </h2>

        <div className={styles.stepsGrid}>
          {steps.map((step) => (
            <article className={styles.stepCard} key={step.number}>
              <span className={styles.stepNumber}>{step.number}</span>
              <div className={styles.stepLine} />
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.ctaSection}>
        <div className={styles.ctaDecoration}>✳</div>
        <div className={styles.sectionLabel}>YOUR WELL-BEING STARTS HERE</div>
        <h2>
          Make yourself
          <br />
          a priority.
        </h2>
        <p>
          Start creating a little more space for reflection,
          awareness, and personal growth.
        </p>
        <Link href="/signup" className={styles.primaryButton}>
          Get started with MINDMATE <span>→</span>
        </Link>
        <span className={styles.ctaFootnote}>
          Your journey begins with one small step.
        </span>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoIcon}>✳</span>
            mindmate<span className={styles.logoDot}>.</span>
          </Link>
          <p>A little space for your mind.</p>
          <div className={styles.footerLinks}>
            <a href="#about">About</a>
            <a href="#features">Features</a>
            <Link href="/login">Login</Link>
            <Link href="/signup">Sign up</Link>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} MINDMATE. All rights reserved.</span>
          <span>Made with care for mental wellness. ♡</span>
        </div>
        <p className={styles.disclaimer}>
          MINDMATE is a wellness companion, not a substitute for
          professional mental health care or emergency support.
        </p>
      </footer>
    </main>
  );
}
