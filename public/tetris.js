const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const opponentCanvas = document.getElementById('opponent');
const opCtx = opponentCanvas.getContext('2d');

const socket = io();
let playerName = "";
let score = 0;

const explodeSound = new Audio('sound/explode.mp3');
const gameoverSound = new Audio('sound/gameover.mp3');

function startGame() {
    playerName = document.getElementById('nameInput').value;
    if (!playerName) { alert("请输入昵称！"); return; }
    initGame();
}

// 游戏板示例
let gameBoard = Array.from({length:20},()=>Array(10).fill(0));
let opponentBoard = Array.from({length:20},()=>Array(10).fill(0));

function drawBoard(board, context){
    context.clearRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<board.length;y++){
        for(let x=0;x<board[0].length;x++){
            if(board[y][x]){
                context.fillStyle = "blue";
                context.fillRect(x*20, y*20, 20,20);
                context.strokeRect(x*20, y*20, 20,20);
            }
        }
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
        score += 10;
        explodeSound.play();
        socket.emit('updateGame', {score, board: gameBoard});
    }
    if (e.key === 'q') { gameOver(); }
});

function gameOver(){
    gameoverSound.play();
    socket.emit('submitScore',{name:playerName,score});
}

socket.on('leaderboardUpdate',(data)=>{
    const list = document.getElementById('leaderboard');
    if(list){
        list.innerHTML='';
        data.forEach((p,i)=>{
            const li = document.createElement('li');
            li.innerText = `${i+1}. ${p.name} - ${p.score}`;
            list.appendChild(li);
        });
    }
});

socket.on('updateOpponent', (data)=>{
    opponentBoard = data.board;
    drawBoard(opponentBoard, opCtx);
});

function initGame(){
    setInterval(()=>{ drawBoard(gameBoard,ctx); },100);
}