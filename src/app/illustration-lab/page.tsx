"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { LabControls } from "@/components/lab-controls";
import { Icon } from "@/components/ui/icon";
import { defaults, modes, render, type Settings } from "./controller";
import styles from "./page.module.css";
import type { createStudy } from "./hidden-line";

const key = "workbench:dualsense:v2";
const sliders = [
  ["yaw","Rotation",-40,40,1,"°"], ["pitch","Tilt",-45,45,1,"°"],
  ["spread","Separation",0,85,1,""], ["stroke","Line weight",.5,3,.1,""],
  ["glyph","Character size",5,18,1,"px"], ["density","Dot spacing",3,12,1,"px"],
  ["duration","Duration",.5,4,.1,"s"],
] as const;

export default function IllustrationLab(){
  const [settings,set]=useState(defaults);
  const [ready,init]=useState(false);
  const [status,setStatus]=useState("Loading model");
  const study=useRef<Awaited<ReturnType<typeof createStudy>> | null>(null);
  const hidden=settings.mode==="Hidden line";
  const [run,replay]=useState(0);
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{id:number;x:number;y:number;speed:number;moved:boolean}|null>(null);
  const live=useRef(settings);
  const paint=useRef(()=>{});
  const motion=useRef({progress:1,press:0,lift:0});
  const change=(patch:Partial<Settings>)=>set(old=>({...old,...patch}));

  useEffect(()=>{
    const surface=canvas.current!;
    const buffer=document.createElement("canvas");
    const state=motion.current;
    paint.current=()=>{
      if(!surface.clientWidth)return;
      if(study.current && live.current.mode==="Hidden line")study.current.draw(surface,live.current,state);
      else render(surface,buffer,live.current,state);
    };
    const observer=new ResizeObserver(()=>{
      const ratio=Math.min(2,window.devicePixelRatio);
      surface.width=buffer.width=Math.round(surface.clientWidth*ratio);
      surface.height=buffer.height=Math.round(surface.clientHeight*ratio);
      paint.current();
    });
    observer.observe(surface);
    const id=requestAnimationFrame(()=>{
      try{
        const current=localStorage.getItem(key);
        const saved=JSON.parse(current??localStorage.getItem("workbench:dualsense:v1")??"null");
        if(modes.includes(saved?.mode)){
          if(!current && saved.mode==="Hidden line")saved.projection="Orthographic";
          set({...defaults,...saved});
        }
      }catch{}
      init(true);
    });
    return ()=>{cancelAnimationFrame(id);observer.disconnect();gsap.killTweensOf(state);study.current?.dispose();study.current=null;};
  },[]);
  useEffect(()=>{
    if(!ready || !hidden || study.current)return;
    let cancelled=false;
    import("./hidden-line").then(async ({createStudy})=>{
      if(cancelled)return;
      const model=await createStudy();
      if(cancelled){model.dispose();return;}
      study.current=model;
      setStatus("");
      paint.current();
    }).catch(()=>{if(!cancelled)setStatus("3D unavailable · Drawing preview");});
    return ()=>{cancelled=true;};
  },[ready,hidden]);
  useEffect(()=>{
    live.current=settings;
    paint.current();
    if(ready && !drag.current)try{localStorage.setItem(key,JSON.stringify(settings));}catch{}
  },[settings,ready]);
  useEffect(()=>{
    if(!ready || (hidden && status==="Loading model"))return;
    const state=motion.current;
    const {duration,ease}=live.current;
    const tween=gsap.fromTo(state,{progress:0},{progress:1,duration:matchMedia("(prefers-reduced-motion: reduce)").matches?0:duration,ease,onUpdate:paint.current});
    return ()=>{tween.kill();};
  },[ready,run,settings.mode,hidden,status]);
  function press(){
    if(hidden || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    gsap.fromTo(motion.current,{press:0},{press:1,duration:.13,yoyo:true,repeat:1,overwrite:"auto",onUpdate:paint.current});
  }
  function finishDrag(id:number){
    if(drag.current?.id!==id)return;
    const moved=drag.current.moved;
    drag.current=null;
    if(!moved)return;
    // Commit the last orientation once, including releases outside the canvas.
    set(old=>({...old}));
  }
  const index=modes.indexOf(settings.mode);
  return <main className={styles.lab}>
    <header className={styles.header}>
      <h1>Illustration lab</h1>
      <span>{hidden && status ? status : "01 / DualSense"}</span>
    </header>
    <div className={styles.field}>
      <canvas ref={canvas} aria-label="PS5 DualSense controller" tabIndex={0}
        onPointerDown={e=>{
          if(!e.isPrimary || e.button!==0 || drag.current)return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const {clientWidth,clientHeight}=e.currentTarget;
          const speed=(hidden?290:145)/Math.max(280,Math.min(clientWidth,clientHeight*1.4));
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,speed,moved:false};
        }}
        onPointerMove={e=>{
          const start=drag.current;
          if(!start || start.id!==e.pointerId)return;
          const dx=e.clientX-start.x,dy=e.clientY-start.y;
          if(!start.moved && Math.hypot(dx,dy)<3)return;
          start.moved=true;
          start.x=e.clientX;
          start.y=e.clientY;
          set(old=>({...old,
            yaw:hidden?gsap.utils.wrap(-180,180,old.yaw+dx*start.speed):gsap.utils.clamp(-40,40,old.yaw+dx*start.speed),
            pitch:gsap.utils.clamp(hidden?-90:-45,hidden?90:45,old.pitch-dy*start.speed),
          }));
        }}
        onPointerUp={e=>{
          if(drag.current?.id===e.pointerId && !drag.current.moved)press();
          finishDrag(e.pointerId);
        }}
        onPointerCancel={e=>finishDrag(e.pointerId)}
        onLostPointerCapture={e=>finishDrag(e.pointerId)}
        onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();press();}}}
      />
    </div>
    <footer className={styles.footer}>
      <div className={styles.tag} aria-live="polite">0{index+1} / {settings.mode}</div>
      <button aria-label="Replay motion" title="Replay motion" onClick={()=>replay(run+1)}><Icon name="reset"/></button>
    </footer>
    <LabControls title="Illustration controls" startLeft={false}>
      <div className={styles.controls}>
        <div className={styles.modes}>{modes.map((mode,i)=>
          <button key={mode} aria-pressed={mode===settings.mode} onClick={()=>change(mode==="Hidden line"?{mode}:{mode,yaw:gsap.utils.clamp(-40,40,settings.yaw),pitch:gsap.utils.clamp(-45,45,settings.pitch)})}>
            <small>0{i+1}</small>{mode}
          </button>)}</div>
        <div className={styles.row}>
          {["Oblique","Orthographic"].map(projection=><button key={projection} aria-pressed={settings.projection===projection} onClick={()=>change({projection})}>{projection}</button>)}
        </div>
        <label>Construction lines<input type="checkbox" checked={settings.guides} onChange={e=>change({guides:e.target.checked})}/></label>
        {sliders.map(([id,label,min,max,step,unit])=>{
          if(id==="glyph" && settings.mode!=="ASCII" && settings.mode!=="Hybrid")return null;
          if(id==="density" && settings.mode!=="Halftone" && settings.mode!=="Plotter")return null;
          if(id==="stroke" && settings.mode==="ASCII")return null;
          const limit=hidden && id==="yaw"?180:hidden && id==="pitch"?90:0;
          return <label key={id}>{id==="density"?"Spacing":label}<input type="range" aria-label={id==="density"?"Spacing":label} min={limit?-limit:min} max={limit||max} step={step} value={settings[id]}
            onChange={e=>change({[id]:e.target.valueAsNumber})}/><output>{Number(settings[id].toFixed(1))}{unit}</output></label>;
        })}
        <label>Easing<select value={settings.ease} onChange={e=>change({ease:e.target.value})}>
          <option value="power3.out">Ease out</option><option value="power2.inOut">Ease in-out</option><option value="none">Linear</option>
        </select></label>
        <div className={styles.row}>
          <button onClick={()=>set(defaults)}>Reset</button>
          <button onClick={()=>replay(run+1)}><Icon name="play" size="sm"/> Replay</button>
        </div>
      </div>
    </LabControls>
  </main>;
}
