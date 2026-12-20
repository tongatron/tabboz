// Audio on/off. GPL-3.0.
// Il motore suona i WAV con new Audio(...).play(): da spento, play() non fa nulla.
(() => {
  const KEY = 'tabboz.audio';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch {}
  const playing = new Set();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (muted) return Promise.resolve();
    playing.add(this);
    this.addEventListener('ended', () => playing.delete(this), {once: true});
    return play.call(this);
  };
  function render(button) {
    button.setAttribute('aria-pressed', String(!muted));
    button.title = muted ? 'Audio spento: tocca per accendere' : 'Audio acceso: tocca per spegnere';
    button.querySelector('span').textContent = muted ? 'Audio off' : 'Audio on';
    button.classList.toggle('muted', muted);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('audio');
    if (!button) return;
    render(button);
    button.onclick = () => {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch {}
      if (muted) { for (const a of playing) a.pause(); playing.clear(); }
      render(button);
    };
  });
})();
