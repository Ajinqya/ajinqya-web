"use client";

import { useEffect, useId, useRef } from "react";

const notes = ["E2","A2","D3","G3","B3","E4"];
const frequencies = [82.407,110,146.832,195.998,246.942,329.628];
const strings = notes.map((_,i) => (i-2.5)*10);
const body = "M-20 -23 C-21 -100 -70 -112 -128 -94 C-179 -77 -186 -141 -271 -141 C-348 -141 -387 -80 -387 0 C-387 88 -345 141 -270 141 C-191 141 -184 76 -129 93 C-91 108 -58 96 -78 54 Q-92 23 -20 23 Z";
const head = "M225 -16 Q262 -16 352 -32 Q356 -24 365 -21 Q378 -17 374 0 Q378 17 365 21 Q356 24 352 32 Q262 16 225 16Z";
const fret = (i:number) => 225-507*(1-2**(-i/12));
const point = (y:number) => `M-282 ${y}L225 ${y*.54}`;

// A short noise burst recirculates through a damped delay line (Karplus-Strong).
function pick(audio:AudioContext, frequency:number) {
  const rate=audio.sampleRate;
  const period=Math.round(rate/frequency-.5);
  const buffer=audio.createBuffer(1,rate*3,rate);
  const wave=buffer.getChannelData(0);
  for(let i=0;i<period;i++) wave[i]=(Math.random()-.5)*.36;
  const decay=Math.exp(-3/frequency);
  for(let i=period;i<wave.length;i++){
    wave[i]=decay*(wave[i-period]+(wave[i-period-1]??0))*.5;
  }
  const source=audio.createBufferSource();
  source.buffer=buffer;
  const gain=audio.createGain();
  gain.gain.setValueAtTime(0,audio.currentTime);
  gain.gain.linearRampToValueAtTime(1,audio.currentTime+.004);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+3);
  source.connect(gain).connect(audio.destination);
  source.start();
}

