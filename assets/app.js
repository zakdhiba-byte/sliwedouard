(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = JSON.parse($('#donnees').textContent), calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const memo = (() => { const k = 'reponse-mariage'; return { lire() { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, ecrire(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } }; })();

  // ---- Les écrans et le menu
  const ecrans = $$('.ecran'), liens = $$('.dock a'), noms = ecrans.map(x => x.id); let ici = -1;
  function aller(nom, focus) {
    const n = Math.max(0, noms.indexOf(nom)); if (n === ici) return;
    ecrans.forEach((x, i) => { x.style.setProperty('--sens', i < n ? -1 : 1); x.classList.toggle('ici', i === n); x.inert = i !== n; });
    liens.forEach(a => a.getAttribute('href') === '#' + noms[n] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    ici = n; $('.page', ecrans[n]).scrollTop = 0;
    [n, n + 1].forEach(i => ecrans[i] && $$('.toile img', ecrans[i]).forEach(im => im.loading = 'eager'));
    if (focus) $('h1,h2', ecrans[n]).focus({ preventScroll: true });
  }
  const route = f => aller(location.hash.slice(1) || 'accueil', f);
  addEventListener('hashchange', () => route(true));
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const h = a.getAttribute('href'); if (location.hash !== h) location.hash = h; else aller(h.slice(1), true); });
  const voisin = d => { const n = ici + d; if (noms[n]) location.hash = '#' + noms[n]; };
  let x0, y0, libre; const main = $('main');
  main.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; libre = e.touches.length === 1 && !e.target.closest('input,textarea,iframe'); }, { passive: true });
  main.addEventListener('touchend', e => { if (!libre) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 70 && Math.abs(dx) > 2.2 * Math.abs(dy)) voisin(dx < 0 ? 1 : -1); }, { passive: true });
  addEventListener('keydown', e => { if (e.target.closest('input,textarea,[role=tab]') || !$('.enveloppe').hidden) return; if (e.key === 'ArrowRight') voisin(1); if (e.key === 'ArrowLeft') voisin(-1); });

  // ---- La musique
  const air = $('#air'), son = $('.son');
  const jouer = on => { if (!air) return; (on ? air.play() : Promise.resolve(air.pause())).then(() => son.setAttribute('aria-pressed', !air.paused)).catch(() => son.setAttribute('aria-pressed', false)); };
  if (son) {
    son.onclick = () => jouer(air.paused);
    // La musique se tait quand on quitte la page, et reprend au retour
    let reprise = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { reprise = !air.paused; if (reprise) jouer(false); } else if (reprise) jouer(true); });
  }

  // ---- L'enveloppe
  const env = $('#enveloppe');
  if (!location.hash && !new URLSearchParams(location.search).get('r')) {
    env.hidden = false; main.inert = $('.dock').inert = true; if ($('.aide')) $('.aide').inert = true;
    env.addEventListener('click', () => {
      if (env.classList.contains('ouverte')) return; env.classList.add('ouverte'); jouer(true);
      setTimeout(() => { env.hidden = true; main.inert = $('.dock').inert = false; if ($('.aide')) $('.aide').inert = false; $('h1').focus({ preventScroll: true }); if (!calme) petales(14); }, calme ? 1800 : 4400);
    });
  }
  function petales(n) { const c = ['#F6B7C6', '#FBD9E0', '#E9A0B4', '#D9C3EE', '#FCE3D0']; for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.className = 'petale'; p.style.cssText = `left:${Math.random() * 100}vw;background:${c[i % 5]};--dx:${Math.random() * 160 - 80}px;--r:${Math.random() * 900 - 450}deg;animation-duration:${3.5 + Math.random() * 3.5}s;animation-delay:${Math.random() * 1.5}s`; p.onanimationend = () => p.remove(); document.body.append(p); } }

  // ---- Le compte à rebours
  const reb = $('.rebours'); if (reb) { const but = new Date(reb.dataset.jour).getTime(), b = $$('b', reb), tic = () => { const s = Math.floor((but - Date.now()) / 1000); reb.hidden = s <= 0; if (s > 0) [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => b[i].textContent = v); }; tic(); setInterval(tic, 1000); }

  // ---- La journée : chaque moment change le tableau
  const tm = $$('.heures button');
  const moment = (n, f) => { tm.forEach((b, i) => { const a = i === n; b.setAttribute('aria-selected', a); b.tabIndex = a ? 0 : -1; document.getElementById('m' + i).hidden = !a; }); $$('#journee .toile img').forEach((x, i) => { x.classList.toggle('vue', i === n); if (Math.abs(i - n) < 2) x.loading = 'eager'; }); if (f) tm[n].focus(); };
  tm.forEach((b, i) => { b.onclick = () => moment(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); moment((i + d + tm.length) % tm.length, true); } }; });
  $$('[data-suite]').forEach(b => b.onclick = () => moment(+b.dataset.suite, true)); if (tm.length) moment(0);

  // ---- La carte postale et les tuiles
  const rc = $('.retourner'); rc.onclick = () => rc.setAttribute('aria-pressed', rc.getAttribute('aria-pressed') !== 'true');
  const tu = $$('[data-ouvre]'); tu.forEach(b => b.onclick = () => {
    const o = b.getAttribute('aria-expanded') !== 'true';
    tu.forEach(x => { const a = o && x === b; x.setAttribute('aria-expanded', a); document.getElementById('p-' + x.dataset.ouvre).hidden = !a; });
    if (!o) return; const p = document.getElementById('p-' + b.dataset.ouvre), f = $('iframe[data-src]', p); if (f) { f.src = f.dataset.src; delete f.dataset.src; }
    $('h3', p).focus({ preventScroll: true }); p.scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' });
  });

  // ---- La bulle WhatsApp
  const bulle = $('.bulle'), aide = $('#aide');
  if (bulle) {
    $$('[data-wa]').forEach(a => { const n = atob(a.dataset.wa); a.href = `https://wa.me/${n}?text=` + encodeURIComponent(`Bonjour ${a.dataset.nom}, j'ai une question sur le mariage de Salwa et Edouard.`); $('small', a).textContent = '+' + n.replace(/^(33)(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5 $6'); });
    const ouvrir = (o, f) => { aide.hidden = !o; bulle.setAttribute('aria-expanded', o); if (f) (o ? $('h2', aide) : bulle).focus({ preventScroll: true }); };
    bulle.onclick = () => ouvrir(aide.hidden, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !aide.hidden) ouvrir(false, true); });
    document.addEventListener('click', e => { if (!aide.hidden && !e.target.closest('.aide')) ouvrir(false); });
    addEventListener('hashchange', () => ouvrir(false));
  }

  // ---- La réponse
  const form = $('#rsvp'), merci = $('#merci'), err = $('.erreur'), etapes = $$('.etape', form), retour = $('[data-retour]'), champs = [['prenom', 'nom', 'email', 'tel'], ['present', 'moments'], ['menu', 'allergies', 'message']];
  let jeton = '', dernier = null, pas = 0;
  const val = n => form.elements[n]?.value || '';
  const lire = () => ({ jeton, prenom: val('prenom').trim(), nom: val('nom').trim(), email: val('email').trim(), tel: val('tel').trim(), present: val('present') === '' ? null : val('present') === '1', moments: $$('[name=moments]:checked', form).map(c => c.value), menu: val('menu'), allergies: val('allergies'), message: val('message'), site_web: val('site_web') });
  const suivre = () => $$('.si-oui').forEach(x => x.hidden = val('present') !== '1');
  function etape(n, focus) {
    pas = n; etapes.forEach((x, i) => x.hidden = i !== n); retour.hidden = !n; $('.avance span').textContent = `Étape ${n + 1} sur 3`; $$('.avance i').forEach((x, i) => x.classList.toggle('fait', i <= n));
    $('[type=submit]', form).textContent = n < 2 ? 'Continuer' : 'Envoyer ma réponse'; $('h3', etapes[2]).textContent = val('present') === '0' ? 'Un petit mot ?' : 'À table';
    if (focus) { $('h3', etapes[n]).focus({ preventScroll: true }); form.scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' }); }
  }
  function remplir(d) {
    jeton = d.jeton || ''; for (const n of ['prenom', 'nom', 'email', 'tel', 'allergies', 'message']) form.elements[n].value = d[n] || '';
    $$('[name=present]', form).forEach(c => c.checked = d.present != null && c.value === (d.present ? '1' : '0')); $$('[name=moments]', form).forEach(c => c.checked = (d.moments || []).includes(c.value)); $$('[name=menu]', form).forEach(c => c.checked = c.value === d.menu); suivre();
  }
  const montrer = f => { form.hidden = !f; merci.hidden = f; };
  function erreur(msg, champ) {
    err.textContent = msg; err.hidden = !msg; $$('[aria-invalid]', form).forEach(c => c.removeAttribute('aria-invalid')); const c = champ && $(`[name="${champ}"]`, form); if (!c) return;
    if (!/radio|checkbox/.test(c.type)) c.setAttribute('aria-invalid', 'true'); c.focus({ preventScroll: true }); err.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' });
  }
  function verifier(d) {
    if (!d.prenom) return ['Indiquez votre prénom.', 'prenom']; if (!d.nom) return ['Indiquez votre nom.', 'nom'];
    if (!d.email && !d.tel) return ['Indiquez un email ou un téléphone, pour que nous puissions vous joindre.', 'email'];
    if (d.email && !form.elements.email.checkValidity()) return ['Vérifiez cet email, il semble incomplet.', 'email'];
    if (d.present === null) return ['Dites-nous si vous venez.', 'present'];
    if (d.present && $('[name=moments]', form) && !d.moments.length) return ['Choisissez au moins un moment.', 'moments'];
    if (d.present && $('[name=menu]', form) && !d.menu) return ['Choisissez votre assiette.', 'menu'];
  }
  function remercier(d, email) {
    $('h3', merci).textContent = d.present ? `Merci ${d.prenom}, votre présence est confirmée` : `Merci ${d.prenom}, votre réponse est enregistrée`;
    $('p', merci).textContent = (d.present ? 'Nous comptons sur vous.' : 'Merci de nous avoir prévenus.') + (email ? ` Un email de confirmation part vers ${d.email}.` : ''); montrer(false);
  }
  async function envoyer(d) {
    if (window.APERCU) { await new Promise(r => setTimeout(r, 400)); return { ok: true, jeton: 'apercu', email: false }; }
    if (!D.api) return { ok: false, champ: '', message: "Les réponses ne sont pas encore ouvertes. Revenez bientôt." };
    return (await fetch(D.api, { method: 'POST', body: JSON.stringify(d) })).json(); // en texte simple : Google n'accepte pas de demande préalable
  }
  form.addEventListener('input', () => { suivre(); if (!err.hidden) { const pb = verifier(lire()); if (!pb || pb[0] !== err.textContent) erreur(''); } });
  form.addEventListener('submit', async ev => {
    ev.preventDefault(); const d = lire(), pb = verifier(d), ou = pb ? champs.findIndex(c => c.includes(pb[1])) : 9;
    if (pb && ou <= pas) { if (ou < pas) etape(ou); return erreur(...pb); }
    erreur(''); if (pas < 2) return etape(pas + 1, true);
    const b = $('[type=submit]', form); b.disabled = true; b.textContent = 'Envoi en cours';
    try {
      const r = await envoyer(d); if (!r.ok) { const n = champs.findIndex(c => c.includes(r.champ)); if (n >= 0) etape(n); return erreur(r.message, r.champ); }
      d.jeton = r.jeton; dernier = d; memo.ecrire(d); remercier(d, r.email); merci.focus({ preventScroll: true }); $('.page', $('#repondre')).scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' }); if (d.present && !calme) petales(46);
    } catch { erreur("Votre réponse n'est pas partie. Vérifiez votre connexion, puis renvoyez-la."); }
    finally { b.disabled = false; b.textContent = 'Envoyer ma réponse'; }
  });
  retour.onclick = () => { erreur(''); etape(pas - 1, true); };
  $('[data-tout]')?.addEventListener('click', () => $$('[name=moments]', form).forEach(c => c.checked = true));
  $('[data-autre]').onclick = () => { remplir({ email: dernier?.email, tel: dernier?.tel }); montrer(true); erreur(''); etape(0, true); };
  $('[data-modifier]').onclick = () => { remplir(dernier); montrer(true); erreur(''); etape(0, true); };
  { const m = memo.lire(); if (m && m.jeton && !window.APERCU) { dernier = m; remercier(m, false); } suivre(); }
  etape(0);
  // Le lien reçu par email rouvre la réponse de l'invité
  const code = new URLSearchParams(location.search).get('r');
  if (code && D.api) {
    if (!location.hash) location.hash = '#repondre';
    montrer(true); const b = $('[type=submit]', form); b.disabled = true; b.textContent = 'Nous retrouvons votre réponse';
    fetch(D.api + '?r=' + encodeURIComponent(code)).then(r => r.json()).then(r => { if (!r.ok) throw 0; dernier = r.reponse; remplir(dernier); }).catch(() => erreur("Nous n'avons pas retrouvé votre réponse. Rechargez la page, ou contactez les mariés.")).finally(() => { b.disabled = false; etape(0); });
  }
  route(false);
})();
