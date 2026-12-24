/* The QR codes. Every version from 1 to 40 was read back by another program (OpenCV 5.1) on Dec 23, 2026, and this keeps them exactly as they were then. Run: node tests/qr.js
   After a change to qr.js on purpose, read them back again with a phone or OpenCV before you change the number below. */
'use strict';
const assert=require('assert'),crypto=require('crypto'),Q=require('../qr.js');
const base='https://jarretaorcutt.github.io/frostline608/report.html#list=lesson/cycle,superheat,bench/bench-recover&due=2027-01-15&class=HVAC%20101&x=',long=(base+'abcdefghijklmnopqrstuvwxyz0123456789-/,+.'.repeat(80));
const h=crypto.createHash('sha256'),seen=new Set;let last=0;
for(let n=1;n<2950;n+=n<300?3:23){const q=Q.make(long.slice(0,n));assert.ok(q&&q.size===q.version*4+17&&q.version>=last-1);last=q.version;seen.add(q.version);
 for(let y=0;y<q.size;y++){let row='';for(let x=0;x<q.size;x++)row+=q.dark(x,y)?1:0;h.update(row)}
 for(const [a,b] of [[0,0],[q.size-7,0],[0,q.size-7]])assert.ok(q.dark(a,b)&&q.dark(a+3,b+3)&&!q.dark(a+1,b+1),'three corners')}
assert.strictEqual(seen.size,40);assert.strictEqual(Q.make('x'.repeat(3000)),null,'too long gives nothing, not a broken code');
assert.strictEqual(h.digest('hex').slice(0,16),'b3f5a3f2106dd20b');
const s=Q.svg(base,'Open the list "now" <b>');assert.ok(s.startsWith('<svg')&&!/<b>|"now"/.test(s)&&s.includes('aria-label="Open the list now b"'));assert.strictEqual(Q.svg('x'.repeat(3000)),'');
console.log('QR codes passed. 40 sizes.');
