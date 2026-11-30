import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  AsciiSpinnerGroup,
  SingleSpinner,
  SEQUENCES,
  type SequenceConfig,
} from "../components/AsciiSpinner";
import { getAllThoughts } from "../lib/thoughts";
import { getAllReads } from "../lib/reads";

const thoughts = getAllThoughts();
const reads = getAllReads();
const EMAIL_ADDRESS = "cattaneofederico@protonmail.com";

const NTS_PLAYER_REPO = "https://github.com/jigjigjig/nts-radio-mac-player";
const NTS_PLAYER_DMG = `${NTS_PLAYER_REPO}/releases/latest/download/NTS-Radio-Player.dmg`;

// A pulse going out, for the things-I-made section.
const MADE_SEQUENCE: SequenceConfig = {
  glyphs: ["·", "∙", "●", "◉", "◎", "◌"],
  offsets: [-1, -1, 0, 0, 0, 0],
};

let hasBooted = false;

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

const glyphBoxStyle: React.CSSProperties = {
  display: "inline-block",
  color: "#fff",
  width: "1ch",
  height: "1em",
  textAlign: "center",
  lineHeight: "1em",
  verticalAlign: "baseline",
};

function StaticGlyph({ sequence }: { sequence: SequenceConfig }) {
  return (
    <span
      style={{
        ...glyphBoxStyle,
        transform: `translateY(${sequence.offsets[0]}px)`,
      }}
    >
      {sequence.glyphs[0]}
    </span>
  );
}

function SpinnerSection({
  sequence,
  title,
  reducedMotion,
  children,
}: {
  sequence: SequenceConfig;
  title: string;
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <section
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {title && (
        <div className="flex items-baseline gap-3 mb-3">
          <span style={glyphBoxStyle}>
            {hovered &&
              (reducedMotion ? (
                <StaticGlyph sequence={sequence} />
              ) : (
                <SingleSpinner sequence={sequence} infinite />
              ))}
          </span>
          <span className="text-muted-foreground text-[13px]">{title}</span>
        </div>
      )}
      <div className="space-y-1 pl-[calc(1ch+0.75rem)]">
        {children}
      </div>
    </section>
  );
}

function FooterSpinnerItem({
  sequence,
  reducedMotion,
}: {
  sequence: (typeof SEQUENCES)[number];
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <span onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      {hovered && !reducedMotion ? (
        <SingleSpinner sequence={sequence} infinite size={11} />
      ) : (
        <span
          style={{
            ...glyphBoxStyle,
            fontSize: "11px",
            opacity: 0.4,
          }}
        >
          {sequence.glyphs[0]}
        </span>
      )}
    </span>
  );
}

const Portfolio = () => {
  const [booted, setBooted] = useState(hasBooted);
  const [emailCopied, setEmailCopied] = useState(false);
  const reducedMotion = useReducedMotion();

  const handleBootComplete = useCallback(() => {
    hasBooted = true;
    setBooted(true);
  }, []);

  const handleEmailCopy = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EMAIL_ADDRESS);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = EMAIL_ADDRESS;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setEmailCopied(true);
    } catch {
      setEmailCopied(false);
    }
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      hasBooted = true;
      setBooted(true);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!emailCopied) return;
    const timerId = window.setTimeout(() => setEmailCopied(false), 2000);
    return () => window.clearTimeout(timerId);
  }, [emailCopied]);

  return (
    <div className="min-h-viewport max-w-[640px] box-content px-6 py-20 sm:px-12 md:px-24 lg:px-32">
      {!booted && (
        <div className="fixed inset-0 flex items-center justify-center">
          <AsciiSpinnerGroup onComplete={handleBootComplete} size={20} />
        </div>
      )}

      {booted && (
        <div className="space-y-14 animate-fade-in">
          <SpinnerSection sequence={SEQUENCES[0]} title="" reducedMotion={reducedMotion}>
            <div className="space-y-3 text-foreground leading-relaxed">
              <p>
                Hey, I'm Federico. 
              </p>
              <p className="text-muted-foreground">
              Living in Amsterdam, working as design engineer at{" "}
              <a
                href="https://www.mozilla.ai/"
                target="_blank"
                rel="noreferrer"
                className="text-foreground hover:text-accent hover-glow"
              >
                Mozilla AI
              </a>
              . 
              </p>
            </div>
          </SpinnerSection>

          <SpinnerSection
            sequence={MADE_SEQUENCE}
            title="made"
            reducedMotion={reducedMotion}
          >
            <div className="flex justify-between gap-4">
              <a
                href={NTS_PLAYER_REPO}
                target="_blank"
                rel="noreferrer"
                className="text-foreground hover:text-accent hover-glow"
              >
                NTS Radio Player
              </a>
              <span className="text-muted-foreground shrink-0">
                mac app ·{" "}
                <a
                  href={NTS_PLAYER_DMG}
                  className="text-foreground hover:text-accent hover-glow"
                >
                  download
                </a>
              </span>
            </div>
          </SpinnerSection>

          <SpinnerSection
            sequence={SEQUENCES[1]}
            title="thoughts"
            reducedMotion={reducedMotion}
          >
            {thoughts.map((t) => (
              <Link
                key={t.slug}
                to={`/thoughts/${t.slug}`}
                className="flex justify-between gap-4 text-foreground hover:text-accent hover-glow"
              >
                <span>{t.title}</span>
                <span className="text-muted-foreground shrink-0">
                  {t.date}
                </span>
              </Link>
            ))}
          </SpinnerSection>

          <SpinnerSection
            sequence={SEQUENCES[2]}
            title="reads"
            reducedMotion={reducedMotion}
          >
            {reads.map((r) => (
              <div key={r.label} className="flex justify-between gap-4">
                <span className="text-foreground">{r.label}</span>
                <span className="text-muted-foreground shrink-0">
                  {r.meta}
                </span>
              </div>
            ))}
          </SpinnerSection>

          <SpinnerSection
            sequence={SEQUENCES[3]}
            title="links"
            reducedMotion={reducedMotion}
          >
            <div className="space-x-4">
              <a
                href="https://github.com/jigjigjig"
                target="_blank"
                rel="noreferrer"
                className="text-foreground hover:text-accent hover-glow"
              >
                github
              </a>
              <a
                href="https://www.linkedin.com/in/cattaneof/"
                target="_blank"
                rel="noreferrer"
                className="text-foreground hover:text-accent hover-glow"
              >
                linkedin
              </a>
              <button
                type="button"
                onClick={handleEmailCopy}
                className="text-foreground hover:text-accent hover-glow"
              >
                {emailCopied ? "copied" : "email"}
              </button>
            </div>
          </SpinnerSection>

          <footer className="pt-6">
            <div
              className="border-t border-border pt-6"
              style={{ display: "flex", gap: "0.75em" }}
            >
              {SEQUENCES.map((seq, i) => (
                <FooterSpinnerItem key={i} sequence={seq} reducedMotion={reducedMotion} />
              ))}
            </div>
          </footer>
        </div>
      )}
    </div>
  );
};

export default Portfolio;
