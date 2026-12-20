// Installazione come app, guida passo passo, condivisione e gioco offline. GPL-3.0.
(() => {
  const installButton = document.querySelector('#install');
  const statusLine = document.querySelector('#app-status');
  const DISMISS = 'tabboz.install.later';
  const ua = navigator.userAgent;
  const isAndroid = /Android/.test(ua);
  const isIOS = !isAndroid && (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const isPhone = isIOS || isAndroid || matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
  const iosOtherBrowser = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installPrompt = null;

  const share = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10 2v11M6 6l4-4 4 4M5 9H3v9h14V9h-2"/></svg>';
  const dots = '<b aria-hidden="true">⋮</b>';
  function steps() {
    if (iosOtherBrowser) return [
      'Su iPhone l\'installazione funziona da <b>Safari</b>.',
      'Copia il link con il pulsante qui sotto e incollalo in Safari.',
      'Poi segui i passaggi che compaiono lì.'];
    if (isIOS) return [
      `Tocca il pulsante <b>Condividi</b> ${share} nella barra di Safari (in basso, o in alto su iPad).`,
      'Scorri e scegli <b>Aggiungi alla schermata Home</b>.',
      'Tocca <b>Aggiungi</b>: trovi Tamarro 2027 tra le tue app.'];
    if (isAndroid) return [
      `Apri il menu del browser ${dots} in alto a destra.`,
      'Scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.',
      'Conferma con <b>Installa</b>: trovi Tamarro 2027 tra le tue app.'];
    return [
      'Su computer: in Chrome o Edge clicca l\'icona di installazione nella barra degli indirizzi.',
      'In Safari su Mac: menu <b>File</b> → <b>Aggiungi al Dock</b>.',
      'Sul telefono: apri questa pagina e tocca <b>Installa</b>.'];
  }

  const guide = document.createElement('dialog');
  guide.id = 'install-guide';
  guide.innerHTML = `<form method="dialog">
    <h2>Installa Tamarro Simulator 2027</h2>
    <p>Diventa un'app: icona sulla schermata Home, schermo intero e gioco anche offline. Gratis, niente store.</p>
    <ol></ol>
    <div class="row"><button type="button" class="primary now" hidden>Installa ora</button><button type="button" class="copy" hidden>Copia il link</button><button value="close">Chiudi</button></div>
  </form>`;
  document.body.append(guide);
  const nowButton = guide.querySelector('.now');
  const copyButton = guide.querySelector('.copy');
  copyButton.hidden = !iosOtherBrowser;
  copyButton.onclick = async () => {
    try { await navigator.clipboard.writeText(location.origin + location.pathname); copyButton.textContent = 'Link copiato'; }
    catch { window.prompt('Copia il link', location.origin + location.pathname); }
  };
  nowButton.onclick = () => promptInstall();
  function openGuide() {
    guide.querySelector('ol').innerHTML = steps().map(s => `<li>${s}</li>`).join('');
    nowButton.hidden = !installPrompt;
    guide.showModal();
  }
  async function promptInstall() {
    if (!installPrompt) return openGuide();
    if (guide.open) guide.close();
    await installPrompt.prompt();
    installPrompt = null;
  }

  // Banner in basso sul telefono, finché non installi o scegli "Più tardi" (torna dopo 7 giorni).
  const banner = document.createElement('aside');
  banner.id = 'install-banner';
  banner.hidden = true;
  banner.innerHTML = '<img src="app/icon-192.png" alt=""><p><b>Gioca come un\'app</b><br>Installala sulla schermata Home.</p><button class="primary">Installa</button><button class="later">Più tardi</button>';
  document.body.append(banner);
  banner.querySelector('.primary').onclick = () => { banner.hidden = true; promptInstall(); };
  banner.querySelector('.later').onclick = () => {
    banner.hidden = true;
    try { localStorage.setItem(DISMISS, String(Date.now())); } catch {}
  };
  function maybeShowBanner() {
    if (installed() || !isPhone) return;
    let later = 0;
    try { later = Number(localStorage.getItem(DISMISS)) || 0; } catch {}
    if (Date.now() - later < 7 * 864e5) return;
    setTimeout(() => { if (!installed()) banner.hidden = false; }, 2500);
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    if (installButton) installButton.hidden = true;
    banner.hidden = true;
  });
  if (installButton) {
    installButton.hidden = installed();
    installButton.onclick = () => promptInstall();
  }
  maybeShowBanner();

  document.querySelector('#share')?.addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, text: 'Hai 10.000 lire in tasca. Quanto ti durano?', url });
      } else {
        await navigator.clipboard.writeText(url);
        statusLine.textContent = 'Link copiato.';
      }
    } catch (error) {
      if (error.name !== 'AbortError') window.prompt('Copia il link al gioco', url);
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => { if (statusLine && !statusLine.textContent) statusLine.textContent = 'Pronto per giocare offline.'; })
      .catch(() => { if (statusLine) statusLine.textContent = 'Modalità offline non disponibile.'; });
  }
})();
