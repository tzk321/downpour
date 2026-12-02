import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame,delayRender,continueRender,cancelRender} from 'remotion';
import {World,clamp,ease,BAR} from './World';

let fontPromise:Promise<unknown>|null=null;
function loadFonts(){
 if(!fontPromise)fontPromise=Promise.all([
  ['Storm Sans','fonts/DejaVuSans.ttf','400'],['Storm Sans','fonts/DejaVuSans-Bold.ttf','700'],['Storm SC','fonts/StormSC.woff2','700']
 ].map(async([family,file,weight])=>{const face=new FontFace(family,`url("${staticFile(file)}")`,{weight});await face.load();document.fonts.add(face);return face;}));
 return fontPromise;
}
const chapterList=[
 {at:0,n:'01',cn:'风起',en:'PRESSURE'},
 {at:12*BAR,n:'02',cn:'入夜',en:'INTO THE STORM'},
 {at:24*BAR,n:'03',cn:'失重',en:'NO GRAVITY'},
 {at:40*BAR,n:'04',cn:'风暴眼',en:'THE EYE'},
 {at:48*BAR,n:'05',cn:'逆流',en:'AGAINST THE CURRENT'},
 {at:56*BAR,n:'06',cn:'向光而行',en:'BREAK THROUGH'},
 {at:68*BAR,n:'07',cn:'穿过暴雨',en:'BEYOND THE STORM'},
 {at:76*BAR,n:'08',cn:'终章',en:'AFTERGLOW'}
];
export const Film:React.FC=()=>{
 const frame=useCurrentFrame(),t=frame/30;
 const[handle]=useState(()=>delayRender('Load bundled OFL fonts'));
 useEffect(()=>{loadFonts().then(()=>continueRender(handle)).catch(cancelRender);},[handle]);
 const chapter=chapterList.filter(c=>c.at<=t).at(-1)!;
 const age=t-chapter.at;
 const appear=ease(age/.48),exit=1-ease((age-2.3)/.5),chapterOpacity=appear*exit;
 const warm=t>=64&&t<86.857;
 const accent=warm?'#edbd8d':'#8adbd7';
 const titleOpacity=t<4.4?ease((t-.12)/.48)*(1-ease((t-3.7)/.7)):0;
 const ending=t>=86.857,endingIn=ease((t-86.857)/.75);
 return <AbsoluteFill style={{backgroundColor:'#050a11',fontFamily:'Storm Sans',color:'#e6ede9',overflow:'hidden'}}>
  <World frame={frame}/>
  <Audio src={staticFile('original-epic2.mp3')} volume={1}/>
  <div style={{position:'absolute',left:90,right:90,top:65,display:'flex',justifyContent:'space-between',fontSize:16,letterSpacing:3,color:'#aab9c0',opacity:.72}}>
   <span><b style={{color:accent}}>TZK</b><span style={{marginLeft:28,opacity:.55}}>ORIGINAL SOUND / VISUAL STUDY</span></span>
   <span style={{fontSize:14,letterSpacing:2}}>DOWNPOUR — EPIC II</span>
  </div>
  {titleOpacity>0&&<div style={{position:'absolute',left:135,top:295,opacity:titleOpacity,transform:`translateY(${(1-titleOpacity)*20}px)`}}>
   <div style={{fontSize:16,letterSpacing:7,color:accent,marginBottom:24}}>A FILM IN THE RAIN</div>
   <div style={{fontSize:142,lineHeight:.91,letterSpacing:-9,fontWeight:700}}>DOWN<br/>POUR<span style={{color:accent}}>.</span></div>
   <div style={{display:'flex',alignItems:'center',gap:25,marginTop:34}}><span style={{width:50,height:1,background:accent}}/><span style={{fontFamily:'Storm SC',fontSize:30,letterSpacing:12}}>穿过暴雨</span></div>
   <div style={{fontSize:13,letterSpacing:3,marginTop:28,color:'#7f919e'}}>ORIGINAL C / EPIC II · 90 SECONDS</div>
  </div>}
  {!ending&&t>4.5&&chapterOpacity>.002&&<div style={{position:'absolute',left:120,bottom:205,opacity:chapterOpacity,transform:`translateX(${(1-appear)*-30}px)`}}>
   <div style={{display:'flex',alignItems:'center',gap:20,marginBottom:20}}><span style={{fontSize:15,letterSpacing:3,color:accent}}>{chapter.n} /</span><span style={{width:70*appear,height:1,background:accent,opacity:.7}}/></div>
   <div style={{fontFamily:'Storm SC',fontSize:52,letterSpacing:12,lineHeight:1.15,marginBottom:18}}>{chapter.cn}</div>
   <div style={{fontSize:14,letterSpacing:4.5,color:'#9bb0bb'}}>{chapter.en}</div>
  </div>}
  {warm&&t<66.4&&<div style={{position:'absolute',right:120,bottom:203,textAlign:'right',opacity:ease((t-64)/.25)*(1-ease((t-65.9)/.5))}}>
   <div style={{fontSize:12,letterSpacing:4,color:accent}}>TWO VOICES / ONE STORM</div>
   <div style={{height:2,width:135,background:accent,marginTop:20,marginLeft:'auto'}}/>
  </div>}
  {ending&&<div style={{position:'absolute',inset:0,textAlign:'center',opacity:endingIn,transform:`translateY(${(1-endingIn)*18}px)`}}>
   <div style={{marginTop:520,fontFamily:'Storm SC',fontWeight:700,fontSize:66,letterSpacing:24,paddingLeft:24}}>穿过暴雨</div>
   <div style={{fontSize:17,letterSpacing:12,marginTop:24,color:'#a4c4c9',paddingLeft:12}}>DOWNPOUR</div>
   <div style={{width:50,height:1,margin:'34px auto',background:'#a5c6c8',opacity:.6}}/>
   <div style={{fontSize:13,letterSpacing:3,color:'#7d939f'}}>TZK / ORIGINAL C · EPIC II</div>
  </div>}
  <div style={{position:'absolute',left:90,right:90,bottom:64,display:'flex',justifyContent:'space-between',alignItems:'end',opacity:.6}}>
   <div style={{display:'flex',alignItems:'center',gap:22,fontSize:12,letterSpacing:3,color:'#90a6b1'}}><span style={{color:accent}}>{chapter.n}</span><span>{chapter.en}</span></div>
   <div style={{width:260,height:1,background:'#28404d',position:'relative'}}><div style={{position:'absolute',height:1,width:`${t/90*100}%`,background:accent}}/>{chapterList.map(c=><i key={c.n} style={{position:'absolute',left:`${c.at/90*100}%`,width:1,height:5,bottom:-2,background:'#4e6b77'}}/>)}</div>
   <div style={{fontSize:11,letterSpacing:3,color:'#90a6b1'}}>90″ / 210 BPM</div>
  </div>
 </AbsoluteFill>;
};
