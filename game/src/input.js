// EMBER DASH — keyboard and pointer input.
// Tracks held keys, the pointer position, and edge-triggered actions
// (dash, confirm, restart) so the game logic never reads raw events.

export function createInput(canvas) {
  const keys = new Set();
  let pointerX = null;
  let pointerY = null;
  let pointerActiveAt = -Infinity;
  let pointerDownAt = -Infinity;
  let dashQueued = false;
  let confirmQueued = false;

  function isMoveKey(code) {
    return (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD'
    );
  }

  function onKeyDown(event) {
    if (isMoveKey(event.code) || event.code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') dashQueued = true;
    if (event.code === 'Enter' || event.code === 'KeyR' || event.code === 'Space') {
      confirmQueued = true;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    pointerX = (event.clientX - rect.left) * scaleX;
    pointerY = (event.clientY - rect.top) * scaleY;
    pointerActiveAt = performance.now() / 1000;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    pointerDownAt = performance.now() / 1000;
    dashQueued = true;
    confirmQueued = true;
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len, fromKeys: true };
    }
    return { x: 0, y: 0, fromKeys: false };
  }

  function pointerTarget(now) {
    if (pointerX === null || pointerY === null) return null;
    // The pointer steers only while it was moved recently; stale positions
    // must not drag the player after the mouse stops.
    if (now - pointerActiveAt > 2.5) return null;
    return { x: pointerX, y: pointerY };
  }

  return {
    moveVector,
    pointerTarget,
    takeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },
    takeConfirm() {
      const c = confirmQueued;
      confirmQueued = false;
      return c;
    },
    pointerRecentlyDown(now) {
      return now - pointerDownAt < 0.25;
    },
    detach() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
