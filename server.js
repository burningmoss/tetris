const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

// 静态资源
app.use(express.static(path.join(__dirname, 'public')));

// 路由
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/leaderboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'leaderboard.html'));
});

// 排行榜数据（内存版，可升级数据库）
let leaderboard = [];

// 联机逻辑
io.on('connection', (socket) => {
    console.log('A player connected');

    // 玩家提交分数
    socket.on('submitScore', (data) => {
        leaderboard.push(data);
        leaderboard.sort((a, b) => b.score - a.score);
        if (leaderboard.length > 10) leaderboard = leaderboard.slice(0, 10);
        io.emit('leaderboardUpdate', leaderboard);
    });

    // 联机更新游戏板
    socket.on('updateGame', (data) => {
        socket.broadcast.emit('updateOpponent', data);
    });

    socket.on('disconnect', () => console.log('A player disconnected'));
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Server running on port ${PORT}`));