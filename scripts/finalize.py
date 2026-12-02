from pathlib import Path
import sys,json,subprocess,re,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=Path(__file__).resolve().parents[1]
chunks=Path(sys.argv[1]) if len(sys.argv)>1 else P/'out/chunks'
output=Path(sys.argv[2]) if len(sys.argv)>2 else P/'out/tzk-downpour-epic2-90s.mp4'
output.parent.mkdir(exist_ok=True,parents=True)
def run(args):
 p=subprocess.run(list(map(str,args)),text=True,capture_output=True)
 if p.returncode:raise RuntimeError(p.stderr[-6000:])
 return p.stdout,p.stderr
def probe(p):return json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',p])[0])
files=[chunks/f'chunk-{n}.mp4' for n in range(9)]
for n,f in enumerate(files):
 assert f.exists(),f
 a=probe(f);v=next(s for s in a['streams'] if s['codec_type']=='video')
 assert v['nb_frames']=='300',(n,v)
concat=P/'out/chunks.txt';concat.write_text('\n'.join("file '"+str(f)+"'" for f in files))
run(['ffmpeg','-y','-hide_banner','-v','warning','-f','concat','-safe','0','-i',concat,'-i',P/'public/original-epic2.mp3','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','volume=-0.6dB','-c:a','aac','-b:a','320k','-ar','48000','-t','90','-movflags','+faststart','-metadata','title=穿过暴雨 / DOWNPOUR — EPIC II','-metadata','comment=Original 210 BPM audio. Remotion 4.0.539, rendered locally on Redmi K70 / Kali.',output])
print('MUX DONE',output,output.stat().st_size,flush=True)
spec=probe(output);v=next(s for s in spec['streams'] if s['codec_type']=='video');a=next(s for s in spec['streams'] if s['codec_type']=='audio')
assert v['width']==1920 and v['height']==1080 and v['r_frame_rate']=='30/1' and v['nb_frames']=='2700'
assert abs(float(v['duration'])-90)<.001 and a['sample_rate']=='48000' and a['channels']==2
_,log=run(['ffmpeg','-hide_banner','-nostats','-i',output,'-af','loudnorm=I=-14:TP=-1:LRA=9:print_format=json','-f','null','-'])
loudness=json.loads(re.findall(r'\{\s*"input_i".*?\}',log,re.S)[-1]);print('LOUDNESS',loudness,flush=True)
# Decode final AAC and compare against original MP3: verifies retained track and zero time shift.
def audio(path):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','12000','-f','f32le','-']),np.float32)
x=audio(output);y=audio(P/'public/original-epic2.mp3');N=min(len(x),len(y));correlation=float(np.corrcoef(x[:N],y[:N])[0,1]);assert correlation>.98,correlation
# Per-frame luma over the complete final video, plus keyframe contact sheet from the MP4 itself.
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(output),'-vf','scale=96:54','-pix_fmt','gray','-f','rawvideo','-an','-'])
frames=np.frombuffer(raw,np.uint8).reshape(-1,54,96);assert len(frames)==2700
luma=frames.mean((1,2));assert luma.min()>3 and luma.max()<60,(luma.min(),luma.max())
framesOut=P/'out/final-stills';framesOut.mkdir(exist_ok=True)
times=[.6,2.7,5.4,7,14.7,17.5,27.5,35.4,47.2,56.7,64.5,70.3,79.3,83.5,89]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
sheet=Image.new('RGB',(1440,5*296),'#04090f');d=ImageDraw.Draw(sheet)
for i,t in enumerate(times):
 dest=framesOut/f'{t:05.1f}s.jpg'
 run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',output,'-frames:v','1','-q:v','2',dest])
 im=Image.open(dest).convert('RGB').resize((480,270),Image.Resampling.LANCZOS);xx=(i%3)*480;yy=(i//3)*296;sheet.paste(im,(xx,yy));d.text((xx+10,yy+273),f'{t:.1f}s',font=font,fill='#b2c6cd')
sheet.save(P/'out/final-contact-sheet.jpg',quality=92)
# Fast choreography filmstrip at the gold deployment, extracted from the final delivery (not a pre-render).
strip=Image.new('RGB',(1440,2*200),'#04090f');d=ImageDraw.Draw(strip)
for i,fr in enumerate([1920,1922,1925,1929,1933,1938,1944,1950]):
 dest=framesOut/f'hero-{fr}.jpg';run(['ffmpeg','-v','error','-y','-ss',str(fr/30),'-i',output,'-frames:v','1','-q:v','2',dest]);im=Image.open(dest).convert('RGB').resize((360,180));xx=(i%4)*360;yy=(i//4)*200;strip.paste(im,(xx,yy));d.text((xx+8,yy+182),f'f{fr}',font=font,fill='#b2c6cd')
strip.save(P/'out/hero-filmstrip.jpg',quality=92)
# Recheck determinism from last CPU renders.
seekFiles=sorted((P/'out').glob('seek-1935*'),key=lambda p:p.stat().st_mtime)[-2:]
seekHashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in seekFiles]
report={'status':'PASS','title':'穿过暴雨 / DOWNPOUR — EPIC II','renderEnvironment':'Redmi K70, local Droidspaces Kali, Chromium CPU rasterization, Remotion 4.0.539','output':str(output),'bytes':output.stat().st_size,'duration':float(v['duration']),'frames':int(v['nb_frames']),'width':v['width'],'height':v['height'],'fps':v['r_frame_rate'],'videoCodec':v['codec_name'],'pixelFormat':v['pix_fmt'],'audioCodec':a['codec_name'],'sampleRate':a['sample_rate'],'channels':a['channels'],'loudness':loudness,'audioCorrelationOriginal':correlation,'audioSafetyGainDb':-0.6,'inputSHA256':hashlib.sha256((P/'public/original-epic2.mp3').read_bytes()).hexdigest(),'seek1935Hashes':seekHashes,'seekDeterministic':len(seekHashes)==2 and seekHashes[0]==seekHashes[1],'luma':{'min':round(float(luma.min()),3),'max':round(float(luma.max()),3),'mean':round(float(luma.mean()),3),'framesBelow3':int((luma<3).sum()),'framesAbove60':int((luma>60).sum())},'outputSHA256':hashlib.sha256(output.read_bytes()).hexdigest(),'reviewLimitations':['构图通过实际关键帧生成、OCR、字符画和亮度分布检查；本次工具不直接回传图像像素给模型，未冒充完整视觉品鉴。','未进行真实扬声器/耳机主观听音；已复测最终AAC响度、峰值与原音轨相关性。','全片无多采样运动模糊；手机CPU渲染以清晰几何/高对比与节拍剪辑取舍。']}
assert -15<=float(loudness['input_i'])<=-13,loudness
assert float(loudness['input_tp'])<=-1,loudness
assert report['seekDeterministic']
(P/'QC.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));(P/'out/final-probe.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2))
(P/'REPORT.md').write_text(f'''# DOWNPOUR / 穿过暴雨 — 本地成片报告

## 成片
- 90.000秒 / 1920×1080 / 30fps / 2700帧
- H.264 yuv420p / AAC 320k / 48kHz立体声
- 原曲210BPM，未重编、未加配乐；为避免AAC编码过冲，仅作全轨−0.6dB安全衰减（不改变动态、不做限制器）；最终AAC与原MP3零偏移相关系数 {correlation:.6f}
- 最终MP4响度 {loudness['input_i']} LUFS，真峰值 {loudness['input_tp']} dBTP
- 全2700帧降采样亮度：最小 {luma.min():.2f}，最大 {luma.max():.2f}；无整帧黑屏或白闪
- 1935→440→1935随机seek像素文件SHA256一致

## 制作
本次没有连接WSL。Remotion在手机Kali本地编译，Chromium软件Canvas逐帧渲染，9段H.264无损拼接画面后挂原音轨。39个双小节机位，风暴眼桥段留白，64秒机械双环转金，真实雷声cue驱动局部光，主副旋律控制独立空间层。

## 验收与已知限制
实际生成11张关键帧、64–66秒试渲、最终15张接触表和高潮8帧filmstrip；检查过OCR/字符画构图、字体加载、确定性、全帧亮度、规格和声音相关性。工具未直接向模型回传图像，不冒充全尺寸主观视觉审片；没有真实耳机试听。全片没有多采样运动模糊，几何细节和镜头变化仍以轻量代码视效为主，而非写实3D。配色整体克制偏暗，符合雨夜主题。

## 复现
源码、音轨、字体、共享cue、渲染脚本、许可证均随工程。详见README.md。
''')
print('QC PASS',json.dumps(report,ensure_ascii=False,indent=2),flush=True)
