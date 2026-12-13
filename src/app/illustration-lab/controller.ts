import { Matrix4, OrthographicCamera, Vector3 } from "three";

export const modes = ["Technical", "Hidden line", "ASCII", "Halftone", "Plotter", "Hybrid"] as const;
export const defaults = {
  mode: "Hidden line" as typeof modes[number], yaw: -18, pitch: -23, projection: "Orthographic",
  spread: 6, stroke: 1, density: 5, glyph: 9, guides: true, duration: 1.6, ease: "power3.out",
};
export type Settings = typeof defaults;
export type Motion = { progress: number; press: number; lift: number };

type Pen = CanvasRenderingContext2D;
const tau = Math.PI*2;
const shell = "M0 -113 C65 -113 96 -122 143 -118 C192 -114 204 -70 222 -9 C242 60 249 142 222 151 C195 162 154 89 126 60 Q114 44 94 46 Q0 53 -94 46 Q-114 44 -126 60 C-154 89 -195 162 -222 151 C-249 142 -242 60 -222 -9 C-204 -70 -192 -114 -143 -118 C-96 -122 -65 -113 0 -113Z";
const inset = "M-98 -107 Q-94 -44 -126 -9 C-160 22 -175 125 -222 151 C-195 162 -154 89 -126 60 Q-114 44 -94 46 Q0 53 94 46 Q114 44 126 60 C154 89 195 162 222 151 C175 125 160 22 126 -9 Q94 -44 98 -107Z";
const pad = "M-94 -112 Q0 -105 94 -112 Q101 -112 99 -102 L85 -41 Q83 -30 70 -30 H-70 Q-83 -30 -85 -41 L-99 -102 Q-101 -112 -94 -112Z";
const cross = "M-12 -43 Q-12 -46 -9 -46 H9 Q12 -46 12 -43 V-21 L0 -10 L-12 -21Z";
const symbols = ["M0 -7L7 5H-7Z","M7 0A7 7 0 1 0 -7 0A7 7 0 1 0 7 0","M-6 -6L6 6M-6 6L6 -6","M-6 -6H6V6H-6Z"];

// Project parallel planes of the assembly into canvas space. Keeping the paths
// vector-based avoids triangulation seams on the shell and fine engravings.
function assembly(ctx: Pen, s: Settings, motion: Motion, shaded: boolean) {
  const camera = new OrthographicCamera(-1,1,1,-1,.1,2000);
  camera.position.z = 800;
  camera.updateMatrixWorld();
  const yaw = s.yaw*Math.PI/180, pitch = s.pitch*Math.PI/180;
  const model = s.projection === "Oblique"
    ? new Matrix4().makeShear(0,0,0,0,Math.sin(yaw)*1.9,-Math.sin(pitch)*.82)
    : new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(pitch));
  const project = (x:number,y:number,z:number) => new Vector3(x,y,z).applyMatrix4(model).project(camera);
  const u=project(1,0,0), v=project(0,1,0), w=project(0,0,1);
  const hidden = s.mode==="Hidden line";
  const gap = (s.spread + 55*(1-motion.progress) + motion.lift*7);
  const line = (d:string, ink="#bbb", fill?:string) => {
    const path=new Path2D(d);
    if(fill) {ctx.fillStyle=fill;ctx.fill(path);}
    ctx.strokeStyle=ink;
    ctx.stroke(path);
  };
  function plane(z:number, draw:()=>void) {
    ctx.save();
    ctx.transform(u.x,u.y,v.x,v.y,w.x*z,w.y*z);
    draw();
    ctx.restore();
  }
  function rim(path:string,z:number,depth:number,face:string) {
    const outline = new Path2D(path);
    plane(z-depth,()=>line(path,"#999","#171717"));
    ctx.fillStyle=shaded?"#515151":"#1c1c1c";
    for(let i=1;i<depth;i++) plane(z-depth+i,()=>ctx.fill(outline));
    plane(z,()=>line(path,"#dedede",hidden?"#101010":face));
  }
  function ring(x:number,y:number,r:number,ink:string,fill?:string) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=ink;ctx.stroke();
  }
  function pin(x:number,y:number,z:number) {
    if(!s.guides || gap<5) return;
    ctx.setLineDash([3,4]);
    line(`M${x*u.x+y*v.x} ${x*u.y+y*v.y}l${z*w.x} ${z*w.y}`,"#999");
    ctx.setLineDash([]);
  }
  ctx.lineJoin="round";
  ctx.lineWidth=s.stroke;
  const base=shaded?"#989898":"#252525";
  for(const side of [-1,1]) {
    plane(-18,()=>{
      ctx.scale(side,1);
      line("M100 -108L105 -135Q142 -149 176 -130L190 -88Z","#aaa","#181818");
      line("M104 -125Q143 -136 178 -118M107 -130Q143 -141 176 -123","#888");
    });
  }
  rim(shell,-23,22,"#303030");
  rim(shell,0,21,base);
  plane(0,()=>{
    line(inset,"#aaa",shaded?"#373737":"#161616");
  });
  // Project the rear contour in world space, before the face is foreshortened.
  if(hidden) plane(-45,()=>{
    ctx.setLineDash([3,5]);
    line(shell,"#626262");
  });
  plane(0,()=>{
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      line("M105 -109Q101 -44 132 -7C164 27 177 113 223 144M195 -61Q209 -4 229 13","#777");
      line("M111 -94Q116 -99 120 -94L125 -78Q124 -71 117 -75Z","#aaa","#161616");
      for(let row=0;row<16;row++) for(let col=0;col<7;col++){
        ctx.fillStyle="#797979";ctx.fillRect(171+row*2.45+col*4,26+row*6+col%2*2,1,1);
      }
      ring(148,-51,52,"#636363");
      ring(68,18,41,"#999","#111");
      ring(68,18,37,"#666");
      ctx.restore();
    }
    for(let row=0;row<4;row++) for(let i=-5+row;i<=5-row;i++) ring(i*5,-20+row*4,.85,"#777");
    line("M-8 30H8Q13 34 8 38H-8Q-13 34 -8 30Z","#999","#222");
    line("M-4 34H4M-2 6V20M-2 6Q10 7 6 14L3 13V9M-5 14Q-18 19 -5 19M1 16Q18 12 2 20","#ddd");
  });
  const top=gap+6;
  pin(0,-75,top);
  rim(pad,top,6,shaded?"#656565":"#202020");
  plane(top,()=>{
    line("M-96 -103L-82 -42Q-80 -34 -70 -34H70Q80 -34 82 -42L96 -103","#808080");
    ctx.fillStyle="#666";
    for(let j=0;j<12;j++) for(let i=-14;i<=14;i++) ctx.fillRect(i*5.5+j%2*2,-102+j*5.4,1,1);
  });
  for(let i=0;i<4;i++){
    const a=i*tau/4, x=148+Math.sin(a)*32,y=-51-Math.cos(a)*32;
    const z=top+4-motion.press*(i===2?9:2);
    plane(0,()=>ring(x,y,16,"#777","#111"));
    pin(x,y,z);
    for(let d=9;d>=0;d--) plane(z-d,()=>ring(x,y,14,d===0?"#eee":"#555",d===0?base:"#242424"));
    plane(z,()=>{ctx.translate(x,y);line(symbols[i],"#eee");});
    for(const depth of [8,4,0]) plane(top-depth,()=>{
      ctx.translate(-148,-51);ctx.rotate(a);
      line(cross,depth?"#666":"#ddd",depth?"#222":base);
      if(!depth) line("M-5 -29L0 -35L5 -29","#aaa");
    });
  }
  for(const side of [-1,1]){
    const x=side*68, y=18, z=27+gap*1.3;
    pin(x,y,z);
    for(const h of [0,z-9]) plane(h,()=>ring(x,y,18,"#777","#242424"));
    for(let d=10;d>=0;d--) plane(z-d,()=>ring(x,y,31,d===0?"#eee":"#666",d===0?base:"#202020"));
    plane(z,()=>{
      ring(x,y,26,"#aaa");ring(x,y,22,"#666",shaded?"#595959":"#161616");
      ctx.translate(x,y);
      for(let i=0;i<64;i++){ctx.rotate(tau/64);ctx.fillStyle="#aaa";ctx.fillRect(27,0,2,.85);}
    });
  }
}

