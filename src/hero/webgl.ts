import * as THREE from 'three';
import { surfaces, surfacePoint, trajectory, networkNodes, networkEdges, noise, projection, type Point } from './scene';

export interface Renderer { resize(width: number, height: number): void; render(time: number): void; dispose(): void; stats(): object; }

const vertexShader = `
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vPosition;
  void main() { vUv = uv; vNormal = normal; vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const fragmentShader = `
  uniform vec3 tint; uniform float opacity; uniform vec2 grid;
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vPosition;
  void main() {
    vec3 normal = normalize(vNormal);
    float lighting = abs(dot(normal, normalize(vec3(-0.48, 0.72, 1.0))));
    float slope = clamp(dot(normal, normalize(vec3(0.48, 0.24, 1.0))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 color = mix(tint * 0.43, tint * 1.17, pow(lighting, 1.85));
    color = mix(color, vec3(0.70,0.79,0.66), 0.17 * slope);
    color += vec3(0.20,0.21,0.15) * pow(lighting, 14.0);
    color *= 0.91 + 0.09 * sin(vUv.x * 7.0 + 0.6);
    vec2 coord = vUv * grid;
    vec2 line = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
    float mesh = 1.0 - smoothstep(0.08, 0.54, min(line.x,line.y));
    float meshStrength = mix(0.13,0.42,clamp(vUv.y,0.0,1.0));
    color = mix(color, vec3(0.93,0.96,0.85), mesh * meshStrength);
    float edge = smoothstep(0.0,0.10,vUv.x) * smoothstep(0.0,0.10,1.0-vUv.x);
    gl_FragColor = vec4(color, opacity * (0.08 + 0.92 * edge));
  }
`;

function vector(p: Point) { return new THREE.Vector3(p[0], -p[1], p[2]); }
export function createWebGL(canvas: HTMLCanvasElement, experiment = false): Renderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0xfaf7f0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0,1000,0,-700,0.1,2000);
  camera.position.z = 1000;
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const keepGeo = <T extends THREE.BufferGeometry>(g:T):T => { geometries.push(g); return g; };
  const keepMat = <T extends THREE.Material>(m:T):T => { materials.push(m); return m; };
  let width = 1000, height = 700, detail = 1;
  const meshGroup = new THREE.Group(); scene.add(meshGroup);
  let meshes: { geo: THREE.BufferGeometry; rows: number; cols: number; id: number }[] = [];
  function buildSurfaces() {
    for (const child of [...meshGroup.children]) { meshGroup.remove(child); const m = child as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    meshes = [];
    for (const spec of (experiment ? surfaces.slice(0,2) : surfaces)) {
      const rows = Math.round(spec.rows * detail), cols = Math.round(spec.columns * detail);
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((rows+1)*(cols+1)*3), uv = new Float32Array((rows+1)*(cols+1)*2), indices: number[] = [];
      for (let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) {
        const k=i*(cols+1)+j; uv[k*2]=i/rows; uv[k*2+1]=j/cols;
        if(i<rows && j<cols) { const b=k+cols+1; indices.push(k,b,k+1,b,b+1,k+1); }
      }
      geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('uv',new THREE.BufferAttribute(uv,2)); geo.setIndex(indices);
      const mat = new THREE.ShaderMaterial({ vertexShader,fragmentShader,uniforms:{ tint:{value:new THREE.Vector3(...spec.color)},opacity:{value:spec.opacity},grid:{value:new THREE.Vector2(detail<1?46:76,detail<1?16:27)} },transparent:true,side:THREE.DoubleSide,depthWrite:false });
      const mesh = new THREE.Mesh(geo,mat); mesh.frustumCulled=false; mesh.renderOrder=[1,2,4,3][spec.id]??2; meshGroup.add(mesh);
      meshes.push({geo,rows,cols,id:spec.id});
    }
  }
  buildSurfaces();
  const line = (points: Point[], color: string, opacity=1) => {
    const geo=keepGeo(new THREE.BufferGeometry().setFromPoints(points.map(vector)));
    const mat=keepMat(new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
    const object=new THREE.Line(geo,mat); scene.add(object); return object;
  };
  const dot = (p:Point, radius:number, color:string, opacity=1) => {
    const geo=keepGeo(new THREE.CircleGeometry(radius,16)); const mat=keepMat(new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
    const m=new THREE.Mesh(geo,mat); m.position.copy(vector(p)); scene.add(m); return m;
  };
  function plane(points:Point[], color:string, opacity:number) {
    const geo=keepGeo(new THREE.BufferGeometry().setFromPoints(points.map(vector))); geo.setIndex([0,1,2,0,2,3]); geo.computeVertexNormals();
    const mat=keepMat(new THREE.MeshBasicMaterial({color,opacity,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
    const m=new THREE.Mesh(geo,mat); m.renderOrder=6; scene.add(m); line([...points,points[0]!],color,0.5).renderOrder=7;
  }
  // Transparent computational section planes belong to one intersecting spatial structure.
  plane([[630,139,100],[774,169,100],[774,305,100],[630,275,100]],'#87b7a1',0.20);
  if(!experiment) {
    plane([[492,195,98],[590,215,98],[590,344,98],[492,324,98]],'#8da7a0',0.15);
    plane([[555,244,108],[650,265,108],[650,337,108],[555,316,108]],'#d5c5a1',0.15);
    for(let x=0;x<7;x++) for(let y=0;y<8;y++) {
      const v=noise(x*9+y); const p:Point=[508+x*10,218+y*12+x*2,120];
      dot(p,v>0.68?1.9:1.2,v>0.68?'#94702e':'#174f3d',0.58+v*0.32);
    }
    const loss:Point[]=[]; for(let i=0;i<=60;i++){ const u=i/60;loss.push([563+u*78,308-45*Math.exp(-Math.pow((u-.47)*5,2))+u*15,145]); } line(loss,'#755018',1).renderOrder=10;
    // Faint bounded coordinate field, not a decorative background wave.
    for(let i=0;i<9;i++) {
      const x=220+i*48; line([[x,460,-200],[x+145,525,-200]],'#789b87',0.12);
      line([[205+i*20,472+i*4,-200],[730+i*6,432+i*6,-200]],'#789b87',0.09);
    }
    // A local contour family echoes the principal mesh at its lower edge.
    for(let n=0;n<4;n++) {
      const pts:Point[]=[]; for(let i=0;i<=80;i++){const u=i/80;const p=surfacePoint(2,u,1,0);pts.push([p[0],p[1]+8+n*5,-15]);} line(pts,'#6b8d64',0.17-n*.012);
    }
  }
  networkEdges.forEach(([a,b])=>line([networkNodes[a]!,networkNodes[b]!],'#215844',0.82).renderOrder=8);
  networkNodes.forEach((p,i)=>{const m=dot(p, i===1?3.6:2.8,i===3?'#b58b3b':'#23654e'); m.renderOrder=9;});
  const paths=[0,1].map(id=>{
    const pts=Array.from({length:161},(_,i)=>trajectory(i/160,0,id));
    const obj=line(pts,id===0?'#d5b168':'#bc9855',id===0?.8:.45); obj.renderOrder=8; return obj;
  });
  const particles=Array.from({length:experiment?12:18},(_,i)=>{
    const m=dot([0,0,0],i%5===0?3.4:1.8,i%3===0?'#236e55':'#f7dda0'); m.renderOrder=9;return m;
  });
  function render(time:number) {
    for(const {geo,rows,cols,id} of meshes){
      const attr=geo.getAttribute('position') as THREE.BufferAttribute;
      for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){const p=surfacePoint(id,i/rows,j/cols*2-1,time);attr.setXYZ(i*(cols+1)+j,p[0],-p[1],p[2]);}
      attr.needsUpdate=true; geo.computeVertexNormals();
    }
    paths.forEach((path,id)=>{const attr=path.geometry.getAttribute('position') as THREE.BufferAttribute;for(let i=0;i<=160;i++){const p=trajectory(i/160,time,id);attr.setXYZ(i,p[0],-p[1],p[2]);}attr.needsUpdate=true;});
    particles.forEach((m,i)=>m.position.copy(vector(trajectory((i/particles.length+time*(i%2===0?.012:.008))%1,time,i%2))));
    renderer.render(scene,camera);
  }
  function resize(w:number,h:number){
    width=w;height=h;const p=projection(w,h);const next=w<600?.65:1;if(next!==detail){detail=next;buildSurfaces();}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,w<600?1.5:2));renderer.setSize(w,h,false);
    camera.left=-p.x/p.scale;camera.right=(w-p.x)/p.scale;camera.top=p.y/p.scale;camera.bottom=-(h-p.y)/p.scale;camera.updateProjectionMatrix();
  }
  return { resize,render,stats:()=>({renderer:'Three.js WebGL',width,height,detail,dpr:renderer.getPixelRatio(),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls}),dispose(){
    for(const child of meshGroup.children){const m=child as THREE.Mesh;m.geometry.dispose();(m.material as THREE.Material).dispose();}
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.clear();renderer.dispose();
  }};
}
