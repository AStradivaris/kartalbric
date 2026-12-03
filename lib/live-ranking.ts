// Canlı (geçici) sıralama: .bws dosyasındaki skorlardan matchpoint ve yüzde hesabı.
//
// Kurallar, kulübün Ekim–Kasım 2026'daki 18 turnuvasında Magic Contest'in kendi sayılarıyla karşılaştırıldı:
//  - Bir board'da her gerçek sonuç, geçtiği her sonuç için 2, eşit olduğu her sonuç için 1 puan alır;
//    maksimum = 2 x (board'daki sonuç sayısı - 1).
//  - Board'da hakem skoru varsa gerçek sonuçlar Neuberg ile ölçeklenir: (puan + 1) x tüm / gerçek - 1.
//  - Hakem skoru ("40%-40%" Remarks'ta) maksimumun o yüzdesi kadar puan alır.
//  - Çiftin yüzdesi = toplam puan / toplam maksimum (oturduğu board'lar sayılmaz).
// Bu dosya hem tarayıcıda (yönetim paneli) hem Node'da (test) çalışır.

export type Seat = "N" | "E" | "S" | "W";

/** .bws dosyasının sıralama için gereken kısmı (bir bölüm). */
export type BwsSection = {
  letter: string;
  winners: number; // 1: tek galip (ortak sıralama), 2: K-G ve D-B ayrı
  rounds: { table: number; round: number; ns: number; ew: number; low?: number; high?: number }[];
  rows: {
    id: number; table: number; round: number; board: number; ns: number; ew: number;
    seat: string; contract: string; result: string; remarks: string; erased: boolean;
  }[];
  players: { table: number; seat: string; number: string; pair: number | null }[];
};

