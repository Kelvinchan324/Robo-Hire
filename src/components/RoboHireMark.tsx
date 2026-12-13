/* Minimalist geometric robot-head mark: Black + Red in Light Mode, White + Red in Dark Mode */
export function RoboHireMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="rh-robot-mark"
    >
      {/* Top red beacon dot */}
      <rect x="21.5" y="4.5" width="5" height="5" rx="1.2" fill="var(--rh-accent, #e11d2e)" />

      {/* Side ear mounts */}
      <rect x="3.5" y="21" width="4" height="10" rx="1.6" fill="currentColor" />
      <rect x="40.5" y="21" width="4" height="10" rx="1.6" fill="currentColor" />

      {/* Clean chamfered octagonal robot head */}
      <path
        d="M14.5 12H33.5L39 17.5V34.5L33.5 40H14.5L9 34.5V17.5L14.5 12Z"
        fill="currentColor"
      />

      {/* Recessed visor cutout */}
      <path
        d="M15.5 21.5H32.5L34.5 23.5V28.5L32.5 30.5H15.5L13.5 28.5V23.5L15.5 21.5Z"
        fill="var(--rh-visor-bg, #ffffff)"
      />

      {/* Crisp dual red robot optic bars */}
      <rect x="17" y="24" width="5.5" height="4" rx="1" fill="var(--rh-accent, #e11d2e)" />
      <rect x="25.5" y="24" width="5.5" height="4" rx="1" fill="var(--rh-accent, #e11d2e)" />
    </svg>
  );
}

/* Clean slanted geometric stencil wordmark: Black + Red (Light) / White + Red (Dark) */
export function RoboHireWordmark({ height = 17 }: { height?: number }) {
  const width = Math.round((height / 28) * 206);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 206 28"
      fill="none"
      aria-hidden="true"
      className="rh-wordmark-svg"
    >
      <g transform="translate(5, 2) skewX(-11)">
        {/* R */}
        <path
          d="M0 0H15.5L20 4.5V10.5L16.5 14H4.8V24H0V0ZM4.8 4.6V9.6H14.5L15.4 8.6V5.6L14.5 4.6H4.8Z"
          fill="currentColor"
        />
        <path d="M11.6 15.2H16.8L21 24H15.2L11.6 15.2Z" fill="var(--rh-accent, #e11d2e)" />

        {/* O */}
        <path
          d="M28.5 0H42.5L47 4.5V19.5L42.5 24H28.5L24 19.5V4.5L28.5 0ZM30.2 4.6L28.8 6V18L30.2 19.4H40.8L42.2 18V6L40.8 4.6H30.2Z"
          fill="currentColor"
        />

        {/* B */}
        <path
          d="M52 0H67.5L71.8 4.2V9.2L68.8 11.8L72.4 14.8V19.8L68 24H52V0ZM56.8 4.4V9.6H65.8L67 8.4V5.6L65.8 4.4H56.8ZM56.8 14V19.6H66.4L67.6 18.4V15.2L66.4 14H56.8Z"
          fill="currentColor"
        />

        {/* O */}
        <path
          d="M81.5 0H95.5L100 4.5V19.5L95.5 24H81.5L77 19.5V4.5L81.5 0ZM83.2 4.6L81.8 6V18L83.2 19.4H93.8L95.2 18V6L93.8 4.6H83.2Z"
          fill="currentColor"
        />

        {/* Red slash hyphen */}
        <path d="M104 9.5H114.5V14.5H104V9.5Z" fill="var(--rh-accent, #e11d2e)" />

        {/* H */}
        <path d="M119 0H123.8V24H119V0ZM134.2 0H139V24H134.2V0Z" fill="currentColor" />
        <path d="M125.4 9.6H132.6V14.4H125.4V9.6Z" fill="var(--rh-accent, #e11d2e)" />

        {/* I */}
        <path d="M144.5 0H149.4V24H144.5V0Z" fill="currentColor" />

        {/* R */}
        <path
          d="M155 0H170.5L175 4.5V10.5L171.5 14H159.8V24H155V0ZM159.8 4.6V9.6H169.5L170.4 8.6V5.6L169.5 4.6H159.8ZM166.6 15.2H171.8L176 24H170.2L166.6 15.2Z"
          fill="currentColor"
        />

        {/* E */}
        <path
          d="M180.5 0H197.5V4.6H185.3V24H180.5V0ZM187 9.6H196V14.2H187V9.6ZM187 19.4H197.5V24H187V19.4Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}
