#!/bin/sh
# Build every room, or just the ones named: ./build.sh kitchen gym
cd "$(dirname "$0")" || exit 1
for r in ${@:-kitchen living gym master closet partner alley entry office guest bath wet laundry art doors shell}; do
  cat lib.sculta "$r.sculta" > ".$r.tmp" &&
  npx -y sculta-3d eval --strict --scene --out "../glb/$r.glb" --render "preview_$r.png" --view iso ".$r.tmp" || echo "FAILED $r"
  rm -f ".$r.tmp"
done
