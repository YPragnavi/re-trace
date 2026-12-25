from pathlib import Path
import json,zipfile,shutil,sys,re
project=Path('..').resolve()
sys.path.insert(0,str(project))
from backend.catalog import catalog
import networkx
assets=Path('assets')
shutil.copytree(project/'frontend/dist',assets,dirs_exist_ok=True)
for name in ['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','pyodide-lock.json','python_stdlib.zip']:
 shutil.copy('node_modules/pyodide/'+name,assets/name)
with zipfile.ZipFile(assets/'engine.zip','w',zipfile.ZIP_DEFLATED) as z:
 nx=Path(networkx.__file__).parent
 for f in nx.rglob('*.py'):
  if 'tests' not in f.parts:z.write(f,f.relative_to(nx.parent).as_posix())
 z.writestr('backend/__init__.py','')
 z.writestr('catalog.json',json.dumps(catalog))
 for f in (project/'exhibits').glob('*'):z.write(f,'exhibits/'+f.name)
 for f in (project/'backend').glob('*.py'):
  src=f.read_text('utf8')
  if f.name=='catalog.py':
   src="""import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'catalog.json').read_text())
patterns=catalog['patterns']
digest=catalog['hash']
cases=catalog['cases']
index={c['Test ID']:c for c in cases}
"""
  if f.name=='main.py':
   src='import json,uuid,os\nfrom datetime import datetime,timezone\n'+src[src.index('from .catalog'):src.index('app = FastAPI')]+src[src.index('version = sha256'):src.index('class Job')]+src[src.index('# Independent decision'):src.index('def connect():')]
   src+=Path('adapter.py').read_text('utf8')
  if f.name=='raw.py':
   src=src[:src.index('from pydantic')]+"""from .language import concepts,compare
from .rules import analyze
from dataclasses import dataclass
HTTPException=ValueError
@dataclass
class Exhibit:
    kind:str
    text:str
    image:str=''
    reference:str=''
    manual:str=''
@dataclass
class Submission:
    items:list
"""+src[src.index('def digest('):]
   src=re.sub('(?m)^@api.*$','',src)
  z.writestr('backend/'+f.name,src)
for f in ['bridge.js','engine.js','phone.css']:
 shutil.copy(f,assets/f)
idx=assets/'index.html'
idx.write_text(idx.read_text('utf8').replace('</head>','<link rel="stylesheet" href="/phone.css"><script src="/bridge.js"></script></head>').replace('<div id="root"></div>','<div id="root"><div class="boot"><b>RE:TRACE</b><p>Loading offline laboratory…</p></div></div>'),'utf8')
for f in (assets/'assets').glob('index-*.js'):
 f.write_text(f.read_text('utf8').replace('Logs persist in SQLite','Logs persist on this device'),'utf8')

