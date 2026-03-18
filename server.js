// server.js
const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

// 让浏览器访问 public 文件夹里的静态资源
app.use(express.static('public'));

// 排行榜数据（简单存储在内存里，刷新服务器会重置）
let leaderboard = [];

// WebSocket 联机功能
io.on('connection', (socket) => {
    console.log('A user connected');

    // 监听客户端分数上传
    socket.on('submitScore', (data) => {
        // data = {name: '玩家昵称', score: 数值}
        leaderboard.push(data);
        // 排序，分数最高在前
        leaderboard.sort((a, b) => b.score - a.score);
        // 保留前 10 名
        if (leaderboard.length > 10) leaderboard = leaderboard.slice(0, 10);
        // 实时广播排行榜
        io.emit('leaderboardUpdate', leaderboard);
    });

    // 断开连接
    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

// 端口适配 Render 或本地
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});