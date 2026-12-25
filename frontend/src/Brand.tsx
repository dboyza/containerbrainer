/**
 * The ContainerBrainer mark: a container from the yard, in the yard's own projection.
 * One line forms the ribs of its side and folds like a brain.
 */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <path fill="#ffc21f" d="M0.3 21.09L20.8 31.46L20.8 16.42L0.3 6.05z" />
      <path fill="#b87f00" d="M31.7 25.95L20.8 31.46L20.8 16.42L31.7 10.91z" />
      <path fill="#ffdc78" d="M11.2 0.54L31.7 10.91L20.8 16.42L0.3 6.05z" />
      <path
        fill="none"
        stroke="#d99a10"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.56 3.5L6.14 7.25M17.66 5.57L10.24 9.32M21.76 7.64L14.34 11.39M25.86 9.72L18.44 13.47"
      />
      <path
        fill="none"
        stroke="#fff0c0"
        strokeWidth="0.7"
        strokeLinejoin="round"
        d="M0.56 6.19L20.8 16.42L31.44 11.04M20.8 16.42L20.8 31.16"
      />
      <path
        fill="none"
        stroke="#1c1804"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.65 19.58L2.65 11.26Q2.65 9.95 3.79 10.53L4.68 10.98Q5.81 11.55 5.81 12.85L5.81 19.87Q5.81 21.17 6.95 21.75L7.84 22.2Q8.97 22.77 8.97 21.47L8.97 14.45Q8.97 13.15 10.1 13.72L10.99 14.17Q12.13 14.74 12.13 16.05L12.13 23.06Q12.13 24.37 13.26 24.94L14.15 25.39Q15.28 25.96 15.28 24.66L15.28 17.64Q15.28 16.34 16.42 16.91L17.31 17.36Q18.44 17.94 18.44 19.24L18.44 27.56"
      />
      <path
        fill="none"
        stroke="#1c1804"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28.21 25.91L28.21 14.48M24.29 27.89L24.29 16.46"
      />
    </svg>
  );
}
