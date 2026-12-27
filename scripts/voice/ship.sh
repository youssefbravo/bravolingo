#!/bin/sh
# Pack what has been recorded so far and commit it. Usage: sh scripts/voice/ship.sh <voice folder> "<what>"
set -e
node scripts/voice/pack.mjs "$1/texts.json" "$1/clips"
git add -A public/audio
git -c maintenance.auto=false commit -qm "Recorded voice: $2" && git log --oneline -1
