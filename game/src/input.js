// Keyboard and mouse input for Sunset Strikers.
// WASD or arrows move, Shift sprints, Space / J shoots, K / X passes,
// mouse click shoots toward the cursor. All state is polled once per frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this._onKeyDown = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
    };
    this._onKeyUp = (event) => {
      this.keys.delete(event.key.toLowerCase());
    };
    this._onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    };
    this._onMouseDown = (event) => {
      this._onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this._onMouseUp = () => {
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  held(...names) {
    return names.some((name) => this.keys.has(name));
  }

  get moveX() {
    let x = 0;
    if (this.held('a', 'arrowleft')) x -= 1;
    if (this.held('d', 'arrowright')) x += 1;
    return x;
  }

  get moveY() {
    let y = 0;
    if (this.held('w', 'arrowup')) y -= 1;
    if (this.held('s', 'arrowdown')) y += 1;
    return y;
  }

  get sprint() {
    return this.held('shift');
  }

  get shootPressed() {
    return this.held(' ', 'j');
  }

  get passPressed() {
    return this.held('k', 'x');
  }

  // A mouse click is consumed once, so one click is one shot.
  consumeClick() {
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return clicked;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mouseup', this._onMouseUp);
  }
}
