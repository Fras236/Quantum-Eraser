/* Live camera panel: shows the webcam, measures brightness along a row,
   and lets you save snapshots / graphs / CSV.  Needs templates/partials/camera_panel.html */
'use strict';

(() => {
  const $ = id => document.getElementById(id);
  if (!$('cameraPanel')) return;

  const video = $('camVideo'), overlay = $('camOverlay'), msg = $('camMsg');
  const profile = $('camProfile'), select = $('camSelect');
  const grab = document.createElement('canvas');
  const gctx = grab.getContext('2d', { willReadFrequently: true });
  let stream = null, raf = 0, frozen = false, lastProfile = null;

  const getRow = QE.bindRange('camRow', v => v + ' %');
  const getBand = QE.bindRange('camBand', v => v + ' px');

  const buttons = ['camSnap', 'camSaveProfile', 'camSaveCsv', 'camFreeze'].map($);
  function setRunning(on) {
    $('camStart').disabled = on; $('camStop').disabled = !on;
    buttons.forEach(b => b.disabled = !on);
    msg.style.display = on ? 'none' : 'flex';
  }

  async function listCameras() {
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      const current = select.value;
      select.innerHTML = '<option value="">Default camera</option>' +
        devices.map((d, i) => `<option value="${d.deviceId}">${d.label || 'Camera ' + (i + 1)}</option>`).join('');
      select.value = current;
    } catch (_) { /* ignore */ }
  }

  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      msg.textContent = 'Camera access is not available in this window. Try running with "--browser" or use Chrome/Edge.';
      return;
    }
    stop();
    msg.textContent = 'Starting camera… (allow access if asked)';
    try {
      const id = select.value;
      stream = await navigator.mediaDevices.getUserMedia({
        video: id ? { deviceId: { exact: id }, width: { ideal: 1280 }, height: { ideal: 720 } }
                  : { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      setRunning(true);
      listCameras();
      frozen = false; $('camFreeze').textContent = '❚❚ Freeze';
      loop();
    } catch (e) {
      stream = null; setRunning(false);
      msg.textContent = (e && e.name === 'NotAllowedError')
        ? 'Camera permission was denied. Allow camera access for this app in your system settings, then try again.'
        : (e && e.name === 'NotFoundError') ? 'No camera was found.' : 'Could not start the camera: ' + e;
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video.srcObject = null;
    overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    setRunning(false);
    msg.textContent = 'Camera is off. Press “Start camera”.';
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (frozen || !video.videoWidth) return;
    const W = video.videoWidth, H = video.videoHeight;
    if (grab.width !== W || grab.height !== H) { grab.width = W; grab.height = H; overlay.width = W; overlay.height = H; }
    const mirror = $('camMirror').checked;
    gctx.save();
    if (mirror) { gctx.translate(W, 0); gctx.scale(-1, 1); }
    gctx.drawImage(video, 0, 0, W, H);
    gctx.restore();
    video.style.transform = mirror ? 'scaleX(-1)' : '';

    const row = Math.round((H - 1) * getRow() / 100);
    const band = Math.max(1, getBand());
    const y0 = Math.max(0, Math.min(H - band, row - Math.floor(band / 2)));
    const data = gctx.getImageData(0, y0, W, band).data;
    const vals = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let r = 0; r < band; r++) {
        const k = 4 * (r * W + x);
        s += 0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2];
      }
      vals[x] = s / band / 255;
    }
    lastProfile = { vals, row, band, W, H };

    // overlay line
    const o = overlay.getContext('2d');
    o.clearRect(0, 0, W, H);
    o.fillStyle = 'rgba(255, 220, 0, 0.18)'; o.fillRect(0, y0, W, band);
    o.strokeStyle = '#ffdc00'; o.lineWidth = Math.max(1, W / 640);
    o.beginPath(); o.moveTo(0, row + 0.5); o.lineTo(W, row + 0.5); o.stroke();

    drawProfile();
  }

  function drawProfile() {
    if (!lastProfile) return;
    const { vals, W } = lastProfile;
    const xs = Array.from({ length: W }, (_, i) => i);
    QE.linePlot(profile, {
      series: [{ xs, ys: Array.from(vals), color: '#ffdc00', width: 1.8 }],
      xLabel: 'Pixel across image', yLabel: 'Brightness (0–1)',
      xMin: 0, xMax: W - 1, yMax: 1,
    });
    let mx = 0, mn = 1;
    // ignore 5% at each edge (vignetting)
    for (let i = Math.floor(W * 0.05); i < W * 0.95; i++) { mx = Math.max(mx, vals[i]); mn = Math.min(mn, vals[i]); }
    $('camVis').textContent = mx > 0.02 ? ((mx - mn) / (mx + mn) * 100).toFixed(0) + ' %' : '–';
    $('camRes').textContent = `${lastProfile.W}×${lastProfile.H}`;
  }

  $('camStart').onclick = start;
  $('camStop').onclick = stop;
  select.onchange = () => { if (stream) start(); };
  $('camFreeze').onclick = () => {
    frozen = !frozen;
    $('camFreeze').textContent = frozen ? '▶ Resume' : '❚❚ Freeze';
    if (frozen) video.pause(); else video.play();
  };
  $('camSnap').onclick = () => {
    const c = document.createElement('canvas');
    c.width = grab.width; c.height = grab.height;
    const x = c.getContext('2d'); x.drawImage(grab, 0, 0); x.drawImage(overlay, 0, 0);
    QE.saveCanvas(c, `camera-snapshot-${QE.timestamp()}.png`);
  };
  $('camSaveProfile').onclick = () => QE.saveCanvas(profile, `camera-profile-${QE.timestamp()}.png`);
  $('camSaveCsv').onclick = () => {
    if (!lastProfile) return;
    let csv = `# row ${lastProfile.row}, ${lastProfile.band} rows averaged, ${lastProfile.W}x${lastProfile.H}\npixel,brightness\n`;
    lastProfile.vals.forEach((v, i) => { csv += `${i},${v.toFixed(5)}\n`; });
    QE.saveText(csv, `camera-profile-${QE.timestamp()}.csv`);
  };
  window.addEventListener('beforeunload', stop);

  // empty graph at start
  QE.linePlot(profile, { series: [], xLabel: 'Pixel across image', yLabel: 'Brightness (0–1)', xMin: 0, xMax: 640, yMax: 1 });
})();
