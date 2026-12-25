import json, random, statistics
from pathlib import Path

rows = json.loads(Path('docs/results.json').read_text())['rows']
def scores(i):
    return [int(a['status']=='Delivered') for a in rows[i::7]]

rng = random.Random(42)
diff = [x-y for x,y in zip(scores(2),scores(1))]
samples = sorted(sum(diff[i::40]) for i in range(40))
boot = sorted(sum(rng.choices(samples,k=40))/3.2 for _ in range(10000))
print('Paired difference, percentage points and 95% seed bootstrap interval',
      sum(samples)/3.2, boot[250], boot[9749])
for i in range(7):
    data = rows[i::7]
    print(i, sum(scores(i)), sum(a['status']=='Collision' for a in data),
          statistics.mean(a['ticks'] for a in data if a['efficiency']),
          statistics.mean(a['ms'] for a in data))

names = ['Reactive','A*','Model H5','H5 + hold','H2','H8','H5 no uncertainty']
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="760" height="340" viewBox="0 0 760 340">',
       '<rect width="100%" height="100%" fill="#101b2a"/>',
       '<g fill="white" font-family="sans-serif" font-size="15">',
       '<text x="20" y="32">320 tasks each · turquoise delivered / orange collision / gray timeout</text>']
for i, name in enumerate(names):
    data = rows[i::7]
    y = 66 + 39*i
    svg.append(f'<text x="20" y="{y}">{name}</text>')
    x = 180
    for status, color in zip(['Delivered','Collision','Timeout'],['#60e8df','#ffac60','#8592a8']):
        n = sum(a['status']==status for a in data)
        svg.append(f'<rect x="{x}" y="{y-17}" width="{1.4*n}" height="22" fill="{color}"/>')
        x += 1.4*n
    svg.append(f'<text x="650" y="{y}">{sum(scores(i))/3.2:.1f}%</text>')
Path('docs/outcomes.svg').write_text('\n'.join(svg+['</g></svg>']))
