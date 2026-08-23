// Basit klavye giriş yöneticisi: hangi tuşların basılı olduğunu ve
// bir çerçevede yeni basılanları takip eder.
const Input = (() => {
  const held = new Set();
  const justPressed = new Set();

  const KEY_ALIASES = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "jump",
    KeyW: "jump",
    Space: "jump",
    KeyR: "restart",
  };

  function normalize(code) {
    return KEY_ALIASES[code] || null;
  }

  window.addEventListener("keydown", (e) => {
    const action = normalize(e.code);
    if (action) {
      if (action === "jump") e.preventDefault();
      if (!held.has(action)) justPressed.add(action);
      held.add(action);
    }
  });

  window.addEventListener("keyup", (e) => {
    const action = normalize(e.code);
    if (action) held.delete(action);
  });

  return {
    isDown(action) {
      return held.has(action);
    },
    wasJustPressed(action) {
      return justPressed.has(action);
    },
    // Her oyun döngüsü çerçevesinin sonunda çağrılmalı.
    endFrame() {
      justPressed.clear();
    },
  };
})();
