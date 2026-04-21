#!/usr/bin/env bash
# Recreate the NYCMetroStay tmux workspace with backend/frontend panes.
# Usage: .pi/tmux-setup.sh  (from project root)
# Or attach to existing:    tmux attach -t nycmetro

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SESSION="nycmetro"

if tmux has-session -t "$SESSION" 2>/dev/null; then
  echo "Session '$SESSION' already exists. Attach with: tmux attach -t $SESSION"
  exit 0
fi

tmux new-session -d -s "$SESSION" -c "$ROOT" \; \
  split-window -h -c "$ROOT" \; \
  select-pane -t "$SESSION":0.0 -T "🔧 backend" \; \
  select-pane -t "$SESSION":0.1 -T "⚛️  frontend" \; \
  select-layout even-horizontal

echo "✅ Created tmux session '$SESSION' with 2 panes."
echo ""
echo "  Attach:    tmux attach -t $SESSION"
echo "  Switch:    Ctrl+B then ←/→ (or Ctrl+B, number)"
echo "  New pane:  Ctrl+B then \" (split horizontal) or % (split vertical)"
echo "  Kill pane: Ctrl+B then X"
