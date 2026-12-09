import type { ReactNode } from "react";
import { FITBRIDGE_APPSTORE_URL, FITBRIDGE_PLAY_URL } from "@/lib/site";

// FitBridge tanıtım sayfasının metinleri. Türkçe: /fitbridge, İngilizce: /fitbridge/en

export type Lang = "tr" | "en";

type Feature = { kicker: string; title: string; text: string };
type News = { icon: string; title: string; text: string; href: string; link: string };
type Poster = { src: string; alt: string; w: number; h: number };

export type FitBridgeContent = {
  lang: Lang;
  path: string;
  other: { lang: Lang; path: string; label: string; aria: string };
  playUrl: string;
  appStoreUrl: string;
  back: string;
  openApp: string;
  logoAlt: string;
  newLong: string;
  newShort: string;
  lead: ReactNode;
  cta: { play: string; appStore: string; web: string };
  webNote: string;
  video: { title: string; sub: string; iframeTitle: string; watch: string; soon: string; channel: string };
  news: { kicker: string; title: string; items: News[] };
  async: { kicker: string; title: string; text: ReactNode };
  questions: { kicker: string; title: string; text: ReactNode; checks: string[] };
  features: { kicker: string; title: string; items: Feature[] };
  posters: { questions: Poster; system: Poster; partner: Poster };
  import: {
    kicker: string;
    title: string;
    intro: ReactNode;
    checks: string[];
    button: string;
    mailSubject: string;
    soon: ReactNode;
  };
  steps: { title: string; items: { title: string; text: string }[] };
  final: string;
  footer: string;
};

