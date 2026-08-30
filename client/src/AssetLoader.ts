import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader';

export class AssetLoader {
    private gltfLoader: GLTFLoader;
    private objLoader: OBJLoader;
    private mtlLoader: MTLLoader;
    private textureLoader: THREE.TextureLoader;

    public models: Map<string, THREE.Group> = new Map();
    public tiles: Map<string, THREE.Group> = new Map();
    private kenneyPalette: THREE.Texture | null = null;
    private landscapePalette: THREE.Texture | null = null;

    constructor() {
        this.gltfLoader = new GLTFLoader();
        this.objLoader = new OBJLoader();
        this.mtlLoader = new MTLLoader();
        this.textureLoader = new THREE.TextureLoader();
    }

    public async loadAll() {
        // Load palettes
        this.kenneyPalette = await this.textureLoader.loadAsync('/assets/models/Textures/colormap.png');
        this.kenneyPalette.colorSpace = THREE.SRGBColorSpace;
        this.kenneyPalette.flipY = false;

        this.landscapePalette = await this.textureLoader.loadAsync('/assets/textures/basetexture.jpg');
        this.landscapePalette.colorSpace = THREE.SRGBColorSpace;

        const townModels = [
            // Core building parts
            'wall', 'wall-door', 'wall-window-glass', 'wall-corner', 'wall-arch',
            'roof', 'roof-high', 'roof-corner', 'roof-gable', 'roof-point',
            'wall-wood', 'wall-wood-door', 'wall-wood-corner',

            // Decoration & Props
            'chimney', 'chimney-top', 'balcony-wall', 'lantern', 'banner-red', 'banner-green',
            'fence', 'fence-gate', 'hedge', 'hedge-large', 'hedge-gate',
            'barrel', 'cart', 'cart-high', 'planks', 'stairs-stone', 'fountain-round',
            'stall', 'stall-red', 'stall-green', 'bench', 'windmill', 'watermill',

            // Nature
            'tree', 'tree-high', 'tree-crooked', 'tree-high-round',
            'rock-large', 'rock-small', 'rock-wide'
        ];

        const landscapeTiles = [
            'grass', 'water', 'sand', 'dirt-low', 'hill-ramp', 'hill-corner-low',
            'road-straight-low', 'road-corner-low', 'road-crossing-low',
            'river-straight-low', 'river-corner-low', 'water-beach-straight'
        ];

        await Promise.all([
            ...townModels.map(name => this.loadGLB(name)),
            ...landscapeTiles.map(name => this.loadLandscapeTile(name))
        ]);
        console.log(`Loaded ${this.models.size} models and ${this.tiles.size} tiles`);
    }

    private loadGLB(name: string): Promise<void> {
        return new Promise((resolve) => {
            this.gltfLoader.load(`/assets/models/${name}.glb`, (gltf) => {
                gltf.scene.traverse((child) => {
                    if ((child as THREE.Mesh).isMesh) {
                        const mesh = child as THREE.Mesh;
                        mesh.castShadow = true;
                        mesh.receiveShadow = true;
                        if (this.kenneyPalette && (mesh.material as THREE.MeshStandardMaterial)) {
                            (mesh.material as THREE.MeshStandardMaterial).map = this.kenneyPalette;
                            (mesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
                        }
                    }
                });
                this.models.set(name, gltf.scene);
                resolve();
            }, undefined, () => resolve());
        });
    }

    private loadLandscapeTile(name: string): Promise<void> {
        return new Promise((resolve) => {
            this.mtlLoader.setPath('/assets/landscape/');
            this.mtlLoader.load(`${name}.mtl`, (materials) => {
                materials.preload();
                this.objLoader.setMaterials(materials);
                this.objLoader.setPath('/assets/landscape/');
                this.objLoader.load(`${name}.obj`, (object) => {
                    object.traverse((child) => {
                        if ((child as THREE.Mesh).isMesh) {
                            const mesh = child as THREE.Mesh;
                            mesh.castShadow = true;
                            mesh.receiveShadow = true;
                            if (this.landscapePalette) {
                                (mesh.material as THREE.MeshPhongMaterial).map = this.landscapePalette;
                            }
                        }
                    });
                    this.tiles.set(name, object);
                    resolve();
                }, undefined, () => resolve());
            }, undefined, () => {
                this.objLoader.setPath('/assets/landscape/');
                this.objLoader.load(`${name}.obj`, (object) => {
                    object.traverse((child) => {
                        if ((child as THREE.Mesh).isMesh) {
                            const mesh = child as THREE.Mesh;
                            mesh.material = new THREE.MeshPhongMaterial({ map: this.landscapePalette });
                        }
                    });
                    this.tiles.set(name, object);
                    resolve();
                }, undefined, () => resolve());
            });
        });
    }

    public getModel(name: string): THREE.Group {
        const model = this.models.get(name);
        return model ? (model.clone() as THREE.Group) : new THREE.Group();
    }

    public getTile(name: string): THREE.Group {
        const tile = this.tiles.get(name);
        return tile ? (tile.clone() as THREE.Group) : new THREE.Group();
    }
}
