import type { Metadata, Viewport } from "next";
import { DM_Sans, Montserrat } from "next/font/google";
import localFont from "next/font/local";
import Analytics from "./site/Analytics";
import { DESC, TITLE, URL_ } from "./site/seo";
import { THEME_SCRIPT } from "./site/theme";
import "./site/site.css";

const mont = Montserrat({ variable: "--font-mont", subsets: ["latin"] });
const dm = DM_Sans({ variable: "--font-dm", subsets: ["latin"] });
// JetBrains Mono (SIL Open Font License) cut down to letters, digits and < > / #, all the site sets in it: 31 kB became 12
const mono = localFont({ src: "./site/jetbrains-mono.woff2", variable: "--font-mono", weight: "400 800" });

export const metadata: Metadata = {
  metadataBase: new URL(URL_),
  title: TITLE,
  description: DESC,
  applicationName: "Ammar Montaser",
  authors: [{ name: "Ammar Montaser", url: URL_ }],
  creator: "Ammar Montaser",
  alternates: { canonical: "/", types: { "text/plain": "/llms.txt" } },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { title: TITLE, description: DESC, url: "/", siteName: "Ammar Montaser", locale: "en_US", type: "profile", firstName: "Ammar", lastName: "Montaser" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
};

export const viewport: Viewport = { themeColor: "#fff700" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${mont.variable} ${dm.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
