export enum ClassType {
    WARRIOR = 'WARRIOR',
    MAGE = 'MAGE',
    ARCHER = 'ARCHER',
    ASSASSIN = 'ASSASSIN'
}

export interface Vector3 {
    x: number;
    y: number;
    z: number;
}

export interface PlayerState {
    id: string;
    name: string;
    classType: ClassType;
    position: Vector3;
    rotation: number;
    hp: number;
    maxHp: number;
    level: number;
    xp: number;
    targetId: string | null;
    animation: string;
}

export interface EnemyState {
    id: string;
    type: string;
    position: Vector3;
    hp: number;
    maxHp: number;
    level: number;
    targetId: string | null;
}

export enum MessageType {
    GLOBAL = 'GLOBAL',
    LOCAL = 'LOCAL',
    PARTY = 'PARTY',
    SYSTEM = 'SYSTEM'
}

export interface ChatMessage {
    senderName: string;
    text: string;
    type: MessageType;
    timestamp: number;
}
