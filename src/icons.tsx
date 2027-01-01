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
export const Alert = () => (
  <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 2.6L18 17H2Z M10 8v4.4 M10 14.6v0.2" {...line} stroke-width="1.8" />
  </svg>
);
export const Flag = ({ on }: { on: boolean }) => (
  <svg class="ico" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 18V3h10l-2.5 3.5L15 10H5" fill={on ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
  </svg>
);

const Icon = ({ children }: { children: preact.ComponentChildren }) => (
  <svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    {children}
  </svg>
);
/** A capital and a small letter, for the glossary. */
export const Letters = () => (
  <Icon>
    <path d="M3 18.5L8 5.5l5 13M4.8 14h6.400" />
    <circle cx="17.5" cy="15.2" r="3.3" />
    <path d="M20.8 11.7v6.8" />
  </Icon>
);
/** A bow, for the string tied round a finger to remember something. */
export const Knot = () => (
  <Icon>
    <path d="M12 10.500C9.500 5.500 4 4.500 4 8.500s5 4.500 8 2c3 2.500 8 2 8-2s-5.500-3-8 2M11.500 11.500L7 19.500M12.500 11.500L17 19.500" />
  </Icon>
);
export const Bulb = () => (
  <Icon>
    <path class="glow" d="M9 17.500c0-2.500-3-3.800-3-7.500a6 6 0 0 1 12 0c0 3.700-3 5-3 7.500z" />
    <path d="M10 21h4" />
  </Icon>
);
export const Undo = () => (
  <Icon>
    <path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3" />
  </Icon>
);
export const Refresh = () => (
  <Icon>
    <path d="M19 12a7 7 0 1 1-2.2-5.1M19 3.5V8h-4.5" />
  </Icon>
);
export const Back = () => (
  <Icon>
    <path d="M14.5 5l-7 7 7 7" />
  </Icon>
);
export const Next = () => (
  <Icon>
    <path d="M9.5 5l7 7-7 7" />
  </Icon>
);
export const Search = () => (
  <Icon>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5 5" />
  </Icon>
);
export const Turn = () => (
  <Icon>
    <path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.600 4-8 4" />
    <path d="M14.500 13l-3 3 3 3" />
  </Icon>
);
/** One solid shape among outlines: the part without its neighbours. */
export const Alone = () => (
  <Icon>
    <path d="M12 4c2.600 2.200 3.600 5 3.600 8s-1 5.800-3.600 8c-2.600-2.200-3.600-5-3.600-8s1-5.800 3.600-8z" fill="currentColor" />
    <path d="M5 7c-1.300 3.300-1.300 6.700 0 10M19 7c1.300 3.300 1.300 6.700 0 10" />
  </Icon>
);
export const Nerve = () => (
  <Icon>
    <path d="M12 3v7M12 10c0 4-6 3-6 10M12 10c0 4 6 3 6 10M12 12v8" />
  </Icon>
);
export const Drop = () => (
  <Icon>
    <path d="M12 3.500c3.600 4.500 5.600 7.300 5.600 10.200a5.600 5.600 0 0 1-11.200 0c0-2.900 2-5.700 5.600-10.200z" />
  </Icon>
);
export const Muscle = () => (
  <Icon>
    <path d="M10 2.500v2c-3 2.800-4.200 5-4.200 7.500s1.200 4.700 4.200 7.500v2M14 2.500v2c3 2.800 4.200 5 4.200 7.500s-1.200 4.700-4.200 7.500v2M10.500 8c-.9 2.600-.9 5.400 0 8M13.500 8c.9 2.600.9 5.400 0 8" />
  </Icon>
);
export const Bone = () => (
  <Icon>
    <path d="M8.800 17.600l8.800-8.800a2.500 2.500 0 1 0 3-3.900 2.500 2.500 0 0 0-1.500-1.500 2.500 2.500 0 1 0-3.900 3l-8.800 8.800a2.500 2.500 0 1 0-3 3.900 2.500 2.500 0 0 0 1.500 1.500 2.500 2.500 0 1 0 3.900-3z" />
  </Icon>
);
/** A ball in its socket. */
export const JointIcon = () => (
  <Icon>
    <path d="M13.200 12.600a4.300 4.300 0 1 1 1.900-3.300c0 1 .5 1.600 1.200 2.300l4.700 4.700M13.200 12.600c-.4.900-.1 1.700.6 2.400l5 5M4.200 14.500A8 8 0 0 1 14.500 3" />
  </Icon>
);
export const Book = () => (
  <Icon>
    <path d="M12 6.500c-2-1.500-4.600-2-8-2v13c3.400 0 6 .5 8 2 2-1.500 4.600-2 8-2v-13c-3.400 0-6 .5-8 2zM12 6.500v13" />
  </Icon>
);
/** A stack of layers with those already peeled away left as outlines. */
export const Glass = ({ n, of }: { n: number; of: number }) => (
  <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
    {Array.from({ length: of }, (_, i) => {
      const y = 7 + (i - (of - 1) / 2) * 3.4 + 5;
      return { i, y };
    })
      .reverse()
      .map(({ i, y }) => (
        <path key={i} d={`M12 ${y - 4}l8 4-8 4-8-4z`} fill={i === n ? "currentColor" : "var(--glass, none)"} stroke="currentColor" stroke-width="1.300" stroke-linejoin="round" opacity={i < n ? 0.35 : 1} />
      ))}
  </svg>
);

