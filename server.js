const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

app.use(express.static(path.join(__dirname)));

let privateHistory = {};
let activeUsers = {}; 

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

io.on('connection', (socket) => {
    
    socket.on('check and register', (data) => {
        if (activeUsers[data.id]) {
            socket.emit('login response', { success: false, message: "This ID is already taken! Choose another." });
        } else {
            activeUsers[data.id] = socket.id; 
            socket.userId = data.id; 

            let roomName = [data.id, data.receiverId].sort().join('-');
            socket.join(roomName);
            
            console.log(`[Login] ${data.name} (${data.id})`);

            socket.emit('login response', { success: true });
            if (privateHistory[roomName]) {
                socket.emit('load chat history', privateHistory[roomName]);
            }
        }
    });

    socket.on('private message', (data) => {
        let roomName = [data.senderId, data.receiverId].sort().join('-');
        
        if (!privateHistory[roomName]) {
            privateHistory[roomName] = [];
        }
        privateHistory[roomName].push(data);

        console.log(`🔒 [Message] ${data.senderName} -> ${data.text}`);
        socket.to(roomName).emit('receive private message', data);
    });

    socket.on('disconnect', () => {
        if (socket.userId) {
            delete activeUsers[socket.userId]; 
        }
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});