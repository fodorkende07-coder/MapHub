export class InputHandler {
    public keys: { [key: string]: boolean } = {};
    public mouse: { x: number, y: number, down: boolean } = { x: 0, y: 0, down: false };
    public mouseMove: { dx: number, dy: number } = { dx: 0, dy: 0 };

    constructor() {
        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);

        window.addEventListener('mousedown', () => this.mouse.down = true);
        window.addEventListener('mouseup', () => this.mouse.down = false);

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            this.mouseMove.dx = e.movementX;
            this.mouseMove.dy = e.movementY;
        });
    }

    public isKeyDown(code: string): boolean {
        return !!this.keys[code];
    }
}
