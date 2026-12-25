import type { Metadata } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Hani Fayed | QA Engineer", template: "%s | Hani Fayed" },
  description:
    "Hani Fayed, QA engineer. I test web, mobile and API products, and build automated test suites that catch problems before release.",
  openGraph: { type: "website", siteName: "Hani Fayed", locale: "en" },
  twitter: { card: "summary_large_image" },
  // Served by app/favicon.ico/route.ts: the icon set on the dashboard, or the default.
  icons: { icon: "/favicon.ico" },
};

// Runs before the page paints, so a visitor who chose dark never sees a flash of light.
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
