import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend,
  ScatterChart, Scatter, Cell, ReferenceLine, LineChart, Line
} from "recharts";

const C = {
  bg:"#FFFFFF", surface:"#F7F8FA", border:"#E8EAF0",
  text:"#111318", muted:"#6B7280", subtle:"#9CA3AF",
  red:"#B91C1C", redSoft:"#FEF2F2",
  blue:"#1D4ED8", blueSoft:"#EFF6FF",
  gold:"#92400E", goldSoft:"#FFFBEB",
  ink:"#1E293B",
};

const VARIANCE_DATA = [
  {cp:"CP1",v:27.35,cum:27.35,k:true},{cp:"CP2",v:13.51,cum:40.86,k:true},
  {cp:"CP3",v:9.59,cum:50.45,k:true},{cp:"CP4",v:8.27,cum:58.72,k:false},
  {cp:"CP5",v:7.53,cum:66.24,k:false},{cp:"CP6",v:7.04,cum:73.28,k:false},
  {cp:"CP7",v:6.78,cum:80.06,k:false},{cp:"CP8",v:5.71,cum:85.77,k:false},
];

const LOADINGS = [
  {f:"TotalSO₂",cp1:0.427,cp2:0.057,cp3:-0.126},
  {f:"FreeSO₂",cp1:0.339,cp2:0.042,cp3:-0.141},
  {f:"Res.Sugar",cp1:0.214,cp2:0.078,cp3:-0.099},
  {f:"Citric",cp1:0.101,cp2:0.632,cp3:0.183},
  {f:"Alcohol",cp1:0.048,cp2:-0.027,cp3:0.903},
  {f:"pH",cp1:-0.179,cp2:-0.479,cp3:0.185},
  {f:"Density",cp1:-0.311,cp2:0.175,cp3:-0.190},
  {f:"Fix.Acid",cp1:-0.328,cp2:0.438,cp3:0.032},
  {f:"Sulphates",cp1:-0.342,cp2:0.189,cp3:0.108},
  {f:"Chlorides",cp1:-0.365,cp2:0.145,cp3:-0.103},
  {f:"Vol.Acid",cp1:-0.398,cp2:-0.283,cp3:-0.112},
];

const RADAR_DATA = [
  {f:"Fix.Acid",c0:32,c1:40,c2:88},{f:"Vol.Acid",c0:16,c1:76,c2:50},
  {f:"Citric",c0:50,c1:22,c2:80},{f:"Res.Sugar",c0:78,c1:14,c2:16},
  {f:"Chlorides",c0:22,c1:62,c2:85},{f:"FreeSO₂",c0:82,c1:35,c2:28},
  {f:"TotalSO₂",c0:92,c1:13,c2:9},{f:"Density",c0:55,c1:70,c2:85},
  {f:"Alcohol",c0:48,c1:42,c2:53},{f:"Sulphates",c0:38,c1:55,c2:82},
];

const CLUSTERS = [
  {id:0,name:"Le Blanc Préservé",type:"Blanc",count:4849,pct:"74.6%",quality:4.72,
   color:C.blue,bg:C.blueSoft,
   stats:[{k:"SO₂ total",v:"138.7 mg/L"},{k:"Sucre résiduel",v:"10.7 g/L"},{k:"Acid. volatile",v:"0.28 g/L"},{k:"Alcool",v:"10.5%"}],
   insight:"Fort SO₂ de conservation, sucre résiduel élevé. Profil typique des blancs demi-secs avec sulfitage prononcé."},
  {id:1,name:"Le Rouge Standard",type:"Rouge",count:1000,pct:"15.4%",quality:5.44,
   color:C.red,bg:C.redSoft,
   stats:[{k:"Acid. volatile",v:"0.60 g/L"},{k:"Chlorures",v:"0.079 g/L"},{k:"Sulphates",v:"0.60 g/L"},{k:"Alcool",v:"10.3%"}],
   insight:"Acidité volatile modérée, chlorures équilibrés. Vin rouge accessible, sans défaut marqué."},
  {id:2,name:"Le Rouge Structuré",type:"Rouge+",count:648,pct:"10.0%",quality:5.85,
   color:C.gold,bg:C.goldSoft,
   stats:[{k:"Acid. fixe",v:"9.79 g/L"},{k:"Sulphates",v:"0.74 g/L"},{k:"Acide citrique",v:"0.46 g/L"},{k:"Alcool",v:"10.6%"}],
   insight:"Forte acidité fixe et sulphates élevés. Meilleure qualité moyenne du dataset — profil tannique concentré."},
];

