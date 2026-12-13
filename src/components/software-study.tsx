"use client";

import { useEffect, useRef } from "react";

import { Matrix4, Vector3 } from "three";

type Pen = CanvasRenderingContext2D;

// Match the keyboard base: a 60px depth recedes 31px upward.
const projection = new Matrix4().makeShear(0,0,0,0,1,-31/60);
function solid(ctx: Pen, path: string, depth: number) {
  for(let z=depth; z>0; z--) {
    ctx.save();
    const point = new Vector3(0,0,z).applyMatrix4(projection);
    ctx.translate(point.x,point.y);
    ctx.strokeStyle = z===depth ? "#aaa" : "#252525";
    trace(ctx,path,"#202020");
    ctx.restore();
  }
}

function trace(ctx: Pen, path: string, fill?: string) {
  const shape = new Path2D(path);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }
  ctx.stroke(shape);
}

function layers(ctx: Pen, offset: number) {
  ctx.translate(300, 210);
  const gap = 84 + offset * 24;
  ctx.strokeStyle = "#555";
  ctx.setLineDash([4, 5]);
  for (const [x, y] of [[-205, -16], [205, 16], [35, -98], [-35, 98]]) {
    ctx.strokeRect(x, y - gap - 12, 0, 2 * gap + 24);
  }
  ctx.setLineDash([]);
  for (let i = 1; i >= -1; i--) {
    ctx.save();
    ctx.translate(0, gap * i);
    ctx.transform(1, -0.41, 1, 0.58, 0, 0);
    ctx.strokeStyle = "#aaa";
    trace(ctx, "M-120 -85H120V85H-120Z", "#141414");
    if (i === 1) {
      ctx.strokeStyle = "#555";
      for (let x = -110; x < 120; x += 10) ctx.strokeRect(x,-85,0,170);
      for (let y = -75; y < 85; y += 10) ctx.strokeRect(-120,y,240,0);
    } else if (i === 0) {
      ctx.strokeRect(-109,-74,218,24);
      ctx.strokeRect(-109,-42,54,116);
      for (let y = -28; y < 58; y += 14) ctx.strokeRect(-100,y,30,0);
      for (let x = -45; x <= 40; x += 81) ctx.strokeRect(x,-42,72,116);
    } else {
      ctx.strokeStyle = "#ccc";
      trace(ctx, "M-120 -57H120 M-62 -57V85 M-48 -38H26 M-48 -29H6");
      for (let x = -107; x < -80; x += 10) ctx.strokeRect(x,-73,4,4);
      for (let y = -37; y < 52; y += 16) ctx.strokeRect(-107,y,30,0);
      ctx.strokeRect(-47,-12,152,78);
      trace(ctx,"M-38 49L-14 21L5 38L39 5L61 28L93 1");
      for (let x = 68; x < 100; x += 4) ctx.strokeRect(x,-41,0,13);
    }
    ctx.restore();
  }
  ctx.strokeStyle = "#777";
  trace(ctx,"M-260 -105H-180L-136 -74 M256 100H189L145 73");
  ctx.fillStyle = "#aaa";
  ctx.fillText("INTERFACE",-260,-114);
  ctx.fillText("GRID",216,92);
}

function cursor(ctx: Pen, offset: number) {
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = "#555";
  trace(ctx, "M40 80H560 M40 340H560 M160 25V395 M440 25V395");
  ctx.setLineDash([]);
  const y = 68 + offset * 52;
  ctx.strokeStyle = "#888";
  trace(ctx, `M82 340L268 ${y} M518 80L332 ${420-y}`);
  ctx.strokeStyle = "#fff";
  trace(ctx, `M82 340C268 ${y} 332 ${420-y} 518 80`);
  for (const [x, top] of [[82,340],[268,y],[332,420-y],[518,80]]) {
    trace(ctx, `M${x-5} ${top-5}h10v10h-10Z`, "#161616");
  }
  ctx.translate(268,y);
  solid(ctx,"M0 0L16 99L35 74L58 111L74 101L50 65L82 59Z",14);
  trace(ctx,"M0 0L16 99L35 74L58 111L74 101L50 65L82 59Z","#222");
  ctx.strokeStyle = "#888";
  trace(ctx,"M8 14L20 82L35 62L61 102 M9 14L65 56L41 60");
  ctx.fillStyle = "#aaa";
  ctx.fillText("CONTROL POINT",-106,4);
}

