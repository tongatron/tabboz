const installButton = document.querySelector('#install');
const statusLine = document.querySelector('#app-status');
let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.onclick = async () => {
  if (installPrompt) {
    await installPrompt.prompt();
    installPrompt = null;
    installButton.hidden = true;
  } else {
    statusLine.textContent = 'In Safari apri Condividi e scegli Aggiungi alla schermata Home.';
  }
};
if ((/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !navigator.standalone) installButton.hidden = false;
window.addEventListener('appinstalled', () => { installButton.hidden = true; });
document.querySelector('#share').onclick = async () => {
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
};
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      if (!statusLine.textContent) statusLine.textContent = 'Pronto per giocare offline.';
    })
    .catch(() => { statusLine.textContent = 'Modalità offline non disponibile.'; });
}
