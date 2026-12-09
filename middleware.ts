import { NextResponse, type NextRequest } from "next/server";
import { FITBRIDGE_APPSTORE_URL, FITBRIDGE_PLAY_URL, FITBRIDGE_WEB_URL } from "./lib/site";

// kartalbric.com/fitbridge      -> tanıtım sayfası (app/fitbridge/page.tsx), burada yönlendirme yok
// kartalbric.com/fitbridge/ac   -> uygulamayı açar:
//   - Android telefon/tablet -> Google Play'deki FitBridge uygulaması
//   - iPhone / iPad          -> App Store'daki FitBridge uygulaması
//   - diğer tüm cihazlar (bilgisayar) -> FitBridge web uygulaması
//   - ?web=1 eklenirse telefonda da web uygulamasına gider

// Yeni iPad'ler masaüstü Safari gibi görünür ("Macintosh"); onları da iOS sayıyoruz.
// Gerçek Mac'ler de "Macintosh" yazar; ayırmak için tarayıcının dokunmatik bilgisi lazım,
// sunucuda o yok. Bu yüzden Macintosh'u iOS saymıyoruz: Mac ve yeni iPad -> web.
function isIOS(ua: string) {
  return /iPhone|iPad|iPod/i.test(ua);
}

export function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  const forceWeb = req.nextUrl.searchParams.get("web") === "1";

  if (!forceWeb) {
    if (/Android/i.test(ua)) {
      return NextResponse.redirect(FITBRIDGE_PLAY_URL, 307);
    }
    if (isIOS(ua)) {
      return NextResponse.redirect(FITBRIDGE_APPSTORE_URL, 307);
    }
  }
  return NextResponse.redirect(FITBRIDGE_WEB_URL, 307);
}

export const config = {
  matcher: ["/fitbridge/ac"],
};
