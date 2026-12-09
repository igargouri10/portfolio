#!/usr/bin/env bash
# Copies the three role resumes from ~/Desktop into resumes/. Exits 1 naming any missing file.
set -u
cd "$(dirname "$0")/.."
mkdir -p resumes
missing=0
for f in Ismail_Gargouri_Resume_Data_Analyst_BI.pdf Ismail_Gargouri_Resume_Data_Engineer.pdf Ismail_Gargouri_Resume_Football_Data.pdf; do
  if [ -f "$HOME/Desktop/$f" ]; then
    cp "$HOME/Desktop/$f" "resumes/$f" && echo "resumes/$f"
  else
    echo "missing: $HOME/Desktop/$f" >&2
    missing=1
  fi
done
exit $missing