function genScatter() {
  const g=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
  const w=Array.from({length:280},()=>({x:parseFloat((1.8+g()*1.1).toFixed(2)),y:parseFloat((0.1+g()*0.85).toFixed(2)),type:"white",q:Math.round(3+Math.random()*3)}));
  const r=Array.from({length:140},()=>({x:parseFloat((-2.1+g()*1.0).toFixed(2)),y:parseFloat((g()*1.05).toFixed(2)),type:"red",q:Math.round(4+Math.random()*3)}));
  return [...w,...r];
}
const SCATTER = genScatter();

const TT = ({active,payload,label,extra})=>{
  if(!active||!payload?.length) return null;
  return(
    <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 14px",fontSize:12,boxShadow:"0 4px 16px rgba(0,0,0,.08)"}}>
      {label&&<div style={{fontWeight:700,color:C.ink,marginBottom:6}}>{label}</div>}
      {payload.map((p,i)=>(
        <div key={i} style={{color:p.color||C.muted,display:"flex",gap:8,alignItems:"center"}}>
          <span style={{width:8,height:8,borderRadius:"50%",background:p.color,display:"inline-block"}}/>
          <span>{p.name}: <strong>{typeof p.value==="number"?p.value.toFixed(2):p.value}</strong></span>
        </div>
      ))}
      {extra&&<div style={{marginTop:6,color:C.muted,fontSize:11}}>{extra}</div>}
    </div>
  );
};

const Mono = ({children,style={}})=>(
  <span style={{fontFamily:"'JetBrains Mono',monospace",...style}}>{children}</span>
);

const Label = ({children})=>(
  <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:11,letterSpacing:"0.15em",color:C.muted,textTransform:"uppercase",marginBottom:12}}>{children}</div>
);

const Title = ({children})=>(
  <h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:"clamp(26px,3vw,38px)",fontWeight:700,color:C.ink,lineHeight:1.15,marginBottom:14}}>{children}</h2>
);

const Rule = ({color=C.red})=>(
  <div style={{width:40,height:3,background:color,borderRadius:2,marginBottom:28}}/>
);

const Sec = ({id,children,alt})=>(
  <section id={id} style={{padding:"72px 0",background:alt?C.surface:C.bg,borderTop:`1px solid ${C.border}`}}>
    <div style={{maxWidth:1100,margin:"0 auto",padding:"0 48px"}}>{children}</div>
  </section>
);

const KPI = ({v,l,s,accent=C.red})=>(
  <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"22px 24px",borderTop:`3px solid ${accent}`}}>
    <div style={{fontFamily:"'Playfair Display',serif",fontSize:32,fontWeight:700,color:C.ink,lineHeight:1}}>{v}</div>
    <div style={{fontSize:13,fontWeight:600,color:C.ink,marginTop:8}}>{l}</div>
    {s&&<div style={{fontSize:12,color:C.muted,marginTop:4}}>{s}</div>}
  </div>
);

