#!/bin/sh
# sh tools/people/private.sh <friends folder> <folder of close head 1> ...   Makes game/private anew, in the order it has to be done
set -e; f=$1; shift; python3 -B -I tools/people/friends.py "$f" private >/dev/null; python3 -I tools/people/eyes.py private | tail -1; python3 -B -I tools/people/outfit.py private; python3 -I tools/people/kit.py private; python3 -I tools/people/costume.py private; n=1; for c in "$@"; do python3 -I tools/people/close.py "$c" private $n; n=$((n+1)); done