export const TR: FitBridgeContent = {
  lang: "tr",
  path: "/fitbridge",
  other: { lang: "en", path: "/fitbridge/en", label: "EN", aria: "English version" },
  playUrl: FITBRIDGE_PLAY_URL,
  appStoreUrl: FITBRIDGE_APPSTORE_URL,
  back: "Kartal Briç",
  openApp: "Uygulamayı aç",
  logoAlt: "FitBridge logosu",
  newLong: "Deklarasyon soruları geldi, artık App Store'da",
  newShort: "Aralık güncellemesi geldi",
  lead: (
    <>
      Ortağınla deklere pratiği yap,
      <br />
      deklere sisteminizi birlikte yaz.
    </>
  ),
  cta: { play: "Google Play'den indir", appStore: "App Store'dan indir", web: "Web'de aç" },
  webNote: "Bilgisayarda web sürümünü kullanabilirsin.",
  video: {
    title: "2 dakikada FitBridge",
    sub: "Hesap açmaktan sistemini deklerede kullanmaya kadar her adım.",
    iframeTitle: "FitBridge nasıl kullanılır",
    watch: "YouTube'da izle",
    soon: "Tanıtım videosu çok yakında",
    channel: "YouTube kanalımız: @fitbridgetr",
  },
  news: {
    kicker: "Aralık güncellemesi",
    title: "Yenilikler",
    items: [
      {
        icon: "💬",
        title: "Deklarasyon soruları",
        text: "Takıldığın eli sor, briççiler kendi bidlerini seçsin. Yüzdeleri ve yorumları birlikte görün.",
        href: "#sorular",
        link: "İncele",
      },
      {
        icon: "📱",
        title: "iPhone uygulaması",
        text: "FitBridge artık App Store'da. İndirin, ortağınız seri başlattığında bildirim telefonunuza gelsin.",
        href: FITBRIDGE_APPSTORE_URL,
        link: "App Store",
      },
      {
        icon: "🔑",
        title: "Google ve Apple ile giriş",
        text: "Şifre hatırlamaya gerek yok: Google ya da Apple hesabınla tek dokunuşla giriş yap.",
        href: "",
        link: "",
      },
    ],
  },
  async: {
    kicker: "Asıl fark",
    title: "Herkes aynı anda müsait olamaz.",
    text: (
      <>
        Sen öğle arasında deklereni verirsin, ortağın akşam müsait olunca cevaplar. Aynı anda çevrimiçi olmanız
        gerekmez: <b>FitBridge&apos;de eller sizi bekler.</b>
      </>
    ),
  },
  questions: {
    kicker: "Yeni · Deklarasyon soruları",
    title: "Takıldığın eli topluluğa sor",
    text: (
      <>
        Eli ve deklarasyonu gir, &quot;burada ne dersin?&quot; diye sor. Briççiler kendi bidlerini seçer;{" "}
        <b>hangi bidin kaç kişi tarafından seçildiğini ve yorumları</b> birlikte görürsünüz.
      </>
    ),
    checks: [
      "Eli, deklarasyonu ve alertleri yaz.",
      "Topluluk oylasın, yüzdeleri gör.",
      "Yorumlarla tartış, başkalarının sorularına sen de cevap ver.",
    ],
  },
  features: {
    kicker: "Sistem ve çalışma",
    title: "Sistemini yaz, ortağınla çalış",
    items: [
      {
        kicker: "El gönder",
        title: "Hangi elleri çalışacağınızı sen seç",
        text: "Ortağını ve el sayısını seç, ortaklık puanını belirle. Örneğin en az 25 HCP'lik ellerle oyun ihalelerini çalışın. Ortağına anında bildirim gider.",
      },
      {
        kicker: "Sistemini yaz",
        title: "Deklere sisteminizi adım adım kurun",
        text: "Açılışları ve cevapları ağaç şeklinde yaz: 1NT, Stayman, transferler, davetler… Hazır olunca tek dokunuşla PDF çıktısını al.",
      },
      {
        kicker: "Birlikte düzenle",
        title: "Sistemi ortağınla paylaş",
        text: "Sadece görüntüleme, tam erişim ya da kendi kopyası: hangi yetkiyi vereceğini sen seç. Tam erişimde sistemi birlikte düzenlersiniz.",
      },
      {
        kicker: "Deklerede yanında",
        title: "Her deklerenin anlamı ekranda",
        text: "Seriye başlarken sisteminizi seçin. Deklereni seçtiğin anda anlamı, ortağının deklaresinin anlamı da karşında görünür.",
      },
      {
        kicker: "Birlikte incele",
        title: "Dört el ve tüm deklareler bir arada",
        text: "Deklarasyon bitince dört eli, puanları ve kimin ne dediğini birlikte görün. Favorilere ekleyip sonra tekrar çalışın.",
      },
    ],
  },
  posters: {
    questions: {
      src: "/fitbridge/afis-sorular.jpg",
      alt: "FitBridge afişi: Burada ne dersin? Deklarasyon sorusu ve topluluğun cevap yüzdeleri",
      w: 1200,
      h: 1141,
    },
    system: {
      src: "/fitbridge/afis-sistem.jpg",
      alt: "FitBridge afişi: Sistemini yaz. Sistem yazma, sistem seçme ve el analizi ekranları",
      w: 1200,
      h: 1219,
    },
    partner: {
      src: "/fitbridge/afis-ortak.jpg",
      alt: "FitBridge afişi: Partnerinle deklarasyon çalış. Öğle arası ve akşam deklarasyon ekranları",
      w: 1200,
      h: 1298,
    },
  },
  import: {
    kicker: "Sistem aktarma",
    title: "Sayfalarca sisteminiz mi var? Elle yazmanıza gerek yok.",
    intro: (
      <>
        Sisteminizi <b>PDF, Word ya da fotoğraf</b> olarak gönderin, FitBridge&apos;e biz aktaralım. Sonrasında:
      </>
    ),
    checks: [
      "Deklarasyonda siz ve ortağınız deklerelere dokunarak anlamlarını görürsünüz.",
      "Sistemi uygulama içinde istediğiniz zaman düzenlersiniz.",
      "Başka arkadaşlarınızla paylaşır, tam erişim ya da sadece görüntüleme yetkisi verirsiniz.",
    ],
    button: "Sistemini gönder",
    mailSubject: "FitBridge'e sistem aktarma",
    soon: (
      <>
        Sisteminizi paylaşmak istemiyor musunuz? <b>İçe aktarma modülü</b> üzerinde çalışıyoruz; yakında kendiniz
        aktarabileceksiniz.
      </>
    ),
  },
  steps: {
    title: "Üç adımda başla",
    items: [
      { title: "Hesabını aç", text: "Kullanıcı adın, ortaklarının seni göreceği isimdir." },
      { title: "Ortağını ekle", text: "Arkadaşlar sekmesinde ara, istek gönder." },
      { title: "İlk serini gönder", text: "El sayısını ve puanı seç, ortağın bildirim alsın." },
    ],
  },
  final: "Ortağınla çalışmaya bugün başla",
  footer: "FitBridge · Kartal Briç Spor Kulübü",
};

