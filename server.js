const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));
app.use(express.json());

let leaderboard = []; // 排行榜数组
let onlinePlayers = {}; // 联机玩家信息

// 获取排行榜
app.get('/leaderboard', (req, res) => {
    res.json(leaderboard.sort((a,b)=>b.score-a.score).slice(0,10));
});

// 提交分数
app.post('/leaderboard', (req,res)=>{
    const { nickname, score } = req.body;
    if(nickname && typeof score==='number'){
        leaderboard.push({nickname, score});
        io.emit('updateLeaderboard', leaderboard.sort((a,b)=>b.score-a.score).slice(0,10));
        res.json({success:true});
    }else{
        res.status(400).json({success:false});
    }
});

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // 新玩家加入
    socket.on('joinGame', nickname => {
        onlinePlayers[socket.id] = { nickname };
        io.emit('updatePlayers', Object.values(onlinePlayers));
    });

    // 玩家消行发送给其他玩家
    socket.on('sendLine', data => {
        socket.broadcast.emit('receiveLine', data);
    });

    // 玩家断开连接
    socket.on('disconnect', ()=>{
        delete onlinePlayers[socket.id];
        io.emit('updatePlayers', Object.values(onlinePlayers));
        console.log('A user disconnected:', socket.id);
    });
});

const PORT = 3000;
server.listen(PORT, ()=>console.log(`Server running on http://localhost:${PORT}`));