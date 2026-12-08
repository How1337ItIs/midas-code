/* oxlint-disable shadcn/no-raw-colors -- Original gem artwork keeps the fixed brand colors of the exported Midas app icons across application themes. */
import { useId, type SVGProps } from "react";

/** Original gem artwork for the unofficial Midas Code fork. */
export function MidasMark(props: SVGProps<SVGSVGElement>) {
  const gradientId = useId();
  return (
    <svg {...props} viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={gradientId} x2=".6" y2="1">
          <stop stopColor="#fff3b0" />
          <stop offset=".45" stopColor="#e6a22e" />
          <stop offset=".55" stopColor="#ffed9d" />
          <stop offset="1" stopColor="#ae5111" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        fill="#390c53"
        stroke={`url(#${gradientId})`}
        strokeWidth="4"
      />
      <path d="m32 10 18 22-18 22-18-22z" fill={`url(#${gradientId})`} />
      <path d="m32 20 10 12-10 12-10-12z" fill="#e51c7c" />
      <path d="m26 28 6-8 10 12H22z" fill="#ff82c0" />
    </svg>
  );
}
