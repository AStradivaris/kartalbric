// Bridgemate .bws (Access/Jet) dosyasını okuyup bölüm bölüm sıralama girdisine çevirir.
// mdb-reader tarayıcıda da çalışır; yönetim paneli dosyayı kulüp bilgisayarından okur.

import MDBReader from "mdb-reader";
import { Buffer as BufferPolyfill } from "buffer";
import type { BwsSection } from "./live-ranking";

// mdb-reader'ın tarayıcı sürümü global Buffer bekler; Next.js bunu eklemez.
const BufferImpl: typeof BufferPolyfill = (globalThis as { Buffer?: typeof BufferPolyfill }).Buffer ?? BufferPolyfill;
(globalThis as { Buffer?: typeof BufferPolyfill }).Buffer ??= BufferPolyfill;

type Row = Record<string, unknown>;

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0) || 0);
const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v)).trim();

export type BwsFile = { sessionName: string; sessionGuid: string; sections: BwsSection[] };

export function readBws(bytes: Uint8Array): BwsFile {
  const reader = new MDBReader(BufferImpl.from(bytes.buffer, bytes.byteOffset, bytes.byteLength) as never);
  const table = (name: string): Row[] => (reader.getTableNames().includes(name) ? (reader.getTable(name).getData() as Row[]) : []);

  const session = table("Session")[0] ?? {};
  const sections = table("Section");
  const rounds = table("RoundData");
  const received = table("ReceivedData");
  // Raunt 0: oyun başlamadan girilen numaralar (Round kolonu olmayan eski dosyalarda hepsi).
  const players = table("PlayerNumbers").filter((p) => !("Round" in p) || num(p.Round) === 0);

  return {
    sessionName: str(session.Name),
    sessionGuid: str(session.GUID),
    sections: sections.map((s) => {
      const id = num(s.ID);
      return {
        letter: str(s.Letter),
        winners: num(s.Winners) || 2,
        rounds: rounds
          .filter((r) => num(r.Section) === id)
          .map((r) => ({
            table: num(r.Table), round: num(r.Round), ns: num(r.NSPair), ew: num(r.EWPair),
            low: num(r.LowBoard), high: num(r.HighBoard),
          })),
        rows: received
          .filter((r) => num(r.Section) === id)
          .map((r) => ({
            id: num(r.ID), table: num(r.Table), round: num(r.Round), board: num(r.Board),
            ns: num(r.PairNS), ew: num(r.PairEW), seat: str(r["NS/EW"]),
            contract: str(r.Contract), result: str(r.Result), remarks: str(r.Remarks), erased: r.Erased === true,
          })),
        players: players
          .filter((p) => num(p.Section) === id)
          .map((p) => ({
            table: num(p.Table), seat: str(p.Direction).toUpperCase(), number: str(p.Number),
            pair: p.custom_PairNumber === null || p.custom_PairNumber === undefined ? null : num(p.custom_PairNumber),
          })),
      };
    }),
  };
}
