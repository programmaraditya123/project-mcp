import type { SVGProps } from "react";

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/** Custom SVG Google G emblem for Google-only sign-in buttons. */
export function GoogleIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...rest}>
      <path
        d="M21.805 10.023H12.2v3.955h5.512c-.238 1.274-.962 2.353-2.047 3.076v2.556h3.307c1.936-1.782 3.053-4.407 3.053-7.523 0-.695-.063-1.364-.22-2.064Z"
        fill="#4285F4"
      />
      <path
        d="M12.2 22c2.76 0 5.075-.915 6.767-2.478l-3.307-2.556c-.915.614-2.087.977-3.46.977-2.662 0-4.918-1.797-5.724-4.212H3.06v2.636C4.744 19.713 8.203 22 12.2 22Z"
        fill="#34A853"
      />
      <path
        d="M6.476 13.731A5.95 5.95 0 0 1 6.16 12c0-.601.106-1.186.316-1.731V7.633H3.06A9.996 9.996 0 0 0 2 12c0 1.613.386 3.14 1.06 4.367l3.416-2.636Z"
        fill="#FBBC05"
      />
      <path
        d="M12.2 6.057c1.501 0 2.848.516 3.908 1.529l2.931-2.931C17.27 2.996 14.955 2 12.2 2 8.203 2 4.744 4.287 3.06 7.633l3.416 2.636c.806-2.415 3.062-4.212 5.724-4.212Z"
        fill="#EA4335"
      />
    </svg>
  );
}

/** Gemini/Claude-inspired four-point AI sparkle emblem SVG. */
export function SparkleIcon({ size = 24, className, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...rest}>
      <defs>
        <linearGradient id="mcp-sparkle-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5C12.95 7.45 16.55 11.05 21.5 12C16.55 12.95 12.95 16.55 12 21.5C11.05 16.55 7.45 12.95 2.5 12C7.45 11.05 11.05 7.45 12 2.5Z"
        fill="url(#mcp-sparkle-grad)"
      />
      <circle cx="18.5" cy="5.5" r="1.5" fill="#93c5fd" />
    </svg>
  );
}
