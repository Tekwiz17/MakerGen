import {unzipSync,strFromU8} from "fflate";
import {DEFAULT_PROJECT,type Vec2,type Project,type Artwork} from "../types";
import {fitsPocket,cleanShape} from "./shapes";

function check(ok:unknown,message:string):asserts ok { if(!ok) throw Error(message); }
function numberIn(v:unknown,min:number,max:number):v is number {
  return typeof v==="number" && Number.isFinite(v) && v>=min && v<=max;
}
function polygon(value:unknown):Vec2[] {
  check(Array.isArray(value) && value.length>=3 && value.length<=512 && value.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>numberIn(n,0,100))),"Each polygon needs 3–512 points on the 0–100 design canvas.");
  return value as Vec2[];
}
export function readOrnament(bytes:Uint8Array){
  check(bytes.length<=1024*1024,"Design ZIPs must be under 1 MB.");
  let found=false;
  const files=unzipSync(bytes,{filter:f=>{
    if(f.name!=="ornament.json") return false;
    check(!found && f.originalSize<=256*1024,"Include one ornament.json under 256 KB.");
    found=true;return true;
  }});
  check(found,"Ask your AI for a design ZIP with ornament.json at its root.");
  const d=JSON.parse(strFromU8(files["ornament.json"]));
  check(d?.format==="ornamentgen/1","This design needs the OrnamentGen v1 format.");
  check(typeof d.name==="string" && d.name.trim().length>0 && d.name.length<=80,"Give the ornament a name of 1–80 characters.");
  check(numberIn(d.sizeMm,30,180)&&numberIn(d.thicknessMm,1.2,12)&&numberIn(d.inlayMm,0.2,d.thicknessMm-0.6),"Check size (30–180 mm), thickness (1.2–12 mm), and inlay depth.");
  check(Array.isArray(d.colors)&&d.colors.length>=1&&d.colors.length<=4&&d.colors.every((c:unknown)=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c)),"Choose 1–4 six-digit hex filament colors.");
  const outline=polygon(d.outline).map(([x,y]):Vec2=>[x-50,50-y]);
  check(cleanShape([outline]).length===1,"Use a single connected outline.");
  const hole=d.hole;
  check(hole&&numberIn(hole.x,0,100)&&numberIn(hole.y,0,100)&&numberIn(hole.diameterMm,2,12),"Specify a 2–12 mm hanging hole.");
  const x=hole.x-50,y=50-hole.y,r=hole.diameterMm*50/d.sizeMm;
  check(fitsPocket([outline],x,y,r+100/d.sizeMm),"Move the hole inward to leave at least 1 mm of material around it.");
  const ring=Array.from({length:96},(_,i):Vec2=>[x+r*Math.cos(i*Math.PI/48),y+r*Math.sin(i*Math.PI/48)]);
  check(Array.isArray(d.artwork)&&d.artwork.length<=80,"Use up to 80 artwork polygons.");
  const loops:Vec2[][][]=d.colors.map(()=>[]);
  for(const region of d.artwork){
    check(region && Number.isInteger(region.color)&&region.color>0&&region.color<loops.length,"Artwork colors must reference a non-base filament.");
    loops[region.color].push(polygon(region.points));
  }
  const project:Project={...DEFAULT_PROJECT,name:d.name.trim(),shape:"custom",diameter:d.sizeMm,shapeContours:[outline,ring],thickness:d.thicknessMm,inlayDepth:d.inlayMm,margin:0,artScale:100,colors:d.colors,colorCount:d.colors.length};
  const artwork:Artwork={width:100,height:100,loops,sourceColors:d.colors,counts:[],pixels:1,removed:0};
  return {project,artwork};
}
