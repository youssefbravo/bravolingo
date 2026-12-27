#!/bin/sh
# Records everything, in 25-minute runs: the voice library slowly eats memory, a new process frees it.
# Usage: sh run.sh VOICE_FOLDER
cd "$1" || exit 1
crashes=0
while :; do
  if ./venv/Scripts/python.exe record.py --seconds 1500 >> rec.log 2>&1; then
    crashes=0
    tail -n 1 rec.log | grep -q '^finished' && { echo "ALL DONE" >> rec.log; exit 0; }
  else
    crashes=$((crashes+1))
    [ $crashes -ge 3 ] && { echo "GAVE UP" >> rec.log; exit 1; }
  fi
done
