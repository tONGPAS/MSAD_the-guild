//Pixel art for the Guild's cast. Each sprite is rows of characters; each character is one pixel,
//looked up in a palette ("." is see-through). Symmetric sprites store only the left half.
export type Pal = Record<string, string>;
const M = (rows: string[]) => rows.map((r) => r + [...r].reverse().join(""));

export const BIT_PAL: Pal = { o: "#1a1236", C: "#cffafe", c: "#22d3ee", d: "#0e7490", w: "#ffffff", k: "#0b1020", p: "#f472b6", S: "#e2e8f0", s: "#94a3b8", t: "#475569", g: "#f59e0b", G: "#fde047", r: "#ef4444", v: "#a78bfa", V: "#6d4aff", e: "#d6d3d1" };

//Bit's slime body, 16 wide, drawn from y=7
export const BIT_BODY = M(["......oo", "....oocc", "...oCCcc", "..oCCccc", "..occccc", ".occcccc", ".occcccc", "occcwwcc", "occcwkcc", "occppccc", "occcccco", "occccccc", "odcccccc", "oddddddd", ".ooooooo"]);
//Eyes: left-half columns 3..5 on rows 14..15, mirrored onto the right eye
export const BIT_EYES = { idle: ["cww", "cwk"], wave: ["ckc", "kck"], cheer: ["ckc", "kck"], think: ["cwk", "cww"], alert: ["www", "wkw"], sleep: ["ccc", "kkk"] } as const;

//What Bit wears at each Guild stage (CR-02): eggshell, squire's kettle helm, knight's plumed helm, champion's crown
const HELM = ["......oo", "....ooSS", "...oSSss", "..oSssss", "..osssss", "..oggggg", "ooSSSSSS", "otttttto"];
export const BIT_HEAD: { y: number; rows: string[]; plume?: string[] }[] = [
  { y: 5, rows: M(["...o.o.o", "..owowow", "..owwwww", ".owewwww", ".oeeeeee", ".ooooooo"]) },
  { y: 4, rows: M(HELM.map((r) => r.slice(0, 8))) },
  { y: 4, rows: M(HELM.map((r, i) => (i === 5 ? "..oGgggg" : r).slice(0, 8))), plume: ["..........ooo...", ".........ovvvo..", "........ovVvo...", ".......ovVo.....", ".......ovo......"] },
  { y: 3, rows: M(["...G...G", "..oGo.oG", "..oGGoGg", "..ogGGgr", "..oggggr", "..oooooo"]) },
];

export type BossKind = "dragon" | "ogre" | "beetle";
//Each boss is a C bug turned monster. glitch: [x, y, colour] pixels drawn on top, the bug's "tell".
export const BOSSES: Record<BossKind, { pal: Pal; rows: string[]; glitch: [number, number, string][]; eyes: [number, number][] }> = {
  //Segfault: chunks of its memory have torn off and drift around it
  dragon: {
    pal: { o: "#1a0b14", m: "#be123c", R: "#ff6b8b", r: "#e11d48", d: "#7f1236", t: "#e2e8f0", T: "#94a3b8", g: "#fde047", k: "#0b1020", w: "#ffffff", x: "#22d3ee", X: "#cffafe" },
    rows: M(["o.....o.....", "do....to....", "ddo...tTo...", "dddo..otTooo", "ddddo.oRRRRR", "dmddooRRrrrr", "dmmdoRrrrrrr", "dmmdoRrddrrr", "dmmdoRggkrrr", "dmmdoRrrrrrr", ".dmdoRrrrrrr", "..ddooRrrrrr", "...d.oRrrrrr", ".....oRrrkrr", ".....oRrrrrr", ".....okwkwkw", ".....oRkkkkk", "......oRRRRR", ".......ooooo"]),
    glitch: [[22, 2, "x"], [23, 1, "X"], [21, 4, "x"], [18, 11, "x"], [19, 11, "x"], [20, 12, "X"], [1, 13, "x"], [0, 14, "X"], [16, 7, "."], [17, 7, "."], [15, 6, "x"], [2, 16, "x"]],
    eyes: [[6, 8], [7, 8], [16, 8], [17, 8]],
  },
  //Off by one: its right eye sits one row lower than its left
  ogre: {
    pal: { o: "#0f1d10", N: "#bef264", n: "#65a30d", D: "#365314", w: "#fefce8", g: "#fde047", k: "#0b1020" },
    rows: M(["....oooooooo", "...oNNNNNNNN", "..oNnnnnnnnn", "..oNnnnnnnnn", "ooNnnnnnnnnn", "oNoNnDDDDDDD", "oNoNnnwkwnnn", "ooNnnnnnnnnn", "..oNnnnnnnDD", "..oNnnnnnnDD", "..oNnnnnnnnn", "..oNnwnnnnnn", "..oNnwDDDDDD", "..oNnnnnnnnn", "...oNnnnnnnn", "....oDDDDDDD", ".....ooooooo"]),
    glitch: [[14, 6, "n"], [15, 6, "n"], [16, 6, "n"], [14, 7, "w"], [15, 7, "k"], [16, 7, "w"]],
    eyes: [[6, 6], [7, 6], [8, 6], [14, 7], [15, 7], [16, 7]],
  },
  //The Null Beetle: any boss the Guild Master builds without a named monster
  beetle: {
    pal: { o: "#140f24", V: "#6d4aff", v: "#a78bfa", r: "#e11d48", R: "#ff6b8b", g: "#fde047", k: "#0b1020", x: "#22d3ee" },
    rows: M(["...o........", "....o.......", ".....o..oooo", "......ooVVVV", ".....oVvVVVV", ".....oVgkVVV", "..o..oVVVVVV", "...o.ooooooo", "...orRRrrrro", "o.orRrrrrrro", ".oorrxrrrrro", "..orrrxxrrro", "ooorrrrxrrro", "..orrrrrrrro", "..orrrrrrrro", "o.orrrrrrrro", ".o.orrrrrrro", "....orrrrrro", ".....ooooooo"]),
    glitch: [],
    eyes: [[7, 5], [8, 5], [15, 5], [16, 5]],
  },
};
export const bossKind = (title: string): BossKind => (/dragon|segfault/i.test(title) ? "dragon" : /ogre|average/i.test(title) ? "ogre" : "beetle");

