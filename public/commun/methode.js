/* =====================================================================
   The Reign Method — prix, prévente, liens de paiement et liste d'attente.
   Les réglages sont en haut de public/index.html (window.REIGN_CONFIG) :
   rien à modifier ici.
   ===================================================================== */
(function () {
  var C = window.REIGN_CONFIG || {};

  // ---------- Prévente : active si PREVENTE_ACTIVE, et tant que PREVENTE_FIN n'est pas passée ----------
  var fin = C.PREVENTE_FIN ? Date.parse(C.PREVENTE_FIN) : NaN;
  var prevente = Boolean(C.PREVENTE_ACTIVE) && (isNaN(fin) || Date.now() < fin);
  document.documentElement.classList.toggle('prevente', prevente);

  function euros(n) {
    var x = Number(n);
    var t = x % 1 === 0 ? String(x) : x.toFixed(2).replace('.', ',');
    return t + ' €';
  }
  var prix = {
    'mini': prevente ? C.PRIX_MINI_PREVENTE : C.PRIX_MINI,
    'mini-normal': C.PRIX_MINI,
    'complete': C.PRIX_COMPLETE
  };
  document.querySelectorAll('[data-prix]').forEach(function (el) {
    var v = prix[el.getAttribute('data-prix')];
    if (v !== undefined && v !== null && v !== '' && !isNaN(Number(v))) el.textContent = euros(v);
  });
  document.querySelectorAll('[data-si-prevente]').forEach(function (el) { el.hidden = !prevente; });
  document.querySelectorAll('[data-si-pas-prevente]').forEach(function (el) { el.hidden = prevente; });

  // ---------- Bonus à confirmer ----------
  document.querySelectorAll('[data-bonus]').forEach(function (el) {
    el.hidden = C['BONUS_' + el.getAttribute('data-bonus')] !== true;
  });

  // ---------- Liens de paiement ----------
  // Lien vide = le bouton affiche « Je rejoins la liste d'attente » et mène au formulaire.
  // (La méthode complète n'est pas encore en vente : son bouton mène toujours à la liste d'attente.)
  var liens = {
    'mini': prevente ? C.URL_PAIEMENT_MINI_PREVENTE : C.URL_PAIEMENT_MINI
  };
  var manquants = [];
  document.querySelectorAll('[data-paiement]').forEach(function (a) {
    var cle = a.getAttribute('data-paiement');
    var url = String(liens[cle] || '').trim();
    var avecLien = /^https:\/\/\S+$/.test(url);
    a.querySelectorAll('[data-avec-lien]').forEach(function (el) { el.hidden = !avecLien; });
    a.querySelectorAll('[data-sans-lien]').forEach(function (el) { el.hidden = avecLien; });
    if (avecLien) {
      a.href = url;
      a.rel = 'noopener';
      a.removeAttribute('data-a-remplir');
    } else {
      a.href = '#liste-attente';
      a.setAttribute('data-a-remplir', cle);
      if (manquants.indexOf(cle) < 0) manquants.push(cle);
    }
  });
  if (manquants.length && window.console) {
    console.warn('[The Reign Method] Liens de paiement à remplir dans REIGN_CONFIG : ' + manquants.join(', ') + ' (en attendant, ces boutons mènent à la liste d\'attente).');
  }

  // ---------- Provenance de la visite (gardée le temps de la visite) ----------
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var provenance = {};
  try {
    var q = new URLSearchParams(location.search);
    var stock = JSON.parse(sessionStorage.getItem('reign_provenance') || '{}');
    UTM.forEach(function (k) { if (q.get(k)) stock[k] = q.get(k).slice(0, 200); });
    if (!stock.referrer && document.referrer && document.referrer.indexOf(location.host) < 0) stock.referrer = document.referrer.slice(0, 300);
    sessionStorage.setItem('reign_provenance', JSON.stringify(stock));
    provenance = stock;
  } catch (e) { /* navigation privée : on s'en passe */ }

  // ---------- Formulaire « Liste d'attente » → /api/lead → Systeme.io ----------
  var form = document.getElementById('form-liste');
  if (!form) return;
  var debut = Date.now();
  var err = form.querySelector('.dv-err');
  var bouton = form.querySelector('button[type=submit]');
  var merci = document.querySelector('#liste-attente .merci');

  function erreur(message, champ) {
    err.textContent = message;
    if (champ) champ.focus();
    return false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    var f = form.elements;
    var prenom = f.prenom.value.trim();
    var email = f.email.value.trim();
    var whatsapp = f.whatsapp.value.trim();
    if (prenom.length < 2) return erreur('Indique ton prénom.', f.prenom);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erreur('Vérifie ton adresse e-mail.', f.email);
    if (whatsapp && whatsapp.replace(/\D/g, '').length < 8) return erreur('Vérifie ton numéro WhatsApp, avec l\'indicatif (ex. +33).', f.whatsapp);
    if (!f.consentement.checked) return erreur('Coche la case pour que je puisse t\'écrire.', f.consentement);

    var donnees = {
      prenom: prenom,
      email: email,
      whatsapp: whatsapp,
      consentement: 'Oui, le ' + new Date().toISOString().slice(0, 10) + ' (liste d\'attente The Reign Method)',
      prevente: prevente ? 'oui' : 'non',
      page: location.pathname,
      referrer: provenance.referrer || '',
      hp: f.site.value,
      duree_s: Math.round((Date.now() - debut) / 1000)
    };
    UTM.forEach(function (k) { donnees[k] = provenance[k] || ''; });

    bouton.disabled = true;
    bouton.firstChild.textContent = 'Envoi en cours… ';
    fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(donnees) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.message) || '');
        form.hidden = true;
        merci.querySelector('[data-prenom]').textContent = prenom;
        merci.querySelector('.dv-test').hidden = !r.test;
        merci.hidden = false;
        merci.focus();
      })
      .catch(function (e2) {
        erreur(e2.message || 'L\'envoi n\'a pas fonctionné. Réessaie dans un instant, ou écris-moi sur WhatsApp.');
      })
      .then(function () {
        bouton.disabled = false;
        bouton.firstChild.textContent = 'Je rejoins la liste d\'attente ';
      });
  });
})();