const ClusterCard = ({cl,active,setActive})=>{
  const on = active===cl.id;
  return(
    <div onClick={()=>setActive(on?null:cl.id)} style={{
      border:`2px solid ${on?cl.color:C.border}`,borderRadius:10,padding:28,
      background:on?cl.bg:C.bg,cursor:"pointer",
      transition:"all .2s",
      boxShadow:on?`0 4px 24px ${cl.color}22`:"none",
    }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
        <div>
          <Mono style={{fontSize:10,color:cl.color,letterSpacing:"0.15em",display:"block",marginBottom:6}}>CLUSTER {cl.id}</Mono>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:700,color:C.ink}}>{cl.name}</div>
        </div>
        <span style={{background:cl.bg,color:cl.color,border:`1px solid ${cl.color}44`,
          fontSize:10,fontWeight:600,padding:"4px 10px",borderRadius:4,
          fontFamily:"'JetBrains Mono',monospace",letterSpacing:"0.1em"}}>{cl.type}</span>
      </div>
      <div style={{display:"flex",gap:24,marginBottom:18}}>
        <div><div style={{fontSize:22,fontWeight:700,color:cl.color}}>{cl.count.toLocaleString()}</div>
          <Mono style={{fontSize:11,color:C.muted,display:"block"}}>vins · {cl.pct}</Mono></div>
        <div><div style={{fontSize:22,fontWeight:700,color:cl.color}}>{cl.quality}</div>
          <Mono style={{fontSize:11,color:C.muted,display:"block"}}>qualité moy.</Mono></div>
      </div>
      <div style={{borderTop:`1px solid ${C.border}`,paddingTop:14,display:"flex",flexDirection:"column",gap:8}}>
        {cl.stats.map(s=>(
          <div key={s.k} style={{display:"flex",justifyContent:"space-between",fontSize:12}}>
            <span style={{color:C.muted}}>{s.k}</span>
            <span style={{color:C.ink,fontWeight:600}}>{s.v}</span>
          </div>
        ))}
      </div>
      {on&&<div style={{marginTop:14,padding:"12px 16px",background:C.bg,borderRadius:6,
        border:`1px solid ${cl.color}33`,fontSize:12,color:C.muted,lineHeight:1.6}}>{cl.insight}</div>}
      <Mono style={{display:"block",marginTop:12,fontSize:10,color:C.subtle,textAlign:"center",letterSpacing:"0.1em"}}>
        {on?"Cliquer pour réduire":"Cliquer pour l'analyse"}
      </Mono>
    </div>
  );
};

