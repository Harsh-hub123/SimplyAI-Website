import { sampleSurface, surfaces, trajectory, networkNodes, networkEdges } from './scene';

/** Static, deterministic vector alternative; also works before JS or when graphics fail. */
export function staticArtwork():string {
  const parts:string[]=[];
  for(const spec of surfaces) {
    const {points,rows,cols}=sampleSurface(spec,8,.36);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++) {
      const k=i*(cols+1)+j,ps=[points[k]!,points[k+cols+1]!,points[k+cols+2]!,points[k+1]!];
      const shade=.65+.35*Math.sin(j/cols*Math.PI),color=spec.color.map(v=>Math.round((v*shade+.15)*255));
      parts.push(`<path d="M${ps.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z" fill="rgb(${color.join(',')})" fill-opacity="${spec.opacity}" stroke="#e2e8cf" stroke-width=".45" stroke-opacity=".6"/>`);
    }
  }
  parts.push('<path d="M630,139 774,169 774,305 630,275Z M492,195 590,215 590,344 492,324Z" fill="#89ae98" fill-opacity=".12" stroke="#89ae98" stroke-width=".7"/>');
  networkEdges.forEach(([a,b])=>parts.push(`<path d="M${networkNodes[a]!.slice(0,2)}L${networkNodes[b]!.slice(0,2)}" stroke="#316d59" stroke-width=".7"/>`));
  networkNodes.forEach(p=>parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#23654e"/>`));
  for(let id=0;id<2;id++) {
    const pts=Array.from({length:120},(_,i)=>trajectory(i/119,8,id));
    parts.push(`<path d="M${pts.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}" stroke="#bc9855" stroke-width=".8" fill="none"/>`);
  }
  return parts.join('');
}
