// One page with every sound: click to hear it, mark it good or bad, copy the list. macOS only (afconvert).
// node tools/sound/page.mjs [out.html] [pick]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const pick = process.argv[3] === 'pick', out = process.argv[2] ?? 'shots/sounds.html', dir = mkdtempSync(join(tmpdir(), 'cutup-sounds-'));
execFileSync('node', ['tools/sound/each.ts', dir, pick ? 'pick' : 'all']); if (!pick) execFileSync('node', ['tools/sound/record.ts', join(dir, '28 Whole test drive.wav')]);
const sounds = readdirSync(dir).filter((f) => f.endsWith('.wav')).sort().map((f) => {
  const to = join(dir, f.replace('.wav', '.m4a')); execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '128000', join(dir, f), to]);
  return { n: +f.slice(0, 2), name: f.slice(3, -4), data: readFileSync(to).toString('base64') };
});
rmSync(dir, { recursive: true });
writeFileSync(out, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cutup sounds</title>
<style>:root{color-scheme:dark}*{box-sizing:border-box}body{background:#14161a;color:#ececee;font:16px/1.4 system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px 16px 220px}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#a9adb5}
.r{border-bottom:1px solid #2a2d33;padding:8px 0}.t{display:flex;gap:8px;align-items:center}button{font:inherit;color:inherit;border:1px solid transparent;border-radius:8px;background:#2b2f36;min-height:42px;padding:0 12px;cursor:pointer}button:hover{background:#383d46}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #7fb2ff;outline-offset:2px}
.p{flex:1;text-align:left;min-width:0;position:relative;overflow:hidden}.p i{position:absolute;left:0;bottom:0;height:3px;width:0;background:#e0752f}.p.on{background:#4a3223}.good.on{background:#1f5b3a;border-color:#3fa26b}.bad.on{background:#6b2525;border-color:#d05a5a}
.r input{display:none;width:100%;margin-top:8px;font:inherit;color:inherit;background:#1c1f24;border:1px solid #3a3f48;border-radius:8px;padding:9px 12px}.r.no input{display:block}
#foot{position:fixed;left:0;right:0;bottom:0;background:#1b1e23;border-top:1px solid #33373f}#foot div{max-width:720px;margin:0 auto;padding:12px 16px}textarea{width:100%;height:76px;resize:none;font:14px/1.4 system-ui,sans-serif;color:inherit;background:#14161a;border:1px solid #3a3f48;border-radius:8px;padding:8px 10px}#copy{background:#c75f1e;margin-top:8px}#copy:hover{background:#d86d29}</style>
<h1>Cutup sounds</h1><p>Click a name to hear it, click again to stop. ${pick ? 'Three versions of each. Mark the best one Good, then copy the list into the chat.' : "Click a sound to hear it. Mark what you don't like, then copy the list into the chat."}</p><main></main>
<div id="foot"><div><textarea readonly aria-label="Your list"></textarea><button id="copy">Copy my list</button></div></div>
<script>
const NEW=[];const S=${JSON.stringify(sounds)},KEY='cutup.votes.${pick ? 'pick1' : '3'}',$=(e,q)=>e.querySelector(q);let votes={};try{votes=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let ctx,now=null;const bufs={},box=$(document,'textarea'),main=$(document,'main');
const stop=()=>{if(!now)return;const n=now;now=null;n.src&&(n.src.onended=null,n.src.stop());n.b.classList.remove('on');$(n.b,'i').style.width=0};
const play=async(s,b)=>{const again=now&&now.b===b;stop();if(again)return;const me=now={b};b.classList.add('on');ctx??=new AudioContext();ctx.resume();
bufs[s.n]??=await ctx.decodeAudioData(Uint8Array.from(atob(s.data),c=>c.charCodeAt(0)).buffer);if(now!==me)return;const src=me.src=ctx.createBufferSource();src.buffer=bufs[s.n];src.connect(ctx.destination);src.onended=stop;src.start();const t=ctx.currentTime;
const tick=()=>{if(now!==me)return;$(b,'i').style.width=Math.min(100,(ctx.currentTime-t)/src.buffer.duration*100)+'%';requestAnimationFrame(tick)};tick()};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(votes))}catch{}const bad=S.filter(s=>votes[s.n]?.v==='bad'),good=S.filter(s=>votes[s.n]?.v==='good');
box.value=bad.length+good.length?"Don't like: "+(bad.map(s=>s.n+' '+s.name+(votes[s.n].why?' ('+votes[s.n].why+')':'')).join('; ')||'none')+'\\nGood: '+(good.map(s=>s.n+' '+s.name).join('; ')||'none marked'):'Nothing marked yet.'};
for(const s of S){const r=document.createElement('div');r.className='r';r.innerHTML='<div class="t"><button class="p"><span></span><i></i></button><button class="good" aria-pressed="false">Good</button><button class="bad" aria-pressed="false">Don\\'t like</button></div><input placeholder="What is wrong with it? (optional)">';
$(r,'span').textContent=s.n+'. '+s.name+(NEW.includes(s.n)?'  (New)':'');const why=$(r,'input');why.setAttribute('aria-label','What is wrong with '+s.name);
const show=()=>{const v=votes[s.n]?.v;for(const k of['good','bad']){$(r,'.'+k).classList.toggle('on',v===k);$(r,'.'+k).setAttribute('aria-pressed',v===k)}r.classList.toggle('no',v==='bad');why.value=votes[s.n]?.why||'';save()};
$(r,'.p').onclick=e=>play(s,e.currentTarget);for(const k of['good','bad'])$(r,'.'+k).onclick=()=>{if(votes[s.n]?.v===k)delete votes[s.n];else votes[s.n]={v:k,why:votes[s.n]?.why||''};show()};
why.oninput=()=>{votes[s.n].why=why.value;save()};main.append(r);show()}
$(document,'#copy').onclick=async e=>{const b=e.currentTarget;let ok=true;try{await navigator.clipboard.writeText(box.value)}catch{box.select();ok=document.execCommand('copy')}b.textContent=ok?'Copied. Paste it in the chat':'Select the text above and copy it';setTimeout(()=>b.textContent='Copy my list',2500)};
</script></html>`);
console.log(out, sounds.length, 'sounds');
