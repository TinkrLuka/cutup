// Prints a short handling report for both presets. Used while tuning.
import { setup, run, idle, presets, MPH, DEG } from '../tests/helpers.ts';
import { Road } from '../src/sim/road.ts';
for (const id of presets) {
  const out: string[] = [];
  { const c = setup(id, 0), r = new Road(1, true), i = idle(); i.throttle = 1; let t60=0,t100=0,t150=0;
    run(c, r, 90, i, t => { const m=c.speed*MPH; if(!t60&&m>=60)t60=t; if(!t100&&m>=100)t100=t; if(!t150&&m>=150)t150=t; });
    out.push(`0-60 ${t60.toFixed(2)} 0-100 ${t100.toFixed(2)} 0-150 ${t150.toFixed(2)} top ${(c.speed*MPH).toFixed(0)} gear ${c.gear} rpm ${c.rpm.toFixed(0)}`); }
  for (const v of [60, 150]) { const c = setup(id, v), i = idle(), r=new Road(1,true); i.brake = 1; const s0=c.pose.s; const t=run(c,r,20,i,()=>c.speed<0.3); out.push(`brake ${v}-0 ${(c.pose.s-s0).toFixed(1)}m ${t.toFixed(2)}s`); }
  for (const v of [60, 100, 150]) { const c = setup(id, v, null), i = idle(); i.steer = 1; i.throttle=.5; let ay=0,b=0; run(c,null,3,i,t=>{ if(t>1){ay=Math.max(ay,Math.abs(c.ay));b=Math.max(b,Math.abs(c.beta));}}); out.push(`hold steer ${v}: ay ${(ay/9.81).toFixed(2)}g beta ${(b*DEG).toFixed(1)} end ${(c.speed*MPH).toFixed(0)}mph steer ${(c.pose.steer*DEG).toFixed(1)}`); }
  for (const v of [70, 150]) for (const tap of [.05, .1, .2, .35, .5]) { const r=new Road(1,true); const c = setup(id, v, r), i = idle(); i.throttle=.5; const d0=c.pose.d; let mx=0,over=0,yr=0,settle=0; run(c,r,4,i,t=>{ i.steer = t<tap?1:0; mx=Math.max(mx,c.pose.d-d0); yr=Math.max(yr,Math.abs(c.yawRate)); if(Math.abs(c.pose.yaw+c.beta)>0.006) settle=t;}); over=mx-(c.pose.d-d0); out.push(`tap ${v}mph ${tap*1000}ms: moved ${(c.pose.d-d0).toFixed(2)}m overshoot ${over.toFixed(2)} yaw ${(yr*DEG).toFixed(1)}/s settled ${settle.toFixed(2)}s`); }
  for (const v of [70, 100]) { const c = setup(id, v, null), i = idle(); let line='',maxb=0; run(c,null,9,i,t=>{ i.steer = t<6?1:0; i.throttle=t<6?1:.3; i.handbrake=t>.15&&t<.6?1:0; maxb=Math.max(maxb,Math.abs(c.beta)); if(Math.abs(t*2-Math.round(t*2))<1e-6) line+=`${(c.beta*DEG).toFixed(0)}/${(c.speed*MPH).toFixed(0)}/g${c.gear} `;}); out.push(`drift ${v}: ${line}`); }
  { const c = setup(id, 60, null), i = idle(); let line=''; run(c,null,6,i,t=>{ i.steer=t<.8?1:t<5?.6:0; i.throttle=1; if(Math.abs(t*2-Math.round(t*2))<1e-6) line+=`${(c.beta*DEG).toFixed(0)}/${(c.speed*MPH).toFixed(0)} `;}); out.push(`power only 60: ${line}`); }
  console.log(id + '\n  ' + out.join('\n  '));
}
