import type { Metadata } from "next";
import localFont from "next/font/local";
import { CANONICAL_ORIGIN } from "@/lib/site";
import { buildOpenGraph, buildTwitter } from "@/lib/og";
import { getOgImageUrl } from "@/sanity/queries";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const sanityOgImage = await getOgImageUrl();
  const fallbackImage = sanityOgImage ?? "/og-default.png";

  const title = "RaffleRadar";
  const description = "Find the best UK prize draws in one place.";

  return {
    metadataBase: new URL(CANONICAL_ORIGIN),
    title,
    description,
    openGraph: buildOpenGraph({
      title,
      description,
      path: "/",
      image: sanityOgImage,
      fallbackImage,
    }),
    twitter: buildTwitter({
      title,
      description,
      image: sanityOgImage,
      fallbackImage,
    }),
    icons: {
      icon: "/favnew.svg",
      shortcut: "/favnew.svg",
    },
  };
}

const inter = localFont({
  src: [
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  variable: "--font-inter",
  fallback: ["system-ui", "sans-serif"],
});

const themeInitScript = `try{const storedTheme=window.localStorage.getItem("theme");const theme=storedTheme==="light"||storedTheme==="dark"?storedTheme:"dark";document.documentElement.classList.toggle("dark",theme==="dark");}catch{document.documentElement.classList.add("dark");}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} font-sans dark`} suppressHydrationWarning>
      <body>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
      </body>
    </html>
  );
}