export function render(canvas:HTMLCanvasElement, source:HTMLCanvasElement, s:Settings, motion:Motion) {
  const ctx=canvas.getContext("2d")!;
  const pen=source.getContext("2d",{willReadFrequently:true})!;
  const {width,height}=canvas;
  const extra=Math.max(0,s.spread-32);
  const scale=Math.min(width/(690+extra*2.5),height/(490+extra*1.5));
  const pixel=width/canvas.clientWidth;
  const ascii=s.mode==="ASCII" || s.mode==="Hybrid";
  const plot=s.mode==="Plotter";
  const dots=s.mode==="Halftone";
  function draw(target:Pen,shaded:boolean){
    target.save();
    target.translate(width/2,height/2);
    target.scale(scale,scale);
    assembly(target,s,motion,shaded);
    target.restore();
  }
  ctx.clearRect(0,0,width,height);
  if(s.guides){
    ctx.save();ctx.translate(width/2,height/2);ctx.scale(scale,scale);
    ctx.strokeStyle="#555";ctx.lineWidth=.7;ctx.setLineDash([4,6]);
    for(const x of [-148,0,148])ctx.strokeRect(x,-196,0,386);
    for(const y of [-113,-51,18,151])ctx.strokeRect(-300,y,600,0);
    ctx.restore();
  }
  if(ascii || dots || plot){
    pen.clearRect(0,0,width,height);
    draw(pen,true);
    const image=pen.getImageData(0,0,width,height).data;
    const step=Math.max(3,Math.round(pixel*(dots||plot?s.density:s.glyph)*Math.min(1,canvas.clientWidth/540)));
    const dx=dots||plot?step:Math.round(step*.66);
    ctx.fillStyle="#eee";
    ctx.font=step+"px monospace";
    ctx.textBaseline="middle";
    ctx.textAlign="center";
    ctx.strokeStyle="#bbb";
    ctx.lineWidth=pixel*.65;
    ctx.beginPath();
    for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=dx){
      const index=4*(y*width+x);
      if(image[index+3]<80) continue;
      const tone=image[index]/255;
      if(plot){
        if(y>height*motion.progress)continue;
        const length=step*Math.sqrt(tone);
        ctx.moveTo(x,y);ctx.lineTo(x+length,y-length);
      }else if(dots){
        const radius=step*Math.sqrt(tone)*.55;
        ctx.moveTo(x+radius,y);ctx.arc(x,y,radius,0,tau);
      } else ctx.fillText(" .:-=+*#%@"[Math.min(9,Math.ceil(tone*9))],x,y);
    }
    if(plot)ctx.stroke();
    if(dots)ctx.fill();
  }
  if(s.mode==="ASCII")return;
  ctx.save();
  if(dots || plot)ctx.globalAlpha=.48;
  if(s.mode==="Hybrid")ctx.globalAlpha=.76*Math.max(0,(motion.progress-.5)*2);
  if(s.mode==="Technical" && motion.progress<1){
    ctx.beginPath();ctx.rect(0,0,width*motion.progress,height);ctx.clip();
  }
  draw(ctx,false);
  ctx.restore();
}
