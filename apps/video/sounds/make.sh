#!/bin/sh
# Makes the sound effects from plain noise and sine waves. Run it again after a change here.
set -eu
cd "$(dirname "$0")"

make() { # name, seconds, FFmpeg graph that ends in [out]
  ffmpeg -hide_banner -loglevel error -y -filter_complex "$3" -map '[out]' -t "$2" \
    -ac 1 -ar 44100 -bitexact "$1.wav"
}

# Three bands of noise, one after another, sound like something flying past.
make whoosh 0.42 "
  anoisesrc=color=white:seed=1:sample_rate=44100:duration=0.42,asetnsamples=128,asplit=3[a][b][c];
  [a]bandpass=f=500:width_type=q:w=1.2,volume='3*exp(-pow((t-0.12)/0.07,2))':eval=frame[low];
  [b]bandpass=f=1300:width_type=q:w=1.2,volume='2.4*exp(-pow((t-0.19)/0.07,2))':eval=frame[middle];
  [c]bandpass=f=3000:width_type=q:w=1.2,volume='1.1*exp(-pow((t-0.26)/0.07,2))':eval=frame[high];
  [low][middle][high]amix=3:normalize=0,alimiter=limit=0.8:level=false,afade=out:st=0.36:d=0.06[out]"

# A tone that jumps up quickly, like a bubble.
make pop 0.16 "
  aevalsrc='0.8*sin(2*PI*(260*t+3400*t*t))*exp(-26*t)*min(1,t*400)':s=44100:d=0.16[out]"

# A falling low tone with a short click, loud enough for a phone speaker.
make impact 0.45 "
  aevalsrc='0.75*sin(2*PI*(85*t+9*(1-exp(-22*t))))*exp(-9*t)':s=44100:d=0.45[body];
  anoisesrc=color=pink:seed=2:sample_rate=44100:duration=0.45,asetnsamples=64,lowpass=f=1800,
  volume='1.6*exp(-45*t)':eval=frame[click];
  [body][click]amix=2:normalize=0,alimiter=limit=0.85:level=false,afade=out:st=0.38:d=0.07[out]"

# Five small bells, one after another.
bell() { echo "gte(t,$1)*sin(2*PI*$2*(t-$1))*exp(-9*(t-$1))"; }
make sparkle 0.8 "
  aevalsrc='0.2*($(bell 0 1568)+$(bell 0.06 2093)+$(bell 0.12 2637)+$(bell 0.18 3136)+$(bell 0.26 4186))':
  s=44100:d=0.8,afade=out:st=0.6:d=0.2[out]"
