/** Drawings that show how bad an injury is. `at` is the grade being looked at, from 0. */
const DRAWN: Record<string, { label: string[]; draw: (at: number) => preact.ComponentChildren }> = {
  fibres: {
    label: ["Every strand is in one piece", "Some of the strands have torn", "All the strands have torn, and the ends have pulled apart"],
    draw: (at) => (
      <>
        <path class="bony" d="M-10 -10 H54 C70 18 70 42 66 60 C70 84 70 108 54 134 H-10 Z" />
        <path class="bony" d="M330 -10 H266 C250 18 250 42 254 60 C250 84 250 108 266 134 H330 Z" />
        {Array.from({ length: 9 }, (_, i) => {
          const y = 26 + i * 9;
          const torn = at === 2 || (at === 1 && i < 4);
          const sag = (i - 4) * 1.6;
          if (!torn) return <path key={i} class="strand" d={`M62 ${y} C110 ${y + sag} 210 ${y + sag} 258 ${y}`} />;
          const back = at === 2 ? 26 : 12;
          const fray = ((i * 7) % 5) * 5;
          return (
            <g key={i}>
              <path class="strand torn" d={`M62 ${y} C90 ${y + sag} 112 ${y + sag} ${152 - back - fray} ${y + sag * 2.2}`} />
              <path class="strand torn" d={`M258 ${y} C230 ${y + sag} 208 ${y + sag} ${168 + back + ((i * 3) % 5) * 5} ${y + sag * 2.2}`} />
            </g>
          );
        })}
      </>
    ),
  },
  slide: {
    label: ["The tibia has slid forwards a little", "The tibia has slid clearly forwards", "The tibia has slid a long way forwards"],
    draw: (at) => {
      const by = [12, 26, 44][at]!;
      return (
        <>
          <path class="bony" d="M124 -10 V26 C112 40 112 58 130 62 H196 C214 58 214 40 200 26 V-10 Z" />
          <path class="ghost" d="M120 72 H204 C208 84 200 92 194 98 V140 H132 V98 C126 92 116 84 120 72 Z" />
          <path class="bony moved" style={{ transform: `translateX(${-by}px)` }} d="M120 72 H204 C208 84 200 92 194 98 V140 H132 V98 C126 92 116 84 120 72 Z" />
          <path class="arrow" d={`M178 112 H${132 - by} m8 -6 l-8 6 l8 6`} />
          <text x="30" y="24">
            Front
          </text>
          <text x="290" y="24" text-anchor="end">
            Back
          </text>
        </>
      );
    },
  },
  gap: {
    label: ["The gap in the joint is nearly normal", "There are small bony spurs, and the gap is a little narrower", "The gap is clearly narrower, with spurs", "There's almost no gap, with large spurs"],
    draw: (at) => {
      const gap = [20, 15, 9, 2][at]!;
      const spur = [2, 8, 12, 20][at]!;
      const top = 62 - gap / 2;
      const low = 62 + gap / 2;
      return (
        <>
          <path class="bony" d={`M118 -10 C116 10 96 14 ${92 - spur} ${top - 4} C100 ${top + 2} 146 ${top + 2} 160 ${top - 8} C174 ${top + 2} 220 ${top + 2} ${228 + spur} ${top - 4} C224 14 204 10 202 -10 Z`} />
          <path class="bony" d={`M120 140 C120 104 100 98 ${92 - spur} ${low + 3} C120 ${low - 1} 146 ${low} 160 ${low - 4} C174 ${low} 200 ${low - 1} ${228 + spur} ${low + 3} C220 98 200 104 200 140 Z`} />
        </>
      );
    },
  },
};

export function GradeDrawing({ fig, at }: { fig: string; at: number }) {
  const { label, draw } = DRAWN[fig]!;
  return (
    <svg class={`grade-drawing ${fig}`} viewBox="0 0 320 124" role="img" aria-label={label[at]}>
      {draw(at)}
    </svg>
  );
}
