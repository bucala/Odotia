"""Pripraví hudbu z ElevenLabs: rovnaká hlasitosť, orezané ticho, mp3 na priebežné prehrávanie.  python3 hudba.py <priečinok s mp3>"""
import json, pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parents[2] / 'src/assets/hudba'
OUT.mkdir(parents=True, exist_ok=True)
CUT = 'silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse'
def go(f):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', CUT + ',loudnorm=I=-19:TP=-2:LRA=14:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', e).group(0))
    af = f"{CUT},loudnorm=I=-19:TP=-2:LRA=14:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    o = OUT / f.name
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', af, '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', o], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o], capture_output=True, text=True).stdout)
    return f"{f.stem:10} {d:6.1f} s {o.stat().st_size / 1e6:.2f} MB  vstup {m['input_i']} LUFS, rozsah {m['input_lra']}"
with ThreadPoolExecutor(4) as p: print(*p.map(go, sorted(SRC.glob('*.mp3'))), sep='\n')
