import type { Metadata, Viewport } from "next";

const siteUrl = "https://www.the-reign-method.com";

export const viewport: Viewport = {
  themeColor: "#260029",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Reign Method | Imene Reign",
    template: "%s | The Reign Method",
  },
  description:
    "The Reign Method d'Imène Reign : mindset, business et Dubaï. La mini-formation « Lance ton business avec l'IA » et la méthode complète en 5 modules.",
  keywords: [
    "Imène Reign",
    "The Reign Method",
    "formation Dubaï",
    "investissement immobilier Dubaï",
    "business digital",
    "mindset entrepreneuriat",
    "formation femmes",
  ],
  authors: [{ name: "Imène Reign" }],
  creator: "Imène Reign",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: "Imène Reign — The Reign Method",
    title:
      "The Reign Method | Formation Imène Reign — Mindset, Business & Immobilier Dubaï",
    description:
      "Mindset, business et Dubaï. Commence par la mini-formation : cahier d'exercices, prompts IA et plan d'action 7 jours.",
    images: [
      {
        url: "/img/imene-portrait-fond-noir.jpg",
        width: 1336,
        height: 2000,
        alt: "Imène Reign présente The Reign Method — formation business et immobilier à Dubaï",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Reign Method | Formation Imène Reign",
    description:
      "Mindset, business et Dubaï. Commence par la mini-formation : cahier d'exercices, prompts IA et plan d'action 7 jours.",
    images: ["/img/imene-portrait-fond-noir.jpg"],
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
