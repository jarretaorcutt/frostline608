/* A QR code drawn by this page, so a class link never has to pass through another company's service.
   QR.make(text)  gives {size,dark(x,y),version,level}.   QR.svg(text,label)  gives a picture as text, or '' when the text is too long for any code (about 2,900 letters).
   By the QR standard, ISO/IEC 18004: byte mode, versions 1 to 40, error correction M while it stays small and L after that. tests/qr.js checks it against another program's reader. */
(function(root){
'use strict';
/* Error correction bytes in each block, and how many blocks, for versions 1 to 40. */
const TABLE={L:[1,[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25]],
 M:[0,[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]]};
/** How many whole bytes fit in a code of this version, data and correction together. */
function room(v){let n=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;n-=(25*a-10)*a-55;if(v>6)n-=36}return n>>3}
const fits=(v,l)=>room(v)-TABLE[l][1][v-1]*TABLE[l][2][v-1];

/* ---------- error correction: division in the field of 256 numbers ---------- */
const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>>7)*0x11d;z^=(b>>>i&1)*a}return z};
function divisor(n){const r=Array(n).fill(0);r[n-1]=1;let x=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){r[j]=mul(r[j],x);if(j+1<n)r[j]^=r[j+1]}x=mul(x,2)}return r}
function rest(data,div){const r=div.map(()=>0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((d,i)=>{r[i]^=mul(d,f)})}return r}

/** The text as bytes with its length in front, filled up, cut into blocks, corrected and woven together. */
function bytes(data,v,l){
 const bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>>i&1)},cap=fits(v,l);put(4,4);put(data.length,v<10?8:16);for(const b of data)put(b,8);
 put(0,Math.min(4,cap*8-bits.length));put(0,(8-bits.length%8)%8);for(let p=0xec;bits.length<cap*8;p^=0xec^0x11)put(p,8);
 const all=[];for(let i=0;i<bits.length;i+=8)all.push(bits.slice(i,i+8).reduce((a,b)=>a<<1|b,0));
 const ecc=TABLE[l][1][v-1],n=TABLE[l][2][v-1],total=room(v),short=n-total%n,len=Math.floor(total/n),div=divisor(ecc),blocks=[];
 for(let i=0,k=0;i<n;i++){const d=all.slice(k,k+=len-ecc+(i<short?0:1)),e=rest(d,div);if(i<short)d.push(null);blocks.push(d.concat(e))}
 const out=[];for(let i=0;i<blocks[0].length;i++)for(const b of blocks)if(b[i]!==null)out.push(b[i]);return out}

const MASK=[(x,y)=>(x+y)%2,(x,y)=>y%2,(x,y)=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
/** How hard a pattern is to read: long runs, solid squares, shapes that look like a corner, too dark or too light. */
function cost(m){
 const n=m.length;let c=0,dark=0;const line=get=>{for(let y=0;y<n;y++){let run=0,was=-1,bits=0;for(let x=0;x<n;x++){const b=get(x,y);if(b===was){run++;if(run===5)c+=3;else if(run>5)c++}else{run=1;was=b}bits=(bits<<1|b)&0x7ff;if(x>9&&(bits===0x05d||bits===0x5d0))c+=40}}};
 line((x,y)=>m[y][x]);line((x,y)=>m[x][y]);for(let y=0;y<n;y++)for(let x=0;x<n;x++){dark+=m[y][x];if(x&&y&&m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])c+=3}
 return c+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10}

function make(text){
 const data=[...new TextEncoder().encode(String(text))],size=l=>{for(let v=1;v<41;v++)if(fits(v,l)*8>=4+(v<10?8:16)+8*data.length)return v;return 0};
 let l='M',v=size(l);if(!v||v>14){l='L';v=size(l)}if(!v)return null;
 const n=v*4+17,m=Array.from({length:n},()=>Array(n).fill(0)),fixed=Array.from({length:n},()=>Array(n).fill(0)),set=(x,y,b)=>{m[y][x]=b?1:0;fixed[y][x]=1};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<5;dy++)for(let dx=-4;dx<5;dx++){const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}
 if(v>1){const k=Math.floor(v/7)+2,step=v===32?26:Math.ceil((v*4+4)/(k*2-2))*2,at=[6];for(let p=v*4+10;at.length<k;p-=step)at.splice(1,0,p);
  at.forEach((cx,i)=>at.forEach((cy,j)=>{if(i===0&&j===0||i===0&&j===k-1||i===k-1&&j===0)return;for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}))}
 if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>>11)*0x1f25;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);set(a,c,b>>>i&1);set(c,a,b>>>i&1)}}
 /** Which level and which mask, written twice. */
 const say=k=>{const d=TABLE[l][0]<<3|k;let r=d;for(let i=0;i<10;i++)r=r<<1^(r>>>9)*0x537;const b=(d<<10|r)^0x5412,at=i=>b>>>i&1;for(let i=0;i<6;i++)set(8,i,at(i));set(8,7,at(6));set(8,8,at(7));set(7,8,at(8));for(let i=9;i<15;i++)set(14-i,8,at(i));for(let i=0;i<8;i++)set(n-1-i,8,at(i));for(let i=8;i<15;i++)set(8,n-15+i,at(i));set(8,n-8,1)};
 say(0);const all=bytes(data,v,l);let i=0;
 for(let right=n-1;right>0;right-=2){if(right===6)right=5;for(let k=0;k<n;k++)for(let j=0;j<2;j++){const x=right-j,y=(right+1&2)===0?n-1-k:k;if(!fixed[y][x]&&i<all.length*8){m[y][x]=all[i>>>3]>>>7-(i&7)&1;i++}}}
 const flip=k=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fixed[y][x]&&MASK[k](x,y)===0)m[y][x]^=1};
 let best=0,low=Infinity;for(let k=0;k<8;k++){flip(k);say(k);const c=cost(m);if(c<low){low=c;best=k}flip(k)}flip(best);say(best);
 return{size:n,version:v,level:l,mask:best,dark:(x,y)=>!!m[y]?.[x]}}
/** Black on white with the empty border a phone needs around it. */
function svg(text,label='QR code'){
 const q=make(text);if(!q)return'';let d='';for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)if(q.dark(x,y)){let w=1;while(q.dark(x+w,y))w++;d+=`M${x+4} ${y+4}h${w}v1h-${w}z`;x+=w}
 const n=q.size+8;return`<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${String(label).replace(/[&<>"]/g,'')}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`}
const api={make,svg};root.QR=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
