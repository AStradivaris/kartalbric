// Canlı (geçici) sıralama: .bws dosyasındaki skorlardan matchpoint ve yüzde hesabı.
//
// Kurallar Magic Contest'in kendi sayılarıyla karşılaştırıldı (kulübün Ekim–Kasım 2026 turnuvaları ve
// 6 Aralık 2026'daki 5 gruplu, 65 masalık iki seanslı turnuva; masaüstü programıyla aynı hesap):
//  - Tüm gruplar tek alan: bir board'un sonuçları hangi grupta oynanmış olursa olsun birlikte karşılaştırılır.
//  - Her gerçek sonuç, geçtiği her sonuç için 2, eşit olduğu her sonuç için 1 puan alır.
//  - Her board aynı maksimuma göre puanlanır: 2 x (alan - 1); alan = bir board'u oynaması planlanan en çok masa.
//    Daha az gerçek sonuç varsa (hakem skoru, yalnız bazı grupların oynadığı board) Neuberg: (puan + 1) x alan / gerçek - 1.
//  - Hakem skoru maksimumun o yüzdesi kadar puan alır. %60 (A+) ve %40 (A-) yerine, çiftin oynadığı board'lardaki
//    kendi yüzdesi daha iyiyse / kötüyse o verilir.
//  - Hakem skoru: kontrat boş ve Remarks "60%-40%" (telefon/TD) ya da Magic Contest'in düzeltmesi "a-/a+", "20%/a+".
//    ">a": Magic Contest sonucu iptal edip değeri yalnız kendi veritabanında tutmuş; %50-%50 sayılır, uyarı verilir.
//  - Çiftin yüzdesi = toplam puan / toplam maksimum (oturduğu board'lar sayılmaz).
// Bu dosya hem tarayıcıda (yönetim paneli) hem Node'da (test) çalışır.

export type Seat = "N" | "E" | "S" | "W";

/** .bws dosyasının sıralama için gereken kısmı (bir bölüm). */
export type BwsSection = {
  letter: string;
  winners: number; // 1: tek galip (ortak sıralama), 2: K-G ve D-B ayrı
  // low/high: raundun board aralığı (RoundData LowBoard/HighBoard); alanın büyüklüğü bundan hesaplanır.
  rounds: { table: number; round: number; ns: number; ew: number; low?: number; high?: number }[];
  rows: {
    id: number; table: number; round: number; board: number; ns: number; ew: number;
    seat: string; contract: string; result: string; remarks: string; erased: boolean;
  }[];
  players: { table: number; seat: string; number: string; pair: number | null }[];
};

export type LivePair = {
  id: number; rank: number; dir: "NS" | "EW"; section: string; table: number | null;
  mp: number; top: number; pct: number; boards: number; planned: number; numbers: string[];
};

/** Oyunun ilerleyişi: hangi rauntta olunduğu ve kaç board'un skora yansıdığı. */
export type LiveProgress = {
  round: number; // sonuç gelen en ileri raunt
  rounds: number; // toplam raunt (RoundData)
  boardsScored: number; // en az bir sonucu girilmiş, sıralamaya yansıyan board
  boardsComplete: number; // planlanan tüm masalarda oynanmış board
  boardsTotal: number; // oturumdaki toplam board
};

export type LiveRanking = {
  sections: string[]; singleWinner: boolean; field: number; results: number; pairs: LivePair[]; warnings: string[];
  progress: LiveProgress;
};

const VUL = ["None", "NS", "EW", "All", "NS", "EW", "All", "None", "EW", "All", "None", "NS", "All", "None", "NS", "EW"];

function vulnerable(board: number, seat: string): boolean {
  const v = VUL[(board - 1) % 16];
  const ns = seat === "N" || seat === "S";
  return v === "All" || (v === "NS" && ns) || (v === "EW" && !ns);
}

