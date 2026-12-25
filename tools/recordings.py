"""Encode frame timestamps from tools/visual.cjs --record using local ffmpeg."""
from pathlib import Path
import sys,json,subprocess
base=Path('../../work/capture').resolve()
dest=Path('../Recordings').resolve()
dest.mkdir(exist_ok=True)
encoder=sys.argv[1] if len(sys.argv)>1 else 'ffmpeg'
if len(sys.argv)>1:encoder=str(Path(encoder).resolve())
for f in sorted(base.glob('[0-9][0-9]-*.json')):
    out=dest/(f.stem+'.mp4')
    if out.exists() and out.stat().st_size>0 and out.stat().st_mtime>f.stat().st_mtime:continue
    frames=json.loads(f.read_text())
    manifest=''
    for i,x in enumerate(frames):
        dt=max(.033,frames[i+1]['t']-x['t']) if i+1<len(frames) else .65
        manifest+='file '+x['name']+'\nduration '+str(dt)+'\n'
    listing=f.with_suffix('.txt')
    listing.write_text(manifest+'file '+frames[-1]['name']+'\n')
    subprocess.run([encoder,'-nostdin','-loglevel','error','-y','-f','concat','-i',listing.name,'-vf','fps=15,format=yuv420p','-vcodec','libx264','-threads','2','-preset','veryfast','-crf','19','-movflags','+faststart',str(out)],cwd=base,check=True)
    print(f.stem,len(frames),round(frames[-1]['t']-frames[0]['t']+.65,2))
