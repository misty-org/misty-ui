import type { BotMascotAccessory, BotMascotEyewear } from "@misty-ui/shared/icons/botSprites";

/** `ink` colors an antenna, which stands against whatever is behind the Bot. */
export function MascotAccessory({
  accessory,
  ink = "#ffffff",
}: {
  accessory: BotMascotAccessory;
  ink?: string;
}) {
  switch (accessory) {
    case "antenna":
      return (
        <g stroke={ink} strokeWidth="1.2" fill="none" strokeLinecap="round">
          <line x1="12" y1="3.4" x2="12" y2="1.3" />
          <circle cx="12" cy="1.3" r="1.1" fill={ink} />
        </g>
      );
    case "crown":
      return <path d="M7.5 4.2 8.6 1.5 12 3.2 15.4 1.5 16.5 4.2Z" fill="#f7c948" />;
    case "halo":
      return <ellipse cx="12" cy="2.1" rx="5.2" ry="1.2" fill="none" stroke="#f7c948" strokeWidth="1.2" />;
    case "headphones":
      return (
        <g stroke="#1f2328" strokeWidth="1.4" fill="none">
          <path d="M3.2 12.2a8.8 8.8 0 0 1 17.6 0" />
          <rect x="1.8" y="10.2" width="2.4" height="4.8" rx="1" fill="#1f2328" />
          <rect x="19.8" y="10.2" width="2.4" height="4.8" rx="1" fill="#1f2328" />
        </g>
      );
    case "leaf":
      return <path d="M12 3.4c.4-2.1 2.5-3 4.3-2.5-.3 1.9-1.7 3.2-4.3 2.5Z" fill="#4ade80" />;
    default:
      return null;
  }
}

export function MascotEyewear({ eyewear }: { eyewear: BotMascotEyewear }) {
  switch (eyewear) {
    case "glasses":
      return (
        <g stroke="#18181b" strokeWidth="1.1" fill="rgba(255,255,255,0.22)">
          <rect x="6.3" y="9.8" width="4.8" height="4.2" rx="1.4" />
          <rect x="12.9" y="9.8" width="4.8" height="4.2" rx="1.4" />
          <line x1="11.1" y1="11.8" x2="12.9" y2="11.8" />
        </g>
      );
    case "shades":
      return (
        <g fill="#111214" stroke="#ffffff" strokeWidth="0.6">
          <rect x="6.1" y="9.7" width="5.2" height="4.1" rx="1.3" />
          <rect x="12.7" y="9.7" width="5.2" height="4.1" rx="1.3" />
          <line x1="11.3" y1="11.4" x2="12.7" y2="11.4" strokeWidth="1.1" />
        </g>
      );
    case "visor":
      return (
        <rect
          x="5.5"
          y="9.6"
          width="13"
          height="4.4"
          rx="2.1"
          fill="rgba(17,24,39,0.78)"
          stroke="#93c5fd"
          strokeWidth="0.8"
        />
      );
    case "monocle":
      return (
        <g stroke="#f7c948" strokeWidth="1.1" fill="rgba(255,255,255,0.18)">
          <circle cx="14.7" cy="12" r="2.6" />
          <line x1="17.1" y1="13.4" x2="18.3" y2="17.6" strokeWidth="0.8" />
        </g>
      );
    default:
      return null;
  }
}