function declarerScore(level: number, strain: string, doubled: number, diff: number, vul: boolean): number {
  const minor = strain === "C" || strain === "D";
  const perTrick = minor ? 20 : 30;
  if (diff >= 0) {
    const trickPoints = (perTrick * level + (strain === "NT" ? 10 : 0)) * (doubled === 2 ? 4 : doubled === 1 ? 2 : 1);
    let score = trickPoints + (trickPoints >= 100 ? (vul ? 500 : 300) : 50);
    if (level === 6) score += vul ? 750 : 500;
    if (level === 7) score += vul ? 1500 : 1000;
    score += doubled === 1 ? 50 : doubled === 2 ? 100 : 0;
    score += doubled === 0 ? diff * perTrick : diff * (vul ? 200 : 100) * doubled;
    return score;
  }
  const down = -diff;
  if (doubled === 0) return -down * (vul ? 100 : 50);
  let penalty = 0;
  for (let i = 1; i <= down; i++) penalty += vul ? (i === 1 ? 200 : 300) : i === 1 ? 100 : i <= 3 ? 200 : 300;
  return -penalty * doubled;
}

/** K-G'nin puanı. ReceivedData biçimi: Contract "4 H x", NS/EW "N", Result "=", "+1", "-2"; "PASS" = 0. */
export function nsScore(board: number, contract: string, seat: string, result: string): number | null {
  if (contract === "PASS") return 0;
  const m = /^([1-7]) (C|D|H|S|NT)( x| xx)?$/.exec(contract);
  if (!m || !["N", "E", "S", "W"].includes(seat)) return null;
  const diff = result === "=" ? 0 : /^[+-]\d+$/.test(result) ? Number(result) : NaN;
  if (Number.isNaN(diff)) return null;
  const doubled = m[3] === " x" ? 1 : m[3] === " xx" ? 2 : 0;
  const s = declarerScore(Number(m[1]), m[2], doubled, diff, vulnerable(board, seat));
  return seat === "N" || seat === "S" ? s : -s;
}

