// "Condividi il tuo status": crea un'immagine 1080×1080 con il personaggio e le statistiche. GPL-3.0.
(() => {
  const SITE = 'tabbozsimulator2.tongatron.org';
  const TITOLO = window.tabbozSim ? window.tabbozSim.titolo : 'Tabboz Simulator';
  const FONT = 'Tahoma, Verdana, "Segoe UI", Arial, sans-serif';
  const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();

  function readStatus() {
    const dash = document.querySelector('.window.dashboard');
    if (!dash) return null;
    const c = id => dash.querySelector('.control' + id);
    const num = s => Number((s.match(/\d+/) || [0])[0]);
    const relazione = [text(c(155)), text(c(154))].filter(Boolean).join(' ');
    const st = {
      nome: text(c(102)) || 'Tamarro anonimo',
      data: text(c(157)),
      soldi: text(c(105)) || '—',
      reputazione: text(c(152)) || '0/100',
      figosita: text(c(151)) || '0/100',
      profitto: text(c(153)) || '0/100',
      scooter: [text(c(150)), text(c(156))].filter(Boolean).join(' ') || 'A piedi',
      relazione: relazione || 'Single',
      relLabel: text(c(170)) || 'Tipa',
      ritratto: c(103) instanceof HTMLCanvasElement ? c(103) : null,
    };
    const media = (num(st.reputazione) + num(st.figosita)) / 2;
    st.livello = media >= 85 ? 'Leggenda della zona' : media >= 60 ? 'Figo' : media >= 30 ? 'Tamarro in carriera' : media >= 10 ? 'Normale' : 'Sfigato';
    return st;
  }

  function bevel(g, x, y, w, h, sunken) {
    const [a, b] = sunken ? ['#808080', '#ffffff'] : ['#ffffff', '#0a0a0a'];
    g.fillStyle = a; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);
    g.fillStyle = b; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h);
  }
  function fit(g, s, max, size, weight = '') {
    let n = size;
    do { g.font = `${weight} ${n}px ${FONT}`; n -= 2; } while (g.measureText(s).width > max && n > 14);
  }

  function draw(st) {
    const W = 1080, cv = document.createElement('canvas');
    cv.width = cv.height = W;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#008080'; g.fillRect(0, 0, W, W);
    // Finestra
    const X = 54, Y = 54, WW = W - 108, WH = W - 108;
    g.fillStyle = '#004646'; g.fillRect(X + 12, Y + 12, WW, WH);
    g.fillStyle = '#c0c0c0'; g.fillRect(X, Y, WW, WH); bevel(g, X, Y, WW, WH);
    const grad = g.createLinearGradient(X, 0, X + WW, 0);
    grad.addColorStop(0, '#000080'); grad.addColorStop(1, '#1084d0');
    g.fillStyle = grad; g.fillRect(X + 6, Y + 6, WW - 12, 60);
    g.fillStyle = '#fff'; g.textBaseline = 'middle';
    fit(g, TITOLO + ' · Il mio status', WW - 120, 30, 'bold');
    g.fillText(TITOLO + ' · Il mio status', X + 24, Y + 37);
    g.fillStyle = '#c0c0c0'; g.fillRect(X + WW - 58, Y + 16, 40, 38); bevel(g, X + WW - 58, Y + 16, 40, 38);
    g.fillStyle = '#000'; g.font = `bold 30px ${FONT}`; g.textAlign = 'center'; g.fillText('×', X + WW - 38, Y + 36); g.textAlign = 'left';

    // Ritratto
    const PX = X + 36, PY = Y + 100, PW = 330, PH = 640;
    g.fillStyle = '#dfdfdf'; g.fillRect(PX, PY, PW, PH); bevel(g, PX, PY, PW, PH, true);
    if (st.ritratto && st.ritratto.width) {
      const r = Math.min((PW - 30) / st.ritratto.width, (PH - 30) / st.ritratto.height);
      const w = st.ritratto.width * r, h = st.ritratto.height * r;
      try { g.drawImage(st.ritratto, PX + (PW - w) / 2, PY + (PH - h) / 2, w, h); } catch {}
    }

    // Nome, data, livello
    const RX = PX + PW + 36, RW = X + WW - 36 - RX;
    g.fillStyle = '#000080'; fit(g, st.nome, RW, 58, 'bold'); g.fillText(st.nome, RX, PY + 30);
    g.fillStyle = '#000'; g.font = `26px ${FONT}`; g.fillText(st.data, RX, PY + 82);
    g.fillStyle = '#800000'; fit(g, '★ ' + st.livello, RW, 34, 'bold'); g.fillText('★ ' + st.livello, RX, PY + 128);

    // Statistiche
    const rows = [['Soldi', st.soldi], ['Reputazione', st.reputazione], ['Figosità', st.figosita], ['Profitto scolastico', st.profitto], ['Scooter', st.scooter], [st.relLabel, st.relazione]];
    rows.forEach(([k, v], i) => {
      const y = PY + 172 + i * 78;
      g.fillStyle = '#c0c0c0'; g.fillRect(RX, y, RW, 64); bevel(g, RX, y, RW, 64, true);
      g.fillStyle = '#000'; g.font = `26px ${FONT}`; g.fillText(k, RX + 16, y + 33);
      g.textAlign = 'right'; fit(g, v, RW * .55, 28, 'bold'); g.fillText(v, RX + RW - 16, y + 33); g.textAlign = 'left';
    });

    // Invito
    const BY = PY + PH + 36;
    g.fillStyle = '#ffffff'; g.fillRect(PX, BY, WW - 72, 120); bevel(g, PX, BY, WW - 72, 120, true);
    g.fillStyle = '#000080'; g.font = `bold 40px ${FONT}`; g.fillText('E tu? Fai meglio di me.', PX + 28, BY + 42);
    g.fillStyle = '#000'; g.font = `28px ${FONT}`; g.fillText('Gioca gratis su ' + SITE, PX + 28, BY + 88);
    return cv;
  }

  const messaggio = st => `Su ${TITOLO} sono "${st.livello}": ${st.soldi}, reputazione ${st.reputazione}, figosità ${st.figosita}. Fai meglio di me? https://${SITE}/${window.tabbozSim && window.tabbozSim.id !== 'tabboz' ? '?sim=' + window.tabbozSim.id : ''}`;
  const nomeFile = st => 'tabboz-status-' + (st.nome.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'personaggio') + '.png';

  let dialog;
  function ui() {
    dialog = document.createElement('dialog');
    dialog.id = 'status-share';
    dialog.innerHTML = `<form method="dialog">
      <h2>Condividi il tuo status</h2>
      <img alt="">
      <div class="row"><button type="button" class="primary share">Condividi</button><button type="button" class="download">Scarica immagine</button><button type="button" class="copy">Copia testo</button><button value="close">Chiudi</button></div>
      <output aria-live="polite"></output>
    </form>`;
    document.body.append(dialog);
    return dialog;
  }

  async function open() {
    const st = readStatus();
    if (!st) return;
    const d = dialog || ui();
    const out = d.querySelector('output');
    out.textContent = '';
    const cv = draw(st);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const file = new File([blob], nomeFile(st), { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const img = d.querySelector('img');
    if (img.src) URL.revokeObjectURL(img.src);
    img.src = url;
    img.alt = `Status di ${st.nome}: ${st.livello}, ${st.soldi}, reputazione ${st.reputazione}, figosità ${st.figosita}.`;
    const canFiles = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const shareBtn = d.querySelector('.share');
    shareBtn.hidden = !canFiles && !navigator.share;
    shareBtn.onclick = async () => {
      try {
        if (canFiles) await navigator.share({ files: [file], text: messaggio(st), title: 'Il mio status su ' + TITOLO });
        else await navigator.share({ text: messaggio(st), url: `https://${SITE}/` });
      } catch (e) { if (e.name !== 'AbortError') out.textContent = 'Condivisione non riuscita: scarica l\'immagine e mandala a mano.'; }
    };
    d.querySelector('.download').onclick = () => {
      const a = document.createElement('a');
      a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
      out.textContent = 'Immagine scaricata.';
    };
    d.querySelector('.copy').onclick = async () => {
      try { await navigator.clipboard.writeText(messaggio(st)); out.textContent = 'Testo copiato.'; }
      catch { window.prompt('Copia il testo', messaggio(st)); }
    };
    d.showModal();
  }

  window.tabbozStatus = { open, readStatus, draw };
})();
