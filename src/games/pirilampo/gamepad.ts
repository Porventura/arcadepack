export interface GamepadSnapshot {
  connected: boolean;
  dx: number;
  dy: number;
  fire: boolean;
  bombPressed: boolean;
  confirmPressed: boolean;
  pausePressed: boolean;
  leftPressed: boolean;
  rightPressed: boolean;
}

export function createGamepadPoller(): () => GamepadSnapshot {
  let prevBomb = false;
  let prevConfirm = false;
  let prevPause = false;
  let prevLeft = false;
  let prevRight = false;

  return () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i]!.connected) {
        gp = pads[i];
        break;
      }
    }

    if (!gp) {
      prevBomb = prevConfirm = prevPause = prevLeft = prevRight = false;
      return {
        connected: false,
        dx: 0,
        dy: 0,
        fire: false,
        bombPressed: false,
        confirmPressed: false,
        pausePressed: false,
        leftPressed: false,
        rightPressed: false,
      };
    }

    const btn = (idx: number) => Boolean(gp!.buttons[idx] && gp!.buttons[idx].pressed);
    const dead = (v: number) => (Math.abs(v) < 0.22 ? 0 : v);

    const ax = dead(gp.axes[0] || 0);
    const ay = dead(gp.axes[1] || 0);
    const dLeft = btn(14);
    const dRight = btn(15);
    const dUp = btn(12);
    const dDown = btn(13);

    const dx = ax !== 0 ? ax : (dRight ? 1 : 0) - (dLeft ? 1 : 0);
    const dy = ay !== 0 ? ay : (dDown ? 1 : 0) - (dUp ? 1 : 0);

    const fire = btn(0) || btn(2) || btn(7);
    const bombNow = btn(1) || btn(4) || btn(5);
    const confirmNow = btn(0) || btn(9);
    const pauseNow = btn(9) || btn(8);
    const leftNow = dLeft || ax < -0.6;
    const rightNow = dRight || ax > 0.6;

    const snap: GamepadSnapshot = {
      connected: true,
      dx,
      dy,
      fire,
      bombPressed: bombNow && !prevBomb,
      confirmPressed: confirmNow && !prevConfirm,
      pausePressed: pauseNow && !prevPause,
      leftPressed: leftNow && !prevLeft,
      rightPressed: rightNow && !prevRight,
    };

    prevBomb = bombNow;
    prevConfirm = confirmNow;
    prevPause = pauseNow;
    prevLeft = leftNow;
    prevRight = rightNow;

    return snap;
  };
}
