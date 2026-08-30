import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { PlayerState, ClassType } from '../../shared/types';
import { GameLoop } from './GameLoop';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

const players: Map<string, PlayerState> = new Map();
const gameLoop = new GameLoop(io, players);

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join', (data: { name: string, classType: ClassType }) => {
        const initialState: PlayerState = {
            id: socket.id,
            name: data.name,
            classType: data.classType,
            position: { x: Math.random() * 20 - 10, y: 0, z: Math.random() * 20 - 10 },
            rotation: 0,
            hp: 100,
            maxHp: 100,
            level: 1,
            xp: 0,
            targetId: null,
            animation: 'idle'
        };

        players.set(socket.id, initialState);

        socket.emit('currentPlayers', Array.from(players.values()));
        socket.broadcast.emit('playerJoined', initialState);
    });

    socket.on('updateState', (state: Partial<PlayerState>) => {
        const player = players.get(socket.id);
        if (player) {
            Object.assign(player, state);
            socket.broadcast.emit('playerUpdated', player);
        }
    });

    socket.on('attack', (data: { targetId: string, damage: number }) => {
        gameLoop.handleAttack(socket.id, data.targetId, data.damage);
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        players.delete(socket.id);
        io.emit('playerLeft', socket.id);
    });

    socket.on('chatMessage', (data: { text: string }) => {
        const player = players.get(socket.id);
        if (player) {
            io.emit('chatMessage', {
                senderName: player.name,
                text: data.text,
                timestamp: Date.now()
            });
        }
    });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
