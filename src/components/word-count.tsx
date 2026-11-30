//"4/6 words" under a text box; turns green once the minimum is met
export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function WordCount({ text, min, id }: { text: string; min?: number; id?: string }) {
  const n = countWords(text);
  const ok = min ? n >= min : n > 0;
  return (
    <p id={id} className={`mt-1 text-right text-sm tabular-nums ${ok ? "text-ok" : "text-muted"}`}>
      {min ? `${n}/${min} words` : `${n} ${n === 1 ? "word" : "words"}`}
    </p>
  );
}
