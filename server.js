// server.js
const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

// 让浏览器访问 public 文件夹里的静态资源
app.use(express.static(path.join(__dirname, 'public')));

// 根路径返回 index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 排行榜数据（内存版）
let leaderboard = [];

// WebSocket 联机功能
io.on('connection', (socket) => {
    console.log('A user connected');

    socket.on('submitScore', (data) => {
        leaderboard.push(data);
        leaderboard.sort((a, b) => b.score - a.score);
        if (leaderboard.length > 10) leaderboard = leaderboard.slice(0, 10);
        io.emit('leaderboardUpdate', leaderboard);
    });

    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

// 端口适配 Render 或本地
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});