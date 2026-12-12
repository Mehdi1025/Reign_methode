import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  trailingSlash: false,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: [
        // Accueil : nouvelle page HTML/CSS/JS (public/index.html). L'ancienne page Framer est dans _archive_framer/.
        { source: "/", destination: "/index.html" },
        // Mentions légales et confidentialité (lien du formulaire « Liste d'attente » et du pied de page)
        { source: "/mentions-legales", destination: "/mentions-legales.html" },
      ],
    };
  },
};

export default nextConfig;
