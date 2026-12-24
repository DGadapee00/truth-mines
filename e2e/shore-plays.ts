// @ts-nocheck: scripts, one per place, that play it from the first touch to the end and check the mathematics it shows
/* eslint-disable */
/**
 * `st` is what the place says of itself, with every spot in the page's own pixels; `go` moves the clock; `ok` is a check.
 */
export const PLAYS = {
  async bridges({ p, go, st, ok, click }) {
    let s;
    const walk=async()=>{for(let i=0;i<9;i++){s=await st();
    if(s.act!=='walk')break;
    const o=s.open[0];
    if(i%2)await click(o.at);else await p.evaluate(n=>window.__shore.touch('land'+n),o.to);
    await go(1.8)}return st()};
await go(15);
    s=await st();
    ok('seven bridges',s.n===7&&s.degrees.join()==='5,3,3,3');
    await click(s.lands[2]);
    ok('begin at a land',(await st()).here===2);
    s=await st();
    await click(s.open[0].at);
    ok('a bridge crossed by touch',(await st()).left===6);
    await go(.7);
    await go(1);
    s=await walk();
    ok('stuck',s.act==='stuck'&&s.left>0,s.left);
for(const l of [0,1]){await go(6);
    await p.evaluate(l=>window.__shore.touch('land'+l),l);
    s=await walk();
    ok('stuck again',s.act==='stuck'&&s.left>0,s.left)}
await go(6);
    ok('the reason',(await st()).act==='reason');
    await go(36);
    s=await st();
    ok('build',s.act==='build');
    await click(s.lands[1]);
    await go(.3);
    await click(s.lands[3]);
    await go(8);
    s=await st();
    ok('two odd left',s.n===8&&s.degrees.filter(d=>d%2).length===2,s.degrees);
// find a full walk by search, and take it
const path=await p.evaluate(()=>{const E=[[0,1],[0,1],[0,2],[0,2],[0,3],[1,3],[2,3],[1,3]];
    const f=(h,u,w)=>{if(w.length===8)return w;
    for(let i=0;i<8;i++)if(!u.has(i)&&E[i].includes(h)){const n=E[i][0]===h?E[i][1]:E[i][0];
    const r=f(n,new Set([...u,i]),[...w,n]);
    if(r)return r}return null};return [0,1,2,3].map(h=>f(h,new Set(),[])).map((w,h)=>w&&[h,...w])});
ok('walks start only at odd lands',path.every((w,i)=>!!w===(s.degrees[i]%2===1)));
    const w=path.find(x=>x);
    await p.keyboard.press(String(w[0]+1));
    for(const n of w.slice(1)){await p.keyboard.press(String(n+1));
    await go(1.8)}s=await st();
    ok('all eight, once each',s.act==='won',s.words);
    await go(5);
    await go(13);
    ok('the end',(await st()).act==='end');
  },
  async turn({ p, go, st, ok, click }) {
    let s;
    await go(14.5);
    s=await st();
    ok('spark calls',s.can[0]);
    await p.mouse.click(8,8);
    ok('empty sky does nothing',(await st()).act==='grow');
await click(s.spark);
    await go(4);
    s=await st();
    ok('1 second is e',Math.abs(s.x-Math.E)<1e-9&&s.y===0,s.x);
    await go(16);
    s=await st();
    ok('arrow calls',s.act==='turn');
await click(s.arrow);
    await go(5);
    s=await st();
    ok('a quarter turn',s.act==='side'&&Math.abs(s.angle-Math.PI/2)<1e-3,s.angle);
    await click(s.spark);
    await go(5);
    s=await st();
    ok('stays 1 step out',Math.abs(Math.hypot(s.x,s.y)-1)<2e-3,Math.hypot(s.x,s.y));
await go(23);
    s=await st();
    ok('pi steps, at -1',Math.abs(s.t-Math.PI)<1e-12&&Math.hypot(s.x+1,s.y)<1e-6&&s.big.includes('−1'),s.x);
await go(10);
    await p.locator('#c').focus();
    await p.keyboard.press('Enter');
    await go(16);
    s=await st();
    ok('play',s.act==='end',s.words);
await p.mouse.move(s.arrow[0],s.arrow[1]);
    await p.mouse.down();
    await p.mouse.move(s.spark[0]+60,s.spark[1]-140,{steps:4});
    await p.mouse.move(s.spark[0]+12,s.spark[1]-140,{steps:4});
    await p.mouse.up();
    await go(2);
    s=await st();
    ok('arrow turned by hand',s.angle>1.3&&s.angle<1.55,s.angle);
    await click(s.spark);
    await go(19);
    await go(20);
    ok('ready again',(await st()).act==='end');
  },
  async still({ p, go, st, ok, click }) {
    let s;
    await go(20);
    await go(20.5);
    s=await st();
    ok('3 times around, touching nothing',s.winding===3&&s.act==='pull'&&s.touching>.05,s.touching);
await p.mouse.move(s.ring[0],s.ring[1]);
    await p.mouse.down();
    const to=async f=>{await p.mouse.move(s.centre[0]+(s.ring[0]-s.centre[0])*f,s.centre[1],{steps:3})};
    await to(.72);
    await go(1);
    let q=await st();
    ok('it touches the star',q.found===1&&q.touching<.05&&Math.abs(q.R-1.4)<1e-9,q.touching);
    await go(.6);
    await go(4);
    ok('then 2 times around',(await st()).winding===2);
await to(.4);
    await go(8);
    ok('then 1',(await st()).winding===1);
    await to(0);
    await go(9);
    await p.mouse.up();q=await st();
    ok('then 0, and 3 answers',q.winding===0&&q.found===3&&q.act==='point',q.act);
await go(26);q=await st();
    ok('the end',q.act==='end');
    await click(q.star);
    await go(6);q=await st();
    ok('another equation',q.act==='pull'&&q.winding===q.n&&q.n===4,q.winding);
await p.locator('#c').focus();
    for(let i=0;i<30;i++)await p.keyboard.press('ArrowDown');
    await go(20);q=await st();
    ok('by key, to the end',q.found===4&&q.winding===0,q.act);
  },
  async stars({ p, go, st, ok, click }) {
    let s;
    await go(8);
    s=await st();
    ok('five stars',s.n===5&&s.blank===10&&s.act==='five');
for(const k of Object.keys(s.mid)){const q=(await st()).mid[k];
    await click(q);
    const c=(await st()).col;
    if(Object.keys(c).length===0||!c[k])ok('touch '+k,false,JSON.stringify(c))}
s=await st();
    ok('all one colour: ten triangles',s.threes===10&&s.blank===0,s.threes);
    await go(1);
for(const k of ['0-2','0-3','1-3','1-4','2-4'])await p.evaluate(k=>window.__shore.touch(k),k);
    s=await st();
    ok('five can be done',s.act==='done5'&&s.threes===0);
    await go(.7);
await go(12);
    s=await st();
    ok('the sixth',s.n===6&&s.blank===5&&s.act==='six');
    await go(5);
ok('six never can (all 32768)',await p.evaluate(()=>{const E=[];
    for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)E.push([i,j]);
    const ix=(a,b)=>E.findIndex(e=>e[0]===a&&e[1]===b);
    const T=[];
    for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++)T.push([ix(i,j),ix(j,k),ix(i,k)].reduce((m,b)=>m|1<<b,0));
    for(let c=0;c<32768;c++)if(!T.some(t=>(c&t)===t||(c&t)===0))return false;return true}));
