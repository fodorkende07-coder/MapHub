import * as THREE from 'three';
import { AssetLoader } from './AssetLoader';

export class WorldManager {
    private scene: THREE.Scene;
    private assets: AssetLoader;
    private tileSize = 20;

    constructor(scene: THREE.Scene, assets: AssetLoader) {
        this.scene = scene;
        this.assets = assets;
    }

    public buildMap() {
        this.createTiledTerrain();
        this.createPlaza();
        this.createMarket();
        this.createResidentialAreas();
        this.createEnvironment();
    }

    private createTiledTerrain() {
        const mapSize = 40;

        for (let x = -mapSize; x < mapSize; x++) {
            for (let z = -mapSize; z < mapSize; z++) {
                const posX = x * this.tileSize;
                const posZ = z * this.tileSize;

                const dist = Math.sqrt(x*x + z*z);
                let tileType = 'grass';

                // Town roads
                if (Math.abs(x) <= 2 || Math.abs(z) <= 2) {
                    if (dist < 30) tileType = 'road-straight-low';
                }

                // Water borders
                if (dist > 35) tileType = 'water';
                else if (dist > 32) tileType = 'sand';
                else if (dist > 28 && tileType === 'grass') {
                    // Random hills
                    if (Math.random() > 0.8) tileType = 'hill-ramp';
                }

                const tile = this.assets.getTile(tileType);
                tile.position.set(posX, 0, posZ);
                tile.scale.set(10, 10, 10);

                // Correct rotation for roads
                if (tileType === 'road-straight-low') {
                    if (Math.abs(z) <= 2) tile.rotation.y = Math.PI / 2;
                }

                tile.traverse(child => {
                    if ((child as THREE.Mesh).isMesh) {
                        child.name = "Terrain";
                        child.receiveShadow = true;
                    }
                });

                this.scene.add(tile);
            }
        }
    }

    private createPlaza() {
        // Central fountain and windmill
        this.addVillageAsset('fountain-round', 0, 0, 0, 8);
        this.addVillageAsset('windmill', 40, 40, Math.PI/4, 6);
        this.addVillageAsset('watermill', -60, 20, -Math.PI/2, 6);

        // Banners and lanterns
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const x = Math.cos(angle) * 15;
            const z = Math.sin(angle) * 15;
            this.addVillageAsset('banner-red', x, z, angle, 3);
            this.addVillageAsset('lantern', x * 1.2, z * 1.2, 0, 2);
        }
    }

    private createMarket() {
        // Market stalls near the plaza
        const stallConfigs = [
            { x: 15, z: 40, type: 'stall-red', rot: 0 },
            { x: -15, z: 40, type: 'stall-green', rot: 0 },
            { x: 40, z: 15, type: 'stall', rot: Math.PI/2 },
            { x: 40, z: -15, type: 'stall-red', rot: Math.PI/2 },
        ];

        stallConfigs.forEach(s => {
            this.addVillageAsset(s.type, s.x, s.z, s.rot, 3);
            this.addVillageAsset('cart', s.x + 5, s.z + 5, Math.random(), 2);
        });
    }

    private createResidentialAreas() {
        // Varied houses along the "streets"
        for (let i = 1; i <= 3; i++) {
            const offset = i * 45;
            // North street
            this.addVariedHouse(35, offset, -Math.PI/2);
            this.addVariedHouse(-35, offset, Math.PI/2);
            // South street
            this.addVariedHouse(35, -offset, -Math.PI/2);
            this.addVariedHouse(-35, -offset, Math.PI/2);
            // East street
            this.addVariedHouse(offset, 35, Math.PI);
            this.addVariedHouse(offset, -35, 0);
            // West street
            this.addVariedHouse(-offset, 35, Math.PI);
            this.addVariedHouse(-offset, -35, 0);
        }
    }

    private addVariedHouse(x: number, z: number, rotation: number) {
        const house = new THREE.Group();
        const type = Math.random();

        if (type > 0.6) {
            // Wood style
            const walls = this.assets.getModel('wall-wood');
            walls.scale.set(6, 6, 6);
            house.add(walls);
            const door = this.assets.getModel('wall-wood-door');
            door.scale.set(6, 6, 6);
            door.position.z = 0.3;
            house.add(door);
        } else {
            // Stone style
            const walls = this.assets.getModel('wall');
            walls.scale.set(6, 6, 6);
            house.add(walls);
            const door = this.assets.getModel('wall-door');
            door.scale.set(6, 6, 6);
            door.position.z = 0.3;
            house.add(door);
        }

        const roofType = Math.random() > 0.5 ? 'roof-high' : 'roof-gable';
        const roof = this.assets.getModel(roofType);
        roof.scale.set(6.2, 6, 6.2);
        roof.position.y = 9;
        house.add(roof);

        // Add garden/fences
        const fence = this.assets.getModel('hedge');
        fence.scale.set(4, 3, 4);
        fence.position.set(8, 0, 0);
        house.add(fence);

        house.position.set(x, 0, z);
        house.rotation.y = rotation;
        this.scene.add(house);
    }

    private addVillageAsset(name: string, x: number, z: number, rotation: number, scale: number) {
        const model = this.assets.getModel(name);
        model.position.set(x, 0, z);
        model.rotation.y = rotation;
        model.scale.set(scale, scale, scale);
        this.scene.add(model);
    }

    private createEnvironment() {
        // Massive forests and rock clusters
        for (let i = 0; i < 500; i++) {
            const x = (Math.random() - 0.5) * 1200;
            const z = (Math.random() - 0.5) * 1200;
            const dist = Math.sqrt(x*x + z*z);

            if (dist > 150) {
                const r = Math.random();
                if (r > 0.3) {
                    const treeTypes = ['tree', 'tree-high', 'tree-crooked', 'tree-high-round'];
                    const type = treeTypes[Math.floor(Math.random() * treeTypes.length)];
                    this.addVillageAsset(type, x, z, Math.random() * Math.PI * 2, 4 + Math.random() * 4);
                } else {
                    const rockTypes = ['rock-large', 'rock-small', 'rock-wide'];
                    const type = rockTypes[Math.floor(Math.random() * rockTypes.length)];
                    this.addVillageAsset(type, x, z, Math.random() * Math.PI * 2, 2 + Math.random() * 4);
                }
            }
        }
    }
}
