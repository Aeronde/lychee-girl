#!/usr/bin/env bash

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR" || exit 1

# 补充常见 Node.js 安装路径（Finder 双击启动时可能未加载交互式 shell 的 PATH）
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$HOME/.asdf/shims:$HOME/.local/share/mise/shims:$HOME/.local/share/fnm/aliases/default/bin:$HOME/Library/Application Support/fnm/aliases/default/bin:$PATH"
if [ -d "$HOME/.nvm/versions/node" ]; then
  NVM_LATEST="$(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | sort -V | tail -n 1)"
  if [ -n "$NVM_LATEST" ]; then
    export PATH="$HOME/.nvm/versions/node/$NVM_LATEST/bin:$PATH"
  fi
fi

open_offline() {
  if [ -f "$DIR/dist/index.html" ]; then
    echo "正在直接打开离线成品 dist/index.html ..."
    open "$DIR/dist/index.html" 2>/dev/null || xdg-open "$DIR/dist/index.html" 2>/dev/null || true
    return 0
  fi
  return 1
}

echo "========================================"
echo "  从化荔枝 · 3D 互动展示 一键启动"
echo "========================================"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "未检测到 Node.js / npm。"
  if open_offline; then
    exit 0
  fi
  echo "请先安装 Node.js（建议 22.12 以上版本）：https://nodejs.org/"
  read -n 1 -s -r -p "按任意键关闭..."
  echo
  exit 1
fi

echo "Node.js: $(node -v) | npm: $(npm -v)"

if [ ! -d "$DIR/node_modules" ]; then
  echo "首次启动，正在安装项目依赖..."
  if [ -f "$DIR/package-lock.json" ]; then
    npm ci || npm install
  else
    npm install
  fi
  if [ $? -ne 0 ]; then
    echo "依赖安装失败（可能处于离线环境）。"
    if open_offline; then
      exit 0
    fi
    read -n 1 -s -r -p "按任意键关闭..."
    echo
    exit 1
  fi
fi

echo "正在启动本地预览服务器并自动打开浏览器（按 Ctrl+C 停止）..."
npm run dev -- --open
STATUS=$?
if [ $STATUS -ne 0 ] && [ $STATUS -ne 130 ]; then
  echo "服务异常退出（状态码: $STATUS）。"
  read -n 1 -s -r -p "按任意键关闭..."
  echo
  exit $STATUS
fi
