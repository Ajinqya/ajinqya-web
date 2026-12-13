import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Motion, Settings } from "./controller";

// Negative values identify a recessed region on an otherwise smooth part.
function markThumbPads(mesh:T.Mesh){
  const positions=mesh.geometry.getAttribute("position");
  const contour=new T.BufferAttribute(new Float32Array(positions.count),1);
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)*1000;
    const y=positions.getY(i)*1000;
    const z=positions.getZ(i)*1000;
    // Cap centres and valley radius in the supplied mesh's local millimetres.
    const radius=Math.hypot(x-(x<0?-19.208:19.056),z+6.666);
    contour.setX(i,Math.max(radius-4.8,2-y));
  }
  mesh.geometry.setAttribute("inkRegion",contour);
}

export async function createStudy(){
  const {scene:model}=await new GLTFLoader().loadAsync("/dualsense-study.glb");
  const renderer=new T.WebGLRenderer({alpha:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1);
  camera.position.z=.5;
  const pivot=new T.Group();
  scene.add(pivot);
  pivot.add(model);
  model.position.copy(new T.Box3().setFromObject(model).getCenter(new T.Vector3())).negate();
  const parts:{mesh:T.Mesh; home:T.Vector3; lift:number}[]=[];
  // Store the visible part ID alongside its normal. Flush shell panels can
  // share both depth and normal, even though their seam should stay inked.
  const normal=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{part:{value:0}},
    vertexShader:`attribute float inkRegion;
      varying vec3 n;
      varying float contour;
      void main(){
        contour=inkRegion;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 n;
      varying float contour;
      uniform float part;
      void main(){
        vec3 direction=normalize(n)*(gl_FrontFacing?1.:-1.);
        gl_FragColor=vec4(direction*.5+.5,part+(contour<0.?1./255.:0.));
      }`,
  });
  Object.assign(normal.defaultAttributeValues,{inkRegion:[0]});
  const marks=new T.Group();
  const markInk=new T.LineBasicMaterial({color:0xffffff});
  // Button legends were printed on the discarded texture. Rebuild in local mm.
  marks.scale.setScalar(.001);
  const paths=[
    [[12.7,-10.6],[14.5,-7.5],[10.9,-7.5],[12.7,-10.6]],
    Array.from({length:33},(_,i)=>[21.25+1.7*Math.cos(i*Math.PI/16),.16+1.7*Math.sin(i*Math.PI/16)]),
    [[11.3,7.35],[14.1,10.15]],[[14.1,7.35],[11.3,10.15]],
    [[2.4,-1.5],[5.4,-1.5],[5.4,1.5],[2.4,1.5],[2.4,-1.5]],
  ];
  paths.forEach((path,i)=>{
    const points=path.map(([x,z])=>new T.Vector3(x,[1.54,1.14,1.48,1.48,1.98][i],z));
    marks.add(new T.Line(new T.BufferGeometry().setFromPoints(points),markInk));
  });
  model.getObjectByName("buttons_2")?.add(marks);
  let nextID=1;
  model.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    mesh.material.dispose();
    mesh.material=normal;
    const part=nextID++/255;
    if(mesh.name==="sticks_13"){
      markThumbPads(mesh);
      nextID++;
    }
    mesh.onBeforeRender=()=>{
      normal.uniforms.part.value=part;
      normal.uniformsNeedUpdate=true;
    };
    const button=mesh.name.startsWith("buttons");
    const lift=button?1.15:mesh.name.startsWith("sticks")?1.5:
      mesh.name.startsWith("touchpad")?.85:mesh.name.startsWith("trigers")?-.5:
      mesh.name.endsWith("_7")?-1:0;
    parts.push({mesh,home:mesh.position.clone(),lift});
  });

  // The depth buffer rejects occluded geometry. Sample the nearest normals
  // and depth discontinuities instead of outlining the mesh triangulation.
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1),minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  });
  const screen=new T.Scene();
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const ink=new T.ShaderMaterial({
    uniforms:{
      normals:{value:target.texture},depthMap:{value:target.depthTexture},
      radius:{value:1},
    },
    vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D normals,depthMap;
      uniform float radius;
      float edge(ivec2 pos,vec4 n,float z){
        vec4 other=texelFetch(normals,pos,0);
        float dz=texelFetch(depthMap,pos,0).r-z;
        if(other.a==0.)return 1.;
        if(abs(n.a-other.a)>.002)return .94;
        return max(smoothstep(.001,.003,dz),smoothstep(.16,.36,length(n.rgb-other.rgb)));
      }
      void main(){
        ivec2 pixel=ivec2(gl_FragCoord.xy);
        vec4 n=texelFetch(normals,pixel,0);
        float z=texelFetch(depthMap,pixel,0).r;
        if(n.a==0.){
          // Cover the outside half of the silhouette without shading the grid.
          float coverage=0.;
          int r=int(ceil(radius));
          for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){
            if(texelFetch(normals,pixel+ivec2(x,y),0).a>0.)
              coverage=max(coverage,radius+1.-length(vec2(x,y)));
          }
          gl_FragColor=vec4(vec3(.84),1.)*clamp(coverage,0.,1.);
          return;
        }
        float line=0.;
        // Round brush with fractional coverage at the stroke boundary.
        int reach=int(ceil(radius));
        for(int y=-reach;y<=reach;y++)for(int x=-reach;x<=reach;x++){
          float weight=clamp(radius+1.-length(vec2(x,y)),0.,1.);
          if(weight>line && (x!=0 || y!=0))
            line=max(line,weight*edge(pixel+ivec2(x,y),n,z));
        }
        float fill=n.a>.99? .9 : .055+.055*n.y+.018*n.z;
        gl_FragColor=vec4(vec3(mix(fill,.84,line)),1.);
      }`,
  });
  const quad=new T.PlaneGeometry(2,2);
  screen.add(new T.Mesh(quad,ink));
  return {
    draw(surface:HTMLCanvasElement,s:Settings,motion:Motion){
      const {width,height}=surface;
      if(!height || !width)return;
      const w=Math.min(3200,Math.max(width*1.5,2*surface.clientWidth))|0;
      const h=Math.round(w*height/width);
      if(target.width!==w || target.height!==h){
        renderer.setSize(w,h,false);
        target.setSize(w,h);
      }
      const scale=Math.min(w/.166,h/(.134+s.spread*.00062));
      camera.right=w/(2*scale);
      camera.left=-camera.right;
      camera.top=h/(2*scale);
      camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      if(s.projection==="Oblique"){
        camera.projectionMatrix.multiply(new T.Matrix4().makeShear(0,0,0,0,-.24,.12));
        camera.projectionMatrix.elements[12]-=.24*.5/camera.right;
        camera.projectionMatrix.elements[13]+=.12*.5/camera.top;
      }
      pivot.rotation.set(T.MathUtils.degToRad(78-s.pitch),T.MathUtils.degToRad(s.yaw),0,"YXZ");
      const gap=s.spread*.00038+(1-motion.progress)*.018;
      for(const {mesh,home,lift} of parts){
        const distance=gap*lift;
        mesh.position.copy(home);
        mesh.position.y+=distance;
        mesh.position.z-=distance*.21;
      }
      ink.uniforms.radius.value=s.stroke*.5*w/surface.clientWidth;
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(screen,flat);
      const ctx=surface.getContext("2d")!;
      ctx.clearRect(0,0,width,height);
      if(s.guides){
        ctx.save();
        ctx.strokeStyle="#555";ctx.setLineDash([4,6]);ctx.lineWidth=.7*width/surface.clientWidth;
        for(const x of [-.047,0,.047])ctx.strokeRect(width/2+x*scale*width/w,0,0,height);
        for(const y of [-.032,0,.032])ctx.strokeRect(0,height/2+y*scale*height/h,width,0);
        ctx.restore();
      }
      ctx.drawImage(renderer.domElement,0,0,width,height);
    },
    dispose(){
      for(const {mesh} of parts)mesh.geometry.dispose();
      marks.children.forEach(line=>(line as T.Line).geometry.dispose());
      markInk.dispose();normal.dispose();quad.dispose();ink.dispose();target.dispose();renderer.dispose();
    }
  };
}
