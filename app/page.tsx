import {
  formatDate,
  mapsUrl,
  getAnnouncements,
  getGallery,
  getSettings,
} from "@/lib/data";
import {
  DEFAULT_RANKING_CURRENT_URL,
  DEFAULT_RANKING_SEASON_URL,
  DEFAULT_TICKER_TEXT,
  DEFAULT_TICKER_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";
import SectionLinks from "./SectionLinks";
import Ticker from "./Ticker";
import Anma, { isAnmaDay } from "./Anma";
import Occupancy from "./Occupancy";

// Yönetim panelinden yapılan değişiklikler en geç 1 dakika içinde sitede görünür.
export const revalidate = 60;

export default async function Home() {
  const [announcements, gallery, settings] = await Promise.all([
    getAnnouncements(),
    getGallery(),
    getSettings(),
  ]);

  // Ayar hiç kaydedilmemişse federasyon adresleri kullanılır; boş kaydedilmişse düğme gizlenir.
  const linkOrNull = (v: string | undefined, fallback: string) => {
    const u = v === undefined ? fallback : v;
    return u && /^https?:\/\//.test(u) ? u : null;
  };
  const rankingCurrent = linkOrNull(settings.ranking_current_url, DEFAULT_RANKING_CURRENT_URL);
  const rankingSeason = linkOrNull(settings.ranking_season_url, DEFAULT_RANKING_SEASON_URL);
  // Kayan yazı: ayar hiç kaydedilmemişse varsayılan; metin boş kaydedilirse şerit gizlenir.
  const tickerText = (settings.ticker_text ?? DEFAULT_TICKER_TEXT).trim();
  const tickerUrl = (settings.ticker_url ?? DEFAULT_TICKER_URL).trim() || "#duyurular";

  // Google'a kulüp bilgilerini yapılandırılmış biçimde bildirir.
  const structured = {
    "@context": "https://schema.org",
    "@type": "SportsClub",
    name: SITE_NAME,
    alternateName: ["Kartal Briç", "Kartal Bric", "KartalBric", "Kartal Briç Kulübü"],
    url: SITE_URL,
    logo: `${SITE_URL}/logo.jpg`,
    image: `${SITE_URL}/logo.jpg`,
    description: SITE_DESCRIPTION,
    foundingDate: "2002",
    sport: "Briç",
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    address: settings.address
      ? {
          "@type": "PostalAddress",
          streetAddress: settings.address.replace(/\s*\n\s*/g, ", "),
          addressLocality: "Kartal",
          addressRegion: "İstanbul",
          addressCountry: "TR",
        }
      : { "@type": "PostalAddress", addressLocality: "Kartal", addressRegion: "İstanbul", addressCountry: "TR" },
  };

  // Google arama sonucunda gösterilecek site adı.
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Kartal Briç",
    alternateName: ["Kartal Briç Spor Kulübü", "Kartal Bric", "kartalbric.com"],
    url: `${SITE_URL}/`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, "\\u003c") }}
      />
      <SectionLinks />
      <header className="nav">
        <a href="/" className="brand" aria-label="Kartal Briç ana sayfa (yenile)">
          <img src="/logo.jpg" alt="Kartal Briç Spor Kulübü logosu" />
          <span>Kartal Briç</span>
        </a>
        {tickerText && <Ticker text={tickerText} href={tickerUrl} />}
        <nav className="nav-links">
          <a href="#duyurular">Duyurular</a>
          <a href="/sonuclar">Sonuçlar</a>
          {(rankingCurrent || rankingSeason) && <a href="#siralama">Sıralama</a>}
          <a href="#galeri">Galeri</a>
          <a href="#iletisim" className="btn solid">İletişim</a>
        </nav>
        <a href="/fitbridge" className="fb-nav" aria-label="FitBridge tanıtımı">
          <img src="/fitbridge-logo.png" alt="" width={265} height={128} />
          <span className="fb-name">FitBridge</span>
          <span className="fb-tag">
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l13-8z" fill="currentColor" /></svg>
            Tanıtım
          </span>
        </a>
      </header>

      {isAnmaDay() && <Anma />}

      <section id="top" className="hero">
        <div className="hero-text">
          <h1 className="eyebrow">Kartal Briç Spor Kulübü · 2002&apos;den beri</h1>
          <div className="slogan-block">
            <p className="slogan">
              <span className="slogan-lead">Briç:</span> Herkes İçin
              <br />
              Bir Akıl Sporu
            </p>
            <p className="tagline">
              <span className="suits" aria-hidden="true">
                <span>{"\u2660\uFE0E"}</span>
                <span className="red">{"\u2665\uFE0E"}</span>
                <span className="red">{"\u2666\uFE0E"}</span>
                <span>{"\u2663\uFE0E"}</span>
              </span>
              İnsanları buluşturur, zihinleri sınar.
            </p>
          </div>
          <p>
            Kartal Briç Spor Kulübü; turnuvalar, eğitimler ve haftalık oyunlarla her
            seviyeden oyuncuyu bir araya getirir.
          </p>
          <div className="hero-actions">
            <a href="#duyurular" className="btn solid">Duyurular</a>
            <a href="/sonuclar" className="btn line">
              Son sonuçlar
            </a>
          </div>
        </div>
      </section>

      <section id="duyurular" className="section">
        <div className="section-head">
          <h2>Duyurular</h2>
        </div>
        {announcements.length === 0 ? (
          <p className="empty">Henüz duyuru yok.</p>
        ) : (
          <div className="cards">
            {announcements.map((a) => (
              <article key={a.id} className="card">
                {a.image_url && (
                  <img src={a.image_url} alt="" className="card-img" loading="lazy" />
                )}
                <span className="date">{formatDate(a.published_at)}</span>
                <h3>{a.title}</h3>
                <p>{a.body}</p>
                {a.registration_events?.capacity && a.registration_events.is_open && a.reg_count !== undefined && (
                  <Occupancy used={a.reg_count} capacity={a.registration_events.capacity} mainSlots={a.registration_events.main_slots} compact />
                )}
                {(a.event_id || a.address) && (
                  <div className="card-actions">
                    {a.event_id && a.registration_events?.is_open &&
                      !(a.registration_events.capacity && (a.reg_count ?? 0) >= a.registration_events.capacity) && (
                      <a href={`/kayit/${a.event_id}`} className="btn solid">Kayıt ol</a>
                    )}
                    {a.event_id && (
                      <a href={`/kayit/${a.event_id}#liste`} className="btn line">Kayıt olanlar</a>
                    )}
                    {a.address && (
                      <a
                        href={mapsUrl(a.address)}
                        className="btn line"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Adres
                      </a>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {(rankingCurrent || rankingSeason) && (
        <section id="siralama" className="section tint">
          <div className="section-head">
            <h2>Kulüp sıralaması</h2>
            <p className="empty">Kulübümüzün turnuvalarından alınan masterpointlere göre oyuncu sıralaması (Türkiye Briç Federasyonu verileri).</p>
          </div>
          <div className="rank-links">
            {rankingCurrent && (
              <a href={rankingCurrent} className="rank-card" target="_blank" rel="noopener noreferrer">
                <span className="rank-title">Güncel sıralama</span>
                <span className="rank-sub">Kulübümüzden alınan masterpointler, güncel</span>
                <span className="rank-go">Federasyonda gör <span aria-hidden="true">&#8599;</span></span>
              </a>
            )}
            {rankingSeason && (
              <a href={rankingSeason} className="rank-card" target="_blank" rel="noopener noreferrer">
                <span className="rank-title">Sezon sıralaması</span>
                <span className="rank-sub">Kulübümüzden bu sezon alınan masterpointler</span>
                <span className="rank-go">Federasyonda gör <span aria-hidden="true">&#8599;</span></span>
              </a>
            )}
          </div>
        </section>
      )}

      <section id="galeri" className="section">
        <div className="section-head">
          <h2>Galeri</h2>
        </div>
        {gallery.albums.length === 0 && gallery.loose.length === 0 ? (
          <p className="empty">Henüz fotoğraf yok.</p>
        ) : (
          <div className="albums">
            {gallery.albums.map((album) => (
              <div key={album.id} className="album">
                <div className="album-head">
                  <h3>{album.title}</h3>
                  {album.album_date && <span>{formatDate(album.album_date)}</span>}
                </div>
                <div className="gallery">
                  {album.photos.map((p) => (
                    <figure key={p.id}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer">
                        <img src={p.url} alt={p.caption ? `${album.title}: ${p.caption}` : album.title} loading="lazy" />
                      </a>
                      {p.caption && <figcaption>{p.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </div>
            ))}
            {gallery.loose.length > 0 && (
              <div className="album">
                {gallery.albums.length > 0 && (
                  <div className="album-head">
                    <h3>Diğer fotoğraflar</h3>
                  </div>
                )}
                <div className="gallery">
                  {gallery.loose.map((p) => (
                    <figure key={p.id}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer">
                        <img src={p.url} alt={p.caption ?? "Kulüp fotoğrafı"} loading="lazy" />
                      </a>
                      {p.caption && <figcaption>{p.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section id="iletisim" className="contact">
        <div className="contact-intro">
          <h2>İletişim</h2>
          <p>Üyelik, eğitim ve turnuvalar hakkında bize ulaşın.</p>
        </div>
        <dl className="contact-list">
          <div>
            <dt>Adres</dt>
            <dd>
              {settings.address ? (
                <a href={mapsUrl(settings.address)} target="_blank" rel="noopener noreferrer">
                  {settings.address}
                </a>
              ) : (
                "Yakında"
              )}
            </dd>
          </div>
          <div>
            <dt>Telefon</dt>
            <dd>
              {settings.phone ? <a href={`tel:${settings.phone}`}>{settings.phone}</a> : "Yakında"}
            </dd>
          </div>
          <div>
            <dt>E-posta</dt>
            <dd>
              {settings.email ? <a href={`mailto:${settings.email}`}>{settings.email}</a> : "Yakında"}
            </dd>
          </div>
        </dl>
      </section>

      <footer className="footer">
        <span>Kartal Briç Spor Kulübü</span>
        <span>Kuruluş 2002</span>
      </footer>
    </>
  );
}
