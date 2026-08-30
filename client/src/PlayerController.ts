import * as THREE from 'three';
import { InputHandler } from './Input';
import { PlayerState } from '../../shared/types';

export class PlayerController {
    private input: InputHandler;
    private camera: THREE.PerspectiveCamera;
    private playerGroup: THREE.Group;

    private cameraDistance = 15;
    private cameraPitch = 0.4;
    private cameraYaw = 0;

    private moveSpeed = 12;
    private velocity = new THREE.Vector3();
    private isGrounded = true;
    private gravity = -40;
    private raycaster = new THREE.Raycaster();

    constructor(camera: THREE.PerspectiveCamera, playerGroup: THREE.Group, input: InputHandler) {
        this.camera = camera;
        this.playerGroup = playerGroup;
        this.input = input;
        window.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    public update(delta: number): Partial<PlayerState> {
        this.updateCamera(delta);
        return this.updateMovement(delta);
    }

    private updateCamera(delta: number) {
        if (this.input.mouse.down) {
            this.cameraYaw -= this.input.mouseMove.dx * 0.005;
            this.cameraPitch = Math.max(-Math.PI/4, Math.min(Math.PI/3, this.cameraPitch + this.input.mouseMove.dy * 0.005));
        }

        window.onwheel = (e) => {
            this.cameraDistance = Math.max(5, Math.min(50, this.cameraDistance + e.deltaY * 0.02));
        };

        const offset = new THREE.Vector3(
            Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDistance,
            Math.sin(this.cameraPitch) * this.cameraDistance + 3,
            Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDistance
        );

        this.camera.position.copy(this.playerGroup.position).add(offset);
        this.camera.lookAt(this.playerGroup.position.clone().add(new THREE.Vector3(0, 2, 0)));
    }

    private updateMovement(delta: number): Partial<PlayerState> {
        const moveDir = new THREE.Vector3();
        if (this.input.isKeyDown('KeyW')) moveDir.z -= 1;
        if (this.input.isKeyDown('KeyS')) moveDir.z += 1;
        if (this.input.isKeyDown('KeyA')) moveDir.x -= 1;
        if (this.input.isKeyDown('KeyD')) moveDir.x += 1;

        if (moveDir.length() > 0) {
            moveDir.normalize();
            moveDir.applyMatrix4(new THREE.Matrix4().makeRotationY(this.cameraYaw));
            this.velocity.x = moveDir.x * this.moveSpeed;
            this.velocity.z = moveDir.z * this.moveSpeed;
            this.playerGroup.rotation.y = THREE.MathUtils.lerp(this.playerGroup.rotation.y, Math.atan2(moveDir.x, moveDir.z), 0.15);
        } else {
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        // Terrain following (Raycasting)
        this.raycaster.set(this.playerGroup.position.clone().add(new THREE.Vector3(0, 50, 0)), new THREE.Vector3(0, -1, 0));
        const intersects = this.raycaster.intersectObjects(this.playerGroup.parent!.children, true);

        let groundY = 0;
        for (const intersect of intersects) {
            if (intersect.object.name === "Terrain") {
                groundY = intersect.point.y;
                break;
            }
        }

        if (this.playerGroup.position.y > groundY + 0.1) {
            this.velocity.y += this.gravity * delta;
        } else {
            this.playerGroup.position.y = groundY;
            this.velocity.y = 0;
            if (this.input.isKeyDown('Space')) this.velocity.y = 15;
        }

        this.playerGroup.position.add(this.velocity.clone().multiplyScalar(delta));

        return {
            position: { x: this.playerGroup.position.x, y: this.playerGroup.position.y, z: this.playerGroup.position.z },
            rotation: this.playerGroup.rotation.y,
            animation: moveDir.length() > 0 ? 'run' : 'idle'
        };
    }
}
