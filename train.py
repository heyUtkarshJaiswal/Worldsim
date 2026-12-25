import json, math, subprocess
from collections import defaultdict
from pathlib import Path

def collect(start,n):
    code=f"""import {{experience}} from './docs/engine.js';
    console.log(JSON.stringify(Array.from({{length:{n}}},(_,i)=>experience({start}+i)).flat()))"""
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))

train=collect(1,80)
valid=collect(101,12)
test=collect(151,12)
counts=defaultdict(lambda:[1]*6)
def outcome(row):
    return 2*(row[-2]+1)+int(row[-1]>0)
def loss(rows):
    return sum(-math.log(model[row[4]][outcome(row)]) for row in rows)/len(rows)
curve=[]
for i,row in enumerate(train,1):
    counts[row[4]][outcome(row)]+=1
    if i%3000==0:
        model={k:[n/sum(v) for n in v] for k,v in counts.items()}
        curve.append([i,loss(train[:i]),loss(valid)])
print(curve,loss(test))
Path('docs/model.json').write_text(json.dumps(dict(model=model,curve=curve,test=loss(test),
    parity={k:v.index(max(v)) for k,v in model.items()}),indent=2))
