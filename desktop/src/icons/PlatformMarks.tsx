import { faAndroid } from "@fortawesome/free-brands-svg-icons/faAndroid";
import { faApple } from "@fortawesome/free-brands-svg-icons/faApple";
import { faLinux } from "@fortawesome/free-brands-svg-icons/faLinux";
import { faWindows } from "@fortawesome/free-brands-svg-icons/faWindows";

function platformMark({ icon: [width, height, , , path], iconName }: typeof faApple) {
  return function PlatformMark({ className }: { className?: string }) {
    return (
      <svg
        aria-hidden="true"
        data-platform-mark={iconName}
        className={className}
        width="1em"
        height="1em"
        viewBox={`0 0 ${width} ${height}`}
        fill="currentColor"
        stroke="none"
      >
        <path d={Array.isArray(path) ? path.join(" ") : path} />
      </svg>
    );
  };
}

export const AppleMark = platformMark(faApple);
export const AndroidMark = platformMark(faAndroid);
export const WindowsMark = platformMark(faWindows);
export const LinuxMark = platformMark(faLinux);
