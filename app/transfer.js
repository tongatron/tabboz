// "Gioca su un altro dispositivo": un link (e un QR code) con dentro la partita salvata. GPL-3.0.
// La partita viaggia compressa dopo il #, che il browser non manda mai al server.
(() => {
  const ROOT = (window.tabbozSim ? window.tabbozSim.radice : 'HKEY_CURRENT_USER\\Software\\Obscured Truckware\\Tabboz Simulator 32');
  const SITE = 'https://tabbozsimulator2.tongatron.org/';
  const TAG = '#partita=';
  const gameKeys = () => Object.keys(localStorage).filter(k => k === ROOT || k.startsWith(ROOT + '\\'));
  const hasSave = () => { try { return localStorage.getItem(ROOT + '\\City') !== null; } catch { return false; } };

  const b64 = bytes => { let s = ''; bytes.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function pipe(bytes, Stream, kind) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream(kind))).arrayBuffer());
  }

  async function makeLink() {
    const save = {};
    for (const k of gameKeys()) save[k === ROOT ? '' : k.slice(ROOT.length + 1)] = localStorage.getItem(k);
    const json = new TextEncoder().encode(JSON.stringify(save));
    const code = window.CompressionStream ? 'z' + b64(await pipe(json, CompressionStream, 'deflate-raw')) : 'j' + b64(json);
    const sim = window.tabbozSim && window.tabbozSim.id !== 'tabboz' ? '?sim=' + window.tabbozSim.id : '';
    return SITE + sim + TAG + code;
  }

  async function readLink(hash) {
    const code = hash.slice(TAG.length);
    const bytes = unb64(code.slice(1));
    const raw = code[0] === 'z' ? await pipe(bytes, DecompressionStream, 'deflate-raw') : bytes;
    const save = JSON.parse(new TextDecoder().decode(raw));
    if (!save || typeof save !== 'object' || !save.City) throw new Error('partita non valida');
    return save;
  }

  function winDialog(id, title, body) {
    const d = document.createElement('dialog');
    d.id = id; d.className = 'transfer-dialog';
    d.innerHTML = `<form method="dialog"><h2>${title}</h2>${body}</form>`;
    document.body.append(d);
    return d;
  }
  const val = s => { try { return JSON.parse(s || '{}')['']; } catch { return ''; } };

  // Arrivo da un link con la partita
  async function importFromHash() {
    if (!location.hash.startsWith(TAG)) return;
    const hash = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    let save;
    try { save = await readLink(hash); } catch {
      alert('Il link della partita è incompleto o danneggiato. Fattelo rimandare.');
      return;
    }
    const nome = [val(save.Nome), val(save.Cognome)].filter(Boolean).join(' ') || 'senza nome';
    const giorno = [val(save.Giorno), val(save.Mese)].filter(Boolean).join('/');
    const d = winDialog('transfer-import', 'Partita in arrivo',
      `<p>Questo link contiene la partita di <b></b>${giorno ? ', al giorno ' + giorno : ''}.</p>
       <p>${hasSave() ? 'Sostituirà la partita salvata su questo dispositivo.' : 'Su questo dispositivo non c\'è ancora una partita.'}</p>
       <div class="row"><button value="ok" class="primary">Carica la partita</button><button value="no">Annulla</button></div>`);
    d.querySelector('b').textContent = nome;
    d.addEventListener('close', () => {
      if (d.returnValue !== 'ok') return;
      try {
        for (const k of gameKeys()) localStorage.removeItem(k);
        // La chiave radice (nome vuoto) serve al motore per aprire il registro: senza, riparte da zero.
        localStorage.setItem(ROOT, typeof save[''] === 'string' ? save[''] : '{}');
        for (const [k, v] of Object.entries(save)) if (/^[\w\\ ]+$/.test(k) && typeof v === 'string') localStorage.setItem(ROOT + '\\' + k, v);
        localStorage.setItem('tabboz.landing', '1');
      } catch { alert('Non è stato possibile salvare la partita su questo dispositivo.'); return; }
      location.reload();
    });
    d.showModal();
  }

  // Invio della partita a un altro dispositivo
  let sendDialog;
  async function openSend() {
    if (!sendDialog) {
      sendDialog = winDialog('transfer-send', 'Gioca dal telefono',
        `<p>Apri questo link sul telefono (o su un altro computer): la partita riparte da lì. Contiene l'ultimo salvataggio (a fine giornata o con Menu → Chiudi).</p>
         <input type="text" readonly aria-label="Link della partita">
         <div class="row"><button type="button" class="primary send">Invia il link</button><button type="button" class="copy">Copia link</button><button type="button" class="qr-toggle">Mostra QR code</button><button value="close">Chiudi</button></div>
         <div class="qr" hidden><p>Inquadralo con la fotocamera dell'altro telefono.</p><div class="qr-code"></div></div>
         <output aria-live="polite"></output>`);
    }
    const d = sendDialog, out = d.querySelector('output'), input = d.querySelector('input');
    const actions = d.querySelectorAll('.send,.copy,.qr-toggle');
    out.textContent = '';
    d.querySelector('.qr').hidden = true;
    d.querySelector('.qr-toggle').textContent = 'Mostra QR code';
    if (!hasSave()) {
      input.value = '';
      out.textContent = 'Non c\'è ancora una partita salvata: completa una giornata o usa Menu → Chiudi.';
      actions.forEach(b => { b.disabled = true; });
      d.showModal();
      return;
    }
    actions.forEach(b => { b.disabled = false; });
    const link = await makeLink();
    input.value = link;
    const send = d.querySelector('.send');
    send.hidden = !navigator.share;
    send.onclick = async () => {
      try { await navigator.share({ title: 'La mia partita a Tabboz Simulator', text: 'Apri per continuare la partita:', url: link }); }
      catch (e) { if (e.name !== 'AbortError') out.textContent = 'Invio non riuscito: copia il link.'; }
    };
    d.querySelector('.copy').onclick = async () => {
      try { await navigator.clipboard.writeText(link); out.textContent = 'Link copiato.'; }
      catch { input.select(); out.textContent = 'Seleziona il link e copialo.'; }
    };
    d.querySelector('.qr-toggle').onclick = () => {
      const box = d.querySelector('.qr'), show = box.hidden;
      if (show) {
        try { d.querySelector('.qr-code').innerHTML = window.tabbozQR.toSVG(link); }
        catch { d.querySelector('.qr-code').textContent = 'La partita è troppo grande per un QR code: usa il link.'; }
      }
      box.hidden = !show;
      d.querySelector('.qr-toggle').textContent = show ? 'Nascondi QR code' : 'Mostra QR code';
    };
    d.showModal();
  }

  window.tabbozTransfer = { open: openSend, makeLink, readLink };

  // Pulsante in evidenza nella schermata iniziale, se c'è una partita salvata; poi eventuale import.
  document.addEventListener('DOMContentLoaded', () => {
    const actions = document.querySelector('#start .app-actions');
    if (actions && hasSave()) {
      const b = document.createElement('button');
      b.id = 'transfer-start';
      b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="1" width="8" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 12.5h2" stroke="currentColor" stroke-width="1.5"/></svg>Gioca dal telefono';
      b.onclick = openSend;
      actions.prepend(b);
    }
    importFromHash();
  });
  window.addEventListener('hashchange', importFromHash);
})();
