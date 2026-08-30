import * as THREE from 'three';

interface FloatingText {
    element: HTMLElement;
    position: THREE.Vector3;
    life: number;
    maxLife: number;
    offsetY: number;
    isPermanent?: boolean;
}

export class FloatingTextManager {
    private texts: FloatingText[] = [];
    private camera: THREE.PerspectiveCamera;
    private container: HTMLElement;

    constructor(camera: THREE.PerspectiveCamera) {
        this.camera = camera;
        this.container = document.createElement('div');
        this.container.id = 'floating-text-container';
        this.container.style.position = 'absolute';
        this.container.style.top = '0';
        this.container.style.left = '0';
        this.container.style.pointerEvents = 'none';
        this.container.style.width = '100%';
        this.container.style.height = '100%';
        this.container.style.overflow = 'hidden';
        document.body.appendChild(this.container);
    }

    public addText(text: string, position: THREE.Vector3, color: string = '#ff0000', isCrit: boolean = false) {
        const element = document.createElement('div');
        element.style.position = 'absolute';
        element.style.color = color;
        element.style.fontWeight = 'bold';
        element.style.fontSize = isCrit ? '26px' : '20px';
        element.style.fontFamily = '"Segoe UI", sans-serif';
        element.style.textShadow = '2px 2px 0px #000';
        element.style.whiteSpace = 'nowrap';
        element.innerText = text;
        this.container.appendChild(element);

        this.texts.push({
            element,
            position: position.clone(),
            life: 1.0,
            maxLife: 1.0,
            offsetY: 0
        });
    }

    // New: for player names
    public createTag(text: string, color: string = '#ffffff'): { update: (pos: THREE.Vector3) => void, remove: () => void } {
        const element = document.createElement('div');
        element.style.position = 'absolute';
        element.style.color = color;
        element.style.fontWeight = 'bold';
        element.style.fontSize = '14px';
        element.style.textShadow = '1px 1px 2px #000';
        element.style.whiteSpace = 'nowrap';
        element.innerText = text;
        this.container.appendChild(element);

        const update = (pos: THREE.Vector3) => {
            const screenPos = pos.clone();
            screenPos.y += 2.2; // Height above head
            screenPos.project(this.camera);

            if (screenPos.z > 1) {
                element.style.display = 'none';
                return;
            }
            element.style.display = 'block';

            const x = (screenPos.x * 0.5 + 0.5) * window.innerWidth;
            const y = (screenPos.y * -0.5 + 0.5) * window.innerHeight;
            element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
        };

        const remove = () => {
            if (element.parentNode) this.container.removeChild(element);
        };

        return { update, remove };
    }

    public update(delta: number) {
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const ft = this.texts[i];
            ft.life -= delta;
            ft.offsetY += delta * 2;

            if (ft.life <= 0) {
                this.container.removeChild(ft.element);
                this.texts.splice(i, 1);
                continue;
            }

            const screenPos = ft.position.clone();
            screenPos.y += 2 + ft.offsetY;
            screenPos.project(this.camera);

            const x = (screenPos.x * 0.5 + 0.5) * window.innerWidth;
            const y = (screenPos.y * -0.5 + 0.5) * window.innerHeight;

            ft.element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${ft.life + 0.5})`;
            ft.element.style.opacity = ft.life.toString();
        }
    }
}
