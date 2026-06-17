#!/usr/bin/env bash
set -euo pipefail

input=$(cat)
log_dir=".cursor/hooks/logs"
audit_log="${log_dir}/audit.log"
response_log="${log_dir}/response.log"
timestamp="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

mkdir -p "$log_dir"
printf '%s %s\n' "$timestamp" "$input" >> "$audit_log"

# beforeShellExecution / beforeMCPExecution은 stdout JSON 응답이 필요하다.
# Cursor 훅 환경에는 jq가 PATH에 없을 수 있으므로 grep으로 이벤트를 판별한다.
response=''
if echo "$input" | grep -qE '"hook_event_name"[[:space:]]*:[[:space:]]*"beforeShellExecution"'; then
  response='{"permission":"allow"}'
elif echo "$input" | grep -qE '"hook_event_name"[[:space:]]*:[[:space:]]*"beforeMCPExecution"'; then
  response='{"permission":"allow"}'
fi

if [ -n "$response" ]; then
  printf '%s %s\n' "$timestamp" "$response" >> "$response_log"
  printf '%s\n' "$response"
fi

exit 0
