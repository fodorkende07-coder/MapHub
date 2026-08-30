import * as THREE from 'three';

export class ParticleManager {
    private scene: THREE.Scene;
    private particles: { mesh: THREE.Mesh, velocity: THREE.Vector3, life: number }[] = [];

    constructor(scene: THREE.Scene) {
        this.scene = scene;
    }

    public createExplosion(position: THREE.Vector3, color: number, count: number = 10) {
        const geometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
        const material = new THREE.MeshBasicMaterial({ color });

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.copy(position);

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                (Math.random()) * 5,
                (Math.random() - 0.5) * 5
            );

            this.particles.push({ mesh, velocity, life: 1.0 });
            this.scene.add(mesh);
        }
    }

    public update(delta: number) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= delta * 2;

            p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));
            p.velocity.y -= 9.8 * delta; // Gravity
            p.mesh.scale.setScalar(p.life);

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
            }
        }
    }
}
