import { useEffect, useRef } from "react";

const words = ["GUITAR", "PHOTOGRAPHY", "DESIGN", "MOTION", "SOFTWARE", "PIXELS", "MUSIC", "GAMES", "TYPE"];
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function IntroField({ mode, duration, wipe, easing }: {
  mode: string; duration: number; wipe: number; easing: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    // Use the same browser timing curve for the canvas and the greeting.
    const clock = canvas.animate([{opacity:1},{opacity:1}], {duration: wipe, delay: duration, easing, fill:"both"});
    function draw(now: number) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
        canvas.width = Math.round(w*dpr);
        canvas.height = Math.round(h*dpr);
      }
      const t = reduced ? .65 : clamp((now-start)/duration);
      const reveal = reduced ? 0 : clock.effect?.getComputedTiming().progress ?? 0;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.fillStyle = "#0e0e0e";
      ctx.fillRect(0,0,w,h);
      const size = Math.ceil(Math.max(w,h)/16);
      const cols = Math.ceil(w/size/2), rows = Math.ceil(h/size/2);
      ctx.save();
      ctx.translate(w/2,h/2);
      if (mode === "Field") {
        const line = Math.max(50, Math.ceil(h/10));
        ctx.font = '500 '+line+'px "Overused Grotesk", sans-serif';
        ctx.textBaseline = "middle";
        for (let row=-Math.ceil(h/line/2); row<=Math.ceil(h/line/2); row++) {
          let x = -w/2-line*(1+(row%3)*.4);
          for(let i=0; x<w/2; i++) {
            const word = words[(i+Math.abs(row+30)*4)%words.length];
            const width = ctx.measureText(word).width;
            const light = clamp(1-Math.abs((x+width/2)/w + row*.045 + 1.2 - t*2.4)*3);
            ctx.fillStyle = "rgba(255,255,255,"+(.044+light*.115)+")";
            ctx.fillText(word,x,row*line);
            x+=width+line*.38;
          }
        }
      } else if (mode === "Matrix") {
        for(let x=-cols;x<=cols;x++) for(let y=-rows;y<=rows;y++) {
          const radius = Math.hypot(x,y);
          const progress = clamp(t*2.3 - radius/Math.hypot(cols,rows)*1.2);
          const side = size * (.12+.88*progress);
          const glow = Math.sin(progress*Math.PI);
          ctx.strokeStyle = "rgba(255,255,255,"+(.075+glow*.18)+")";
          ctx.strokeRect(x*size-side/2,y*size-side/2,side,side);
          if (reveal>0) {
            // Each outlined cell becomes an opening at its own position.
            const phase = (Math.sin(x*42+y*97)*.5+.5)*.34 + .26*radius/Math.hypot(cols,rows);
            const opening = (size+2)*clamp((reveal-phase)/.40);
            ctx.clearRect(x*size-opening/2,y*size-opening/2,opening,opening);
          }
          ctx.fillStyle = "rgba(255,255,255,"+(glow*.65)+")";
          if (!reveal) ctx.fillRect(x*size-side/2-2,y*size-side/2-2,4,4);
        }
      } else {
        // Lens rings, six strings, a key switch and Bezier handles.
        const scale = Math.min(w/660,h/580);
        ctx.scale(scale,scale);
        for(let i=0;i<4;i++) {
          ctx.save();
          const travel = clamp((t-.75)*4);
          ctx.translate((i%2?1:-1)*w/scale*.30*(1-travel),(i<2?-1:1)*h/scale*.29*(1-travel));
          ctx.rotate((i-2)*(.5-t*.35));
          ctx.strokeStyle = "#aaa";
          ctx.globalAlpha = .8*(1-travel);
          ctx.setLineDash([800,800]);
          ctx.lineDashOffset = 800*(1-clamp(t*1.65-i*.09));
          if(i===0) for(const r of [45,52,78,82,91]) {
            ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
          }
          if(i===1) for(let n=-3;n<3;n++) ctx.strokeRect(-116,n*12,232,0);
          if(i===2) for(let n=0;n<5;n++) ctx.strokeRect(-68+n*4,-68+n*4,136-n*8,136-n*8);
          if(i===3) ctx.stroke(new Path2D("M-100 50C-35 -110 35 110 100 -50M-100 50L-35 -110M35 110L100 -50M-40 -115h10v10h-10ZM30 105h10v10h-10Z"));
          ctx.restore();
        }
      }
      ctx.restore();
      if (reveal>0 && mode!=="Matrix") {
        for(let x=-cols;x<=cols;x++) for(let y=-rows;y<=rows;y++) {
          const distance = Math.max(Math.abs(x)/cols,Math.abs(y)/rows);
          const delay = mode==="Field" ? (x/cols+y/rows+2)*.16 + ((x*13+y*7+500)%9)*.014 : distance*.75;
          const side = (size+2)*clamp((reveal-delay)*5);
          ctx.clearRect(w/2+x*size-side/2,h/2+y*size-side/2,side,side);
        }
      }
      if(!reduced && reveal<1) frame=requestAnimationFrame(draw);
    }
    draw(start);
    return () => { cancelAnimationFrame(frame); clock.cancel(); };
  },[mode,duration,wipe,easing]);
  return <canvas ref={ref} aria-hidden="true" />;
}
