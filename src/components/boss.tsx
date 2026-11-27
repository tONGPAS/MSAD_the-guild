//A boss is a glitched cousin of Bit: same blob, angrier, with horns and a crack per bug left.
//mood "hit" shakes it once; "defeated" flattens it with X eyes.
export function BossSprite({ size = 120, mood = "idle", hp = 1 }: { size?: number; mood?: "idle" | "hit" | "defeated"; hp?: number }) {
  const down = mood === "defeated";
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" role="img" aria-label={down ? "The boss, defeated" : "The boss"} className={`shrink-0 overflow-visible ${mood === "hit" ? "boss-hit" : down ? "" : "boss-idle"}`}>
      <defs>
        <radialGradient id="bossBody" cx="40%" cy="30%" r="75%">
          <stop offset="0" stopColor="#d65a6a" />
          <stop offset="0.55" stopColor="#8f1d2e" />
          <stop offset="1" stopColor="#4d0c18" />
        </radialGradient>
      </defs>
      <ellipse cx="80" cy="146" rx="58" ry="7" fill="#000" opacity="0.18" />
      <g transform={down ? "translate(80 141) scale(1.15 0.55) translate(-80 -141)" : undefined}>
        {!down && (
          <>
            <path d="M46 62 L34 26 L62 52 Z" fill="#f2c33d" stroke="#7d5a05" strokeWidth="3" strokeLinejoin="round" />
            <path d="M114 62 L126 26 L98 52 Z" fill="#f2c33d" stroke="#7d5a05" strokeWidth="3" strokeLinejoin="round" />
          </>
        )}
        <path d="M22 128 C16 96 36 52 80 50 C124 52 144 96 138 128 C137 137 126 141 80 141 C34 141 23 137 22 128 Z" fill="url(#bossBody)" stroke="#3a0812" strokeWidth="4" />
        <path d="M44 84 C50 70 64 62 80 62" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
        {down ? (
          <g stroke="#1a0408" strokeWidth="5" strokeLinecap="round">
            <path d="M52 86 L66 100 M66 86 L52 100" />
            <path d="M94 86 L108 100 M108 86 L94 100" />
          </g>
        ) : (
          <>
            <path d="M48 82 L70 90" stroke="#1a0408" strokeWidth="5" strokeLinecap="round" />
            <path d="M112 82 L90 90" stroke="#1a0408" strokeWidth="5" strokeLinecap="round" />
            <circle cx="60" cy="98" r="8" fill="#ffe27a" />
            <circle cx="100" cy="98" r="8" fill="#ffe27a" />
            <circle cx="61" cy="99" r="3.5" fill="#1a0408" />
            <circle cx="99" cy="99" r="3.5" fill="#1a0408" />
            <path d="M62 120 L68 114 L74 120 L80 114 L86 120 L92 114 L98 120" fill="none" stroke="#1a0408" strokeWidth="4" strokeLinejoin="round" />
          </>
        )}
        {/*Cracks appear as HP drops*/}
        {hp < 0.75 && <path d="M118 74 L110 84 L116 90 L108 102" fill="none" stroke="#2a050c" strokeWidth="3" strokeLinecap="round" />}
        {hp < 0.5 && <path d="M38 104 L48 110 L42 118" fill="none" stroke="#2a050c" strokeWidth="3" strokeLinecap="round" />}
        {hp < 0.25 && <path d="M80 54 L76 64 L84 70" fill="none" stroke="#2a050c" strokeWidth="3" strokeLinecap="round" />}
      </g>
    </svg>
  );
}

//The boss's health: one chunk per planted bug, so every hit visibly takes a piece
export function BossHp({ total, found, compact }: { total: number; found: number; compact?: boolean }) {
  const left = Math.max(0, total - found);
  return (
    <div>
      <div className={`mb-1 flex items-baseline justify-between ${compact ? "text-sm" : ""}`}>
        <span className="font-bold">{left === 0 ? "Defeated" : "Boss HP"}</span>
        <span className="font-pixel text-lg">{left}/{total}</span>
      </div>
      <div className="flex gap-1" role="meter" aria-valuenow={left} aria-valuemin={0} aria-valuemax={total} aria-label={`Boss HP: ${left} of ${total} bugs left`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-4 flex-1 rounded-full border-2 ${i < left ? "border-danger/60 bg-danger" : "border-line bg-sunken"}`} />
        ))}
      </div>
    </div>
  );
}
