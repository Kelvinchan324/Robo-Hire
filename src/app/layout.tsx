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
    default: "Robo-Hire | Hong Kong Robot Rental for School STEAM, Exhibitions & Parties",
    template: "%s | Robo-Hire",
  },
  description:
    "Rent Unitree Go2 Pro, Microduck Replica, and Aloha Mini robots in Hong Kong for kindergarten, primary & secondary school STEAM events, exhibitions, and private parties. Instant HKD rental estimator with on-site operator and bilingual STEAM workshop facilitation.",
  keywords: [
    "Robo-Hire",
    "robot rental Hong Kong",
    "機械人租賃 香港",
    "Unitree Go2 Pro rental Hong Kong",
    "Microduck Replica robot rental",
    "Aloha Mini robot rental",
    "Pupper V3 quadruped robot",
    "school STEAM event robot rental",
    "幼稚園 小學 中學 STEAM 機械人租借",
    "exhibition robot hire Hong Kong",
    "party robot demonstration Hong Kong",
    "quadruped robot dog rental",
    "embodied AI robot demo Hong Kong",
  ],
  authors: [{ name: SITE_CONFIG.brandName }],
  creator: SITE_CONFIG.brandName,
  publisher: SITE_CONFIG.brandName,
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
    siteName: SITE_CONFIG.brandName,
    title: "Robo-Hire | Hong Kong Robot Rental for School STEAM, Exhibitions & Parties",
    description:
      "Rent Unitree Go2 Pro, Microduck Replica, and Aloha Mini in Hong Kong, plus Pupper V3 in development. Live 3D MuJoCo simulator, instant HKD quotes, and bilingual STEAM operators.",
    images: [
      {
        url: "/images/robo-hire-logo.jpg",
        width: 1280,
        height: 720,
        alt: "Robo-Hire Hong Kong Robot Rental",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Robo-Hire | Hong Kong Robot Rental (Unitree Go2 Pro · Microduck · Aloha Mini)",
    description:
      "Turnkey robot rentals for kindergarten, primary & secondary school STEAM Days, exhibitions, and parties in Hong Kong.",
    images: ["/images/robo-hire-logo.jpg"],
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