export const SHIELD = M(["ooooooo", "oFFFFFF", "oFfffff", "offffff", "offffff", "offffff", "offffff", "offffff", "offffff", "offffff", ".offfff", ".offfff", "..offff", "...offf", "....off", ".....oo"]);

//One sword, re-forged at every rank: wood, iron, steel, enchanted, legendary
export const SWORD = ["..........oo", ".........oBo", "........oBbo", ".......oBbo.", "......oBbo..", ".oo..oBbo...", ".ogooBbo....", "..oghbo.....", "...oHgo.....", "..oHo.go....", ".oHo...oo...", "opo.........", ".o.........."];
export const SWORD_TIERS: (Pal & { glow?: string })[] = [
  { B: "#e7c9a0", b: "#a16207", g: "#78350f", h: "#78350f", H: "#57301a", p: "#a16207", o: "#1a1236" },
  { B: "#e2e8f0", b: "#94a3b8", g: "#64748b", h: "#475569", H: "#7c4a1e", p: "#94a3b8", o: "#1a1236" },
  { B: "#ffffff", b: "#cbd5e1", g: "#f59e0b", h: "#f59e0b", H: "#1e3a8a", p: "#f59e0b", o: "#1a1236" },
  { B: "#cffafe", b: "#22d3ee", g: "#f59e0b", h: "#fde047", H: "#4c1d95", p: "#22d3ee", o: "#1a1236", glow: "glow-cyan" },
  { B: "#ede9fe", b: "#a78bfa", g: "#fde047", h: "#fde047", H: "#2e1065", p: "#fde047", o: "#1a1236", glow: "glow-violet" },
];

export const CROWN = M(["...G...G", "..oGo.oG", "..oGGoGg", "..ogGGgr", "..oggggr", "..oooooo"]);
export const CROWN_PAL: Pal = { o: "#1a1236", G: "#fde047", g: "#f59e0b", r: "#ef4444" };
export const MARK = M(["gggggg", "oooooo", "oVVVVV", "oVVVVV", "oVVxVV", "oVxVVV", "oxVVVV", "oVxVVV", "oVVxVV", "oVVVVV", "oVVVVV", "oVVVoo", "oVVo..", "ooo..."]);
export const MARK_PAL: Pal = { g: "#fde047", o: "#1a1236", V: "#6d4aff", x: "#a5f3fc" };

//Paint rows onto a grid (later layers win), so poses and gear can be stacked on the body
export function stack(w: number, h: number, layers: { rows: readonly string[]; x?: number; y?: number }[]) {
  const g = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const { rows, x = 0, y = 0 } of layers)
    rows.forEach((row, i) => [...row].forEach((ch, j) => { if (ch !== "." && g[y + i]?.[x + j] !== undefined) g[y + i][x + j] = ch; }));
  return g.map((r) => r.join(""));
}
