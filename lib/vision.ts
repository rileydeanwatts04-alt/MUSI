import type { Artist, Song } from "./explore";
// Flags: country-flag-icons, MIT licence.
export const CODES = "AC AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET EU FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU IC ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(" ");
const names = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en-GB"], { type: "region" }) : null;
export const country = (c: string) => { try { return names?.of(c) ?? c; } catch { return c; } };
export const COUNTRIES = CODES.map((c) => [c, country(c)] as const).filter(([c, n]) => n !== c).sort((a, b) => a[1].localeCompare(b[1]));
export const flag = (c: string) => `/flags/${c}.svg`;
export type Act = { id: string; country: string; song: string; story: string; by: Artist; poster?: string; newcomer: boolean; mine: boolean; cheers: number; stamp: boolean; live: string | null; club: string | null; out: boolean; award: string | null; video?: string; secs?: number; votes?: number; jury?: number; score?: number; place?: number; through?: boolean };
export type Round = { id: string; kind: "opening" | "semi" | "interval" | "final"; name: string; starts: string; closes: string; results: string; counted: boolean; acts: number; voted: boolean };
export type Show = { id: string; title: string; year: number; rules: string; apply_to: string; reveal_at: string; jury_share: number; qualify: number; status: "on" | "done"; juror: boolean; jury: { id: string; name: string; avatar: string }[]; rounds: Round[]; entries: Act[]; mine: { id: string; country: string; song: string; story: string; background: string; tie: string; status: "sent" | "picked" | "no" | "out" } | null; guess: { winner: string | null; finalists: string[]; points: number | null } | null; guess_until: string; top: { id: string; name: string; avatar: string; points: number }[]; awards: Partial<Record<"winner" | "people" | "newcomer", Act>> };
export type Home = { council: boolean; members: { id: string; name: string; avatar: string }[]; admin: boolean; now: string; show: Show | null };
export type Stage = Omit<Round, "acts"> & { event: string; now: string; vote: string | null; held: boolean; juror: boolean; marks: Record<string, number>; acts: Act[]; guests: Song[] };
export const INTRO = 8; // Seconds of country card before each performance.
// What's happening right now, and what everyone's waiting for next.
export function next(s: Show, now: number): { say: string; at: string | null; what: string; round?: Round } {
  if (s.status === "done") return { say: "We have a champion", at: null, what: "" }; if (now < +new Date(s.apply_to)) return { say: "Applications are open", at: s.apply_to, what: "Applications close in" }; if (now < +new Date(s.reveal_at)) return { say: "The representatives are being chosen", at: s.reveal_at, what: "Country reveal in" };
  for (const r of s.rounds) { const vote = r.kind === "semi" || r.kind === "final"; if (now < +new Date(r.starts)) return { say: `${r.name} is next`, at: r.starts, what: `${r.name} starts in`, round: r }; if (now < +new Date(r.closes)) return { say: vote ? `${r.name}: voting’s open` : `${r.name} is on now`, at: r.closes, what: vote ? "Voting closes in" : "Ends in", round: r }; if (vote && !r.counted) return { say: "The votes are being counted", at: r.results, what: "Results in", round: r }; }
  return { say: "That’s all the shows", at: null, what: "" };
}
export const AWARDS = { winner: "World Champion", people: "People’s Choice", newcomer: "Best Newcomer" } as const;
export const RULES = `1. Each country has one representative. You can represent a country if you were born there, live there, are a national of it, or have a parent from there. We may ask you to show this before you're confirmed.
2. You must be 18 or over, with your own Musi account. Judges, the musiVISION Council and the Musi team can't compete. The council and the Musi team choose each country's representative.
3. Your song must be your own work, or you must have permission to perform it. It can be up to 3 minutes long.
4. One vote for each account in each round. You can change your vote until voting closes. You can't vote for yourself.
5. To vote, you need a confirmed email and to have joined Musi before the round started.
6. Votes that look automated are set aside and checked by the Musi team. The team can see who cast them, but not who they were for.
7. Nobody can see the totals until results time, including the Musi team.
8. Scores are worked out automatically out of 100, from the public vote and the judges' marks, using the split shown on this page. If scores are level, the act with more public votes goes ahead.
9. Buying, selling or faking votes means you're out.`;