await go(92);
    s=await st();
    ok('it offers the reason',s.act==='offer');
    await click(s.stars[2]);
    await go(9);
    s=await st();
    ok('three of one colour',s.proof&&s.proof.stage===2&&s.proof.three.length===3&&s.proof.three.every(i=>s.col[[i,s.proof.s].sort().join('-')]===s.proof.c)&&s.blank===0);
    await go(18);
await go(22);
    s=await st();
    ok('the end',s.act==='end'&&s.threes>0,s.words);
  },
  async ring({ p, go, st, ok, click }) {
    let s;
    await go(13);
    await go(12);
    s=await st();
    ok('try',s.act==='try');
    ok('caught exactly when it stops at 1',s.kinds.every(([p,c,m])=>c===(m===1)&&(m===1||m===3)));
for(let i=0;i<10;i++){s=await st();
    await click(s.nums[i]);
    await go(5.5);
    s=await st();
    const [pr,c]=s.kinds[i];
    if(!s.ring||s.ring.p!==pr||!s.ring.hit||s.says.includes('=')!==c)ok('ring '+pr,false,s.says);}
s=await st();
    ok('all ten sent',s.tried.length===10,s.act);
    await go(3);
    await go(22);
    s=await st();
    ok('waits for you',s.act==='count');
    await click(s.star);
    await go(16);
    await go(10);
    await go(38);
    s=await st();
    ok('the end',s.act==='end',s.words);
    await p.locator('#c').focus();
    await p.keyboard.press('Enter');
    await go(5);
    ok('by key',(await st()).ring.hit);
  },
  async squares({ p, go, st, ok, click }) {
    let s;
    await go(10);
    await go(17);
    s=await st();
    ok('near misses are out by one',s.near.every(d=>Math.abs(d)===1),s.near);
    for(let i=0;i<5;i++){await click(s.centre);
    await go(3);}ok('five tried',(await st()).act==='hold');
    await go(16);
    s=await st();
    ok('suppose',s.act==='suppose');
    await click(s.centre);
    await go(20);
for(let i=0;i<4;i++){s=await st();
    if(s.act!=='see')ok('see '+i,false,s.act);
    await click(s.centre);
    if(i===1){await go(1.4);
    await go(4)}else await go(5.5)}await go(1);
    await go(36);
    s=await st();
    ok('the end',s.act==='end'&&s.level===4,s.words);
    await click(s.centre);
    await go(4);
    ok('deeper',(await st()).level===5);
  },
  async cut({ p, go, st, ok, click }) {
    let s;
    await go(17);
    const run=async k=>{for(let i=0;i<k;i++){s=await st();
    await click(s.centre);
    await go(1.2)}return st()};
    await run(2);
    s=await run(1);
    ok('45, 30 gives 15',s.done&&s.cuts.join()==='30,15,15',s.cuts);
    await go(3);
    await go(20);
    s=await run(5);
    ok('35, 25 gives 5',s.done&&s.cuts.join()==='25,10,10,5,5',s.cuts);
    await go(13);
    let k=0;while(!(await st()).done&&k++<12)await run(1);
    s=await st();
    ok('34, 21 ends at 1',s.n===2&&s.cuts.at(-1)===1&&s.cuts.length===8,s.cuts);
    await go(2);
    await go(22);
    s=await st();
    ok('golden',s.n===3);
    await run(5);
    s=await run(4);
    ok('same shape each time',s.cuts.every((c,i)=>!i||Math.abs(s.cuts[i-1]/c-1.6180339887)<1e-6),s.cuts.length);
    await go(8);
    await go(26);
    await go(12);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async falling({ p, go, st, ok, click }) {
    let s;
    await go(10);
    for(let i=0;i<3;i++){s=await st();
    await click(s.top);
    await go(1);
    await go(3.5)}s=await st();
    ok('three fell',s.total===3,s.total);
    await go(13);
    s=await st();
    ok('pour',s.act==='pour',s.act);
    await click(s.top);
    await go(6);
    await go(14);
    s=await st();
    ok('a crowd',s.total>=500&&s.bins[5]>s.bins[2]&&s.bins[5]>s.bins[8],s.bins);
    await go(10);
    s=await st();
    ok('choose',s.act==='choose');
    for(let i=0;i<3;i++){await click(s.peg[i]);
    await go(1.5);}ok('row ten',s.row==='1,10,45,120,210,252,210,120,45,10,1');
    await go(12);
    await go(17);
    await go(17);
    await go(15);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async necklace({ p, go, st, ok, click }) {
    let s;
    await go(8);
    s=await st();
    ok('six families of 5, two alone',s.fam5.join()==='5,5,5,5,5,5,1,1',s.fam5);
    ok('6 beads uneven',s.fam6.join()==='6,6,6,6,6,6,6,6,6,3,3,2,1,1',s.fam6);
    await click(s.beadAt[1]);
    await click(s.beadAt[2]);
    await go(.5);
    const turns=async k=>{for(let i=0;i<k;i++){await click((await st()).mid);
    await go(1.6)}return st()};
    s=await turns(5);
    ok('home after five',s.beads==='01100'&&s.act==='more',s.act);
    await go(9);
    await click(s.beadAt[4]);
    await turns(5);
    s=await turns(5);
    ok('twice more',s.act==='wait',s.act);
    await go(12);
    await go(18);
    await go(16);
    s=await st();
    ok('six beads',s.n===6&&s.act==='six',s.act);
    for(const i of [0,2,4])await click(s.beadAt[i]);
    s=await turns(2);
    ok('home after two',s.act==='wait',s.act);
    await go(13);
    await go(36);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async sweep({ p, go, st, ok, click }) {
    let s;
    await go(7);
    await go(25);
    for(const i of [4,2,5,3,6]){s=await st();
    await click(s.lights[i]);
    await go(2.2);
    await go(3)}s=await st();
    ok('four triples, all true',s.found.length===4&&s.good,JSON.stringify(s.found));
    ok('on the circle',Math.abs(s.onCircle-1)<1e-12);
    await go(23);
    s=await st();
    ok('sweep',s.act==='sweep',s.act);
    await p.mouse.move(s.hold[0],s.hold[1]);
    await p.mouse.down();
    await p.mouse.move(s.hold[0]+60,s.hold[1]+70,{steps:4});
    await go(1.5);
    const q=await st();
    ok('it follows the hand',Math.abs(q.t-s.t)>.05,q.t);
    await p.mouse.up();
    await go(24);
    await go(24);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async rising({ p, go, st, ok, click }) {
    let s;
    await go(17);
    s=await st();
    await p.mouse.move(s.pen0[0],s.pen0[1]);
    await p.mouse.down();
    const H=55;
    for(let i=0;i<11;i++){await p.mouse.move(s.pen0[0]+i*4,s.pen0[1]-H*Math.sin(i*.9),{steps:2});
    await go(1);}await p.mouse.up();
    await go(1);
    s=await st();
    ok('drawn',s.act==='look',s.act);
    ok('slope is height, everywhere',s.worst<.06,s.worst);
    await go(11);
    s=await st();
    await p.mouse.move(s.line[0],s.line[1]);
    await p.mouse.down();
    for(const q of s.to){await p.mouse.move(q[0],q[1],{steps:3});
    await go(1.2)}await p.mouse.move(s.to[2][0],s.to[2][1]);
    await go(1);
    await p.mouse.up();
    s=await st();
    ok('two numbers agree',Math.abs(s.slope-s.height)<.05,s.slope+' '+s.height);
    await go(16);
    await go(20);
    await go(28);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async room({ p, go, st, ok, click }) {
    let s;
    await go(17);
    s=await st();
    ok('chance of 23',Math.abs(s.c23-.5073)<1e-4&&s.c57>.99,s.c23);
    await click(s.opts[0]);
    await go(1);
    for(let r=0;r<3;r++){for(let i=0;i<90;i++){s=await st();
    if(s.act!=='invite')break;
    await click(s.mid);
    await go(.4)}if(s.act!=='hit')ok('hit '+r,false,s.act);
    await go(1.2);
    await go(7)}s=await st();
    ok('three rooms',s.firsts.length===3,s.firsts);
    await go(8);
    await go(8.2);
    await go(3);
    s=await st();
    ok('two hundred rooms, about half',s.rooms===200&&s.shared>75&&s.shared<130,s.shared);
    await go(26);
    await go(8);
    await go(14);
    await go(18);
    s=await st();
    ok('the end',s.act==='end',s.words);
  },
  async far({ p, go, st, ok, click }) {
    let s;
    await go(18);
    s=await st();
    ok('true counts',s.counts.join()==='25,168,1229,9592,78498');
    for(let i=0;i<5;i++){s=await st();
    if(s.act!=='back')ok('back '+i,false,s.act);
    await click(s.mid);
    await go(5);
    await go(i===2?33:i<4?6:1);}await go(50);
    s=await st();
    ok('the end',s.act==='end'&&Math.abs(s.ratio-1.0845)<1e-3,s.ratio);
    await click(s.mid);
    await go(4);
    ok('walk back in',(await st()).k<5.01);
  },
  async sky({ p, go, st, ok, click, touch, key }) {
    let s; await go(32); s = await st(); ok('star 1 calls', !!s.calls); await click(s.spot); ok('taken', (await st()).done === 1); await go(3);
    for (let i = 0; i < 12 && (await st()).act !== 'sweeping'; i++) { await key('Enter'); await go(2); }
    await go(14); s = await st(); ok('compare', s.act === 'check'); await touch('row3'); s = await st(); ok('it differs from sky 4 at star 4', s.checked === 1 && /sky 4.*star 4/.test(s.words));
    await go(9); await touch('own'); await go(11); s = await st(); ok('on the list, and another is missing', s.round === 2); await key('Enter'); await go(45); s = await st(); ok('the end', s.act === 'end' && s.rise === 1);
  },
  async lights({ go, st, ok, touch, key }) {
    const near = (x, v) => Math.abs(x * Math.PI ** 2 / 4 - v) < 5e-6;
    let s; await go(20); s = await st(); ok('the question', s.act === 'ask' && s.held === '?' && near(s.total, Math.PI ** 2 / 6)); await touch('orb'); await go(11); s = await st(); ok('one light', s.lamps && s.k === 0 && Math.abs(s.total - 1) < 1e-6);
    await touch('lamp'); await go(40); ok('pi^2/4', (await st()).held === 'π²/4');
    for (let i = 1; i <= 4; i++) { await key('Enter'); await go(2.5); s = await st(); ok('nothing is lost at split ' + i, s.k === i && near(s.total, Math.PI ** 2 / 4)); await go(3); }
    await key('Enter'); await go(51); s = await st(); ok('a line, and still pi^2/4', s.act === 'line' && near(s.total, Math.PI ** 2 / 4)); await touch('orb'); await go(13); s = await st(); ok('one side', s.held === 'π²/8' && near(s.total, Math.PI ** 2 / 8));
    await touch('orb'); await go(15); await key('Enter'); await go(37); s = await st(); ok('the end', s.act === 'end' && s.held === 'π²/6' && near(s.total, Math.PI ** 2 / 6));
  },
  async sieve({ go, st, ok, touch, key }) {
    await go(13); await touch(2); await go(13); ok('half are left', (await st()).standing === 50);
    for (const left of [34, 28, 25]) { await key('Enter'); await go(14); ok(left + ' are left', (await st()).standing === left); }
    ok('the end', (await st()).act === 'end');
  },
};
