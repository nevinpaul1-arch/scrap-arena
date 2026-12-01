import subprocess, sys, ast
spot=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 3
for i in range(n):
    out=subprocess.run(['timeout','300','python3','hr_trace2.py',spot],capture_output=True,text=True).stdout.splitlines()
    res=ast.literal_eval(out[0]); rows=[ast.literal_eval(l) for l in out[1:] if l.startswith('[')]
    ch=[r[0] for r in rows if r[6]=='chase']
    first=ch[0] if ch else None
    print(spot,'caught' if res['caught'] else 'escaped', round(res['t'],1), 'first chase', first, 'spot->catch', round(res['t']-first,1) if first and res['caught'] else '-')
