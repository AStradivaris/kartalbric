import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Yalnızca tarayıcıda (yönetim panelinde) kullanılır; oturum tarayıcıda saklanır.
let client: SupabaseClient | null = null;

// Giriş anahtarı (JWT) 1 saatte bir yenilenir. Bilgisayar uyuyunca ya da sekme uzun süre arka planda
// kalınca yenileme kaçabilir ve istek "JWT expired" ile döner. Bu durumda oturumu yenileyip isteği
// bir kez daha göndeririz; yönetici fark etmez.
async function fetchWithRefresh(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (![400, 401, 403].includes(res.status) || !client || url.includes("/auth/v1/")) return res;

  const body = await res.clone().text().catch(() => "");
  if (!/jwt expired|"exp" claim|PGRST301|PGRST303/i.test(body)) return res;

  const { data, error } = await client.auth.refreshSession();
  const token = data.session?.access_token;
  if (error || !token) return res; // yenilenemedi: oturum gerçekten bitmiş, tekrar giriş gerekir

  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}

export function getBrowserSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { fetch: fetchWithRefresh } }
    );
  }
  return client;
}
