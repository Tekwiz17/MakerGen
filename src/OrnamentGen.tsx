import {useEffect,useRef,useState} from "react";
import {zipSync,strToU8} from "fflate";
import {MakerHeader} from "./MakerGen";
import ModelViewer from "./components/ModelViewer";
import {readOrnament} from "./lib/ornament";
import {download} from "./lib/image";
import {export3mf} from "./lib/export";
import type {Project,ModelData} from "./types";
import skill from "./ornament-skill.md?raw";

export default function OrnamentGen(){
  const [result,setResult]=useState<{project:Project;model:ModelData}|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const worker=useRef<Worker|null>(null);
  useEffect(()=>()=>worker.current?.terminate(),[]);
  async function generate(file:File){
    setBusy(true);setError("");setNotice("");setResult(null);
    try{
      if(file.size>1024*1024)throw Error("Choose a design ZIP smaller than 1 MB.");
      const design=readOrnament(new Uint8Array(await file.arrayBuffer()));
      const w=new Worker(new URL("./engine.worker.ts",import.meta.url),{type:"module"});
      worker.current=w;
      const model=await new Promise<ModelData>((resolve,reject)=>{
        w.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.result);
        w.onerror=()=>reject(Error("Could not build this ornament. Try importing again."));
        w.postMessage({type:"build",id:1,payload:design});
      });
      model.parts[0].name="Ornament base";
      setResult({project:design.project,model});
    }catch(e){setError(e instanceof Error?e.message:"Could not read this ZIP.");}
    finally{worker.current?.terminate();worker.current=null;setBusy(false);}
  }
  function setBackground(colorIndex:number){
    setResult(current=>current ? {...current,model:{...current.model,parts:current.model.parts.map(part=>part.name==="Ornament base"?{...part,colorIndex}:part)}}:null);
  }
  function save(){if(result)download(export3mf(result.project,result.model),result.project.name.replace(/[^\w -]/g,"_")+".3mf","model/3mf");}
  return <><MakerHeader tool="OrnamentGen"/><main className="orn-page"><h1>OrnamentGen</h1><p>Describe an ornament to your AI, then bring its design here to print.</p><div className="orn-grid"><div>
    <section><h2>Design with your AI</h2><p>Download the skill and install it in your AI. In ChatGPT, you can also unzip it and attach SKILL.md to a chat. Describe your ornament and ask for the finished design ZIP.</p>
    <button onClick={()=>download(zipSync({"ornamentgen/SKILL.md":strToU8(skill)}),"ornamentgen-skill.zip","application/zip")}>Download AI skill</button> <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT ↗</a><small>Recommended · Use your own account</small></section>
    <section><h2>Import your ornament</h2><p>Choose the ZIP your AI made. It sets the outline, hanger hole, dimensions, and filament colors.</p><input aria-label="Import ornament design ZIP" type="file" accept=".zip" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void generate(file);}}/>{error&&<p role="alert">{error}</p>}</section>
    {result&&<section><h2>Background color</h2><p>Choose a filament for the base only. Artwork colors stay unchanged.</p><div role="group" aria-label="Background filament" style={{display:"flex",gap:10,flexWrap:"wrap"}}>{result.project.colors.slice(0,result.project.colorCount).map((color,index)=><button key={index} type="button" aria-label={`Filament ${index+1}: ${color}`} aria-pressed={result.model.parts[0].colorIndex===index} title={color} onClick={()=>setBackground(index)} style={{background:color,width:44,height:44,padding:0,border:"2px solid #888",outline:result.model.parts[0].colorIndex===index?"3px solid #08785b":"none",outlineOffset:3}}/>)}</div></section>}
    {result&&<section><h2>Ready to print</h2><p>{result.project.thickness} mm thick · {result.project.colorCount} filament colors</p><button onClick={save}>Download 3MF</button><p><a href="bambustudio://" onClick={()=>{save();setNotice("Choose File → Open Project in Studio and select the downloaded 3MF.");}}>Open in Bambu Studio</a></p><a href="https://makerworld.com/en/my/models/publish?type=original" target="_blank" rel="noreferrer" onClick={()=>{save();setNotice("Add the downloaded 3MF to your MakerWorld draft.");}}>Export to MakerWorld ↗</a></section>}</div>
    <section className="orn-preview"><h2>{result?.project.name??"Ornament preview"}</h2>{result?<ModelViewer model={result.model} project={result.project} bottom={false} zoom={1} reset={0} trueColors label="Rotate your ornament preview" onFailure={()=>setNotice("3D preview requires WebGL. Your 3MF is ready to download.")}/>:<div className="orn-empty"><span aria-hidden="true">✶</span><p role="status">{busy?"Building your ornament…":"Import a design ZIP to preview your ornament."}</p></div>}</section></div><p role="status">{notice}</p></main></>;
}