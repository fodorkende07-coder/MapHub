import { Server } from 'socket.io';
import { PlayerState, EnemyState, Vector3 } from '../../shared/types';

export class GameLoop {
    private io: Server;
    private players: Map<string, PlayerState>;
    private enemies: Map<string, EnemyState> = new Map();
    private lastTick = Date.now();
    private tickRate = 20; // 20 ticks per second (50ms)

    constructor(io: Server, players: Map<string, PlayerState>) {
        this.io = io;
        this.players = players;
        this.initEnemies();
        this.run();
    }

    private initEnemies() {
        for (let i = 0; i < 10; i++) {
            const id = `wolf_${i}`;
            this.enemies.set(id, {
                id,
                type: 'Wolf',
                position: { x: Math.random() * 100 - 50, y: 0, z: Math.random() * 100 - 50 },
                hp: 50,
                maxHp: 50,
                level: 1,
                targetId: null
            });
        }
    }

    private run() {
        setInterval(() => {
            const now = Date.now();
            const delta = (now - this.lastTick) / 1000;
            this.lastTick = now;

            this.updateEnemies(delta);
            this.broadcast();
        }, 1000 / this.tickRate);
    }

    private updateEnemies(delta: number) {
        this.enemies.forEach(enemy => {
            // Simple AI: Wander or Chase
            if (enemy.targetId && this.players.has(enemy.targetId)) {
                const target = this.players.get(enemy.targetId)!;
                const dist = this.getDistance(enemy.position, target.position);

                if (dist < 15) {
                    // Chase
                    const dir = {
                        x: (target.position.x - enemy.position.x) / dist,
                        z: (target.position.z - enemy.position.z) / dist
                    };
                    enemy.position.x += dir.x * 3 * delta;
                    enemy.position.z += dir.z * 3 * delta;
                } else {
                    enemy.targetId = null;
                }
            } else {
                // Find target
                this.players.forEach(p => {
                    if (this.getDistance(enemy.position, p.position) < 10) {
                        enemy.targetId = p.id;
                    }
                });

                // Wander
                enemy.position.x += Math.sin(this.lastTick * 0.001 + parseInt(enemy.id.split('_')[1])) * delta;
            }
        });
    }

    private getDistance(v1: Vector3, v2: Vector3): number {
        return Math.sqrt(Math.pow(v2.x - v1.x, 2) + Math.pow(v2.z - v1.z, 2));
    }

    private broadcast() {
        this.io.emit('enemyUpdate', Array.from(this.enemies.values()));
    }

    public handleAttack(attackerId: string, targetId: string, damage: number) {
        const enemy = this.enemies.get(targetId);
        if (enemy) {
            enemy.hp -= damage;
            enemy.targetId = attackerId; // Aggro
            if (enemy.hp <= 0) {
                // Respawn
                enemy.hp = enemy.maxHp;
                enemy.position = { x: Math.random() * 100 - 50, y: 0, z: Math.random() * 100 - 50 };
                this.io.emit('enemyDeath', { enemyId: targetId, killerId: attackerId });
            }
        }
    }
}