function camera(ctx: Pen, offset: number) {
  ctx.translate(266,215);
  ctx.strokeStyle = "#bbb";
  const body = "M-210 -68Q-210 -95 -185 -95H-117L-92 -105H-61L-40 -151H62L84 -104H171Q192 -104 192 -79V111Q192 132 169 132H-192Q-210 132 -210 111Z";
  // Project the top and side panels along the same depth axis as the keycaps.
  ctx.lineJoin="round";
  trace(ctx,"M-197 -92L-129 -127Q-124 -130 -117 -130H-49L-24 -140H7L28 -186H130L152 -139H239Q260 -139 260 -114V76Q260 90 246 97L180 131Z","#1a1a1a");
  trace(ctx,"M-197 -92L-129 -127Q-124 -130 -117 -130H-49L-24 -140H7L28 -186H130L152 -139H239Q260 -139 260 -114L192 -79L-197 -68Z","#252525");
  trace(ctx,"M-40 -151L28 -186H130L62 -151Z M-61 -105L7 -140L28 -186 M-117 -95L-49 -130");
  trace(ctx,"M62 -151L130 -186L152 -139L84 -104Z","#191919");
  ctx.strokeStyle="#888";
  trace(ctx,"M-19 -154L25 -177H98L54 -154Z M-8 -154L32 -175H83L43 -154 M6 -154L40 -172H70L36 -154","#161616");
  // Top controls have elliptical rims and a visible knurled edge.
  for (const [x,y,r,h] of [[-145,-108,22,8],[151,-116,31,12],[209,-121,10,4]]) {
    const ry=r*.38;
    for(let z=h;z>=0;z-=h) {
      ctx.beginPath();
      ctx.ellipse(x,y+z,r,ry,0,0,2*Math.PI);
      ctx.fillStyle="#151515";
      ctx.fill();
      ctx.stroke();
      if(z) for(let i=0;i<=22;i++){
        const a=i*Math.PI/22;
        ctx.fillRect(x+r*Math.cos(a)-.6,y+ry*Math.sin(a),1.2,h);
        ctx.strokeRect(x+r*Math.cos(a),y+ry*Math.sin(a),0,h);
      }
    }
    ctx.beginPath();
    ctx.ellipse(x,y,r*.72,ry*.72,0,0,2*Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle="#bbb";
  trace(ctx,body,"#141414");
  trace(ctx,"M-203 -65Q-156 -92 -119 -64L-106 -26V117L-122 132M-198 118H-122V-32Q-138 -70 -198 -48ZM-59 -105H82M-40 -147L-25 -110H49L62 -147M125 -38H164V-18H125Z");
  ctx.fillStyle = "#ddd";
  ctx.font = "italic 600 20px sans-serif";
  ctx.fillText("Nikon",-18,-118);
  ctx.font = "12px monospace";
  ctx.fillText("D3100",126,-24);
  ctx.strokeStyle = "#666";
  trace(ctx,"M-207 -58Q-151 -80 -127 -57 M-204 123H-128 M101 -97H169Q184 -97 184 -79V109Q184 125 168 125H-177 M128 -8H160 M130 -4H158");
  for(const [x,y,r] of [[-94,-72,9],[134,28,12],[159,102,4],[-182,-69,3]]) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,r*.65,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.fillStyle="#777";
  for(let x=-190;x<-130;x+=6) for(let y=-32;y<112;y+=6) ctx.fillRect(x,y,.8,.8);
  trace(ctx,"M192 -68l68 -35M192 62l68 -35M198 -48l52 -27v64l-52 27Z M209 -28l29 -15 M209 -20l29 -15");
  ctx.translate(10,17);
  // Alternate stepped collars and fine ribs on the exposed zoom barrel.
  for(let i=0;i<=70;i++) {
    ctx.beginPath();
    ctx.arc(-i*.85,i*.85*31/60,i<8?114:i<16?109:i<47?112:106,0,2*Math.PI);
    ctx.fillStyle="#121212";
    ctx.fill();
    ctx.strokeStyle=[0,7,15,16,46,47,60,66,70].includes(i)?"#aaa":"#292929";
    ctx.stroke();
  }
  ctx.strokeStyle="#737373";
  for(let i=-30;i<=12;i++) {
    const angle=i*Math.PI/64;
    const x=112*Math.cos(angle), y=112*Math.sin(angle);
    trace(ctx,`M${x-14} ${y+14*31/60}l-25 12.92`);
  }
  ctx.translate(-59.5,59.5*31/60);
  ctx.beginPath();
  ctx.arc(0,0,106,0,2*Math.PI);
  ctx.fillStyle="#101010";
  ctx.fill();
  ctx.strokeStyle="#aaa";
  for(let i=0;i<84;i++) {
    ctx.rotate(Math.PI/42);
    ctx.strokeRect(0,95,0,i%7===0?8:4);
  }
  const aperture = Math.max(1,28+offset*22);
  for(let i=0;i<8;i++) {
    ctx.rotate(Math.PI/4);
    trace(ctx,`M${aperture} ${-aperture*.414}L${aperture} ${Math.sqrt(76**2-aperture**2)}`);
  }
}

function drawCamera(ctx: Pen, offset: number) {
  ctx.save();
  camera(ctx,offset);
  ctx.restore();
  ctx.strokeStyle = "#ccc";
  ctx.translate(266+10-59.5,215+17+59.5*31/60);
  for (const radius of [106,92,84,76]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.stroke();
  }
}

function books(ctx: Pen, offset: number) {
  ctx.translate(78,305);
  ctx.lineJoin="round";
  for(let i=0;i<3;i++) {
    ctx.save();
    ctx.translate([0,26,6][i],-i*70 - offset*i*14);
    ctx.strokeStyle="#bbb";
    const width=[286,250,274][i];
    ctx.scale(width/286,1);
    trace(ctx,"M0 0L134 -69H420V-6L286 63H0Q-19 31 0 0Z","#191919");
    trace(ctx,"M286 6L416 -61V-11L286 57Z","#292929");
    for(let y=9;y<56;y+=3) {
      ctx.strokeStyle = y%12===0 ? "#838383" : "#4a4a4a";
      trace(ctx,`M286 ${y}l130 -67`);
    }
    trace(ctx,"M294 2V52M412 -59V-9M17 5H245M17 58H245");
    if(i===1) trace(ctx,"M360 -6l16 -8v47l-8 -3 -8 10Z","#aaa");
    ctx.strokeStyle="#aaa";
    trace(ctx,"M0 0H286V63M12 0Q-1 31 12 63M252 0V63M258 0V63");
    trace(ctx,"M28 16H32V47H28ZM44 26H118M44 36H86");
    ctx.font="14px monospace";
    ctx.fillStyle="#bbb";
    ctx.fillText(["III","II","I"][i],218,37);
    if(i===2) {
      ctx.transform(1,0,-1,.515,0,0);
      trace(ctx,"M12 -12H274V-122H12ZM21 -12V-122M35 -38H145M35 -52H104M35 -66H124");
      ctx.save();
      ctx.translate(35,-96);
      ctx.fillStyle="#bcbcbc";
      ctx.font="11px monospace";
      ctx.fillText("VOL. 01",0,0);
      ctx.restore();
      for(let r=6;r<46;r+=4) {
        ctx.beginPath();ctx.arc(207+r*.20,-68,r,0,Math.PI*2);ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function dualSense(ctx: Pen, offset: number) {
  ctx.translate(282,221);
  ctx.lineJoin="round";
  const shell="M-215 132C-257 122 -216 -62 -178 -99Q-157 -124 -117 -117Q0 -108 117 -117Q157 -124 178 -99C216 -62 257 122 215 132C186 146 143 70 114 48Q0 29 -114 48C-143 70 -186 146 -215 132Z";
  solid(ctx,shell,32);
  ctx.strokeStyle="#bbb";
  trace(ctx,shell,"#191919");
  trace(ctx,"M-110 -110Q-91 -26 -69 -20H69Q91 -26 110 -110Z","#242424");
  ctx.strokeStyle="#555";
  for(let y=-100;y<-30;y+=7) for(let x=-64;x<68;x+=7) ctx.strokeRect(x,y,1,1);
  for(let y=-10;y<10;y+=5) for(let x=-20;x<=20;x+=5) ctx.strokeRect(x,y,1,1);
  ctx.strokeStyle="#ccc";
  trace(ctx,"M-189 106Q-155 23 -128 4L-83 -32M189 106Q155 23 128 4L83 -32M-115 -86v14M115 -86v14");
  for(const side of [-1,1]) {
    ctx.save();
    ctx.translate(side*70,14);
    for(const r of [39,33,27,22]) {
      ctx.beginPath();
      ctx.arc(r<=27?offset*6:0,r<=27?-offset*5:0,r,0,Math.PI*2);
      ctx.fillStyle="#141414";ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  for(let i=0;i<4;i++) {
    ctx.save();
    ctx.translate(-150,-51);ctx.rotate(i*Math.PI/2);
    trace(ctx,"M-10 -33H10V-14L0 -5L-10 -14Z","#272727");
    ctx.restore();
    ctx.save();
    ctx.translate(150+Math.sin(i*Math.PI/2)*27,-51-Math.cos(i*Math.PI/2)*27);
    ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();
    if(i===1){ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke();}
    else trace(ctx,["M0 -7L7 5H-7Z","","M-5 -5L5 5M-5 5L5 -5","M-5 -5H5V5H-5Z"][i]);
    ctx.restore();
  }
}

export function SoftwareStudy({ kind }: { kind: "Books" | "PS5" | "Layers" | "Cursor" | "Camera" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let scale = 2;
    let stroke = 1;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, target = 0, offset = 0;
    let velocity = 0, last = 0, shutter = -Infinity;

    function paint() {
      const now = performance.now();
      const dt = Math.min(2,(now-last)/16.67);
      last = now;
      velocity = (velocity + (target-offset)*.09*dt)*Math.pow(.69,dt);
      offset += velocity*dt;
      const exposure = (now-shutter)/420;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(scale,scale);
      ctx.lineWidth = stroke;
      ctx.font = "12px monospace";
      if (kind === "Camera") {
        drawCamera(ctx,exposure<1 ? -1.35*Math.sin(exposure*Math.PI)**4 : offset);
        if(exposure<1) {
          ctx.fillStyle = "rgba(255,255,255,"+(.15*Math.sin(Math.PI*exposure)**12)+")";
          ctx.fillRect(0,0,600,420);
        }
      } else {
        ({Layers:layers, Cursor:cursor, Books:books, PS5:dualSense}[kind])(ctx,offset);
      }
      ctx.restore();
      frame = exposure<1 || Math.abs(velocity)>.001 || Math.abs(target - offset) > 0.002 ? requestAnimationFrame(paint) : 0;
    }
    function move(event: PointerEvent) {
      if (reduced.matches) return;
      const rect = canvas.getBoundingClientRect();
      const y = (event.clientY-rect.top)/rect.height;
      target = event.type==="pointerleave" ? 0 : kind==="Layers" ? .95-y*.65 : kind==="Camera" ? .9-1.4*Math.abs(y-.5) : kind==="Books" ? 1-y*.6 : kind==="PS5" || kind==="Cursor" ? (y-.5)*1.8 : 0;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function activate() {
      if (reduced.matches) return;
      if(kind==="Camera") shutter=performance.now();
      if(!frame) frame=requestAnimationFrame(paint);
    }
    const resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (!width) return;
      canvas.width = Math.min(2400, Math.round(width * Math.max(2,devicePixelRatio)));
      canvas.height = Math.round(canvas.width * .7);
      scale = canvas.width / 600;
      stroke = Math.min(2,Math.max(1,450/width));
      cancelAnimationFrame(frame);
      paint();
    });
    resize.observe(canvas);
    canvas.addEventListener("click",activate);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", move);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("click",activate);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", move);
    };
  }, [kind]);
  return <canvas ref={ref} width={1200} height={840} role="img"
    aria-label={kind === "Books" ? "A stack of three hardcovers" : kind === "PS5" ? "PlayStation 5 DualSense controller" : kind === "Camera" ? "Nikon D3100 with a moving aperture" : kind === "Layers" ? "An interface separated into grid, layout and finished screen" : "A cursor moving a curve’s control point"} />;
}
