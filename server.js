const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let leaderboard = [];

// 返回排行榜页面
app.get('/leaderboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'leaderboard.html'));
});

// 提交分数
app.post('/submitScore', (req, res) => {
    const { name, score } = req.body;
    if (!name || score == null) return res.status(400).send('Invalid data');

    leaderboard.push({ name, score });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);

    res.send({ status: 'ok' });
});

// 获取排行榜 JSON
app.get('/getLeaderboard', (req, res) => {
    res.json(leaderboard);
});

// WebSocket for PK mode
io.on('connection', (socket) => {
    console.log('A user connected');

    // 接收玩家更新的棋盘
    socket.on('updateGame', (data) => {
        socket.broadcast.emit('updateOpponent', { board: data.board });
    });

    // 提交分数并广播排行榜
    socket.on('submitScore', (data) => {
        if (data && data.name && data.score != null) {
            leaderboard.push({ name: data.name, score: data.score });
            leaderboard.sort((a, b) => b.score - a.score);
            leaderboard = leaderboard.slice(0, 10);
            io.emit('leaderboardUpdate', leaderboard);
        }
    });

    // 初次连接就发送排行榜
    socket.emit('leaderboardUpdate', leaderboard);

    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));