import { FITBRIDGE_WEB_URL, FITBRIDGE_YOUTUBE_CHANNEL, FITBRIDGE_YOUTUBE_ID } from "@/lib/site";
import type { FitBridgeContent } from "./content";
import "./fitbridge.css";

// FitBridge tanıtım sayfası. Metinler content.tsx'te; /fitbridge (TR) ve /fitbridge/en (EN) bu bileşeni kullanır.

const IDS = {
  tr: { video: "video", news: "yenilikler", questions: "sorular", import: "sistem-aktar" },
  en: { video: "video", news: "whats-new", questions: "questions", import: "system-import" },
};

function PlayIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 3.5v17l14-8.5z" fill="currentColor" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.4 12.6c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-4zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" />
    </svg>
  );
}

function Cta({ c }: { c: FitBridgeContent }) {
  return (
    <div className="fbp-cta">
      <a className="fbp-btn primary" href={c.playUrl} target="_blank" rel="noopener noreferrer">
        <PlayIcon />
        {c.cta.play}
      </a>
      <a className="fbp-btn primary" href={c.appStoreUrl} target="_blank" rel="noopener noreferrer">
        <AppleIcon />
        {c.cta.appStore}
      </a>
      <a className="fbp-btn ghost" href={FITBRIDGE_WEB_URL} target="_blank" rel="noopener noreferrer">
        <GlobeIcon />
        {c.cta.web}
      </a>
    </div>
  );
}

function Poster({ p }: { p: FitBridgeContent["posters"]["questions"] }) {
  return (
    <a className="fbp-poster" href={p.src} target="_blank" rel="noopener noreferrer">
      <img src={p.src} alt={p.alt} width={p.w} height={p.h} loading="lazy" />
    </a>
  );
}

