const socket = io();
const $ = id => document.getElementById(id);
let state = null, myId = null, myColor = null;
const COLORS = ["red","green","yellow","blue"];
const START = {red:0,green:13,yellow:26,blue:39};
const SAFE = new Set([0,8,13,21,26,34,39,47]);
const path = [];
for(let c=1;c<=6;c++)path.push([6,c]); for(let r=5;r>=0;r--)path.push([r,6]);
for(let r=1;r<=6;r++)path.push([r,8]); for(let c=9;c<=14;c++)path.push([6,c]);
for(let c=13;c>=8;c--)path.push([8,c]); for(let r=9;r<=14;r++)path.push([r,8]);
for(let r=13;r>=8;r--)path.push([r,6]); for(let c=5;c>=0;c--)path.push([8,c]);
function cell(r,c,cls=""){const d=document.createElement("div");d.className="cell "+cls;d.style.gridRow=r+1;d.style.gridColumn=c+1;return d}
function buildBoard(){
 const board=$("board");board.innerHTML="";
 const yards=[["red",0,0],["green",0,9],["yellow",9,9],["blue",9,0]];
 yards.forEach(([color,r,c])=>{const y=cell(r,c,"yard "+color);const inner=document.createElement("div");inner.className="yard-inner";for(let i=0;i<4;i++){const b=document.createElement("button");b.className="token "+color;b.title=color+" token";b.dataset.token=i;b.dataset.color=color;b.addEventListener("click",()=>move(i));inner.append(b)}y.append(inner);board.append(y)});
 path.forEach(([r,c],i)=>{const d=cell(r,c,"path"+(SAFE.has(i)?" safe":""));if(i===0)d.classList.add("red");if(i===13)d.classList.add("green");if(i===26)d.classList.add("yellow");if(i===39)d.classList.add("blue");board.append(d)});
 const center=cell(6,6,"center");center.style.gridColumn="7 / span 3";center.style.gridRow="7 / span 3";center.innerHTML="<span>✦</span>";board.append(center);
}
function showError(msg){$("error").textContent=msg||""}
function enter(code){$("lobby").classList.add("hidden");$("game").classList.remove("hidden");$("code").textContent=code;buildBoard()}
$("create").onclick=()=>{showError("");socket.emit("createRoom",{name:$("name").value},res=>{if(!res.ok)return showError(res.error);enter(res.code)})};
$("join").onclick=()=>{showError("");socket.emit("joinRoom",{code:$("roomCode").value,name:$("name").value},res=>{if(!res.ok)return showError(res.error);enter(res.code)})};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(state.code);$("copy").textContent="Copied!"}catch{$("copy").textContent="Code: "+state.code}};
$("roll").onclick=()=>socket.emit("roll",res=>{if(res&&!res.ok)$("status").textContent=res.error});
$("pass").onclick=()=>socket.emit("pass");
function move(i){socket.emit("move",{token:i},res=>{if(res&&!res.ok)$("status").textContent=res.error})}
socket.on("state",s=>{state=s;myId=socket.id;const me=s.players.find(p=>p.id===myId);myColor=me?.color||null;$("count").textContent=s.players.length+" / 4";$("playerList").innerHTML="";
s.players.forEach(p=>{const d=document.createElement("div");d.className="player";d.innerHTML=`<span class="dot" style="background:${p.color}"></span><b></b><span class="you">${p.id===myId?"YOU":""}</span>`;d.querySelector("b").textContent=p.name;$("playerList").append(d)});
const current=s.players[s.turn];$("turnName").textContent=s.winner?`${s.winner} wins!`:current?current.name:"Waiting…";$("dice").textContent=s.dice??"–";$("status").textContent=s.players.length<4?"Waiting for "+(4-s.players.length)+" more player(s).":s.lastMessage;
const myTurn=current?.id===myId&&!s.winner;$("roll").disabled=!myTurn||s.dice!==null||s.players.length!==4;$("roll").textContent=s.players.length!==4?"Waiting for players":s.dice===null?"Roll dice":"Choose a token";$("pass").classList.toggle("hidden",!myTurn||s.dice===null);
document.querySelectorAll(".token").forEach(btn=>{const p=s.players.find(x=>x.color===btn.dataset.color);const i=Number(btn.dataset.token);const pos=p?.tokens[i]??-1;btn.disabled=!(p?.id===myId&&myTurn&&s.dice!==null&&pos!==57&&(pos>=0?pos+s.dice<=57:(s.dice===1||s.dice===6)));btn.style.opacity=pos===57?".35":"1";btn.title=pos===57?"Home":pos===-1?"In yard":"Position "+pos});
});
socket.on("connect",()=>{if(state){$("status").textContent="Reconnected. If you left the room, rejoin using its code."}});

function renderTokens(){
 if(!state)return;
 document.querySelectorAll(".path-token").forEach(x=>x.remove());
 state.players.forEach(p=>p.tokens.forEach((pos,i)=>{
  if(pos<0||pos>=52)return;
  const global=(START[p.color]+pos)%52, [r,c]=path[global];
  const target=[...$("board").children].find(el=>el.classList.contains("path")&&Number(el.style.gridRow)===r+1&&Number(el.style.gridColumn)===c+1);
  if(!target)return;
  const b=document.createElement("button");b.className="token path-token "+p.color;b.title=p.name+" token";b.disabled=!(p.id===myId&&state.players[state.turn]?.id===myId&&state.dice!==null&&(pos+state.dice<=57));b.onclick=()=>move(i);target.append(b);
 }));
}
const originalBuild=buildBoard;
socket.on("state",()=>setTimeout(renderTokens,0));
