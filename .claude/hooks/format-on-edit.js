#!/usr/bin/env node
/**
 * PostToolUse hook — auto-format the file Claude just wrote with prettier.
 *
 * Reads the hook payload from stdin, extracts the touched file path, and runs
 * `npx prettier --write --ignore-unknown` against it. Failures are silent on
 * purpose: a formatter problem must never block Claude's workflow.
 *
 * Why a Node script and not an inline bash command:
 *   - No `jq` dependency (not always present on Git Bash / Windows).
 *   - Defensive parsing — if the JSON is malformed or the path is missing,
 *     we bail cleanly instead of running prettier on an empty argument
 *     (which would reformat the entire repo via prettier's default-glob fallback).
 */

let raw = '';
process.stdin.on('data', (chunk) => {
  raw += chunk;
});

process.stdin.on('end', () => {
  let file;
  try {
    const input = JSON.parse(raw);
    file = input?.tool_response?.filePath || input?.tool_input?.file_path;
  } catch {
    return; // malformed payload — silently no-op
  }
  if (!file || typeof file !== 'string') return; // missing path — silently no-op

  const { spawn } = require('child_process');
  // `shell: true` lets us invoke `npx` via the platform's resolver on Windows.
  // `--no-install` prevents npx from network-downloading prettier if it's missing
  // (which would block Claude waiting for I/O).
  const child = spawn(
    'npx',
    ['--no-install', 'prettier', '--write', '--ignore-unknown', file],
    { stdio: 'ignore', shell: true }
  );
  child.on('error', () => {}); // swallow spawn errors
});