export default function FitBridgeLanding({ c }: { c: FitBridgeContent }) {
  const ids = IDS[c.lang];
  const mail = "mailto:fitbridge@kartalbric.com?subject=" + encodeURIComponent(c.import.mailSubject);
  const { questions, system, partner } = c.posters;

  return (
    <div className="fbp" lang={c.lang}>
      <header className="fbp-top">
        <a href="/" className="fbp-back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {c.back}
        </a>
        <div className="fbp-top-right">
          <a className="fbp-lang" href={c.other.path} hrefLang={c.other.lang} lang={c.other.lang} aria-label={c.other.aria}>
            <GlobeIcon />
            {c.other.label}
          </a>
          <a className="fbp-top-open" href="/fitbridge/ac" target="_blank" rel="noopener noreferrer">
            {c.openApp}
          </a>
        </div>
      </header>

      {/* Giriş */}
      <section className="fbp-hero">
        <span className="fbp-suit s1" aria-hidden="true">♠</span>
        <span className="fbp-suit s2" aria-hidden="true">♥</span>
        <span className="fbp-suit s3" aria-hidden="true">♦</span>
        <span className="fbp-suit s4" aria-hidden="true">♣</span>
        <div className="fbp-hero-text">
          <img className="fbp-tile" src="/fitbridge/tile.png" alt={c.logoAlt} width={120} height={120} />
          <a className="fbp-new" href={`#${ids.news}`}>
            <span className="fbp-new-tag">{c.lang === "tr" ? "YENİ" : "NEW"}</span>
            <span className="fbp-new-long">{c.newLong}</span>
            <span className="fbp-new-short">{c.newShort}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </a>
          <h1>FitBridge</h1>
          <p className="fbp-lead">{c.lead}</p>
          <Cta c={c} />
          <p className="fbp-note">{c.webNote}</p>
        </div>
        <div className="fbp-hero-posters" aria-hidden="true">
          <img className="p1" src={questions.src} alt="" width={questions.w} height={questions.h} />
          <img className="p3" src={system.src} alt="" width={system.w} height={system.h} />
          <img className="p2" src={partner.src} alt="" width={partner.w} height={partner.h} />
        </div>
      </section>

      {/* Video */}
      <section className="fbp-section fbp-video-wrap" id={ids.video}>
        <h2>{c.video.title}</h2>
        <p className="fbp-sub">{c.video.sub}</p>
        <div className="fbp-video">
          {FITBRIDGE_YOUTUBE_ID ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${FITBRIDGE_YOUTUBE_ID}?rel=0&playsinline=1`}
              title={c.video.iframeTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <a className="fbp-video-soon" href={FITBRIDGE_YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer">
              <span className="fbp-play" aria-hidden="true">
                <PlayIcon />
              </span>
              <strong>{c.video.soon}</strong>
              <span>{c.video.channel}</span>
            </a>
          )}
        </div>
        {FITBRIDGE_YOUTUBE_ID && (
          <div className="fbp-yt-row">
            {/* Telefonda YouTube uygulamasında, bilgisayarda YouTube'da açılır */}
            <a className="fbp-yt" href={`https://youtu.be/${FITBRIDGE_YOUTUBE_ID}`} target="_blank" rel="noopener noreferrer">
              <svg width="30" height="21" viewBox="0 0 30 21" aria-hidden="true">
                <rect width="30" height="21" rx="6" fill="#ff0033" />
                <path d="M12 6v9l8-4.5z" fill="#fff" />
              </svg>
              {c.video.watch}
            </a>
          </div>
        )}
      </section>

      {/* Yenilikler */}
      <section className="fbp-section fbp-news-wrap" id={ids.news}>
        <span className="fbp-kicker">{c.news.kicker}</span>
        <h2>{c.news.title}</h2>
        <div className="fbp-news">
          {c.news.items.map((n) => (
            <article key={n.title} className="fbp-news-card">
              <span className="fbp-news-icon" aria-hidden="true">
                {n.icon}
              </span>
              <h3>{n.title}</h3>
              <p>{n.text}</p>
              {n.href && (
                <a
                  className="fbp-news-link"
                  href={n.href}
                  {...(n.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {n.link} →
                </a>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Asenkron */}
      <section className="fbp-section">
        <div className="fbp-split">
          <div className="fbp-split-text">
            <span className="fbp-kicker">{c.async.kicker}</span>
            <h2>{c.async.title}</h2>
            <p>{c.async.text}</p>
          </div>
          <div className="fbp-split-media">
            <Poster p={partner} />
          </div>
        </div>
      </section>

      {/* Deklarasyon soruları */}
      <section className="fbp-section fbp-tint" id={ids.questions}>
        <div className="fbp-split flip">
          <div className="fbp-split-text">
            <span className="fbp-kicker">{c.questions.kicker}</span>
            <h2>{c.questions.title}</h2>
            <p>{c.questions.text}</p>
            <ul className="fbp-checks">
              {c.questions.checks.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="fbp-split-media">
            <Poster p={questions} />
          </div>
        </div>
      </section>

      {/* Özellikler */}
      <section className="fbp-section">
        <div className="fbp-split">
          <div className="fbp-split-text">
            <span className="fbp-kicker">{c.features.kicker}</span>
            <h2>{c.features.title}</h2>
            <ul className="fbp-flist">
              {c.features.items.map((f) => (
                <li key={f.kicker}>
                  <span className="fbp-kicker">{f.kicker}</span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="fbp-split-media">
            <Poster p={system} />
          </div>
        </div>
      </section>

      {/* Sistem aktarma */}
      <section className="fbp-section fbp-import" id={ids.import}>
        <div className="fbp-import-card">
          <div className="fbp-import-text">
            <span className="fbp-kicker">{c.import.kicker}</span>
            <h2>{c.import.title}</h2>
            <p>{c.import.intro}</p>
            <ul className="fbp-checks">
              {c.import.checks.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div className="fbp-cta">
              <a className="fbp-btn primary" href={mail}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
                {c.import.button}
              </a>
            </div>
            <p className="fbp-import-mail">fitbridge@kartalbric.com</p>
            <p className="fbp-import-soon">{c.import.soon}</p>
          </div>
          <div className="fbp-import-tree" aria-hidden="true">
            <div className="fbp-tree-doc">
              <span>PDF</span>
              <span>Word</span>
              <span>📷</span>
            </div>
            <div className="fbp-tree-arrow">→</div>
            <ul className="fbp-tree">
              <li><b className="c">1♣</b> 16+ any</li>
              <li className="in"><b className="d">1♦</b> 0-7 any</li>
              <li className="in"><b className="h">1♥</b> 8-11 balanced</li>
              <li><b className="n">1NT</b> 14-16 balanced</li>
              <li className="in"><b className="c">2♣</b> Stayman</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Başlangıç */}
      <section className="fbp-section fbp-steps-wrap">
        <h2>{c.steps.title}</h2>
        <ol className="fbp-steps">
          {c.steps.items.map((s) => (
            <li key={s.title}>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Kapanış */}
      <section className="fbp-final">
        <img className="fbp-tile" src="/fitbridge/tile.png" alt="" width={96} height={96} />
        <h2>{c.final}</h2>
        <Cta c={c} />
      </section>

      <footer className="fbp-foot">
        <span>{c.footer}</span>
        <a href="mailto:fitbridge@kartalbric.com">fitbridge@kartalbric.com</a>
        <a href={FITBRIDGE_YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer">
          YouTube: @fitbridgetr
        </a>
      </footer>
    </div>
  );
}
