/** Asian-format block markers — matches production mention-kit icons. */

export function AsianActionMarker() {
  return (
    <svg
      width="12"
      height="14"
      viewBox="0 0 12 14"
      fill="none"
      className="inline-block"
      aria-hidden
    >
      <path
        d="M6 2.67 L11 11.33 L1 11.33 Z"
        stroke="var(--muted-foreground)"
        strokeOpacity={0.48}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function AsianDialogueMarker() {
  return (
    <svg
      width="10"
      height="12"
      viewBox="0 0 10 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="inline-block"
      aria-hidden
    >
      <path
        d="M 0.75 0 L 0.75 8.75 Q 0.75 11.25 3.25 11.25 L 10 11.25"
        stroke="var(--muted-foreground)"
        strokeOpacity={0.48}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
