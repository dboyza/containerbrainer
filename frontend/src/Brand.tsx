/** The ContainerBrainer mark: a container's door end, with its locking rods. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="2" fill="#ffc21f" />
      <path d="M2 26h28v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="#a87300" />
      <path
        d="M6.5 6.5h19v17h-19z M16 6.5v17"
        fill="none"
        stroke="#1c1804"
        strokeWidth="2.4"
      />
      <path
        d="M11.2 6.5v17M20.8 6.5v17M11.2 16.5h3M20.8 16.5h-3"
        stroke="#1c1804"
        strokeWidth="1.8"
      />
    </svg>
  );
}