export const EN: FitBridgeContent = {
  lang: "en",
  path: "/fitbridge/en",
  other: { lang: "tr", path: "/fitbridge", label: "TR", aria: "Türkçe sürüm" },
  playUrl: `${FITBRIDGE_PLAY_URL}&hl=en`,
  appStoreUrl: "https://apps.apple.com/app/fitbridge/id6840378351",
  back: "Kartal Briç",
  openApp: "Open the app",
  logoAlt: "FitBridge logo",
  newLong: "Bidding questions are here, now on the App Store",
  newShort: "December update is here",
  lead: (
    <>
      Practice bidding with your partner,
      <br />
      build your bidding system together.
    </>
  ),
  cta: { play: "Get it on Google Play", appStore: "Download on the App Store", web: "Open on the web" },
  webNote: "On a computer, use the web version.",
  video: {
    title: "FitBridge in 2 minutes",
    sub: "Every step, from signing up to using your system in the auction (video in Turkish).",
    iframeTitle: "How to use FitBridge",
    watch: "Watch on YouTube",
    soon: "Intro video coming soon",
    channel: "Our YouTube channel: @fitbridgetr",
  },
  news: {
    kicker: "December update",
    title: "What's new",
    items: [
      {
        icon: "💬",
        title: "Bidding questions",
        text: "Ask about a hand you're stuck on and let players pick their own call. See the percentages and comments together.",
        href: "#questions",
        link: "Take a look",
      },
      {
        icon: "📱",
        title: "iPhone app",
        text: "FitBridge is now on the App Store. Install it and get a notification when your partner starts a set.",
        href: "https://apps.apple.com/app/fitbridge/id6840378351",
        link: "App Store",
      },
      {
        icon: "🔑",
        title: "Sign in with Google or Apple",
        text: "No password to remember: sign in with your Google or Apple account in one tap.",
        href: "",
        link: "",
      },
    ],
  },
  async: {
    kicker: "The real difference",
    title: "Not everyone is free at the same time.",
    text: (
      <>
        You make your bid on your lunch break; your partner answers in the evening when they&apos;re free. You don&apos;t
        need to be online together: <b>on FitBridge, the hands wait for you.</b>
      </>
    ),
  },
  questions: {
    kicker: "New · Bidding questions",
    title: "Stuck on a hand? Ask the community",
    text: (
      <>
        Enter the hand and the auction and ask &quot;what would you bid?&quot;. Players choose their own call, and you see{" "}
        <b>how many picked each bid, along with their comments.</b>
      </>
    ),
    checks: [
      "Add the hand, the auction and alerts.",
      "Let the community vote and see the percentages.",
      "Discuss in the comments, and answer other players' questions too.",
    ],
  },
  features: {
    kicker: "System and practice",
    title: "Write your system, practice with your partner",
    items: [
      {
        kicker: "Send hands",
        title: "You choose which hands to practice",
        text: "Pick your partner and the number of boards, and set the combined points. For example, practice game auctions with at least 25 HCP. Your partner is notified instantly.",
      },
      {
        kicker: "Write your system",
        title: "Build your bidding system step by step",
        text: "Write openings and responses as a tree: 1NT, Stayman, transfers, invitations… When it's ready, export it to PDF in one tap.",
      },
      {
        kicker: "Edit together",
        title: "Share the system with your partner",
        text: "View only, full access or their own copy: you choose. With full access you edit the system together.",
      },
      {
        kicker: "With you in the auction",
        title: "Every bid's meaning on screen",
        text: "Pick your system when you start a set. As soon as you choose a bid you see its meaning, and your partner's bids are explained too.",
      },
      {
        kicker: "Review together",
        title: "All four hands and the full auction",
        text: "When the auction ends, see all four hands, the points and who bid what. Save favorites to practice them again later.",
      },
    ],
  },
  posters: {
    questions: {
      src: "/fitbridge/poster-questions.jpg",
      alt: "FitBridge poster: What would you bid? A bidding question and the community's answer percentages",
      w: 1200,
      h: 1215,
    },
    system: {
      src: "/fitbridge/poster-system.jpg",
      alt: "FitBridge poster: Write your system. System builder, system picker and hand analysis screens",
      w: 1200,
      h: 1249,
    },
    partner: {
      src: "/fitbridge/poster-partner.jpg",
      alt: "FitBridge poster: Practice bidding with your partner. Bidding screens at lunch and in the evening",
      w: 1200,
      h: 1298,
    },
  },
  import: {
    kicker: "System import",
    title: "Pages and pages of system notes? No need to type them in.",
    intro: (
      <>
        Send us your system as a <b>PDF, Word file or photos</b> and we&apos;ll add it to FitBridge for you. Then:
      </>
    ),
    checks: [
      "During the auction, you and your partner tap a bid to see what it means.",
      "You can edit the system in the app at any time.",
      "Share it with other friends and give them full or view-only access.",
    ],
    button: "Send your system",
    mailSubject: "FitBridge system import",
    soon: (
      <>
        Rather not share your system? We&apos;re working on an <b>import module</b>, so soon you&apos;ll be able to import it
        yourself.
      </>
    ),
  },
  steps: {
    title: "Get started in three steps",
    items: [
      { title: "Create your account", text: "Your username is the name your partners will see." },
      { title: "Add your partner", text: "Search in the Friends tab and send a request." },
      { title: "Send your first set", text: "Choose the number of boards and points; your partner gets a notification." },
    ],
  },
  final: "Start practicing with your partner today",
  footer: "FitBridge · Kartal Bridge Club",
};
