#!/bin/bash
# Corre todas las pruebas y dice cuáles tuvieron fallas.
# Uso, desde cualquier carpeta:   bash tests/run_all.sh
cd "$(dirname "$0")/.." || exit 1
mkdir -p out shots
bad=0
for f in tests/smoke.py tests/t_*.py; do
  n=$(basename "$f" .py)
  timeout 900 python3 "$f" > "out/$n.log" 2>&1
  rc=$?
  if [ $rc -ne 0 ] || grep -Eq "^[[:space:]]*FAIL" "out/$n.log"; then
    echo "FALLA  $n   (mira out/$n.log)"; bad=$((bad+1))
  else
    echo "ok     $n"
  fi
done
echo "pruebas con fallas: $bad"
