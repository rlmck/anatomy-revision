const line = { fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" } as const;

export const Tick = () => (
  <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M4 10.5l4 4 8-9" {...line} />
  </svg>
);
export const Cross = () => (
  <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" {...line} />
  </svg>
);
export const Flag = ({ on }: { on: boolean }) => (
  <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 18V3h10l-2.5 3.5L15 10H5" fill={on ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
  </svg>
);
