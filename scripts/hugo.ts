import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function findSystemHugo(): string | null {
  if (process.env.HUGO_BIN_PATH) {
    return fs.existsSync(process.env.HUGO_BIN_PATH) ? process.env.HUGO_BIN_PATH : null;
  }

  try {
    const command = process.platform === 'win32' ? 'where.exe hugo' : 'which -a hugo';
    const output = execSync(command, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const candidates = output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    return (
      candidates.find((candidate) => !candidate.toLowerCase().includes('node_modules')) ?? null
    );
  } catch {
    return null;
  }
}

export function getHugoBinary(): string {
  // On Vercel, keep using the project-local hugo-extended binary so the build
  // uses the pinned Hugo version instead of the build image default.
  if (process.env.VERCEL) return 'hugo';
  return findSystemHugo() ?? 'hugo';
}

export function runHugo(args: string[]): void {
  const binary = getHugoBinary();
  const quote = (value: string) => `"${value.replace(/"/g, '\\"')}"`;
  execSync([binary, ...args].map(quote).join(' '), { stdio: 'inherit' });
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectExecution) {
  try {
    runHugo(process.argv.slice(2));
  } catch (error) {
    console.error('[hugo] Build failed:', error);
    process.exit(1);
  }
}
