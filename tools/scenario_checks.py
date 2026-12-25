"""Run from the project root. Supply the previous Workbook-run.json to check equality."""
from backend.main import execute,cases,patterns
from backend.raw import demo,investigate,Submission,Exhibit
from pathlib import Path
from copy import deepcopy
import json,csv,sys
out=Path('..')
def write(name,x):
 (out/name).write_text(json.dumps(x,indent=2,ensure_ascii=False),encoding='utf8')
baseline=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
rows=json.loads(json.dumps([execute(c) | {'expected':c['Expected output']} for c in cases]))
assert len(patterns)==106 and len(rows)==354
assert rows==baseline['results']
assert sum(r['status']=='Pass' for r in rows)==347
assert sum(bool(r.get('supplement',{}).get('verified')) for r in rows)==7
mapped={r['id']:r for r in rows}
catalog={c['Test ID']:c for c in cases}
choices=json.loads(Path('frontend/src/choices.json').read_text('utf8'))
raw=demo()
def analyze(items):
 return investigate(Submission(items=items))
with (out/'Scenario-coverage.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['Library','Scenario','Type','Test','Workbook row','Handler','Method','Result','Original status','Supplement verified','Source','Inputs'])
 def workbook(group,title,key):
  r=mapped[key];c=catalog[key]
  w.writerow([group,title,c['Type'],key,c['row'],r['handler'],r['analysis']['method'],(r['actual'] or {}).get('decision'),r['status'],r.get('supplement',{}).get('verified',''),r['source'],', '.join(c['input'].get('observations',c['input']))])
 for group,options in choices.items():
  for title,key,note in options:
   if title=='Normal high-value transactions':
    w.writerow([group,title,'Scaled custom',key,catalog[key]['row'],mapped[key]['handler'],'Ratio','See Scenario-mutations.json','Custom','','P-068','50000 median, 55000 observed'])
    continue
   if isinstance(key,str) and key!='benign':workbook(group,title,key);continue
   items=[raw[i] for i in key] if key!='benign' else [Exhibit(kind='SMS',text='Your train ticket is confirmed'),Exhibit(kind='Chat',text='మీ రైలు టికెట్ నిర్ధారించబడింది')]
   a=analyze(items)
   assert a['rows']
   ids=sorted({p['pattern'] for v in a['rows'] for p in v['rules']}|{p['pattern'] for p in a['fanIn']})
   w.writerow([group,title,'Evidence','','','backend.raw.investigate','; '.join(ids) or 'Direct artifact analysis',str(a['reportedTotals'])+' / '+str(len(a['links']))+' links','Executed','','Synthetic',str(key)])
 for c in cases:workbook('Advanced',c['Scenario'],c['Test ID'])
tests=[]
for key,patch,decision in [('P-001-P',{'asks_secret':False},'No match'),('P-001-N',{'asks_secret':True,'verified':False},'Review signal'),('P-068-P',{'observed':999},'Below experimental threshold'),('P-068-P',{'observed':1000},'Review deviation'),('P-068-E',{'historical_median':500},'Review deviation'),('P-068-N',{'historical_median':50000,'observed':55000},'Below experimental threshold'),('P-098-P',{'candidate_text':'abd'},'Different bytes')]:
 c=catalog[key];f=deepcopy(c['input']);f['observations'].update(patch)
 r=execute(c,f)
 assert r['edited'] and r['actual']['decision']==decision
 tests.append(dict(id=key,original=c['input'],changes=patch,before=mapped[key]['actual'],after=r['actual'],conditions=r['analysis']['conditions'],calculations=r['analysis']['calculations']))
def brief(a):
 return dict(exposure=a['reportedTotals'],recipients=[x for x in a['links'] if x['method']=='Shared recipient'],hypotheses=[x['mechanism'] for x in a['incidents']],conflicts=a['conflicts'],integrity=[x['state'] for x in a['integrity']])
before=brief(analyze(raw))
for i,old,new in [(6,'AC77','AC98'),(6,'7,500','7,400'),(1,'09:05','09:10'),(0,raw[0].text,'Travel reminder'),(3,'AC78','AC77')]:
 items=deepcopy(raw);items[i].text=items[i].text.replace(old,new)
 after=brief(analyze(items))
 assert after['integrity'][i]=='Mismatch'
 if new=='AC98':assert not after['recipients'] and before['recipients']
 if new=='7,400':assert float(after['exposure']['INR'])==19900
 if i in (0,1):assert before['hypotheses']!=after['hypotheses']
 if i==3:assert not after['conflicts']
 tests.append(dict(record=i+1,old=old,new=new,before=before,after=after))
write('Scenario-mutations.json',tests)
write('Baseline-comparison.json',dict(comparison='Full equality with supplied previous execution including traces and supplements',cases=[dict(id=r['id'],equal=r==old,status=r['status'],supplement='supplement' in r) for r,old in zip(rows,baseline['results'])]))
print('All cases equal',len(rows),'curated',sum(map(len,choices.values())),'mutations',len(tests))
