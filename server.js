const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const appController = require('./appController');

// Load environment variables from .env file
const loadEnvFile = require('./utils/envUtil');
const envVariables = loadEnvFile('./.env');

const app = express();
const server = http.createServer(app);  // Create HTTP server
const PORT = envVariables.PORT || 65534;

// Initialize Socket.io
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware setup
app.use(express.static('public'));  // Serve static files from the 'public' directory
app.use(express.json());             // Parse incoming JSON payloads

// mount the router
app.use('/', appController);

// Store active broadcasters and viewers
const rooms = new Map(); // roomId -> { broadcasterId, viewers: Set }

// Socket.io event handlers
io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Broadcaster joins a stream room
    socket.on('broadcaster-join', (streamID) => {
        const roomId = `stream-${streamID}`;
        
        // Store broadcaster info
        rooms.set(roomId, { broadcasterId: socket.id, viewers: new Set() });
        socket.join(roomId);
        
        console.log(`Broadcaster ${socket.id} joined room ${roomId}`);
        socket.emit('broadcaster-ready-confirm');
    });

    // Viewer wants to watch a stream
    socket.on('viewer-join', (streamID) => {
        const roomId = `stream-${streamID}`;
        const room = rooms.get(roomId);
        
        if (room && room.broadcasterId) {
            socket.join(roomId);
            room.viewers.add(socket.id);
            
            // Notify broadcaster that a viewer wants to connect
            io.to(room.broadcasterId).emit('viewer-request', socket.id);
            console.log(`Viewer ${socket.id} requested to watch ${roomId}`);
            
            // Send current viewer count to broadcaster
            io.to(room.broadcasterId).emit('viewer-count', room.viewers.size);
        } else {
            socket.emit('stream-offline', 'Stream is not live');
        }
    });

    // WebRTC signaling
    socket.on('offer', (data) => {
        const { target, offer, answer, streamID } = data;
        
        if (offer) {
            // Broadcaster sending offer to viewer
            io.to(target).emit('offer', { 
                offer: offer, 
                broadcasterId: socket.id 
            });
        } else if (answer) {
            // Viewer sending answer to broadcaster
            io.to(target).emit('answer', { 
                answer: answer 
            });
        }
    });

    socket.on('ice-candidate', (data) => {
        const { target, candidate } = data;
        io.to(target).emit('ice-candidate', { candidate });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        
        // Check if this was a broadcaster
        for (const [roomId, room] of rooms.entries()) {
            if (room.broadcasterId === socket.id) {
                // Notify all viewers that stream ended
                io.to(roomId).emit('stream-ended');
                rooms.delete(roomId);
                console.log(`Stream ${roomId} ended`);
                break;
            }
            
            // Remove viewer if present
            if (room.viewers.has(socket.id)) {
                room.viewers.delete(socket.id);
                if (room.broadcasterId) {
                    io.to(room.broadcasterId).emit('viewer-left', socket.id);
                    io.to(room.broadcasterId).emit('viewer-count', room.viewers.size);
                }
            }
        }
    });
});

// Starting the server
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log(`Socket.io enabled for WebRTC streaming`);
});