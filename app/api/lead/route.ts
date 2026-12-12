/* =====================================================================
   POST /api/lead — inscription à la liste d'attente The Reign Method,
   envoyée dans Systeme.io (fonction serveur Vercel) : contact + tag « liste-attente-reign ».

   Variables d'environnement (Vercel > Settings > Environment Variables) :
     SYSTEME_API_KEY   la clé API publique Systeme.io (secrète). Absente = MODE TEST : rien n'est envoyé.
     SYSTEME_TAG       facultatif : nom du tag (« liste-attente-reign » par défaut, créé automatiquement s'il n'existe pas)
   ===================================================================== */
import { NextResponse } from 'next/server';
import { inscrire, TAG, type Inscription } from '@/lib/lead/systeme';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const env = (k: string, defaut = '') => (process.env[k] || defaut).trim();
const json = (corps: object, statut = 200) => NextResponse.json(corps, { status: statut, headers: { 'cache-control': 'no-store' } });

// Origines autorisées : le site, les aperçus Vercel et l'ordinateur en local
function origineOk(req: Request): boolean {
  const o = req.headers.get('origin');
  if (!o) return true;
  try {
    const h = new URL(o).hostname;
    return h === 'the-reign-method.com' || h === 'www.the-reign-method.com' || h.endsWith('.vercel.app') || h === 'localhost' || h === '127.0.0.1';
  } catch { return false; }
}

// Limites simples (par instance du serveur) : 6 envois / 10 min par adresse IP, pas deux fois le même e-mail en 15 min
const parIp = new Map<string, number[]>();
const derniersEmails = new Map<string, number>();
function tropDeDemandes(ip: string): boolean {
  const t = Date.now();
  const l = (parIp.get(ip) || []).filter((x) => t - x < 10 * 60000);
  l.push(t);
  parIp.set(ip, l);
  if (parIp.size > 5000) parIp.clear();
  return l.length > 6;
}
function dejaRecu(email: string): boolean {
  const t = Date.now();
  const avant = derniersEmails.get(email);
  derniersEmails.set(email, t);
  if (derniersEmails.size > 5000) derniersEmails.clear();
  return avant !== undefined && t - avant < 15 * 60000;
}

const TEXTES = ['prenom', 'email', 'whatsapp', 'consentement', 'prevente', 'page', 'referrer',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'hp'] as const;

function nettoyer(brut: Record<string, unknown>): Inscription {
  const t = (v: unknown, max: number) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const d = {} as Record<string, string | number>;
  TEXTES.forEach((k) => { d[k] = t(brut[k], k === 'referrer' ? 300 : 200); });
  d.email = String(d.email).toLowerCase();
  d.duree_s = Math.max(0, Math.min(99999, parseInt(String(brut.duree_s), 10) || 0));
  return d as unknown as Inscription;
}

function verifier(d: Inscription): string | null {
  if (d.prenom.length < 2) return 'Indique ton prénom.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return 'Vérifie ton adresse e-mail.';
  if (d.whatsapp && d.whatsapp.replace(/\D/g, '').length < 8) return 'Vérifie ton numéro WhatsApp, avec l\'indicatif.';
  if (!/^Oui/.test(d.consentement)) return 'Coche la case pour que je puisse t\'écrire.';
  return null;
}

export async function GET() {
  // État de la configuration, sans aucun secret (utile pour vérifier après la mise en ligne)
  return json({ ok: true, mode: env('SYSTEME_API_KEY') ? 'systeme.io' : 'test', tag: TAG() });
}

export async function POST(req: Request) {
  if (!origineOk(req)) return json({ ok: false, message: 'Origine refusée.' }, 403);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'inconnue';
  if (tropDeDemandes(ip)) return json({ ok: false, message: 'Trop de demandes. Réessaie dans quelques minutes, ou écris-moi sur WhatsApp.' }, 429);

  const texte = await req.text();
  if (texte.length > 8000) return json({ ok: false, message: 'Demande trop longue.' }, 413);
  let brut: Record<string, unknown>;
  try { brut = JSON.parse(texte); } catch { return json({ ok: false, message: 'Demande illisible.' }, 400); }

  const d = nettoyer(brut);
  // Robot probable : piège rempli, ou formulaire rempli en moins de 3 secondes → on ignore sans rien dire
  if (d.hp || (d.duree_s > 0 && d.duree_s < 3)) return json({ ok: true });
  const probleme = verifier(d);
  if (probleme) return json({ ok: false, message: probleme }, 400);

  // ---------- MODE TEST : pas de clé Systeme.io, rien ne part ----------
  if (!env('SYSTEME_API_KEY')) {
    console.info('[lead] MODE TEST (aucune clé Systeme.io) : inscription liste d\'attente', { tag: TAG(), prevente: d.prevente, whatsapp: Boolean(d.whatsapp), utm_source: d.utm_source });
    return json({ ok: true, test: true });
  }

  if (dejaRecu(d.email)) return json({ ok: true }); // double clic : déjà traité

  try {
    const r = await inscrire(d);
    console.info('[lead] inscription Systeme.io', { contact: r.id, dejaConnu: r.dejaConnu, dejaTague: r.dejaTague, consentement: d.consentement, utm_source: d.utm_source, utm_campaign: d.utm_campaign });
  } catch (e) {
    console.error('[lead] inscription non enregistrée :', (e as Error).message);
    derniersEmails.delete(d.email);
    return json({ ok: false, message: 'L\'inscription n\'a pas fonctionné. Réessaie dans un instant, ou écris-moi sur WhatsApp.' }, 502);
  }
  return json({ ok: true });
}
