import { sampleSurface, surfaces, trajectory, networkNodes, networkEdges, projection, type Point } from './scene';
import type { Renderer } from './webgl';

/** Focused comparison only: the same representative two surfaces, plane and path. */
export function createCanvasExperiment(canvas:HTMLCanvasElement):Renderer {
  const context=canvas.getContext('2d');if(!context)throw new Error('Canvas 2D unavailable');const ctx=context;
  let width=1000,height=700,dpr=1;
  const path=(points:Point[])=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));};
  return {
    resize(w,h){width=w;height=h;dpr=Math.min(window.devicePixelRatio,w<600?1.5:2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);},
    render(time){
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const p=projection(width,height);ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);
      for(const spec of surfaces.slice(0,2)){
        const {points,rows,cols}=sampleSurface(spec,time,width<600?.45:.65);
        const faces:{ps:Point[];depth:number}[]=[];
        for(let i=0;i<rows;i++)for(let j=0;j<cols;j++) {const k=i*(cols+1)+j;const ps=[points[k]!,points[k+cols+1]!,points[k+cols+2]!,points[k+1]!];faces.push({ps,depth:ps.reduce((s,p)=>s+p[2],0)/4});}
        faces.sort((a,b)=>a.depth-b.depth);
        for(const {ps} of faces){
          const a=ps[0]!,b=ps[1]!,c=ps[3]!;const ab=b.map((v,i)=>v-a[i]!),ac=c.map((v,i)=>v-a[i]!);
          const n=[ab[1]!*ac[2]!-ab[2]!*ac[1]!,ab[2]!*ac[0]!-ab[0]!*ac[2]!,ab[0]!*ac[1]!-ab[1]!*ac[0]!];
          const lit=Math.abs((-.35*n[0]!-.7*n[1]!+n[2]!)/(Math.hypot(...n)*1.27));
          const rgb=spec.color.map(v=>Math.round((v*.5+(v*.43+.52-v*.5)*lit*lit)*255));
          path(ps);ctx.closePath();ctx.fillStyle=`rgba(${rgb.join(',')},${spec.opacity})`;ctx.fill();ctx.strokeStyle='rgba(236,243,220,.37)';ctx.lineWidth=.5;ctx.stroke();
        }
      }
      path([[630,139,100],[774,169,100],[774,305,100],[630,275,100]]);ctx.closePath();ctx.fillStyle='rgba(135,183,161,.12)';ctx.fill();ctx.strokeStyle='rgba(80,130,100,.5)';ctx.stroke();
      ctx.strokeStyle='#316d59';networkEdges.forEach(([a,b])=>{path([networkNodes[a]!,networkNodes[b]!]);ctx.stroke();});
      networkNodes.forEach(p=>{ctx.beginPath();ctx.arc(p[0],p[1],3,0,Math.PI*2);ctx.fillStyle='#23654e';ctx.fill();});
      for(let id=0;id<2;id++){path(Array.from({length:161},(_,i)=>trajectory(i/160,time,id)));ctx.strokeStyle='#bc9855';ctx.lineWidth=.8;ctx.stroke();}
      for(let i=0;i<12;i++){const p=trajectory((i/12+time*.012)%1,time,i%2);ctx.beginPath();ctx.arc(p[0],p[1],2,0,Math.PI*2);ctx.fillStyle='#b78a36';ctx.fill();}
    },
    stats:()=>({renderer:'Canvas 2D comparison',width,height,dpr}),dispose(){ctx.clearRect(0,0,canvas.width,canvas.height);}
  };
}
