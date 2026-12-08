#!/bin/sh
# Kurbel – "Noch heute": one-command build from the library root.  sh films/kurbel/build.sh [test]
# Voices are pre-rendered in src/voices (Piper German voices, see CREDITS); audio.py rebuilds score + mix.
set -e
F=films/kurbel; Q=""; OUT=$F/kurbel.mp4; MIX=$F/src/mix.wav
[ "$1" = test ] && { Q="test=1"; OUT=$F/kurbel_test.mp4; MIX=$F/src/mix_test.wav; }
[ -f "$MIX" ] || .venv/bin/python $F/src/audio.py
node core/render/video.mjs $F/src --fps 60 --workers ${WORKERS:-2} ${Q:+--q $Q} --out $F/out/video${1:+_$1}.mp4
sh core/render/mux.sh $F/out/video${1:+_$1}.mp4 $MIX $OUT 60 0
