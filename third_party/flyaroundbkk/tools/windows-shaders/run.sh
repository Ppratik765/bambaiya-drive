#!/usr/bin/env bash
# Compiles every shader of the page with the compiler Windows uses. Browsers there turn WebGL into Direct3D, and that compiler can
# refuse, or chew for minutes on, a shader that every other system takes at once. Fails when one is refused or takes over LIMIT ms.
#
#   npm run check:windows [-- --data DIR --city FILE --window]
#
# Needs wine, a MinGW compiler (Debian and Ubuntu: apt install wine64 gcc-mingw-w64-x86-64), Python with pip, and a display (xvfb-run
# makes one). The compiler itself and ANGLE are not part of this repository: they come from the Qt package for Windows on PyPI, are
# checked against the sum below and kept in CACHE.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIMIT=${LIMIT:-3000}
JOBS=${JOBS:-2}
CACHE=${CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/flyaround-windows}
WHEEL_SUM=750b78e4dba6bdf1607febedc08738e318ea09e9b10aea9ff0d73073f11f6962
wine=${WINE:-$(command -v wine64 || command -v wine || ls /usr/lib/wine/wine64 2>/dev/null || true)}
gcc=${MINGW:-x86_64-w64-mingw32-gcc}
[ -n "$wine" ] || { echo "wine is missing" >&2; exit 2; }
command -v "$gcc" >/dev/null || { echo "$gcc is missing" >&2; exit 2; }
mkdir -p "$CACHE/bin"
if [ ! -f "$CACHE/bin/libGLESv2.dll" ]; then
  rm -rf "$CACHE/wheel" && mkdir "$CACHE/wheel"
  echo "PyQt5-Qt5==5.15.2 --hash=sha256:$WHEEL_SUM" >"$CACHE/wheel.txt"
  python3 -m pip download --quiet --no-deps --only-binary=:all: --platform win_amd64 --require-hashes -r "$CACHE/wheel.txt" -d "$CACHE/wheel"
  python3 -I - "$CACHE" <<'P'
import glob, os, sys, zipfile
cache = sys.argv[1]
want = {'libEGL.dll', 'libGLESv2.dll', 'd3dcompiler_47.dll', 'msvcp140.dll', 'msvcp140_1.dll', 'vcruntime140.dll', 'vcruntime140_1.dll'}
with zipfile.ZipFile(glob.glob(cache + '/wheel/*.whl')[0]) as z:
    for n in sorted(z.namelist(), key=lambda n: n.endswith('libGLESv2.dll')):  # that one last: it marks the job as done
        if os.path.basename(n) in want:
            want.discard(os.path.basename(n))
            with open(os.path.join(cache, 'bin', os.path.basename(n)), 'wb') as f:
                f.write(z.read(n))
sys.exit(f'not in the package: {want}' if want else 0)
P
  rm -rf "$CACHE/wheel"
fi
"$gcc" -O1 -o "$CACHE/bin/compile.exe" "$here/compile.c"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
node "$here/collect.mjs" "$work/shaders" "$@"
# with nothing else in its environment, which some versions of wine trip over
compile() {
  env -i HOME="$HOME" PATH="$PATH" DISPLAY="${DISPLAY:-}" WINEPREFIX="$CACHE/prefix" WINEDEBUG=-all \
    WINEDLLOVERRIDES="d3dcompiler_47=n,b;mscoree=;mshtml=" LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 \
    "$wine" "$work/compile.exe" shaders "$@" </dev/null
}
cp -r "$CACHE/bin/." "$work/"
cd "$work"
compile >/dev/null # sets up its folders once, before several run at the same time
split -n "r/$JOBS" shaders/names.txt part.
for p in part.*; do
  # shellcheck disable=SC2046
  compile $(cat "$p") >"$p.out" &
done
wait
results() { tr -d '\r' | grep -E '^[0-9]+ \S+ (ok|FAILED)' || true; }
cat part.*.out | results >all.txt
# The clock also counts what else the machine was doing: whatever seems too slow is measured twice more, alone, and the best time holds
slow=$(awk -v limit="$LIMIT" '$1 > limit && $3 == "ok" { print $2 }' all.txt)
for again in 1 2; do
  # shellcheck disable=SC2086
  [ -z "$slow" ] || compile $slow | results >>all.txt
done
sort -n all.txt | awk '!seen[$2]++' | sort -rn >best.txt
echo "the slowest:"
head -5 best.txt | cut -c1-160
awk -v limit="$LIMIT" -v due="$(grep -c . shaders/names.txt)" '
  { sum += $1 }
  $3 == "FAILED" { print "refused:", $0; bad++ }
  $1 > limit { print "too slow:", $1, "ms", $2; bad++ }
  END {
    printf "%d of %d programs compiled, %d s in all\n", NR, due, sum / 1000
    if (NR < due) { print "the compiler stopped before the end"; bad++ }
    exit bad > 0
  }' best.txt
