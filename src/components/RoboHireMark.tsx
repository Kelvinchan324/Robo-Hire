/* Official AIRB hexagonal robot-head vector mark (faithful redraw of airb-logo-light/dark.png):
   - Top stepped crown + thick antenna ("A" outline)
   - Bold crimson-red center bar ("I")
   - Left face ("R") + Right face ("B") with matching red eyes & transparent pupils, crisp gaps, zero circuit traces
   - Black/Red in Light Mode, White/Red in Dark Mode */
export function RoboHireMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className="rh-robot-mark"
    >
      {/* Top Antenna Ring (hollow center via evenodd) & Thick Stem */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M50 8.2A4.3 4.3 0 1 0 50 16.8A4.3 4.3 0 1 0 50 8.2ZM50 10.3A2.2 2.2 0 1 1 50 14.7A2.2 2.2 0 1 1 50 10.3Z"
        fill="currentColor"
      />
      <rect x="48.4" y="15.8" width="3.2" height="10.2" fill="currentColor" />

      {/* Stepped Hexagonal Crown ("A" roof) + Left "R" Face & Chin + Right "B" Face */}
      {/* 1. Crown + Left R top & loop + R leg to center chin */}
      <path
        d="M50 24.6L64.6 27.2L70.0 36.7L84.4 40.0V56.8H78.6V58.6H84.4V60.6H76.5V56.2C76.5 52.8 73.9 51.6 69.8 51.6C65.4 51.6 62.9 54.0 62.9 58.6V62.4H71.2C72.7 62.4 73.7 61.9 74.6 61.1L78.4 63.4C79.7 64.9 80.4 66.8 80.4 69.2C80.4 74.0 77.6 77.0 70.6 80.5V73.4C73.6 71.7 74.6 70.2 74.6 68.3H62.9V77.0L65.1 75.9V83.1L56.8 87.3V57.2C56.8 49.4 61.7 46.0 69.8 46.0C73.2 46.0 76.1 46.7 78.2 48.0V45.0L65.8 42.1L60.6 33.0L50 30.8L39.4 33.0L34.2 42.1L21.8 45.0V46.2H31.0C39.2 46.2 43.2 50.8 43.2 57.1C43.2 62.4 40.1 66.4 35.2 68.0L41.4 79.4L50 83.7L54.6 81.4V88.2L50 90.5L36.7 83.8L28.2 68.4H25.7V69.3C25.7 71.4 26.8 73.5 29.0 75.4L33.1 82.0L23.4 76.2C20.5 74.3 19.6 71.4 19.6 67.6V62.4H30.6C35.2 62.4 37.2 60.2 37.2 57.1C37.2 53.9 35.2 51.8 30.6 51.8H15.6V40.0L30.0 36.7L35.4 27.2L50 24.6Z"
        fill="currentColor"
      />

      {/* Lower-right B vertical stencil bar between the two clean gaps */}
      <path d="M66.7 75.1L69.0 74.0V81.3L66.7 82.4V75.1Z" fill="currentColor" />

      {/* Left Ear Bracket (clean sharp C-notch) */}
      <path d="M15.6 54.4H23.4V60.0H15.6V58.1H21.4V56.3H15.6V54.4Z" fill="currentColor" />

      {/* Center Bold Crimson-Red "I" Pillar */}
      <rect
        x="47.0"
        y="35.6"
        width="6.0"
        height="42.0"
        rx="0.7"
        fill="var(--rh-accent, #E31B23)"
      />

      {/* Left & Right Red Eyes with Crisp Hollow Pupils (evenodd) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M30.2 53.7A3.5 3.5 0 1 0 30.2 60.7A3.5 3.5 0 1 0 30.2 53.7ZM30.2 56.25A0.95 0.95 0 1 1 30.2 58.15A0.95 0.95 0 1 1 30.2 56.25Z"
        fill="var(--rh-accent, #E31B23)"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M69.8 53.7A3.5 3.5 0 1 0 69.8 60.7A3.5 3.5 0 1 0 69.8 53.7ZM69.8 56.25A0.95 0.95 0 1 1 69.8 58.15A0.95 0.95 0 1 1 69.8 56.25Z"
        fill="var(--rh-accent, #E31B23)"
      />
    </svg>
  );
}

/* Clean slanted geometric stencil wordmark for AIRB */
export function RoboHireWordmark({ height = 17 }: { height?: number }) {
  const width = Math.round((height / 28) * 108);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 108 28"
      fill="none"
      aria-hidden="true"
      className="rh-wordmark-svg"
    >
      <g transform="translate(5, 2) skewX(-11)">
        {/* A */}
        <path
          d="M9.6 0H15.4L23.4 24H18.0L16.4 18.8H8.6L7.0 24H1.6L9.6 0ZM12.5 5.6L9.9 14.2H15.1L12.5 5.6Z"
          fill="currentColor"
        />
        {/* I — signature red pillar */}
        <path d="M29.6 0H35.2V24H29.6V0Z" fill="var(--rh-accent, #E31B23)" />
        {/* R */}
        <path
          d="M42.2 0H57.8L62.2 4.5V10.5L58.8 14H47.0V24H42.2V0ZM47.0 4.6V9.6H56.6L57.6 8.6V5.6L56.6 4.6H47.0Z"
          fill="currentColor"
        />
        <path d="M53.8 15.2H59.0L63.2 24H57.4L53.8 15.2Z" fill="var(--rh-accent, #E31B23)" />
        {/* B */}
        <path
          d="M68.6 0H84.2L88.5 4.2V9.2L85.5 11.8L89.1 14.8V19.8L84.7 24H68.6V0ZM73.4 4.4V9.6H82.4L83.6 8.4V5.6L82.4 4.4H73.4ZM73.4 14V19.6H83.0L84.2 18.4V15.2L83.0 14H73.4Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}
