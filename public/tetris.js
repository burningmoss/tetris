const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const opponentCanvas = document.getElementById('opponent');
const opCtx = opponentCanvas.getContext('2d');

let socket;
if(window.gameMode==='pk'){ socket = io(); }

const ROWS = 20, COLS = 10, SIZE = 30;
let board, opponentBoard, current, curX, curY, dropInterval, score=0;

const SHAPES = {
  I:[[1,1,1,1]], J:[[1,0,0],[1,1,1]], L:[[0,0,1],[1,1,1]],
  O:[[1,1],[1,1]], S:[[0,1,1],[1,1,0]], T:[[0,1,0],[1,1,1]], Z:[[1,1,0],[0,1,1]]
};
const COLORS = {I:'#00f0f0',J:'#0000f0',L:'#f0a000',O:'#f0f000',S:'#00f000',T:'#a000f0',Z:'#f00000'};

const explodeSound = new Audio('sound/explode.mp3');
const gameoverSound = new Audio('sound/gameover.mp3');

function newBoard(){ return Array.from({length:ROWS},()=>Array(COLS).fill(0)); }
function randomShape(){ const keys=Object.keys(SHAPES); const type=keys[Math.floor(Math.random()*keys.length)]; return {type,shape:SHAPES[type]}; }

function collide(board, shape, offsetX, offsetY){
    for(let y=0;y<shape.length;y++){
        for(let x=0;x<shape[y].length;x++){
            if(shape[y][x]){
                let newX = x + offsetX;
                let newY = y + offsetY;
                if(newX<0 || newX>=COLS || newY>=ROWS) return true;
                if(newY>=0 && board[newY][newX]) return true;
            }
        }
    }
    return false;
}

function merge(board, shape, offsetX, offsetY, type){
    for(let y=0;y<shape.length;y++)
        for(let x=0;x<shape[y].length;x++)
            if(shape[y][x]){
                let newY = y + offsetY;
                let newX = x + offsetX;
                if(newY>=0 && newY<ROWS && newX>=0 && newX<COLS) board[newY][newX] = type;
            }
}

function rotate(shape){ return shape[0].map((_,i)=>shape.map(row=>row[i]).reverse()); }

function clearLines(){
    let lines = 0;
    for(let y=ROWS-1; y>=0; y--){
        if(board[y].every(c=>c)){
            board.splice(y,1);
            board.unshift(Array(COLS).fill(0));
            lines++;
            score += 100;
            explodeSound.play();
            y++;
        }
    }
}

function gameOver(){
    gameoverSound.play();
    if(window.gameMode==='single'){
        fetch('/submitScore', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:playerName, score})});
    } else {
        socket.emit('submitScore',{name:playerName, score});
    }
    clearInterval(dropInterval);
    alert(`Game Over! Score: ${score}`);
}

document.addEventListener('keydown', (e)=>{
    if(!current) return;
    if(e.key==='ArrowLeft' && !collide(board,current.shape,curX-1,curY)) curX--;
    if(e.key==='ArrowRight' && !collide(board,current.shape,curX+1,curY)) curX++;
    if(e.key==='ArrowDown'){
        if(!collide(board,current.shape,curX,curY+1)) curY++;
        else drop();
    }
    if(e.key==='ArrowUp'){
        const rotated = rotate(current.shape);
        if(!collide(board, rotated, curX, curY)) current.shape = rotated;
    }
});

function drop(){
    merge(board, current.shape, curX, curY, current.type);
    clearLines();
    if(window.gameMode==='pk') socket.emit('updateGame',{board});
    current = randomShape();
    curX = Math.floor(COLS/2) - Math.floor(current.shape[0].length/2);
    curY = 0;
    if(collide(board, current.shape, curX, curY)) gameOver();
}

function drawBoard(b,c){
    c.clearRect(0,0,COLS*SIZE,ROWS*SIZE);
    for(let y=0;y<ROWS;y++)
        for(let x=0;x<COLS;x++)
            if(b[y][x]){
                c.fillStyle = COLORS[b[y][x]];
                c.fillRect(x*SIZE,y*SIZE,SIZE,SIZE);
                c.strokeStyle="#111"; c.strokeRect(x*SIZE,y*SIZE,SIZE,SIZE);
            }
}

function drawCurrent(){
    drawBoard(board, ctx);
    if(current){
        for(let y=0;y<current.shape.length;y++)
            for(let x=0;x<current.shape[y].length;x++)
                if(current.shape[y][x]){
                    ctx.fillStyle = COLORS[current.type];
                    ctx.fillRect((curX+x)*SIZE, (curY+y)*SIZE, SIZE, SIZE);
                    ctx.strokeStyle="#111";
                    ctx.strokeRect((curX+x)*SIZE, (curY+y)*SIZE, SIZE, SIZE);
                }
    }
}

function initGame(){
    board = newBoard();
    if(window.gameMode==='pk') opponentBoard = newBoard();
    current = randomShape();
    curX = Math.floor(COLS/2) - Math.floor(current.shape[0].length/2);
    curY = 0;
    score = 0;

    dropInterval = setInterval(()=>{
        if(!collide(board,current.shape,curX,curY+1)) curY++;
        else drop();
        drawCurrent();
        if(window.gameMode==='pk') drawBoard(opponentBoard, opCtx);
    },500);

    if(window.gameMode==='pk'){
        socket.on('leaderboardUpdate',(data)=>{
            const list=document.getElementById('leaderboard');
            list.innerHTML='';
            data.forEach((p,i)=>{
                const li=document.createElement('li');
                li.innerText=`${i+1}. ${p.name} - ${p.score}`;
                list.appendChild(li);
            });
        });
        socket.on('updateOpponent',(data)=>{ opponentBoard = data.board; });
    } else {
        fetch('/getLeaderboard').then(res=>res.json()).then(data=>{
            const list=document.getElementById('leaderboard');
            list.innerHTML='';
            data.forEach((p,i)=>{
                const li=document.createElement('li');
                li.innerText=`${i+1}. ${p.name} - ${p.score}`;
                list.appendChild(li);
            });
        });
    }
}