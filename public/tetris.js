const socket = io();

let nickname = '';
const canvas = document.getElementById('tetris');
const ctx = canvas.getContext('2d');
const grid = 30;

let arena = createMatrix(10,20);
let player = { pos:{x:0,y:0}, matrix:null, score:0 };

// 方块形状
const tetrominoes = {
    'T': [[1,1,1],[0,1,0]],
    'O': [[1,1],[1,1]],
    'L': [[0,0,1],[1,1,1]],
    'J': [[1,0,0],[1,1,1]],
    'I': [[1,1,1,1]],
    'S': [[0,1,1],[1,1,0]],
    'Z': [[1,1,0],[0,1,1]]
};

// 开始游戏按钮
document.getElementById('start-btn').addEventListener('click', ()=>{
    nickname = document.getElementById('nickname').value || 'Player';
    document.getElementById('welcome-screen').style.display='none';
    document.getElementById('game-container').style.display='flex';
    socket.emit('joinGame', nickname);
    playerReset();
    updateLeaderboard();
    update();
});

// 游戏循环
let dropCounter=0, dropInterval=1000, lastTime=0;
function update(time=0){
    const deltaTime=time-lastTime;
    lastTime=time;
    dropCounter+=deltaTime;
    if(dropCounter>dropInterval) playerDrop();
    draw();
    requestAnimationFrame(update);
}

// 绘制画面
function draw(){
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    drawMatrix(arena,{x:0,y:0});
    drawMatrix(player.matrix, player.pos);
}

function drawMatrix(matrix, offset){
    matrix.forEach((row,y)=>{
        row.forEach((value,x)=>{
            if(value){
                ctx.fillStyle='#000080';
                ctx.fillRect((x+offset.x)*grid, (y+offset.y)*grid, grid-1, grid-1);
            }
        });
    });
}

// 创建矩阵
function createMatrix(w,h){
    const matrix=[];
    while(h--) matrix.push(new Array(w).fill(0));
    return matrix;
}

// 方块下落
function playerDrop(){
    player.pos.y++;
    if(collide(arena,player)){
        player.pos.y--;
        merge(arena,player);
        clearLines();
        playerReset();
        updateLeaderboard();
    }
    dropCounter=0;
}

// 碰撞检测
function collide(arena,player){
    const [m,o]=[player.matrix,player.pos];
    for(let y=0;y<m.length;y++){
        for(let x=0;x<m[y].length;x++){
            if(m[y][x]&&(arena[y+o.y]&&arena[y+o.y][x+o.x])!==0) return true;
        }
    }
    return false;
}

// 合并方块到 arena
function merge(arena,player){
    player.matrix.forEach((row,y)=>{
        row.forEach((value,x)=>{
            if(value) arena[y+player.pos.y][x+player.pos.x]=value;
        });
    });
}

// 消行和爆炸音效
function clearLines(){
    let rowCount = 1;
    outer: for(let y = arena.length - 1; y >= 0; y--){
        for(let x = 0; x < arena[y].length; x++){
            if(!arena[y][x]) continue outer;
        }

        // 播放爆炸音效
        const audio = new Audio('sound/explosion.mp3');
        audio.play();

        // 移除满行
        const row = arena.splice(y, 1)[0].fill(0);
        arena.unshift(row);

        player.score += 10;

        // 联机攻击其他玩家
        socket.emit('sendLine', {lines: 1});
        y++;
    }
}

// 重置玩家方块
function playerReset(){
    const pieces = 'ILJOTSZ';
    player.matrix = tetrominoes[pieces[Math.floor(Math.random() * pieces.length)]];
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);

    if(collide(arena, player)){
        // 游戏结束
        arena.forEach(row => row.fill(0));
        player.score = 0;

        // 播放游戏结束音效
        const audio = new Audio('sound/game-over.mp3');
        audio.play();

        alert('Game Over!');
    }
}

// 排行榜更新
async function updateLeaderboard(){
    // 提交当前分数
    await fetch('/leaderboard',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({nickname,score:player.score})
    });

    // 获取排行榜
    const res = await fetch('/leaderboard');
    const list = await res.json();
    const ul = document.getElementById('leaderboard');
    ul.innerHTML='';
    list.forEach(item=>{
        const li=document.createElement('li');
        li.textContent=`${item.nickname}: ${item.score}`;
        ul.appendChild(li);
    });
}

// 在线玩家列表
socket.on('updatePlayers', list=>{
    const ul = document.getElementById('online-players');
    ul.innerHTML='';
    list.forEach(p=>{
        const li = document.createElement('li');
        li.textContent = p.nickname;
        ul.appendChild(li);
    });
});

// 接收其他玩家攻击行
socket.on('receiveLine', data=>{
    for(let i=0;i<data.lines;i++){
        arena.shift();
        arena.push(new Array(10).fill(1));
    }
});

// 键盘控制
document.addEventListener('keydown', event=>{
    if(event.key==='ArrowLeft') player.pos.x--;
    else if(event.key==='ArrowRight') player.pos.x++;
    else if(event.key==='ArrowDown') playerDrop();
});