# Hordes.io-like MMORPG

A fully functional multiplayer 3D MMORPG built with Three.js, Node.js, and Socket.IO.

## Features
- **Multiplayer:** Real-time movement and state synchronization.
- **3D World:** Low-poly terrain, water, and environment.
- **Classes:** Warrior, Mage, Archer, Assassin.
- **Combat:** Real-time combat with AI enemies (Wolves).
- **HUD:** Hordes-inspired UI with HP, Mana, Chat, and Skills.
- **Inventory:** Basic inventory system with rarity colors.

## Tech Stack
- **Frontend:** TypeScript, Three.js, Vite.
- **Backend:** Node.js, Express, Socket.IO.
- **Shared:** Shared TypeScript definitions for data consistency.

## How to Run

### 1. Install Dependencies
Run this in the root directory:
```bash
npm run install:all
```

### 2. Start the Server
```bash
npm run dev:server
```

### 3. Start the Client
```bash
npm run dev:client
```

Open `http://localhost:5173` in multiple browser tabs to test the multiplayer!

## Controls
- **WASD:** Move
- **Right Mouse (Hold):** Rotate Camera
- **Mouse Wheel:** Zoom
- **Space:** Jump
- **Enter:** Open Chat
- **1-4:** Use Skills (Visual only for now)
- **I:** Open Inventory (Coming soon)
