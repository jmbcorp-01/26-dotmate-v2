#!/bin/bash
# 새 MVP 폴더 만들기: ./new-app.sh <slug> "<제목>" "<theme-color>" "<font import lines separated by ;>"
set -e
slug=$1; title=$2; color=$3; fonts=$4
mkdir -p $slug
cat > $slug/index.html <<HTML
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="$color" />
    <title>$title</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
HTML
{
  echo 'import { createRoot } from "react-dom/client";'
  IFS=';' read -ra F <<< "$fonts"; for f in "${F[@]}"; do echo "import \"$f\";"; done
  echo 'import "./style.css";'
  echo 'import App from "./App";'
  echo ''
  echo 'createRoot(document.getElementById("root")!).render(<App />);'
} > $slug/main.tsx
