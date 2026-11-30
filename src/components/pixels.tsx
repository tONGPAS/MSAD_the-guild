import type { Pal } from "@/lib/sprites";

//Draws pixel rows as SVG squares, merging runs of the same colour so the DOM stays small
export function Pixels({ rows, pal, x = 0, y = 0 }: { rows: readonly string[]; pal: Pal; x?: number; y?: number }) {
  const out: React.ReactNode[] = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; ) {
      const ch = row[c];
      let e = c + 1;
      while (e < row.length && row[e] === ch) e++;
      if (ch !== "." && pal[ch]) out.push(<rect key={`${r}-${c}`} x={x + c} y={y + r} width={e - c + 0.02} height={1.02} fill={pal[ch]} />);
      c = e;
    }
  });
  return <>{out}</>;
}
