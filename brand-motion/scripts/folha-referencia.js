// Folha de contato de um vídeo de referência, numa captura só (ex.: uma página do lowkey.so).
// Cole no executor de JavaScript do navegador, com a página do vídeo aberta; espere ~20 s,
// confira `window.__folha` (done: true) e tire UMA captura de tela. Recarregue a página para repetir.
// A folha é devolvida pelo próprio <video>: com o painel oculto, só a camada de vídeo é repintada.
window.__folha = { done: false, quadros: 0 };
(async () => {
  let v;
  for (let k = 0; k < 40; k++) { // o player leva alguns segundos para carregar
    v = document.querySelector('video');
    if (v && isFinite(v.duration)) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!v || !isFinite(v.duration)) { window.__folha.erro = 'sem vídeo na página'; return; }
  v.muted = true; v.pause();
  const d = v.duration;
  // quatro quadros nos 5 primeiros segundos (o gancho), o resto espalhado, e o último
  const tempos = [0.1, 1, 2.5, 5, ...Array.from({ length: 7 }, (_, i) => 5 + ((d - 6) * (i + 1)) / 8), d - 0.5];
  const folha = document.createElement('canvas'); folha.width = 1280; folha.height = 540;
  const g = folha.getContext('2d');
  for (const t of tempos) {
    await new Promise((r) => { v.addEventListener('seeked', r, { once: true }); v.currentTime = t; setTimeout(r, 3000); });
    await new Promise((r) => setTimeout(r, 200));
    const i = window.__folha.quadros++, x = (i % 4) * 320, y = Math.floor(i / 4) * 180;
    const e = Math.min(318 / v.videoWidth, 178 / v.videoHeight); // vídeo quadrado ou em pé não estica
    const w = v.videoWidth * e, h = v.videoHeight * e;
    g.drawImage(v, x + (318 - w) / 2, y + (178 - h) / 2, w, h);
    g.fillStyle = '#ff0'; g.fillRect(x, y, 56, 18);
    g.fillStyle = '#000'; g.font = 'bold 14px sans-serif'; g.fillText(t.toFixed(1) + 's', x + 4, y + 14);
  }
  v.style.objectFit = 'contain';
  v.removeAttribute('src'); v.srcObject = folha.captureStream(); await v.play();
  window.__folha.done = true; window.__folha.duracao = d;
  setInterval(() => { g.fillStyle = 'rgba(0,0,0,0.004)'; g.fillRect(0, 0, 1, 1); }, 200);
})();
'iniciado'