type Result = {
  sec: number; table: number; round: number; board: number; ns: number; ew: number;
  score: number | null; // K-G puanı; null = hakem skoru
  given: [number, number] | null; // hakem skoru yüzdeleri (K-G, D-B)
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const pctNum = (t: string) => Number(t.replace(",", "."));

const OURS = /^\s*(\d{1,3}(?:[.,]\d+)?)\s*%\s*-\s*(\d{1,3}(?:[.,]\d+)?)\s*%\s*$/;
const MC = /^\s*(a[+=-]?|\d{1,3}(?:[.,]\d+)?\s*%)\s*\/\s*(a[+=-]?|\d{1,3}(?:[.,]\d+)?\s*%)\s*$/i;

/** Hakem skoru yüzdeleri (K-G, D-B); gerçek sonuçsa null. Masaüstü programındaki AdjustedGiven ile aynı. */
export function adjustedGiven(contract: string, remarks: string): [number, number] | null {
  const ours = OURS.exec(remarks);
  if (!contract && ours) return [pctNum(ours[1]), pctNum(ours[2])];
  const m = MC.exec(remarks);
  if (!m) return !contract || remarks.trimStart().startsWith(">") ? [50, 50] : null;
  const v = (t: string) => {
    t = t.trim().toLowerCase();
    return t === "a+" ? 60 : t === "a-" ? 40 : t === "a" || t === "a=" ? 50 : pctNum(t.replace("%", "").trim());
  };
  return [v(m[1]), v(m[2])];
}

/** Tek bölüm (eski kullanım). */
export function computeLiveRanking(sec: BwsSection): LiveRanking {
  return computeFieldRanking([sec]);
}

/** Tüm bölümler tek alan olarak: bir sıralama (tek galipse ortak, değilse K-G ve D-B ayrı). */
export function computeFieldRanking(sections: BwsSection[]): LiveRanking {
  const warnings: string[] = [];
  const many = sections.length > 1;
  const label = (si: number, table: number) => (many ? `${sections[si].letter}${table}` : `${table}`);

  // Alan: bir board'u oynaması planlanan en çok masa (tüm bölümlerde, oturan masalar hariç).
  const scheduled = new Map<number, number>();
  sections.forEach((sec) => {
    for (const r of sec.rounds) {
      if (r.ns <= 0 || r.ew <= 0) continue; // oturan (bye) masa oynamaz
      for (let b = r.low ?? 0; b >= 1 && b <= (r.high ?? 0); b++) scheduled.set(b, (scheduled.get(b) ?? 0) + 1);
    }
  });
  const field = Math.max(0, ...scheduled.values());

  const results: Result[] = [];
  sections.forEach((sec, si) => {
    // Her (masa, raunt, board) için geçerli skor: son satır, o satır silme işareti değilse.
    const last = new Map<string, BwsSection["rows"][number]>();
    for (const r of [...sec.rows].sort((a, b) => a.id - b.id)) last.set(`${r.table}|${r.round}|${r.board}`, r);
    for (const r of last.values()) {
      if (r.erased) continue;
      const where = `Masa ${label(si, r.table)} raunt ${r.round} board ${r.board}`;
      const given = adjustedGiven(r.contract, r.remarks);
      if (given) {
        if (r.remarks.trimStart().startsWith(">"))
          warnings.push(`${where}: Magic Contest hakem kararı "${r.remarks}" (değeri dosyada yok), %50-%50 sayıldı.`);
        else if (!r.contract && !OURS.test(r.remarks) && !MC.test(r.remarks))
          warnings.push(`${where}: hakem skoru "${r.remarks}" anlaşılamadı, %50-%50 sayıldı.`);
        results.push({ sec: si, table: r.table, round: r.round, board: r.board, ns: r.ns, ew: r.ew, score: null, given });
        continue;
      }
      const s = nsScore(r.board, r.contract, r.seat, r.result);
      if (s === null) {
        warnings.push(`${where}: "${r.contract} ${r.result}" okunamadı, sayılmadı.`);
        continue;
      }
      results.push({ sec: si, table: r.table, round: r.round, board: r.board, ns: r.ns, ew: r.ew, score: s, given: null });
    }
  });

  const byBoard = new Map<number, Result[]>();
  for (const r of results) byBoard.set(r.board, [...(byBoard.get(r.board) ?? []), r]);
  const boards = [...byBoard.entries()].sort((a, b) => a[0] - b[0]).map(([, all]) => all);

  // Bir board'un puanları; hakem skorları verilen yüzdelerle (K-G, D-B).
  const score = (all: Result[], pct: (r: Result) => [number, number]) => {
    const e = Math.max(field, all.length);
    const real = all.filter((r) => r.score !== null);
    const a = real.length;
    const top = 2 * (e - 1);
    return all.map((r) => {
      if (top <= 0) return { ns: 0, ew: 0, top: 0 }; // board'da tek sonuç var: 0/0
      if (r.score !== null) {
        let mp = 0;
        for (const o of real) if (o !== r) mp += r.score > o.score! ? 2 : r.score === o.score ? 1 : 0;
        if (a < e && a > 0) mp = ((mp + 1) * e) / a - 1; // Neuberg
        return { ns: mp, ew: top - mp, top };
      }
      const [pn, pe] = pct(r);
      return { ns: (pn / 100) * top, ew: (pe / 100) * top, top };
    });
  };

  // İlk tur: gerçek sonuçlarda çiftlerin kendi yüzdesi (A+ / A- için).
  const own = new Map<number, { mp: number; top: number }>();
  const addOwn = (pair: number, mp: number, top: number) => {
    const t = own.get(pair) ?? { mp: 0, top: 0 };
    own.set(pair, { mp: t.mp + mp, top: t.top + top });
  };
  for (const all of boards) {
    const s = score(all, (r) => r.given!);
    all.forEach((r, j) => {
      if (r.given || s[j].top <= 0) return;
      addOwn(r.ns, s[j].ns, s[j].top);
      addOwn(r.ew, s[j].ew, s[j].top);
    });
  }
  const ownPct = (pair: number, given: number) => {
    const o = own.get(pair);
    if ((given !== 60 && given !== 40) || !o || o.top <= 0) return given;
    const p = (100 * o.mp) / o.top;
    return given === 60 ? Math.max(60, p) : Math.min(40, p);
  };

  const totals = new Map<string, { pair: number; dir: "NS" | "EW"; mp: number; top: number; boards: number }>();
  const add = (pair: number, dir: "NS" | "EW", mp: number, top: number) => {
    if (pair <= 0) return;
    const k = `${dir}|${pair}`;
    const t = totals.get(k) ?? { pair, dir, mp: 0, top: 0, boards: 0 };
    t.mp += mp;
    t.top += top;
    t.boards += 1;
    totals.set(k, t);
  };
  for (const all of boards) {
    const s = score(all, (r) => [ownPct(r.ns, r.given![0]), ownPct(r.ew, r.given![1])]);
    all.forEach((r, j) => {
      add(r.ns, "NS", s[j].ns, s[j].top);
      add(r.ew, "EW", s[j].ew, s[j].top);
    });
  }

  // Çiftin başladığı yer (her masanın ilk raundu) ve oyuncu numaraları (raunt 0 kayıtları).
  // Çift numaraları bölümler arasında tekildir (Magic Contest: A 1–14 / 21–34, B 41–53 / 61–73 ...).
  const start = (pair: number, dir: "NS" | "EW"): { si: number; table: number } | null => {
    for (let si = 0; si < sections.length; si++) {
      const rounds = sections[si].rounds;
      const first = new Map<number, number>();
      for (const r of rounds) first.set(r.table, Math.min(first.get(r.table) ?? Infinity, r.round));
      const r = rounds.find((x) => x.round === first.get(x.table) && (dir === "NS" ? x.ns : x.ew) === pair);
      if (r) return { si, table: r.table };
    }
    return null;
  };
  const numbersOf = (pair: number, dir: "NS" | "EW", at: { si: number; table: number } | null) => {
    const seats = dir === "NS" ? ["N", "S"] : ["E", "W"];
    let rows = sections.flatMap((s) => s.players).filter((p) => p.pair === pair && seats.includes(p.seat));
    if (!rows.length && at) rows = sections[at.si].players.filter((p) => p.table === at.table && seats.includes(p.seat));
    return rows
      .sort((x, y) => seats.indexOf(x.seat) - seats.indexOf(y.seat))
      .map((p) => p.number)
      .filter((n) => n.length > 0);
  };

  // Çiftin oynayacağı board sayısı: hareketteki raundlarının board aralıkları (oturan raunt hariç).
  const planned = new Map<string, number>();
  sections.forEach((sec) => {
    for (const r of sec.rounds) {
      if (r.ns <= 0 || r.ew <= 0) continue;
      const n = Math.max(0, (r.high ?? 0) - (r.low ?? 0) + 1);
      planned.set(`NS|${r.ns}`, (planned.get(`NS|${r.ns}`) ?? 0) + n);
      planned.set(`EW|${r.ew}`, (planned.get(`EW|${r.ew}`) ?? 0) + n);
    }
  });

  const single = sections.every((s) => s.winners === 1);
  const list = [...totals.values()].map((t) => ({ ...t, pct: t.top > 0 ? (100 * t.mp) / t.top : 50 }));
  const groups = single ? [list] : (["NS", "EW"] as const).map((d) => list.filter((p) => p.dir === d));

  const pairs: LivePair[] = [];
  for (const g of groups) {
    g.sort((x, y) => round2(y.pct) - round2(x.pct) || x.pair - y.pair);
    g.forEach((p, i) => {
      // Aynı yüzde (2 hane) aynı sırayı paylaşır.
      const rank = i > 0 && round2(g[i - 1].pct) === round2(p.pct) ? pairs[pairs.length - 1].rank : i + 1;
      const at = start(p.pair, p.dir);
      pairs.push({
        id: p.pair, rank, dir: p.dir, section: at ? sections[at.si].letter : "", table: at?.table ?? null,
        mp: Math.round(p.mp * 10) / 10, top: p.top, pct: round2(p.pct), boards: p.boards,
        planned: planned.get(`${p.dir}|${p.pair}`) ?? 0, numbers: numbersOf(p.pair, p.dir, at),
      });
    });
  }

  // İlerleme (tüm gruplar birlikte). Her board'un kaç kez oynanacağı RoundData'daki board aralıklarından çıkar.
  const played = new Map<number, number>();
  for (const r of results) played.set(r.board, (played.get(r.board) ?? 0) + 1);
  const progress: LiveProgress = {
    round: results.reduce((m, r) => Math.max(m, r.round), 0),
    rounds: Math.max(0, ...sections.flatMap((s) => s.rounds.map((r) => r.round))),
    boardsScored: played.size,
    boardsComplete: [...played].filter(([b, n]) => (scheduled.get(b) ?? Infinity) <= n).length,
    boardsTotal: scheduled.size || played.size,
  };

  return { sections: sections.map((s) => s.letter), singleWinner: single, field, results: results.length, pairs, warnings, progress };
}