export type LivePair = {
  id: number; rank: number; dir: "NS" | "EW"; table: number | null;
  mp: number; top: number; pct: number; boards: number; numbers: string[];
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
  letter: string; singleWinner: boolean; results: number; pairs: LivePair[]; warnings: string[];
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

type Result = { table: number; round: number; board: number; ns: number; ew: number; score: number | null; adjNs: number; adjEw: number };

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeLiveRanking(sec: BwsSection): LiveRanking {
  const warnings: string[] = [];

  // Her (masa, raunt, board) için geçerli skor: son satır, o satır silme işareti değilse.
  const last = new Map<string, BwsSection["rows"][number]>();
  for (const r of [...sec.rows].sort((a, b) => a.id - b.id)) last.set(`${r.table}|${r.round}|${r.board}`, r);

  const results: Result[] = [];
  for (const r of last.values()) {
    if (r.erased) continue;
    const where = `Masa ${r.table} raunt ${r.round} board ${r.board}`;
    if (r.contract) {
      const s = nsScore(r.board, r.contract, r.seat, r.result);
      if (s === null) {
        warnings.push(`${where}: "${r.contract} ${r.result}" okunamadı, sayılmadı.`);
        continue;
      }
      results.push({ table: r.table, round: r.round, board: r.board, ns: r.ns, ew: r.ew, score: s, adjNs: 0, adjEw: 0 });
    } else {
      // Hakem skoru: kontrat boş, yüzdeler Remarks'ta ("40%-40%", "60%-40%").
      const m = /^\s*(\d{1,3}(?:[.,]\d+)?)\s*%\s*-\s*(\d{1,3}(?:[.,]\d+)?)\s*%\s*$/.exec(r.remarks);
      if (!m) warnings.push(`${where}: hakem skoru "${r.remarks}" anlaşılamadı, %50-%50 sayıldı.`);
      results.push({
        table: r.table, round: r.round, board: r.board, ns: r.ns, ew: r.ew, score: null,
        adjNs: m ? Number(m[1].replace(",", ".")) : 50,
        adjEw: m ? Number(m[2].replace(",", ".")) : 50,
      });
    }
  }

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

  const byBoard = new Map<number, Result[]>();
  for (const r of results) byBoard.set(r.board, [...(byBoard.get(r.board) ?? []), r]);
  for (const all of byBoard.values()) {
    const real = all.filter((r) => r.score !== null);
    const e = all.length, a = real.length;
    const top = 2 * (e - 1);
    for (const r of all) {
      let mpNs: number, mpEw: number;
      if (top <= 0) {
        mpNs = mpEw = 0; // board'da tek sonuç var: 0/0
      } else if (r.score !== null) {
        let mp = 0;
        for (const o of real) if (o !== r) mp += r.score > o.score! ? 2 : r.score === o.score ? 1 : 0;
        if (a < e && a > 0) mp = ((mp + 1) * e) / a - 1; // Neuberg
        mpNs = mp;
        mpEw = top - mp;
      } else {
        mpNs = (r.adjNs / 100) * top;
        mpEw = (r.adjEw / 100) * top;
      }
      add(r.ns, "NS", mpNs, top);
      add(r.ew, "EW", mpEw, top);
    }
  }

  // Çiftin ilk masası (her masanın ilk raundu) ve oyuncu numaraları (raunt 0 kayıtları).
  const firstRound = new Map<number, number>();
  for (const r of sec.rounds) firstRound.set(r.table, Math.min(firstRound.get(r.table) ?? Infinity, r.round));
  const startTable = (pair: number, dir: "NS" | "EW") =>
    sec.rounds.find((r) => r.round === firstRound.get(r.table) && (dir === "NS" ? r.ns : r.ew) === pair)?.table ?? null;
  const numbersOf = (pair: number, dir: "NS" | "EW") => {
    const seats = dir === "NS" ? ["N", "S"] : ["E", "W"];
    let rows = sec.players.filter((p) => p.pair === pair && seats.includes(p.seat));
    if (!rows.length) {
      const t = startTable(pair, dir);
      rows = sec.players.filter((p) => p.table === t && seats.includes(p.seat));
    }
    return rows
      .sort((x, y) => seats.indexOf(x.seat) - seats.indexOf(y.seat))
      .map((p) => p.number)
      .filter((n) => n.length > 0);
  };

  const single = sec.winners === 1;
  const list = [...totals.values()].map((t) => ({ ...t, pct: t.top > 0 ? (100 * t.mp) / t.top : 50 }));
  const groups = single ? [list] : (["NS", "EW"] as const).map((d) => list.filter((p) => p.dir === d));

  const pairs: LivePair[] = [];
  for (const g of groups) {
    g.sort((x, y) => round2(y.pct) - round2(x.pct) || x.pair - y.pair);
    g.forEach((p, i) => {
      // Aynı yüzde (2 hane) aynı sırayı paylaşır.
      const rank = i > 0 && round2(g[i - 1].pct) === round2(p.pct) ? pairs[pairs.length - 1].rank : i + 1;
      pairs.push({
        id: p.pair, rank, dir: p.dir, table: startTable(p.pair, p.dir),
        mp: Math.round(p.mp * 10) / 10, top: p.top, pct: round2(p.pct), boards: p.boards, numbers: numbersOf(p.pair, p.dir),
      });
    });
  }

  // İlerleme. Her board'un kaç kez oynanacağı RoundData'daki board aralıklarından (LowBoard-HighBoard) çıkar.
  const planned = new Map<number, number>();
  for (const r of sec.rounds) {
    if (!r.low || !r.high || r.high < r.low || r.ns <= 0 || r.ew <= 0) continue;
    for (let b = r.low; b <= r.high; b++) planned.set(b, (planned.get(b) ?? 0) + 1);
  }
  const played = new Map<number, number>();
  for (const r of results) played.set(r.board, (played.get(r.board) ?? 0) + 1);
  const progress: LiveProgress = {
    round: results.reduce((m, r) => Math.max(m, r.round), 0),
    rounds: sec.rounds.reduce((m, r) => Math.max(m, r.round), 0),
    boardsScored: played.size,
    boardsComplete: [...played].filter(([b, n]) => (planned.get(b) ?? Infinity) <= n).length,
    boardsTotal: planned.size || played.size,
  };

  return { letter: sec.letter, singleWinner: single, results: results.length, pairs, warnings, progress };
}