export function Guitar(){
  const id=useId();
  const face=useRef<SVGGElement>(null);
  const audio=useRef<AudioContext | null>(null);
  const fingers=useRef(new Map<number,number>());
  const frames=useRef<number[]>([]);
  useEffect(()=>{
    const running=frames.current;
    return ()=>{
      running.forEach(cancelAnimationFrame);
      void audio.current?.close();
      audio.current=null;
    };
  },[]);

  function pluck(i:number){
    if(i<0 || i>=6)return;
    if(window.AudioContext){
      const ctx=audio.current??=new AudioContext();
      if(ctx.state==="suspended")void ctx.resume();
      pick(ctx,frequencies[i]);
    }
    const path=face.current?.querySelectorAll<SVGPathElement>("[data-string]")[i];
    if(!path)return;
    cancelAnimationFrame(frames.current[i]);
    const start=performance.now();
    const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
    path.style.stroke="white";
    path.style.strokeWidth="2.4";
    function vibrate(now:number){
      const t=now-start;
      const y=strings[i];
      if(t>180)path!.removeAttribute("style");
      if(t>850){path!.setAttribute("d",point(y));return;}
      const amplitude=reduced?0:Math.sin(t*.083)*Math.exp(-t/230)*15;
      path!.setAttribute("d",`M-282 ${y} Q-80 ${y*.817+amplitude} 225 ${y*.54}`);
      frames.current[i]=requestAnimationFrame(vibrate);
    }
    frames.current[i]=requestAnimationFrame(vibrate);
  }
  function strum(e:React.PointerEvent<SVGRectElement>){
    const matrix=face.current?.getScreenCTM();
    if(!matrix)return;
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    const index=Math.max(-1,Math.min(6,Math.round(y/(10*(1-.46*(x+282)/507))+2.5)));
    const previous=fingers.current.get(e.pointerId);
    if(previous===undefined)pluck(index);
    else for(let n=previous;n!==index;){
      n+=Math.sign(index-previous);
      pluck(n);
    }
    fingers.current.set(e.pointerId,index);
  }
  return <svg viewBox="0 0 800 560" width="100%" height="100%" aria-label="Epiphone PR-4E acoustic guitar" role="group"
    fill="#191919" stroke="#bcbcbc" strokeWidth="1.25" strokeLinejoin="round">
    <defs><clipPath id={id}><path d={body}/></clipPath></defs>
    <g transform="translate(411 247) rotate(-25) scale(.96)" ref={face}>
      <path d={body} transform="translate(15 35)" fill="#131313"/>
      <path d="M-387 0 Q-387 54 -358 96 Q-321 185 -234 174 Q-189 166 -157 132 Q-135 112 -114 128 C-69 146 -34 119 -63 89 L-78 54 L-270 0Z" fill="#212121"/>
      <path d={body} transform="translate(12 30)" stroke="#797979" fill="#181818"/>
      <path d="M-100 0L225 -16L240 -5L239 29L-77 42Z" fill="#242424"/>
      <path d={head} transform="translate(7 10)" fill="#252525"/>
      <path d={body}/>
      <g clipPath={`url(#${id})`} stroke="#303030" strokeWidth=".75" fill="none">
        {Array.from({length:80},(_,i)=><path key={i} d={`M-400 ${i*3.6-143}q70 ${(Math.sin(i*.4)*4).toFixed(2)} 155 0t260 0`}/>)}
      </g>
      <path d={body} transform="translate(-5 0) scale(.98 .966)" fill="none" stroke="#888"/>
      {[54,51,48,46,42,38].map((r,i)=><circle key={r} cx="-159" cy="0" r={r} fill={i===5?"#090909":"#191919"} stroke={i%2?"#777":"#ccc"}/>)}
      <circle cx="-159" r="49.5" strokeDasharray="1 3" fill="none"/>
      <path d="M-299 -58L-277 -58V58H-299Q-296 38 -303 24V-24Q-296 -38 -299 -58Z M-282 -31V31" fill="#101010"/>
      <path d="M-123 -23L225 -16V16L-123 23Z" fill="#111"/>
      {Array.from({length:21},(_,i)=>{
        const x=fret(i),w=16+(225-x)*.02;
        return <g key={i}>
          <path d={`M${x} ${-w}V${w}`} stroke={i?"#888":"white"} strokeWidth={i?1:3}/>
          {[3,5,7,9,12,15,17,19].includes(i) && (i===12?[-11,11]:[0]).map(y=>
            <circle key={y} cx={(x+fret(i-1))/2} cy={y} r="2" fill="#aaa"/>)}
        </g>;
      })}
      <path d={head} fill="#121212"/>
      <path d="M230 -7L261 -4L269 0L261 4L230 7Z" stroke="#777"/>
      <text transform="translate(357 0) rotate(90)" textAnchor="middle" fontFamily="cursive" fontStyle="italic" fontSize="12" fill="#ddd" stroke="none">Epiphone</text>
      {strings.map((y,i)=>{
        const side=i<3?-1:1, x=265+Math.min(i,5-i)*31;
        return <g key={i}>
          <g transform={`translate(${x} 0) scale(1 ${side})`}>
            <path d="M-2 19V34H2V19 M-8 34Q0 31 8 34V42Q0 46 -8 42Z" fill="#262626"/>
            <circle cy="13" r="6"/><circle cy="13" r="3" fill="#aaa"/>
          </g>
          <circle cx="-291" cy={y} r="3.3" fill="#aaa"/>
          <circle cx="-291" cy={y} r="1.6" stroke="none"/>
          <path d={`M-291 ${y}H-282M225 ${y*.54}L${x} ${side*13}`} fill="none"/>
          <path data-string="" d={point(y)} fill="none" stroke="#ddd" strokeWidth={1.4-i*.12}/>
        </g>;
      })}
      <rect x="-285" y="-36" width="513" height="72" fill="transparent" stroke="none"
        style={{touchAction:"none",cursor:"crosshair"}}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);strum(e);}}
        onPointerMove={e=>{if(fingers.current.has(e.pointerId))strum(e);}}
        onLostPointerCapture={e=>fingers.current.delete(e.pointerId)}/>
      {notes.map((note,i)=><path key={note} role="button" tabIndex={0} aria-label={"Play "+note}
        d={point(strings[i])} stroke="transparent" pointerEvents="none"
        onClick={e=>{if(e.detail===0)pluck(i);}}
        onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat)pluck(i);}}}/>)}
    </g>
  </svg>;
}
