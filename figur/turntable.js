// Drehbare Figur: Ziehen mit der Maus, Nachdrehen und langsames Zurückfedern.

// Passt die Auflösung an die Anzeigegröße an. Falsch, wenn nichts zu sehen ist.
export function fit(canvas) {
  const scale = Math.min(devicePixelRatio, 2);
  const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return width > 0 && height > 0;
}

// view: yaw (aktuell), target (Ruhelage) und velocity. onDrag läuft bei jeder Mausbewegung beim Ziehen.
export function turntable(canvas, view, onDrag) {
  let dragging = false, last = 0, dragEnd = -10;
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    view.velocity = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const turn = event.movementX * 0.011;
    view.yaw += turn;
    view.velocity = turn * 60;
    onDrag();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, () => { dragging = false; dragEnd = last; });
  }
  return {
    move(t, delta) {
      last = t;
      if (dragging) return;
      if (t - dragEnd < 2.5) { // nach dem Ziehen ausdrehen lassen
        view.yaw += view.velocity * delta;
        view.velocity *= Math.exp(-delta * 3);
        view.target = view.yaw;
        return;
      }
      const goal = view.target + Math.sin(t * 0.5) * 0.22; // gefedert zur Ruhelage, dabei leicht hin und her
      view.velocity += ((goal - view.yaw) * 26 - view.velocity * 8.4) * delta;
      view.yaw += view.velocity * delta;
    },
    // Eine volle Drehung bis zur Ruhelage.
    spin() {
      const turn = Math.PI * 2;
      view.yaw = view.target + ((view.yaw - view.target) % turn) - turn;
      view.velocity = 0;
      dragEnd = -10;
    },
  };
}