/* the five tabs */
export const TodayIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.500V12l3 2" />
  </Icon>
);
export const AtlasIcon = () => (
  <Icon>
    <circle cx="12" cy="5" r="2.300" />
    <path d="M12 8.500v6M12 8.500c-2 0-3.600.8-4.600 5.500M12 8.500c2 0 3.600.8 4.600 5.500M12 14.500c-1.500 1.500-2 3.500-2.200 6.500M12 14.500c1.500 1.500 2 3.500 2.200 6.500" />
  </Icon>
);
export const PracticeIcon = () => (
  <Icon>
    <rect x="4" y="8" width="12" height="12" rx="1.500" />
    <path d="M8.500 4.500H18a2 2 0 0 1 2 2V16" />
  </Icon>
);
export const ProgressIcon = () => (
  <Icon>
    <path d="M5 20v-6M12 20V9M19 20V4" />
  </Icon>
);
export const Play = () => (
  <svg class="ico" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <path d="M7.500 4.600v14.800a1 1 0 0 0 1.520.860l12-7.400a1 1 0 0 0 0-1.720l-12-7.400a1 1 0 0 0-1.520.860z" />
  </svg>
);
export const Pause = () => (
  <svg class="ico" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <rect x="6" y="4.500" width="4.200" height="15" rx="1.400" />
    <rect x="13.800" y="4.500" width="4.200" height="15" rx="1.400" />
  </svg>
);

/* The games, by what's done in them. */
export const MatchIcon = () => (
  <Icon>
    <circle cx="5" cy="7" r="2.5" />
    <circle cx="5" cy="17" r="2.5" />
    <circle cx="19" cy="7" r="2.5" />
    <circle cx="19" cy="17" r="2.5" />
    <path d="M7.3 8l9.4 8M7.3 16l9.4-8" />
  </Icon>
);
export const BlitzIcon = () => (
  <Icon>
    <path d="M2.5 12.5l3 3 5.5-7M14 8.5l7 7M21 8.5l-7 7" />
  </Icon>
);
export const SortIcon = () => (
  <Icon>
    <path d="M3 13v6.5h7V13M14 13v6.5h7V13" />
    <circle cx="12" cy="4.5" r="2" />
    <path d="M9.5 6.5L7 9.5M14.5 6.5L17 9.5" />
  </Icon>
);
export const OrderIcon = () => (
  <Icon>
    <path d="M5 4v14M2.5 15.5L5 18.5l2.5-3M11.5 6H15M11.5 12h6M11.5 18h9" />
  </Icon>
);
