#!/bin/sh
# Print the hand-port stubs of the named generated modules.
for f in "$@"; do
  echo "=================== $f"
  awk '/^  async .*\{$/{sig=$0} /PORT: hand-port/{p=1; print sig; next} p && /throw new Error\(.not ported.\)/{p=0; next} p{sub(/^    \/\/ ?/, "      "); print}' src/api/$f.ts
done
