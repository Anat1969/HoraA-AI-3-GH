#!/usr/bin/env bash
# סרטון הכריכה של האפליקציה: מצלם את האתר החי במצב צפייה (?view=1, קריאה בלבד), מוסיף מוזיקה, ושם ב-public/.
# שימוש: bash tools/video/make.sh            (כתוביות ומוזיקה, בלי קריינות)
#        TTS_TOKEN=... bash tools/video/make.sh   (עם קריינות Gemini Aoede, אחרי שענת נותנת את האסימון)
set -euo pipefail
cd "$(dirname "$0")"
BASE="${BASE:-https://horaa-ai-3-gh.vercel.app/?view=1#/}"
TMP="$(mktemp -d)"
cp intro.script.json "$TMP/script.json"
if [ -n "${TTS_TOKEN:-}" ]; then
  # demo.cjs קורא ל-tts.py שלידו. עטיפה עם מטמון קבוע ועם ניסיונות חוזרים ארוכים: המכסה של Gemini לא יציבה,
  # ומשפט שהופק נשמר, כך שגם הרצה שנכשלה באמצע מתקדמת. הטוקן רק במשתנה סביבה, לא בריפו.
  cp tts-gemini.py tts_core.py
  cat > tts.py <<'PY'
import hashlib, os, shutil, subprocess, sys, time
voice, out, text = sys.argv[1:4]
rate = sys.argv[4] if len(sys.argv) > 4 else '+0%'
cache = os.environ.get('TTS_CACHE', os.path.expanduser('~/.cache/horaa-tts')); os.makedirs(cache, exist_ok=True)
key = hashlib.sha1((voice + os.environ.get('TTS_STYLE', '') + os.environ.get('TTS_TEMPO', '') + text).encode()).hexdigest()
f = os.path.join(cache, key + '.mp3')
if not (os.path.exists(f) and os.path.getsize(f) > 1000):
    here = os.path.dirname(os.path.abspath(__file__))
    for i in range(int(os.environ.get('TTS_ROUNDS', '30'))):
        r = subprocess.run(['python3', '-I', os.path.join(here, 'tts_core.py'), voice, f, text, rate], capture_output=True)
        if r.returncode == 0 and os.path.exists(f) and os.path.getsize(f) > 1000: break
        time.sleep(20)
    else:
        sys.exit('tts: quota still blocked')
shutil.copy(f, out)
PY
  export TTS_STYLE="${TTS_STYLE:-קראי בעברית, בקול נלהב ומתרגש, חם וטבעי לגמרי, כמו אדריכלית שמספרת בהתרגשות אמיתית על משהו שבנתה ומאמינה בו. אנרגיה גבוהה וחיוך בקול, אבל בלי צעקה ובלי פאתוס של פרסומת. קצב זורם וחי:}"
  export TTS_TEMPO=1.2
  python3 - "$TMP/script.json" <<'PY'
import json, sys
p = sys.argv[1]; s = json.load(open(p, encoding='utf-8'))
s.update(voice='Aoede', style='film', trimFreeze=True)
json.dump(s, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
PY
fi
NODE_PATH="${NODE_PATH:-$(npm root -g)}" node demo.cjs "$BASE" "$TMP/intro" "$TMP/script.json"
if [ -z "${TTS_TOKEN:-}" ]; then
  # בלי קריינות demo.cjs לא מוסיף מוזיקה: מוסיפים כאן, בהנמכה בסוף.
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/intro.mp4")
  python3 -I music.py "$TMP/music.wav" "$D" "lively:AI לאדריכלים" "$(python3 -c "print(max(0,$D-6))")"
  ffmpeg -loglevel error -y -i "$TMP/intro.mp4" -i "$TMP/music.wav" -filter_complex "[1:a]atrim=0:$D,volume=0.55,afade=t=in:d=1.2,afade=t=out:st=$(python3 -c "print(max(0,$D-2))"):d=2[m]" -map 0:v -map "[m]" -c:v copy -c:a aac -b:a 128k -movflags +faststart "$TMP/final.mp4"
else
  cp "$TMP/intro.mp4" "$TMP/final.mp4"
fi
mkdir -p ../../public
cp "$TMP/final.mp4" ../../public/intro.mp4
# תמונת השער: פריים צבעוני של מפת הקורס (שנייה 28), לא כרטיס הפתיחה
ffmpeg -loglevel error -y -ss 28 -i "$TMP/final.mp4" -frames:v 1 -q:v 3 ../../public/intro-poster.jpg
ls -l ../../public/intro.mp4 ../../public/intro-poster.jpg
