/* KI-Beitrag (Claude, GB-7), 22.12.2026 – Stoff-Labor: spielt Blender-Simulationen (GLB mit Formschlüsseln) ab.
   26.12.2026: dazu Fälle aus dem Stoff-Löser von First (Zelt im Wind, Zelt im Sturm, Tischtuchtrick) mit eigenen Werten, Phasen, Blick und Link zum Selbstspielen.
   Freigabe Kenny (GB-8) offen. Daten: faelle.json (Messung aus dem Blender-Add-on „Caelum Stoff-Labor“). */
(function () {
  "use strict";
  const THREE = window.THREE;
  const $ = id => document.getElementById(id);
  const canvas = $("gl"), buehne = $("buehne");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(40, 1, 0.02, 50);
  szene.add(new THREE.HemisphereLight(0xffffff, 0x8a8170, 1.6));
  const sonne = new THREE.DirectionalLight(0xffffff, 2.2);
  sonne.position.set(1.5, 3, 2);
  szene.add(sonne);

  // Kamera: drehen mit Ziehen, Zoom mit Rad
  const blick = { gier: -0.5, nick: 0.75, abstand: 2.4, ziel: new THREE.Vector3(0.15, 0.7, 0.25) };
  function kameraSetzen() {
    const c = Math.cos(blick.nick);
    kamera.position.set(blick.ziel.x + Math.sin(blick.gier) * c * blick.abstand,
                        blick.ziel.y + Math.sin(blick.nick) * blick.abstand,
                        blick.ziel.z + Math.cos(blick.gier) * c * blick.abstand);
    kamera.lookAt(blick.ziel);
  }
  let zug = null;
  buehne.addEventListener("pointerdown", e => { zug = { x: e.clientX, y: e.clientY }; buehne.setPointerCapture(e.pointerId); buehne.classList.add("ziehen"); });
  buehne.addEventListener("pointermove", e => {
    if (!zug) return;
    blick.gier -= (e.clientX - zug.x) * 0.006;
    blick.nick = Math.max(0.08, Math.min(1.45, blick.nick + (e.clientY - zug.y) * 0.005));
    zug = { x: e.clientX, y: e.clientY };
  });
  const loslassen = () => { zug = null; buehne.classList.remove("ziehen"); };
  buehne.addEventListener("pointerup", loslassen);
  buehne.addEventListener("pointercancel", loslassen);
  buehne.addEventListener("wheel", e => { e.preventDefault(); blick.abstand = Math.max(0.6, Math.min(14, blick.abstand * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

  function groesse() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
  }
  window.addEventListener("resize", groesse);
  groesse();

  // Zustand
  let daten = null, fall = null, modell = null, mischer = null, aktion = null, dauer = 1, spielt = true, netze = [], lauf = 0;
  const start = { gier: blick.gier, nick: blick.nick, abstand: blick.abstand, ziel: blick.ziel.clone() };
  function raeumen(o) { o.traverse(k => { if (k.geometry) k.geometry.dispose(); const m = k.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); }); }
  const lader = new THREE.GLTFLoader();
  const fmt = (z, e) => (z === null || z === undefined) ? "–" : String(z).replace(".", ",") + (e ? " " + e : "");
  const GRIFF = { KANTE_MITTE: "Kante Mitte", ECKE: "Ecke", KANTE: "ganze Kante" };

  function werteZeigen(m, f) {
    const zeilen = f.werte || [
      ["Werkstoff", m.werkstoff], ["Fläche", m.flaeche], ["Mesh-Grid", m.gitter + " (" + m.punkte + " Punkte)"],
      ["Griff", GRIFF[m.griff] || m.griff], ["Zug", fmt(m.tempo_m_s, "m/s") + " über " + fmt(m.strecke_m, "m")],
      ["Tuch folgt", fmt(m.tuch_folgt_cm, "cm")], ["Schlupf", fmt(m.schlupf_prozent, "%")],
      ["Nachrutschen", fmt(m.nachrutschen_cm, "cm")], ["Ruhe nach", m.bis_ruhe_s === null ? "noch in Bewegung" : fmt(m.bis_ruhe_s, "s")],
      ["Falten bis", fmt(m.faltenhoehe_max_cm, "cm")], ["Liegt flach", fmt(m.auflage_ende_prozent, "%")],
    ];
    const dl = $("werte");
    dl.textContent = "";
    for (const [k, v] of zeilen) {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    }
    $("erklaerung").textContent = f.erklaerung ? f.erklaerung : m.nachrutschen_cm < 0.5
      ? "Steifes Blatt: es geht als Ganzes mit und steht sofort, wenn der Griff anhält – nichts staut sich, nichts rutscht nach."
      : m.bis_ruhe_s === null
        ? "Ruck: das Tuch hat so viel Schwung, dass es nach dem Stopp weiterrutscht und sich in hohen Falten aufwirft."
        : "Weicher Stoff: beim Ziehen staut er sich hinter dem Griff; nach dem Stopp läuft der Stau aus und das Tuch rutscht nach, bis die Reibung es hält.";
  }

  function phase(t) {
    if (!fall) return "–";
    if (fall.phasen) { let text = "–"; for (const [ab, name] of fall.phasen) if (t >= ab) text = name; return text; }
    const b = fall.messung.bilder, f = t * daten.fps + 1;
    if (f < b.start) return "liegt";
    if (f < b.stopp) return "wird gezogen";
    const ruhe = fall.messung.bis_ruhe_s;
    if (ruhe !== null && f >= b.stopp + ruhe * daten.fps) return "Ruhe";
    return "Stopp – rutscht nach";
  }

  function laden(f) {
    fall = f;
    for (const b of $("faelle").children) b.setAttribute("aria-selected", b.dataset.id === f.id ? "true" : "false");
    werteZeigen(f.messung || {}, f);
    const b = f.blick || start, nr = ++lauf, selbst = $("selbst");
    blick.gier = b.gier; blick.nick = b.nick; blick.abstand = b.abstand; blick.ziel.copy(b.ziel.isVector3 ? b.ziel : new THREE.Vector3(b.ziel[0], b.ziel[1], b.ziel[2]));
    selbst.hidden = !f.spielen; if (f.spielen) selbst.href = f.spielen;
    lader.load(f.datei, gltf => {
      if (nr !== lauf) { raeumen(gltf.scene); return; }   // inzwischen wurde ein anderer Fall gewählt
      if (modell) { szene.remove(modell); raeumen(modell); }
      modell = gltf.scene;
      szene.add(modell);
      netze = [];
      const stoffe = [];
      modell.traverse(o => { if (o.isMesh && o.morphTargetInfluences && o.morphTargetInfluences.length) stoffe.push(o); });
      stoffe.forEach(o => {   // erst sammeln, dann anhängen – sonst besucht traverse das neue Netz und hängt endlos an
        {
          o.material.side = THREE.DoubleSide;
          const draht = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: 0x222222, wireframe: true, transparent: true, opacity: 0.35 }));
          draht.morphTargetInfluences = o.morphTargetInfluences;   // gleiche Gewichte → Netz folgt der Animation
          draht.morphTargetDictionary = o.morphTargetDictionary;
          draht.visible = $("netz").checked;
          o.add(draht);
          netze.push(draht);
        }
      });
      mischer = new THREE.AnimationMixer(modell);
      const clip = gltf.animations[0];
      dauer = clip ? clip.duration : 1;
      aktion = clip ? mischer.clipAction(clip) : null;
      if (aktion) { aktion.setLoop(THREE.LoopRepeat); aktion.play(); }
      spielt = true; $("spielen").textContent = "❚❚";
    }, undefined, () => { if (nr === lauf) $("erklaerung").textContent = "Das Modell konnte nicht geladen werden."; });
  }

  fetch("faelle.json").then(r => r.json()).then(d => {
    daten = d;
    for (const f of d.faelle) {
      const b = document.createElement("button");
      b.type = "button"; b.role = "tab"; b.dataset.id = f.id; b.textContent = f.titel;
      b.addEventListener("click", () => laden(f));
      $("faelle").append(b);
    }
    laden(d.faelle.find(f => "#" + f.id === location.hash) || d.faelle[0]);
  });

  $("spielen").addEventListener("click", () => { spielt = !spielt; $("spielen").textContent = spielt ? "❚❚" : "▶"; });
  $("zeit").addEventListener("input", e => { if (aktion) { aktion.time = e.target.value / 1000 * dauer; spielt = false; $("spielen").textContent = "▶"; } });
  $("netz").addEventListener("change", e => { netze.forEach(n => { n.visible = e.target.checked; }); });

  const uhr = new THREE.Clock();
  function bild() {
    const dt = uhr.getDelta();
    if (mischer) {
      mischer.update(spielt ? dt * parseFloat($("tempo").value) : 0);
      if (aktion) {
        const t = aktion.time % dauer;
        if (spielt) $("zeit").value = Math.round(t / dauer * 1000);
        $("phase").textContent = phase(t);
      }
    }
    kameraSetzen();
    renderer.render(szene, kamera);
    requestAnimationFrame(bild);
  }
  bild();
})();
