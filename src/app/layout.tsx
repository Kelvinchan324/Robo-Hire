import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Noto_Sans_TC, Space_Grotesk } from "next/font/google";
import { StructuredData } from "@/components/StructuredData";
import { SITE_CONFIG } from "@/config/site";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

const notoSansTc = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-tc",
  display: "swap",
});

const siteUrl = SITE_CONFIG.domain.replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ROBO-HIRE | Robot Rental for Hong Kong — AIRB",
    template: "%s | ROBO-HIRE by AIRB",
  },
  description:
    "ROBO-HIRE by AIRB (Applied Intelligent Robotics Base · Airb.HK) offers turnkey robot rental in Hong Kong: Unitree Go2 Pro, Microduck Replica, Aloha Mini, SO-101 Robot Arm, and Pupper V3 (developing) with live 1:1 3D MuJoCo simulation and on-site operators.",
  keywords: [
    "AIRB",
    "Applied Intelligent Robotics Base",
    "Airb.HK",
    "Robo-Hire",
    "robot rental Hong Kong",
    "機械人租賃 香港",
    "Unitree Go2 Pro rental Hong Kong",
    "Microduck Replica robot rental",
    "Aloha Mini robot rental",
    "SO-101 robot arm rental",
    "Pupper V3 quadruped robot",
    "school STEAM event robot rental",
    "exhibition robot hire Hong Kong",
    "party robot demonstration Hong Kong",
    "embodied AI robot demo Hong Kong",
  ],
  authors: [{ name: SITE_CONFIG.brandFullName }],
  creator: SITE_CONFIG.brandFullName,
  publisher: SITE_CONFIG.brandFullName,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_HK",
    alternateLocale: ["zh_HK"],
    url: siteUrl,
    siteName: "ROBO-HIRE by AIRB",
    title: "ROBO-HIRE | Robot Rental for Hong Kong — AIRB",
    description:
      "Rent Unitree Go2 Pro, Microduck Replica, Aloha Mini, and SO-101 Robot Arm in Hong Kong, plus Pupper V3 in development. Live 5-robot 3D MuJoCo simulator and custom HKD quotations.",
    images: [
      {
        url: "/images/airb-logo-light.svg",
        width: 512,
        height: 512,
        alt: "ROBO-HIRE by AIRB — Applied Intelligent Robotics Base",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ROBO-HIRE | Robot Rental for Hong Kong — AIRB",
    description:
      "Turnkey robot rentals in Hong Kong by ROBO-HIRE (AIRB — Applied Intelligent Robotics Base · Unitree Go2 Pro · Microduck · Aloha Mini · SO-101 Arm).",
    images: ["/images/airb-logo-light.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EEF3F8" },
    { media: "(prefers-color-scheme: dark)", color: "#070B12" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${notoSansTc.variable}`}
    >
      <head>
        <link rel="preload" href="/images/airb-fleet.webp" as="image" media="(prefers-reduced-motion: no-preference)" />
        <link rel="preload" href="/images/go2-hero.glb" as="fetch" crossOrigin="anonymous" media="(prefers-reduced-motion: no-preference)" />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM Context for Robo-Hire" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('robo-hire-theme')||'system';var d=p==='dark'||(p==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <StructuredData />
        {children}
      </body>
    </html>
  );
}
