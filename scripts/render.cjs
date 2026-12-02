const path=require('path'),fs=require('fs'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const resolve=(name)=>require(require.resolve(name,{paths:[root,path.join(root,'node_modules/.pnpm/node_modules'),'/root/remotion-test/node_modules/.pnpm/node_modules']}));
const {bundle}=resolve('@remotion/bundler');
const {openBrowser,selectComposition,renderStill,renderMedia}=resolve('@remotion/renderer');
const mode=process.argv[2]||'stills';
const temp=process.env.TMPDIR||'/dev/shm/tzk-storm-remotion';fs.mkdirSync(temp,{recursive:true});process.env.TMPDIR=temp;
const browserExecutable=process.env.CHROME_BIN||path.join(root,'scripts/chromium-cpu.sh');
let browser;
(async()=>{
 process.chdir(root);
 console.log(new Date().toISOString(),'BUNDLE',mode);
 const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),outDir:path.join(root,'out/bundle'),publicDir:path.join(root,'public'),enableCaching:true,onProgress:(p)=>{if(p===100)console.log('BUNDLE DONE')}});
 browser=await openBrowser('chrome',{browserExecutable,chromiumOptions:{},logLevel:'error'});
 const common={serveUrl,puppeteerInstance:browser,browserExecutable,chromiumOptions:{},logLevel:'error',timeoutInMilliseconds:120000};
 const composition=await selectComposition({...common,id:'DownpourEpicII'});
 console.log('COMPOSITION',composition.width,composition.height,composition.fps,composition.durationInFrames);
 if(mode==='stills'){
  const frames=[18,80,210,440,825,1415,1700,1935,2150,2380,2670];
  for(const frame of frames){const output=path.join(root,'out/stills',`${String(frame).padStart(4,'0')}.png`);await renderStill({...common,composition,frame,output,imageFormat:'png'});console.log('STILL',frame,output);}
  for(const frame of [1935,440,1935]){const output=path.join(root,'out',`seek-${frame}-${Date.now()}.png`);await renderStill({...common,composition,frame,output});console.log('SEEK',frame,crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex'));}
 }else if(mode==='smoke'){
  let last=-1;await renderMedia({...common,composition,frameRange:[1920,1979],outputLocation:path.join(root,'out/smoke.mp4'),codec:'h264',muted:true,scale:.5,crf:21,x264Preset:'ultrafast',concurrency:2,onProgress:p=>{const n=Math.floor(p.renderedFrames/10);if(n!==last){last=n;console.log('SMOKE',p.renderedFrames)}}});
  console.log('SMOKE PASS');
 }else if(mode==='full'){
  // Per-frame JPEG dumps never accumulate: Remotion streams encoding into chunk files.
  // Nine short chunks bound temp storage and preserve restartability on a phone.
  const count=9,size=300;
  const dest=process.env.OUT_DIR||path.join(root,'out/chunks');fs.mkdirSync(dest,{recursive:true});
  for(let n=0;n<count;n++){
   const outputLocation=path.join(dest,`chunk-${n}.mp4`);
   if(fs.existsSync(outputLocation)&&fs.existsSync(outputLocation+'.done')){console.log('SKIP',n);continue;}
   const start=n*size,end=Math.min(2699,(n+1)*size-1);let last=-1,begin=Date.now();
   console.log('CHUNK START',n,start,end);
   await renderMedia({...common,composition,frameRange:[start,end],outputLocation,codec:'h264',muted:true,imageFormat:'jpeg',jpegQuality:94,crf:19,x264Preset:'veryfast',pixelFormat:'yuv420p',colorSpace:'bt709',concurrency:2,onProgress:p=>{const q=Math.floor(p.renderedFrames/30);if(q!==last){last=q;console.log('PROGRESS',n,p.renderedFrames,p.encodedFrames,`${Math.round((Date.now()-begin)/1000)}s`);}}});
   fs.writeFileSync(outputLocation+'.done',String(Date.now()));console.log('CHUNK DONE',n,fs.statSync(outputLocation).size);
  }
  console.log('ALL CHUNKS DONE');
 }
})().catch(e=>{console.error(e.stack||e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close({silent:true});});
