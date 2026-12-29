#!/usr/bin/env bash
# Puts web/viewer.html, web/figure.html and its scripts into src/viewer.blood, so the program carries its own viewers. Run after every change to the page.
set -euo pipefail
cd "$(dirname "$0")/.."
grep -q '"##' web/viewer.html web/figure.html web/artist.js web/view.js && { echo 'the pages and scripts may not contain "##'; exit 1; }
{
  printf '/// The pages of `--view`: for skills web/viewer.html, for figures web/figure.html with its scripts in them. Written by tools/viewer.sh: change them there.\nnamespace bloodrig\n\npriv const VIEWER: str = r##"'; cat web/viewer.html
  printf '"##\n\npriv const FIGURE_PAGE: str = r##"'
  sed -e '/@@ARTIST@@/{r web/artist.js' -e 'd}' -e '/@@VIEW@@/{r web/view.js' -e 'd}' web/figure.html
  printf '"##\n'
} > "${1:-src/viewer.blood}"
