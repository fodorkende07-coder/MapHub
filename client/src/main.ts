import * as THREE from 'three';
import { io, Socket } from 'socket.io-client';
import { ClassType, PlayerState, EnemyState, ChatMessage } from '../../shared/types';
import { InputHandler } from './Input';
import { PlayerController } from './PlayerController';
import { CharacterModel } from './CharacterModel';
import { UIManager } from './UIManager';
import { InventoryManager } from './InventoryManager';
import { FloatingTextManager } from './FloatingTextManager';
import { ParticleManager } from './ParticleManager';
import { WorldManager } from './WorldManager';
import { AssetLoader } from './AssetLoader';

class Game {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private clock: THREE.Clock;
    private socket: Socket;

    private input: InputHandler;
    private ui: UIManager;
    private inventory: InventoryManager;
    private floatingText: FloatingTextManager;
    private particles: ParticleManager;
    private world: WorldManager;
    private assets: AssetLoader;
    private controller: PlayerController | null = null;

    private localPlayerState: PlayerState | null = null;
    private playerModels: Map<string, { model: CharacterModel, tag: any }> = new Map();
    private enemies: Map<string, { group: THREE.Group, tag: any, hp: number }> = new Map();
    private selectionRing: THREE.Mesh;
    private targetId: string | null = null;

    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xaed6f1); // Vibrant sky
        this.scene.fog = new THREE.Fog(0xaed6f1, 100, 1000);

        this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 3000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.VSMShadowMap;

        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;

        document.getElementById('game-container')?.appendChild(this.renderer.domElement);

        this.clock = new THREE.Clock();
        this.socket = io('http://localhost:3000');
        this.input = new InputHandler();
        this.ui = new UIManager(this.socket);
        this.inventory = new InventoryManager();
        this.assets = new AssetLoader();
        this.floatingText = new FloatingTextManager(this.camera);
        this.particles = new ParticleManager(this.scene);
        this.world = new WorldManager(this.scene, this.assets);

        const ringGeo = new THREE.RingGeometry(1.2, 1.6, 32);
        ringGeo.rotateX(-Math.PI / 2);
        this.selectionRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.8 }));
        this.selectionRing.visible = false;
        this.scene.add(this.selectionRing);

        this.init();
    }

    private async init() {
        this.initLights();
        await this.assets.loadAll();
        this.world.buildMap();
        this.setupEvents();
        this.animate();
    }

    private initLights() {
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));

        const sun = new THREE.DirectionalLight(0xffffff, 1.2);
        sun.position.set(200, 500, 200);
        sun.castShadow = true;
        sun.shadow.camera.left = -1000; sun.shadow.camera.right = 1000;
        sun.shadow.camera.top = 1000; sun.shadow.camera.bottom = -1000;
        sun.shadow.camera.far = 2000;
        sun.shadow.mapSize.width = 4096; sun.shadow.mapSize.height = 4096;
        sun.shadow.bias = -0.0001;
        this.scene.add(sun);

        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5);
        this.scene.add(hemi);
    }

    private setupEvents() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('mousedown', (e) => { if (e.button === 0) this.handleTargeting(e); });
        window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'i') {
                const inv = document.getElementById('inventory-panel');
                if (inv) inv.style.display = inv.style.display === 'none' ? 'block' : 'none';
            }
            if (e.key === '1' && this.targetId) {
                this.socket.emit('attack', { targetId: this.targetId, damage: 25 });
            }
        });

        document.getElementById('play-btn')?.addEventListener('click', () => {
            const name = (document.getElementById('player-name') as HTMLInputElement).value || 'Adventurer';
            const cls = (document.querySelector('.class-btn.active') as HTMLElement).dataset.class as ClassType;
            this.socket.emit('join', { name, classType: cls });
            document.getElementById('overlay')!.style.display = 'none';
        });

        this.socket.on('currentPlayers', (ps: PlayerState[]) => ps.forEach(p => this.addPlayer(p)));
        this.socket.on('playerJoined', (p: PlayerState) => this.addPlayer(p));
        this.socket.on('playerUpdated', (p: PlayerState) => {
            const entry = this.playerModels.get(p.id);
            if (entry && p.id !== this.socket.id) {
                entry.model.mesh.position.set(p.position.x, p.position.y, p.position.z);
                entry.model.mesh.rotation.y = p.rotation;
                entry.model.updateAnimation(p.animation, this.clock.elapsedTime);
                entry.tag.update(entry.model.mesh.position);
            }
        });

        this.socket.on('enemyUpdate', (es: EnemyState[]) => this.updateEnemies(es));
        this.socket.on('enemyDeath', (data: any) => {
            if (this.targetId === data.enemyId) { this.targetId = null; this.selectionRing.visible = false; }
            const enemy = this.enemies.get(data.enemyId);
            if (enemy) {
                this.particles.createExplosion(enemy.group.position, 0xff0000, 30);
                this.floatingText.addText("LEGENDARY LOOT!", enemy.group.position, "#f1c40f", true);
            }
        });
        this.socket.on('chatMessage', (msg: ChatMessage) => this.ui.addChatMessage(msg));
    }

    private handleTargeting(e: MouseEvent) {
        const mouse = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        const ray = new THREE.Raycaster(); ray.setFromCamera(mouse, this.camera);
        const enemyObjs = Array.from(this.enemies.values()).map(e => e.group);
        const hit = ray.intersectObjects(enemyObjs, true);
        if (hit.length > 0) {
            let t = hit[0].object; while(t.parent && !(t instanceof THREE.Group && enemyObjs.includes(t))) t = t.parent;
            for (const [id, e] of this.enemies.entries()) {
                if (e.group === t) { this.targetId = id; this.selectionRing.visible = true; return; }
            }
        } else { this.targetId = null; this.selectionRing.visible = false; }
    }

    private addPlayer(s: PlayerState) {
        if (this.playerModels.has(s.id)) return;
        const color = s.classType === ClassType.WARRIOR ? 0xe74c3c : (s.classType === ClassType.MAGE ? 0x3498db : 0x2ecc71);
        const model = new CharacterModel(s.classType, color);
        model.mesh.position.set(s.position.x, s.position.y, s.position.z);
        this.scene.add(model.mesh);
        const tag = this.floatingText.createTag(s.name, s.id === this.socket.id ? '#00ff00' : '#ffffff');
        this.playerModels.set(s.id, { model, tag });
        if (s.id === this.socket.id) { this.localPlayerState = s; this.controller = new PlayerController(this.camera, model.mesh, this.input); }
    }

    private updateEnemies(states: EnemyState[]) {
        states.forEach(s => {
            let e = this.enemies.get(s.id);
            if (!e) {
                const group = new THREE.Group();
                // Use crooked tree as a "Treant" enemy
                const monster = this.assets.getModel('tree-crooked');
                monster.scale.set(4, 4, 4);
                group.add(monster);
                this.scene.add(group);
                const tag = this.floatingText.createTag(s.type, '#ff3e3e');
                e = { group, tag, hp: s.hp };
                this.enemies.set(s.id, e);
            }
            if (e.hp > s.hp) {
                this.floatingText.addText(`-${e.hp - s.hp}`, e.group.position, "#ff3e3e");
                this.particles.createExplosion(e.group.position, 0xffaa00, 5);
            }
            e.hp = s.hp;
            e.group.position.lerp(new THREE.Vector3(s.position.x, s.position.y, s.position.z), 0.2);
            e.tag.update(e.group.position);
            if (this.targetId === s.id) {
                this.selectionRing.visible = true;
                this.selectionRing.position.copy(e.group.position).y += 0.1;
            }
        });
    }

    private animate = () => {
        requestAnimationFrame(this.animate);
        const dt = this.clock.getDelta();
        const time = this.clock.elapsedTime;
        if (this.controller && this.localPlayerState) {
            const up = this.controller.update(dt);
            Object.assign(this.localPlayerState, up);
            this.socket.emit('updateState', this.localPlayerState);
            this.ui.updateHUD(this.localPlayerState);
            const entry = this.playerModels.get(this.socket.id!);
            if (entry) { entry.model.updateAnimation(this.localPlayerState.animation, time); entry.tag.update(entry.model.mesh.position); }
        }
        this.floatingText.update(dt);
        this.particles.update(dt);
        this.renderer.render(this.scene, this.camera);
    }
}
new Game();