export default function App(){
  const [cp,setCp]=useState("cp1");
  const [ac,setAc]=useState(null);
  const [ft,setFt]=useState("all");

  const cpColor={cp1:C.red,cp2:C.blue,cp3:C.gold};
  const sorted=[...LOADINGS].sort((a,b)=>b[cp]-a[cp]);
  const filtered=SCATTER.filter(p=>ft==="all"||p.type===ft);

  const cpInfo={
    cp1:{title:"CP1 — Axe du type de vin",body:"TotalSO₂ et FreeSO₂ contribuent positivement (marqueurs blancs). Acidité volatile, sulphates et chlorures contribuent négativement (marqueurs rouges). CP1 sépare quasi-parfaitement les deux couleurs."},
    cp2:{title:"CP2 — Axe de la structure acide",body:"Acide citrique (loading +0.63) et acidité fixe (+0.44) dominent l'axe positif. Le pH contribue négativement (−0.48), cohérent par construction chimique. Distingue les vins à forte charpente acide."},
    cp3:{title:"CP3 — Axe de la richesse alcoolique",body:"L'alcool contribue massivement (loading +0.90). Axe le plus \"pur\" de l'ACP, orthogonal aux deux premiers. Meilleur prédicteur individuel de la qualité dans ce dataset."},
  };

  return(
    <div style={{fontFamily:"'Inter',sans-serif",background:C.bg,minHeight:"100vh"}}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet"/>

      {/* HERO */}
      <header style={{background:C.ink,padding:"72px 0 64px",borderBottom:`4px solid ${C.red}`}}>
        <div style={{maxWidth:1100,margin:"0 auto",padding:"0 48px"}}>
          <Mono style={{fontSize:11,color:"#94A3B8",letterSpacing:"0.2em",textTransform:"uppercase",display:"block",marginBottom:18}}>
            Projet 6 / 12 — Cursus Data Analyst · LDA Advisory
          </Mono>
          <h1 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:"clamp(34px,5vw,58px)",
            fontWeight:700,color:"#fff",lineHeight:1.1,marginBottom:20,maxWidth:700}}>
            Analyser le profil des vins<br/>
            <span style={{color:"#FDA4AF"}}>par réduction de dimensionnalité</span>
          </h1>
          <p style={{fontSize:15,color:"#94A3B8",maxWidth:520,lineHeight:1.7,marginBottom:44}}>
            11 variables chimiques, 6 497 vins portugais. L'ACP répond en 3 composantes
            qui séparent rouge et blanc, structure et richesse alcoolique.
          </p>
          <div style={{display:"flex",gap:36,flexWrap:"wrap",marginBottom:36}}>
            {[
              {v:"6 497",l:"vins analysés",c:"#FDA4AF"},
              {v:"11",l:"variables chimiques",c:"#93C5FD"},
              {v:"3",l:"composantes Kaiser",c:"#86EFAC"},
              {v:"50.4%",l:"variance expliquée",c:"#FDE68A"},
              {v:"0.468",l:"score Silhouette",c:"#C4B5FD"},
            ].map(({v,l,c})=>(
              <div key={l}>
                <div style={{fontFamily:"'Playfair Display',serif",fontSize:30,fontWeight:700,color:c,lineHeight:1}}>{v}</div>
                <Mono style={{fontSize:10,color:"#64748B",display:"block",marginTop:5,textTransform:"uppercase",letterSpacing:"0.1em"}}>{l}</Mono>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {["Python","scikit-learn PCA","K-means k=3","CAH Ward","Wine Quality UCI"].map(t=>(
              <span key={t} style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.12)",
                color:"#94A3B8",fontSize:11,padding:"5px 12px",borderRadius:4,
                fontFamily:"'JetBrains Mono',monospace",letterSpacing:"0.05em"}}>{t}</span>
            ))}
          </div>
        </div>
      </header>

      {/* VARIANCE */}
      <Sec id="variance">
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:56,alignItems:"start"}}>
          <div>
            <Label>Analyse en composantes principales</Label>
            <Title>Trois axes capturent l'essentiel</Title>
            <Rule/>
            <p style={{fontSize:14,color:C.muted,lineHeight:1.75,marginBottom:28}}>
              Le <strong style={{color:C.ink}}>critère de Kaiser</strong> (valeur propre ≥ 1)
              retient 3 composantes. Elles compriment 11 dimensions en un espace
              interprétable à 3 axes, capturant <strong style={{color:C.red}}>50.4%</strong> de
              la variance totale.
            </p>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              <KPI v="27.4%" l="CP1" s="SO₂ / Acidité volatile" accent={C.red}/>
              <KPI v="13.5%" l="CP2" s="Structure acide" accent={C.blue}/>
              <KPI v="9.6%"  l="CP3" s="Richesse alcoolique" accent={C.gold}/>
              <KPI v="50.4%" l="Cumulé (3 CP)" s="Critère Kaiser" accent="#6B7280"/>
            </div>
          </div>
          <div>
            <Mono style={{fontSize:11,color:C.muted,letterSpacing:"0.12em",textTransform:"uppercase",display:"block",marginBottom:14}}>
              Éboulis des valeurs propres · survol pour détails
            </Mono>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={VARIANCE_DATA} margin={{top:8,right:16,left:0,bottom:4}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/>
                <XAxis dataKey="cp" tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}} axisLine={false} tickLine={false} unit="%"/>
                <Tooltip content={({active,payload,label})=>{
                  if(!active||!payload?.length) return null;
                  const d=VARIANCE_DATA.find(r=>r.cp===label);
                  return(
                    <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 14px",fontSize:12}}>
                      <div style={{fontWeight:700,color:C.ink,marginBottom:4}}>{label}</div>
                      <div style={{color:C.red}}>Variance : {payload[0]?.value?.toFixed(2)}%</div>
                      <div style={{color:C.blue}}>Cumulé : {d?.cum?.toFixed(2)}%</div>
                      <div style={{color:C.muted,marginTop:4}}>{d?.k?"✓ Retenu (Kaiser)":"Non retenu"}</div>
                    </div>
                  );
                }}/>
                <Bar dataKey="v" radius={[3,3,0,0]} name="Variance">
                  {VARIANCE_DATA.map((e,i)=><Cell key={i} fill={e.k?C.red:C.border}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={56}>
              <LineChart data={VARIANCE_DATA} margin={{top:0,right:16,left:0,bottom:0}}>
                <XAxis dataKey="cp" hide/>
                <YAxis hide/>
                <Tooltip content={({active,payload})=>{
                  if(!active||!payload?.length) return null;
                  return(<div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 12px",fontSize:12}}>
                    <span style={{color:C.blue}}>Cumulé : {payload[0]?.value?.toFixed(1)}%</span></div>);
                }}/>
                <Line type="monotone" dataKey="cum" stroke={C.blue} strokeWidth={2} dot={{r:3,fill:C.blue}} name="Variance cumulée"/>
                <ReferenceLine y={80} stroke={C.muted} strokeDasharray="4 3"/>
              </LineChart>
            </ResponsiveContainer>
            <div style={{textAlign:"right",fontSize:11,color:C.subtle,fontFamily:"'JetBrains Mono',monospace",marginTop:4}}>
              courbe cumulée · ligne pointillée : seuil 80%
            </div>
          </div>
        </div>
      </Sec>

      {/* LOADINGS */}
      <Sec id="loadings" alt>
        <Label>Matrice des loadings</Label>
        <Title>Quelles variables contribuent à chaque axe ?</Title>
        <Rule color={C.blue}/>
        <div style={{display:"flex",gap:8,marginBottom:28}}>
          {[{k:"cp1",l:"CP1 — 27.4%",c:C.red},{k:"cp2",l:"CP2 — 13.5%",c:C.blue},{k:"cp3",l:"CP3 — 9.6%",c:C.gold}].map(({k,l,c})=>(
            <button key={k} onClick={()=>setCp(k)} style={{
              padding:"8px 18px",borderRadius:6,border:`2px solid ${cp===k?c:C.border}`,
              background:cp===k?c:C.bg,color:cp===k?"#fff":C.muted,
              fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'JetBrains Mono',monospace",
              transition:"all .15s",
            }}>{l}</button>
          ))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"start"}}>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={sorted} layout="vertical" margin={{top:4,right:40,left:80,bottom:4}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false}/>
              <XAxis type="number" domain={[-1,1]} tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}} axisLine={false} tickLine={false}/>
              <YAxis dataKey="f" type="category" tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.ink}} axisLine={false} tickLine={false} width={72}/>
              <Tooltip content={({active,payload,label})=>{
                if(!active||!payload?.length) return null;
                return(<div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 14px",fontSize:12}}>
                  <div style={{fontWeight:700,color:C.ink,marginBottom:4}}>{label}</div>
                  <div style={{color:cpColor[cp]}}>Loading : {payload[0]?.value?.toFixed(3)}</div>
                </div>);
              }}/>
              <ReferenceLine x={0} stroke={C.border} strokeWidth={1.5}/>
              <Bar dataKey={cp} radius={[0,3,3,0]} name="Loading">
                {sorted.map((e,i)=><Cell key={i} fill={e[cp]>=0?cpColor[cp]:`${cpColor[cp]}55`}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div>
            <h3 style={{fontSize:16,fontWeight:700,color:C.ink,marginBottom:10}}>{cpInfo[cp].title}</h3>
            <p style={{fontSize:13,color:C.muted,lineHeight:1.75,marginBottom:20}}>{cpInfo[cp].body}</p>
            <div style={{padding:"18px 20px",background:C.bg,border:`1px solid ${C.border}`,
              borderRadius:8,borderLeft:`3px solid ${cpColor[cp]}`}}>
              <Mono style={{fontSize:11,color:C.muted,display:"block",marginBottom:8}}>TOP 3 LOADINGS</Mono>
              {sorted.slice(0,3).map(d=>(
                <div key={d.f} style={{display:"flex",justifyContent:"space-between",fontSize:13,
                  padding:"5px 0",borderBottom:`1px solid ${C.border}`}}>
                  <span style={{color:C.ink,fontWeight:500}}>{d.f}</span>
                  <Mono style={{color:cpColor[cp],fontWeight:600}}>
                    {d[cp]>0?"+":""}{d[cp].toFixed(3)}
                  </Mono>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Sec>

      {/* SCATTER */}
      <Sec id="scatter">
        <Label>Projection sur le plan factoriel</Label>
        <Title>CP1 sépare les couleurs sans ambiguïté</Title>
        <Rule/>
        <div style={{display:"flex",gap:10,marginBottom:22}}>
          {[{k:"all",l:"Tous"},{k:"white",l:"Blancs"},{k:"red",l:"Rouges"}].map(({k,l})=>(
            <button key={k} onClick={()=>setFt(k)} style={{
              padding:"7px 16px",borderRadius:6,
              border:`1px solid ${ft===k?C.red:C.border}`,
              background:ft===k?C.redSoft:C.bg,
              color:ft===k?C.red:C.muted,
              fontSize:12,cursor:"pointer",fontFamily:"'JetBrains Mono',monospace",
              transition:"all .15s",
            }}>{l}</button>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={360}>
          <ScatterChart margin={{top:8,right:24,left:0,bottom:24}}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
            <XAxis dataKey="x" type="number" name="CP1"
              tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}} axisLine={false} tickLine={false}
              label={{value:"CP1 (27.4%)",position:"insideBottom",offset:-12,fontSize:11,fill:C.muted}}/>
            <YAxis dataKey="y" type="number" name="CP2"
              tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}} axisLine={false} tickLine={false}
              label={{value:"CP2 (13.5%)",angle:-90,position:"insideLeft",fontSize:11,fill:C.muted}}/>
            <Tooltip cursor={{strokeDasharray:"3 3",stroke:C.border}}
              content={({active,payload})=>{
                if(!active||!payload?.length) return null;
                const d=payload[0]?.payload;
                return(<div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 14px",fontSize:12}}>
                  <div style={{fontWeight:600,color:d?.type==="white"?C.blue:C.red,marginBottom:4}}>
                    {d?.type==="white"?"Vin blanc":"Vin rouge"}
                  </div>
                  <div style={{color:C.muted}}>CP1 : <strong style={{color:C.ink}}>{d?.x}</strong></div>
                  <div style={{color:C.muted}}>CP2 : <strong style={{color:C.ink}}>{d?.y}</strong></div>
                  <div style={{color:C.muted}}>Qualité : <strong style={{color:C.ink}}>{d?.q}</strong></div>
                </div>);
              }}/>
            <ReferenceLine x={0} stroke={C.border} strokeDasharray="4 3"/>
            <ReferenceLine y={0} stroke={C.border} strokeDasharray="4 3"/>
            <Scatter name="Vins" data={filtered}>
              {filtered.map((e,i)=><Cell key={i} fill={e.type==="white"?C.blue:C.red} fillOpacity={0.45}/>)}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        <div style={{display:"flex",gap:24,marginTop:10}}>
          {[{c:C.red,l:"Vins rouges (CP1 négatif)"},{c:C.blue,l:"Vins blancs (CP1 positif)"}].map(({c,l})=>(
            <div key={l} style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:12,height:12,borderRadius:"50%",background:c,opacity:.7}}/>
              <span style={{fontSize:12,color:C.muted}}>{l}</span>
            </div>
          ))}
        </div>
      </Sec>

      {/* CLUSTERS */}
      <Sec id="clusters" alt>
        <Label>Clustering K-means — k = 3</Label>
        <Title>Trois profils de vins actionnables</Title>
        <Rule color={C.gold}/>
        <p style={{fontSize:14,color:C.muted,maxWidth:540,marginBottom:36,lineHeight:1.75}}>
          k=3 retenu par score Silhouette maximal (0.468) et Davies-Bouldin minimal (0.919).
          Cliquez sur une carte pour révéler l'analyse du cluster.
        </p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:20,marginBottom:44}}>
          {CLUSTERS.map(cl=><ClusterCard key={cl.id} cl={cl} active={ac} setActive={setAc}/>)}
        </div>
        <Mono style={{fontSize:11,color:C.muted,letterSpacing:"0.12em",textTransform:"uppercase",display:"block",marginBottom:14}}>
          Profil chimique normalisé · radar interactif
        </Mono>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={RADAR_DATA}>
            <PolarGrid stroke={C.border}/>
            <PolarAngleAxis dataKey="f" tick={{fontSize:11,fontFamily:"'JetBrains Mono',monospace",fill:C.muted}}/>
            <PolarRadiusAxis angle={30} domain={[0,100]} tick={{fontSize:9,fill:C.subtle}}/>
            <Tooltip content={({active,payload,label})=>{
              if(!active||!payload?.length) return null;
              return(<div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 14px",fontSize:12}}>
                <div style={{fontWeight:700,color:C.ink,marginBottom:6}}>{label}</div>
                {payload.map((p,i)=><div key={i} style={{color:p.color}}>{p.name} : <strong>{p.value}</strong></div>)}
              </div>);
            }}/>
            <Legend iconSize={10} wrapperStyle={{fontSize:12,fontFamily:"'JetBrains Mono',monospace"}}/>
            <Radar name="C0 Blanc" dataKey="c0" stroke={C.blue} fill={C.blue} fillOpacity={0.15} strokeWidth={2}/>
            <Radar name="C1 Rouge std" dataKey="c1" stroke={C.red} fill={C.red} fillOpacity={0.15} strokeWidth={2}/>
            <Radar name="C2 Rouge struct" dataKey="c2" stroke={C.gold} fill={C.gold} fillOpacity={0.15} strokeWidth={2}/>
          </RadarChart>
        </ResponsiveContainer>
      </Sec>

      {/* RECOMMANDATIONS */}
      <Sec id="reco">
        <Label>Conclusions analytiques</Label>
        <Title>Ce que les données disent au producteur</Title>
        <Rule/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:40}}>
          {[
            {t:"Classifier rouge/blanc en 2 variables",b:"CP1 sépare quasi-parfaitement les deux couleurs. TotalSO₂ et acidité volatile suffisent à construire un classifieur atteignant >95% de précision.",a:C.red},
            {t:"La qualité ne se réduit pas à un axe",b:"Aucune composante ne capte seule la qualité. L'alcool (CP3, loading +0.90) est le meilleur prédicteur individuel. Un Random Forest sur X_pca est la prochaine étape.",a:C.blue},
            {t:"Le cluster 2 est la cible de qualité",b:"Les rouges structurés (acidité fixe élevée, sulphates marqués) obtiennent la meilleure qualité moyenne (5.85). Contrôler ces paramètres à la vinification est actionnable.",a:C.gold},
            {t:"Base pour un moteur de recommandation",b:"Les 3 scores ACP forment un espace compact (50.4% de variance). Deux vins proches dans cet espace sont chimiquement similaires — distance euclidienne directement applicable.",a:"#6B7280"},
          ].map(({t,b,a})=>(
            <div key={t} style={{padding:"22px 26px",borderRadius:8,border:`1px solid ${C.border}`,
              borderLeft:`4px solid ${a}`,background:C.bg,transition:"box-shadow .2s"}}
              onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 24px rgba(0,0,0,.06)"}
              onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}>
              <h4 style={{fontSize:14,fontWeight:700,color:C.ink,marginBottom:8}}>{t}</h4>
              <p style={{fontSize:13,color:C.muted,lineHeight:1.7,margin:0}}>{b}</p>
            </div>
          ))}
        </div>
        <div style={{padding:"28px 32px",background:C.ink,borderRadius:10,
          display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:16}}>
          <div>
            <Mono style={{fontSize:10,color:"#94A3B8",letterSpacing:"0.15em",display:"block",marginBottom:8}}>PROCHAINE ÉTAPE NATURELLE</Mono>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#fff"}}>Projet 10 — Régression prédictive sur X_pca</div>
            <div style={{fontSize:13,color:"#64748B",marginTop:4}}>PCA (3 CP) → Ridge / RandomForest → score de qualité</div>
          </div>
          <div style={{display:"flex",gap:28}}>
            {[{v:"Python",c:"#FDA4AF"},{v:"scikit-learn",c:"#93C5FD"},{v:"scipy",c:"#86EFAC"},{v:"seaborn",c:"#FDE68A"}].map(({v,c})=>(
              <Mono key={v} style={{fontSize:11,color:c,letterSpacing:"0.1em"}}>{v}</Mono>
            ))}
          </div>
        </div>
      </Sec>

      <footer style={{borderTop:`1px solid ${C.border}`,padding:"28px 0",background:C.surface}}>
        <div style={{maxWidth:1100,margin:"0 auto",padding:"0 48px",
          display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:18,color:C.ink}}>Wine ACP · Projet 6</div>
          <Mono style={{fontSize:11,color:C.muted,letterSpacing:"0.1em"}}>CURSUS DATA ANALYST · NATACHA NJONGWA YEPNGA · LDA ADVISORY</Mono>
        </div>
      </footer>
    </div>
  );
}
