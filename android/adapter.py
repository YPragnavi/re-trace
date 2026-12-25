from . import raw
from dataclasses import asdict
def handle(path,body):
    if path=='/api/catalog':value={**catalog,'engine':version}
    elif path=='/api/raw/demo':value=[asdict(e) for e in raw.demo()]
    elif path.startswith('/api/inspect/'):value=execute(index[path.split('/')[-1]])
    else:
        j=json.loads(body)
        if path=='/api/raw/investigate':
            if not 1<=len(j['items'])<=32 or any(len(v['text'])>16000 for v in j['items']):raise ValueError('Artifact limit exceeded')
            value=raw.investigate(raw.Submission([raw.Exhibit(**{k:w for k,w in v.items() if k!='name'}) for v in j['items']]))
        elif path=='/api/run':
            scope=j['scope'];key=j.get('key','')
            group=[c for c in cases if scope=='suite' or c['Category' if scope=='lab' else 'Test ID']==key]
            if not group:raise ValueError('Unknown selection')
            value=dict(scope=scope,key=key,id=str(uuid.uuid4()),stamp=datetime.now(timezone.utc).isoformat(),results=[execute(c,j.get('fixture') if scope=='case' else None) for c in group])
        else:raise ValueError('Unknown operation')
    return json.dumps(value,ensure_ascii=False)


