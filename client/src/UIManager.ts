import { PlayerState, MessageType, ChatMessage } from '../../shared/types';

export class UIManager {
    private hpBar: HTMLElement;
    private manaBar: HTMLElement;
    private nameDisplay: HTMLElement;
    private levelDisplay: HTMLElement;
    private chatBox: HTMLElement;
    private chatInput: HTMLInputElement;
    private socket: any;

    constructor(socket: any) {
        this.socket = socket;
        this.hpBar = document.getElementById('hp-bar')!;
        this.manaBar = document.getElementById('mana-bar')!;
        this.nameDisplay = document.getElementById('player-name-display')!;
        this.levelDisplay = document.getElementById('player-level')!;
        this.chatBox = document.getElementById('chat-box')!;
        this.chatInput = document.getElementById('chat-input') as HTMLInputElement;

        this.setupChat();
    }

    private setupChat() {
        this.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && this.chatInput.value.trim()) {
                this.socket.emit('chatMessage', { text: this.chatInput.value });
                this.chatInput.value = '';
                this.chatInput.blur();
            }
        });

        // Focus chat on 'Enter'
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && document.activeElement !== this.chatInput) {
                this.chatInput.focus();
            }
        });
    }

    public updateHUD(player: PlayerState) {
        const hpPercent = (player.hp / player.maxHp) * 100;
        this.hpBar.style.width = `${hpPercent}%`;
        this.nameDisplay.innerText = player.name;
        this.levelDisplay.innerText = `Level ${player.level}`;
    }

    public addChatMessage(msg: ChatMessage) {
        const div = document.createElement('div');
        div.innerHTML = `<strong>${msg.senderName}:</strong> ${msg.text}`;
        this.chatBox.appendChild(div);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }

    public updateMinimap(playerPos: { x: number, z: number }, enemies: any[]) {
        // Simple minimap logic could be added here
    }
}
