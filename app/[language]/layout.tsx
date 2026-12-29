import { PhrasesProvider } from "@/hooks/use-phrases";
import { getPhrases } from "@/server/language/get-phrases";
import { LANGUAGES } from "@/shared/languages";
import {
  Anek_Devanagari,
  Anek_Kannada,
  Anek_Latin,
  Anek_Tamil,
  Tiro_Devanagari_Hindi,
  Tiro_Kannada,
  Tiro_Tamil,
} from "next/font/google";
import { HideTips } from "@/components/ui/hide-tips";
import { ThemeScript } from "@/components/theme-script";
import { SITE_ADDRESS } from "@/shared/site-address";
import { themeColors } from "@/shared/theme-colors";
import type { Metadata, Viewport } from "next";
import "../globals.css";

// styles/tokens.css uses these fonts by name, so loading them here is enough.
// Kannada and Hindi are fetched only when a page shows them.
const anekLatin = Anek_Latin({ weight: ["400", "500"], subsets: ["latin"] });
const anekTamil = Anek_Tamil({ weight: ["400", "500"], subsets: ["tamil"] });
const anekKannada = Anek_Kannada({ weight: ["400", "500"], subsets: ["kannada"], preload: false });
const anekDevanagari = Anek_Devanagari({
  weight: ["400", "500"],
  subsets: ["devanagari"],
  preload: false,
});
const tiroTamil = Tiro_Tamil({ weight: "400", subsets: ["latin", "tamil"] });
const tiroKannada = Tiro_Kannada({ weight: "400", subsets: ["kannada"], preload: false });
const tiroHindi = Tiro_Devanagari_Hindi({
  weight: "400",
  subsets: ["devanagari"],
  preload: false,
});

// Next.js wants each font kept in a constant. The body still picks its font from the tokens.
const fontClasses = [
  anekLatin,
  anekTamil,
  anekKannada,
  anekDevanagari,
  tiroTamil,
  tiroKannada,
  tiroHindi,
]
  .map((font) => font.className)
  .join(" ");

export function generateStaticParams() {
  return LANGUAGES.map((language) => ({ language }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { app, search } = await getPhrases();

  return {
    metadataBase: new URL(SITE_ADDRESS),
    title: { default: app.name, template: `%s · ${app.name}` },
    description: app.description,
    // Next.js adds each page's own title and description.
    openGraph: {
      type: "website",
      siteName: app.name,
      images: {
        url: "/share-picture.png",
        width: 1200,
        height: 630,
        alt: `${app.name}: ${search.landingTitle}`,
      },
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-contrast: more)", color: themeColors.contrast.surface },
    { media: "(prefers-color-scheme: dark)", color: themeColors.dark.surface },
    { color: themeColors.light.surface },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[language]">) {
  const phrases = await getPhrases();

  return (
    // The theme script sets data-theme before React starts, so the two may differ.
    <html lang={phrases.language} className={fontClasses} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="yn">
        <HideTips />
        <PhrasesProvider phrases={phrases}>{children}</PhrasesProvider>
      </body>
    </html>
  );
}
