export interface Item {
    id: string;
    name: string;
    type: 'WEAPON' | 'ARMOR' | 'POTION';
    rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    stats?: { [key: string]: number };
}

export class InventoryManager {
    private items: (Item | null)[] = new Array(25).fill(null);
    private gold: number = 0;

    constructor() {
        this.addItem({ id: 'start_sword', name: 'Rusty Sword', type: 'WEAPON', rarity: 'COMMON', stats: { damage: 5 } });
    }

    public addItem(item: Item): boolean {
        const slot = this.items.findIndex(i => i === null);
        if (slot !== -1) {
            this.items[slot] = item;
            this.updateUI();
            return true;
        }
        return false;
    }

    private updateUI() {
        const slots = document.querySelectorAll('.inventory-slot');
        this.items.forEach((item, i) => {
            const slot = slots[i] as HTMLElement;
            if (item) {
                slot.innerHTML = `<div title="${item.name}" style="background: #555; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 10px; color: white;">${item.name[0]}</div>`;
                slot.style.borderColor = this.getRarityColor(item.rarity);
            } else {
                slot.innerHTML = '';
                slot.style.borderColor = '#7f8c8d';
            }
        });
    }

    private getRarityColor(rarity: string): string {
        switch(rarity) {
            case 'COMMON': return '#fff';
            case 'UNCOMMON': return '#2ecc71';
            case 'RARE': return '#3498db';
            case 'EPIC': return '#9b59b6';
            case 'LEGENDARY': return '#f1c40f';
            default: return '#fff';
        }
    }
}
