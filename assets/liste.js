(() => {
  const $ = s => document.querySelector(s), API = 'https://script.google.com/macros/s/AKfycbxWqC9tC6bQXRy2ZOhnNXGvNkmbHOxG8d1NMjaF0c0hQoBlKDo9Y4BzGvgkizjGZex4/exec', el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  // Le mot de passe n'est gardé que jusqu'à la fermeture de l'onglet
  const memo = { lire() { try { return sessionStorage.getItem('passe') || ''; } catch { return ''; } }, ecrire(v) { try { v ? sessionStorage.setItem('passe', v) : sessionStorage.removeItem('passe'); } catch {} } };
  let passe = '', data = null, vue = 0; const form = $('#entrer'), liste = $('#liste');
  async function charger(b) {
    const t = b.textContent, err = (data ? liste : form).querySelector('.erreur'); err.hidden = true; b.disabled = true; b.textContent = 'Un instant';
    try {
      if (!API) throw 0;
      const r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ admin: passe }) })).json();
      if (!r.ok) { err.textContent = r.message; err.hidden = false; memo.ecrire(''); return; }
      const premier = !data; data = r; memo.ecrire(passe); form.passe.value = ''; form.hidden = true; liste.hidden = false; dessiner(); if (premier) $('#liste h1').focus();
    } catch { err.textContent = 'Les réponses ne chargent pas. Vérifiez votre connexion, puis réessayez.'; err.hidden = false; }
    finally { b.disabled = false; b.textContent = t; }
  }
  function dessiner() {
    const R = data.reponses, oui = R.filter(r => r.vient), menus = {}; oui.forEach(r => menus[r.menu] = (menus[r.menu] || 0) + 1);
    $('#filtres').replaceChildren(...[['Réponses', R.length], ['Présents', oui.length], ['Absents', R.length - oui.length]].map(([t, n], i) => { const b = el('button', null, 'f' + i); b.type = 'button'; b.setAttribute('aria-pressed', vue === i); b.append(el('b', n), el('span', t)); b.onclick = () => { vue = i; dessiner(); $('#filtres').children[i].focus(); }; return b; }));
    const gras = (t, x) => { const p = el('p'); p.append(el('b', t + ' : '), x); return p; };
    $('#totaux').replaceChildren(...(oui.length ? [gras('Moments', data.moments.map(m => `${m} ${oui.filter(r => r.moments.includes(m)).length}`).join(', ')), gras('Menus', Object.entries(menus).map(([m, n]) => `${m} ${n}`).join(', '))] : []));
    const cle = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = cle($('#q').value.trim()), gens = R.filter(r => (!vue || r.vient === (vue === 1)) && cle(r.nom).includes(q));
    $('#gens').replaceChildren(...(gens.length ? gens.map(r => {
      const li = el('li'), t = el('div'); t.append(el('h2', r.nom), el('span', r.vient ? 'Vient' : 'Ne vient pas', 'etat ' + (r.vient ? 'f1' : 'f2'))); li.append(t);
      if (r.vient) li.append(el('p', r.moments.join(', ')), el('p', 'Menu : ' + r.menu)); if (r.allergies) li.append(el('p', 'Allergies : ' + r.allergies, 'alerte')); if (r.message) li.append(el('p', `« ${r.message} »`));
      const c = el('p', null, 'gris'); if (r.email) { const a = el('a', r.email); a.href = 'mailto:' + r.email; c.append(a, ' '); } if (r.tel) { const a = el('a', r.tel); a.href = 'tel:' + r.tel; c.append(a, ' '); } c.append('Répondu le ' + r.recue); li.append(c); return li;
    }) : [el('li', R.length ? 'Aucun invité ne correspond.' : 'Personne n\'a encore répondu. Les réponses apparaîtront ici.', 'vide')]));
  }
  form.onsubmit = e => { e.preventDefault(); passe = form.passe.value.trim(); charger(form.querySelector('button')); };
  $('#maj').onclick = e => charger(e.currentTarget); $('#q').oninput = dessiner; $('#sortir').onclick = () => { memo.ecrire(''); location.reload(); };
  $('#csv').onclick = () => { const c = s => '"' + String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"', l = [['Nom', 'Vient', ...data.moments, 'Menu', 'Allergies', 'Message', 'Email', 'Téléphone', 'Date']].concat(data.reponses.map(r => [r.nom, r.vient ? 'Oui' : 'Non', ...data.moments.map(m => r.moments.includes(m) ? 'Oui' : ''), r.menu, r.allergies, r.message, r.email, r.tel, r.recue])), a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + l.map(x => x.map(c).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = 'invites.csv'; a.click(); };
  if (passe = memo.lire()) charger(form.querySelector('button'));
})();
