import * as THREE from 'three';
import { ClassType } from '../../shared/types';

export class CharacterModel {
    public mesh: THREE.Group;
    private classType: ClassType;

    // Parts for animation
    private leftLeg: THREE.Mesh;
    private rightLeg: THREE.Mesh;
    private leftArm: THREE.Mesh;
    private rightArm: THREE.Mesh;
    private body: THREE.Mesh;
    private head: THREE.Mesh;
    private weapon: THREE.Mesh | null = null;

    constructor(classType: ClassType, color: number) {
        this.classType = classType;
        this.mesh = new THREE.Group();

        // Hordes.io palette: flat, vibrant colors
        const mat = new THREE.MeshPhongMaterial({ color, flatShading: true });
        const skinMat = new THREE.MeshPhongMaterial({ color: 0xffdbac, flatShading: true });
        const darkMat = new THREE.MeshPhongMaterial({ color: 0x333333, flatShading: true });

        // Body (Blocky)
        const bodyGeo = new THREE.BoxGeometry(0.7, 0.9, 0.4);
        this.body = new THREE.Mesh(bodyGeo, mat);
        this.body.position.y = 1.05;
        this.body.castShadow = true;
        this.mesh.add(this.body);

        // Head (Classic Hordes block head)
        const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        this.head = new THREE.Mesh(headGeo, skinMat);
        this.head.position.y = 1.7;
        this.head.castShadow = true;
        this.mesh.add(this.head);

        // Eyes (Simple blocks)
        const eyeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const leftEye = new THREE.Mesh(eyeGeo, darkMat);
        leftEye.position.set(-0.15, 0.05, 0.25);
        this.head.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeo, darkMat);
        rightEye.position.set(0.15, 0.05, 0.25);
        this.head.add(rightEye);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.3, 0.6, 0.3);
        this.leftLeg = new THREE.Mesh(legGeo, mat);
        this.leftLeg.position.set(-0.2, 0.3, 0);
        this.leftLeg.castShadow = true;
        this.mesh.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, mat);
        this.rightLeg.position.set(0.2, 0.3, 0);
        this.rightLeg.castShadow = true;
        this.mesh.add(this.rightLeg);

        // Arms
        const armGeo = new THREE.BoxGeometry(0.25, 0.7, 0.25);
        this.leftArm = new THREE.Mesh(armGeo, skinMat);
        this.leftArm.position.set(-0.5, 1.2, 0);
        this.leftArm.castShadow = true;
        this.mesh.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeo, skinMat);
        this.rightArm.position.set(0.5, 1.2, 0);
        this.rightArm.castShadow = true;
        this.mesh.add(this.rightArm);

        this.addWeapon();
    }

    private addWeapon() {
        let weaponGeo;
        const weaponMat = new THREE.MeshPhongMaterial({ color: 0xbdc3c7, flatShading: true });

        switch(this.classType) {
            case ClassType.WARRIOR:
                weaponGeo = new THREE.BoxGeometry(0.15, 1.4, 0.25);
                break;
            case ClassType.MAGE:
                weaponGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.8);
                break;
            case ClassType.ARCHER:
                weaponGeo = new THREE.TorusGeometry(0.5, 0.06, 8, 12, Math.PI);
                break;
            case ClassType.ASSASSIN:
                weaponGeo = new THREE.BoxGeometry(0.08, 0.8, 0.15);
                break;
        }

        this.weapon = new THREE.Mesh(weaponGeo, weaponMat);
        this.weapon.position.set(0, -0.4, 0.4);
        this.weapon.rotation.x = Math.PI / 2;
        this.weapon.castShadow = true;
        this.rightArm.add(this.weapon);

        // Add a gem/glow to mage staff
        if (this.classType === ClassType.MAGE) {
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({color: 0x3498db}));
            gem.position.y = 1;
            this.weapon.add(gem);
        }
    }

    public updateAnimation(state: string, time: number) {
        const speed = state === 'run' ? 12 : 2;
        const amplitude = state === 'run' ? 0.6 : 0.05;

        if (state === 'run') {
            const legRot = Math.sin(time * speed) * amplitude;
            this.leftLeg.rotation.x = legRot;
            this.rightLeg.rotation.x = -legRot;

            this.leftArm.rotation.x = -legRot * 1.2;
            this.rightArm.rotation.x = legRot * 1.2;

            this.body.position.y = 1.05 + Math.abs(Math.sin(time * speed)) * 0.1;
            this.head.position.y = 1.7 + Math.abs(Math.sin(time * speed)) * 0.05;
        } else {
            // Idle breathing
            this.leftLeg.rotation.x = 0;
            this.rightLeg.rotation.x = 0;
            const idleWave = Math.sin(time * speed) * amplitude;
            this.leftArm.rotation.z = -0.1 - idleWave;
            this.rightArm.rotation.z = 0.1 + idleWave;
            this.body.position.y = 1.05 + idleWave * 0.2;
            this.head.position.y = 1.7 + idleWave * 0.1;
        }
    }
}
