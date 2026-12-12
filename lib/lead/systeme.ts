/* =====================================================================
   The Reign Method — connexion à Systeme.io (côté serveur uniquement)
   API publique : https://developer.systeme.io/reference
   La clé est lue dans la variable d'environnement SYSTEME_API_KEY :
   elle n'est jamais envoyée au navigateur ni écrite dans le code.
   ===================================================================== */

const BASE = () => (process.env.SYSTEME_API_URL || 'https://api.systeme.io').replace(/\/$/, '');
export const TAG = () => (process.env.SYSTEME_TAG || 'liste-attente-reign').trim();

export interface Inscription {
  prenom: string; email: string; whatsapp: string; consentement: string; prevente: string;
  page: string; referrer: string;
  utm_source: string; utm_medium: string; utm_campaign: string; utm_content: string; utm_term: string;
  hp: string; duree_s: number;
}

type Contact = { id: number; email: string; tags?: { id: number; name: string }[] };

export class ErreurSysteme extends Error {
  constructor(public statut: number, public etape: string, public detail: string) {
    super('Systeme.io ' + etape + ' : ' + statut + ' ' + detail.slice(0, 300));
  }
}

async function api<T = unknown>(etape: string, methode: string, chemin: string, corps?: unknown): Promise<T> {
  const r = await fetch(BASE() + chemin, {
    method: methode,
    headers: {
      'X-API-Key': process.env.SYSTEME_API_KEY || '',
      accept: 'application/json',
      ...(corps ? { 'content-type': 'application/json' } : {}),
    },
    body: corps ? JSON.stringify(corps) : undefined,
    signal: AbortSignal.timeout(9000),
    cache: 'no-store',
  });
  const texte = await r.text();
  if (!r.ok) throw new ErreurSysteme(r.status, etape, texte);
  try { return (texte ? JSON.parse(texte) : {}) as T; } catch { return {} as T; }
}

// ---------------------------------------------------------------------
// Le tag « liste-attente-reign » : retrouvé, ou créé s'il n'existe pas (une fois par démarrage du serveur)
// ---------------------------------------------------------------------
let tagEnCours: Promise<number> | null = null;
export function idDuTag(): Promise<number> {
  if (!tagEnCours) tagEnCours = trouverOuCreerTag().catch((e) => { tagEnCours = null; throw e; });
  return tagEnCours;
}

async function trouverOuCreerTag(): Promise<number> {
  const nom = TAG();
  let apres: number | undefined;
  for (let page = 0; page < 20; page++) {
    const d = await api<{ items?: { id: number; name: string }[]; hasMore?: boolean }>(
      'recherche du tag', 'GET', '/api/tags?limit=100&query=' + encodeURIComponent(nom) + (apres ? '&startingAfter=' + apres : ''));
    const t = (d.items || []).find((x) => x.name === nom);
    if (t) return t.id;
    if (!d.hasMore || !d.items?.length) break;
    apres = d.items[d.items.length - 1].id;
  }
  return (await api<{ id: number }>('création du tag', 'POST', '/api/tags', { name: nom })).id;
}

async function chercherContact(email: string): Promise<Contact | null> {
  const d = await api<{ items?: Contact[] }>('recherche du contact', 'GET', '/api/contacts?email=' + encodeURIComponent(email));
  return (d.items || []).find((c) => c.email.toLowerCase() === email) || null;
}

// ---------------------------------------------------------------------
// Inscription : contact retrouvé (ou créé), puis tag « liste-attente-reign ».
// Un contact qui existe déjà dans Systeme.io n'est pas modifié : on lui ajoute seulement le tag.
// ---------------------------------------------------------------------
export async function inscrire(d: Inscription): Promise<{ id: number; dejaConnu: boolean; dejaTague: boolean }> {
  const tagId = await idDuTag();

  let contact = await chercherContact(d.email);
  const dejaConnu = Boolean(contact);
  if (!contact) {
    const champs = [{ slug: 'first_name', value: d.prenom }];
    const tel = d.whatsapp.replace(/[^\d+]/g, '');
    const avecTel = tel ? [...champs, { slug: 'phone_number', value: tel }] : champs;
    try {
      contact = await api<Contact>('création du contact', 'POST', '/api/contacts', { email: d.email, locale: 'fr', fields: avecTel });
    } catch (e) {
      if (!(e instanceof ErreurSysteme) || e.statut !== 422) throw e;
      // Peut-être créé entre-temps, ou un champ refusé (ex. format du téléphone) : on vérifie, puis on réessaie sans téléphone
      contact = await chercherContact(d.email);
      if (!contact) {
        console.error('[lead]', e.message, '→ nouvel essai sans téléphone');
        contact = await api<Contact>('création du contact (sans téléphone)', 'POST', '/api/contacts', { email: d.email, locale: 'fr', fields: champs });
      }
    }
  }
  if (!contact?.id) throw new Error('Systeme.io : contact sans identifiant');

  const dejaTague = (contact.tags || []).some((t) => t.id === tagId);
  if (!dejaTague) {
    try {
      await api('ajout du tag', 'POST', '/api/contacts/' + contact.id + '/tags', { tagId });
    } catch (e) {
      // Si le tag était déjà posé, ce n'est pas une erreur
      if (!(e instanceof ErreurSysteme) || e.statut !== 422) throw e;
      const verif = await chercherContact(d.email);
      if (!(verif?.tags || []).some((t) => t.id === tagId)) throw e;
    }
  }
  return { id: contact.id, dejaConnu, dejaTague };
}
