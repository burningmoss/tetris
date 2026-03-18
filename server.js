const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let leaderboard = [];

app.post('/submitScore', (req,res)=>{
    const {name, score} = req.body;
    if(!name || score==null) return res.status(400).send('Invalid data');
    leaderboard.push({name, score});
    leaderboard.sort((a,b)=>b.score - a.score);
    leaderboard = leaderboard.slice(0,10);
    res.send({status:'ok'});
});

app.get('/getLeaderboard', (req,res)=>{ res.json(leaderboard); });

io.on('connection', (socket)=>{
    console.log('a user connected');

    socket.on('updateGame', (data)=>{ socket.broadcast.emit('updateOpponent',{board:data.board}); });
    socket.on('submitScore', (data)=>{
        if(data && data.name && data.score!=null){
            leaderboard.push({name:data.name, score:data.score});
            leaderboard.sort((a,b)=>b.score - a.score);
            leaderboard = leaderboard.slice(0,10);
            io.emit('leaderboardUpdate', leaderboard);
        }
    });

    socket.emit('leaderboardUpdate', leaderboard);

    socket.on('disconnect', ()=>{ console.log('a user disconnected'); });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, ()=>console.log(`Server running on http://localhost:${PORT}`));