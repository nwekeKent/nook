import type { SVGProps } from 'react';

export function NookWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-label="nook"
      fill="none"
      role="img"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
      viewBox="0 0 76 27"
      {...props}
    >
      <path d="M3 24V10M3 16a7 7 0 0 1 14 0v8" />
      <circle cx="31" cy="17" r="7" />
      <circle cx="48" cy="17" r="7" />
      <path d="M60 3v21M70 10l-10 8M63.5 15.5 71 24" />
    </svg>
  );
}
