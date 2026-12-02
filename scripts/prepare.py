from pathlib import Path
import json,subprocess,hashlib
import numpy as np
from fontTools import subset
P=Path(__file__).resolve().parents[1]
text='穿过暴雨风起入夜失重风暴眼逆流向光而行原声原创音乐影像终章'
fonts=P/'public/fonts';fonts.mkdir(exist_ok=True)
options=subset.Options(); options.font_number=2;options.flavor='woff2'
font=subset.load_font('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',options)
ss=subset.Subsetter(options=options);ss.populate(text=text);ss.subset(font)
subset.save_font(font,str(fonts/'StormSC.woff2'),options)
import shutil
shutil.copy('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',fonts/'DejaVuSans.ttf')
shutil.copy('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',fonts/'DejaVuSans-Bold.ttf')
x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(P/'public/original-epic2.mp3'),'-ac','1','-ar','12000','-f','f32le','-']),np.float32)
features=[]
for i in range(2700):
 a=max(0,int(i/30*12000)-512);seg=x[a:a+1024]
 if len(seg)<1024:seg=np.pad(seg,(0,1024-len(seg)))
 s=np.abs(np.fft.rfft(seg*np.hanning(1024)));freq=np.fft.rfftfreq(1024,1/12000)
 features.append([np.sqrt(np.mean(seg*seg)),np.sqrt(np.mean(s[(freq>35)&(freq<180)]**2)),np.sqrt(np.mean(s[(freq>300)&(freq<2300)]**2))])
f=np.array(features)
for k in range(3):f[:,k]=np.clip(f[:,k]/np.percentile(f[:,k],93),0,1.3)
# Low pass the measured control signal; it drives lighting, not a decorative equalizer.
f=(f+np.roll(f,1,axis=0)+np.roll(f,-1,axis=0))/3
weather=json.loads(Path('/root/downpour90-v3/continuous-rain-branch/QC.json').read_text())
lead=json.loads(Path('/root/downpour90-v3/original-C-add-only/original-score.json').read_text())
reply=json.loads(Path('/root/downpour90-v3/original-C-add-only/QC.json').read_text())['only_additive_melody_score']
data={'fps':30,'bpm':210,'bar':8/7,'audioSHA256':hashlib.sha256((P/'public/original-epic2.mp3').read_bytes()).hexdigest(),'features':np.round(f,3).tolist(),'thunder':[e['at'] for e in weather['same_thunder_cues']],'lead':[{k:e[k] for k in ['at','dur','freq']} for e in lead],'reply':[{k:e[k] for k in ['at','dur','freq']} for e in reply]}
(P/'src/audio-data.json').write_text(json.dumps(data,separators=(',',':')))
(P/'cues.json').write_text(json.dumps({k:v for k,v in data.items() if k!='features'},indent=2))
print('PREPARED',len(lead),'lead cues',len(reply),'reply cues',f.shape,flush=True)
