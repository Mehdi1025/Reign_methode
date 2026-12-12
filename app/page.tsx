// Fallback route — en pratique "/" sert public/index.html via rewrite (next.config + vercel.json).
// (Ancien commentaire Framer : la page est désormais un fichier HTML statique écrit à la main.)
export default function Home() {
  return null;
}
