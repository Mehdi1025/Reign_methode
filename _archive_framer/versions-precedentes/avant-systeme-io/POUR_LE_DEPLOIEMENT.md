# the-reign-method.com : nouvelle version (2 décembre 2026)

Rien n'a été poussé sur GitHub ni déployé sur Vercel. Le code prêt est dans `code/Reign_methode-main/`.
Le zip d'origine (`~/Downloads/Reign_methode-main.zip`) n'a pas été modifié.

## Ce qui change
- `/` : nouvelle page écrite à la main en HTML/CSS/JS (`public/index.html`), même charte M&B que reign-invest.com
  (`public/commun/reign.css` est une copie de la feuille commune de reign-invest ; `public/commun/methode.css` et `methode.js` sont propres à ce site).
- Ordre de la page : Hero · Mini-formation « Lance ton business avec l'IA » (mise en avant, prévente 27 € / 37 €) ·
  Pour toi si / pas pour toi si · The Reign Method complète 197 € · Et après ? (reign-invest.com et /immobilier) · FAQ · Liste d'attente · Pied de page.
- `/mentions-legales` : nouvelle page (`public/mentions-legales.html`).
- `/api/lead` : fonction serveur qui envoie la liste d'attente dans Brevo (`app/api/lead/route.ts`, `lib/lead/brevo.ts`).
- L'ancienne page Framer (`public/index.html`) et son `404.html` sont dans `_archive_framer/` (plus servis).
  Copie des fichiers modifiés : `_archive_framer/fichiers-avant-refonte/`.
- Modifiés : `next.config.ts`, `vercel.json`, `app/layout.tsx` (textes 297 € retirés), `app/not-found.tsx` (404 en français),
  `public/sitemap.xml`, `public/site.webmanifest`. Ajoutés : `public/img/` (photos et logo repris de reign-invest), `icon.png`, `favicon.png`, `apple-touch-icon.png`.
- Testé en local : `next build` OK ; page, mentions légales et 404 OK ; formulaire en mode test OK ;
  envoi Brevo testé contre un faux serveur Brevo local (aucun envoi réel).

## À remplir par Imène : en haut de `public/index.html` (bloc `REIGN_CONFIG`)
| Variable | Quoi |
|---|---|
| `URL_PAIEMENT_MINI_PREVENTE` | lien de paiement de la mini-formation à **27 €** (prévente) |
| `URL_PAIEMENT_MINI` | lien de paiement de la mini-formation à **37 €** |
| `URL_PAIEMENT_COMPLETE` | lien de paiement de The Reign Method à **197 €** en une fois |
| `URL_PAIEMENT_COMPLETE_4X` | lien de paiement de The Reign Method à **197 € en 4 fois** |
| `PREVENTE_ACTIVE` | `true` = badge « Prévente » et prix barré 37 € → 27 € ; `false` = 37 € |
| `PREVENTE_FIN` | facultatif : date de fin (ex. `"2026-12-10T23:59:00+04:00"`), la page repasse seule à 37 € ensuite |
| `BONUS_COMMUNAUTE`, `BONUS_LIVE_MENSUEL` | **À CONFIRMER**, `false` par défaut (bonus masqués) |

Tant qu'un lien de paiement est vide, son bouton mène à la liste d'attente.
Les anciens liens 297 € (Stripe et PayPal) sont gardés en commentaire au même endroit : à désactiver toi-même dans Stripe et PayPal.

## Brevo (variables d'environnement dans Vercel, jamais dans le code)
- `BREVO_API_KEY` : sans elle, le formulaire reste en **mode test** (rien n'est envoyé, le message de remerciement l'indique).
- Facultatif : `ALERTE_EMAIL` + `BREVO_EXPEDITEUR_EMAIL` (alerte à chaque inscription), `BREVO_LISTE_NOM`.
- Les inscrites vont dans la liste « Reign Method · Liste d'attente » (dossier « Site the-reign-method », créés automatiquement),
  avec le profil `REIGN`. Si la personne existe déjà dans Brevo avec un autre profil (ex. VIP de reign-invest), son profil est gardé et `REIGN` est ajouté à ses TAGS.
- Vérification après déploiement : `https://www.the-reign-method.com/api/lead` doit afficher `"mode":"brevo"`. Redéployer après avoir ajouté les variables.

## À CONFIRMER / à compléter
- Bonus « Communauté privée » et « Live mensuel collectif » : masqués tant que tu ne les confirmes pas.
- Mentions légales : les **conditions générales de vente** (accès, droit de rétractation pour un contenu numérique, remboursement) sont à compléter (marqué en surligné sur la page).
- Titre « Lance ton business avec l'IA » : provisoire.
- Le prix barré 297 € n'est pas affiché à côté de 197 € (un ancien prix barré doit pouvoir être justifié) : à toi de voir.
- `npm audit` : comme pour reign-invest, Next.js 15 a des mises à jour de sécurité à faire par la personne qui déploie.
