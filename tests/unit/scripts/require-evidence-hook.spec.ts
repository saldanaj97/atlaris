import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const HOOK = join(REPO_ROOT, '.claude', 'hooks', 'require-evidence.sh');
const SESSION = 'session-abc-123';
const REPORT = join('.claude', 'evidence', 'main.md');

const repos: string[] = [];

function git(repo: string, ...args: string[]): void {
  execFileSync('git', args, { cwd: repo, stdio: 'ignore' });
}

function createRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), 'atlaris-require-evidence-'));
  repos.push(repo);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Test');
  writeFileSync(join(repo, 'tracked.txt'), 'one\n');
  writeFileSync(join(repo, 'other.txt'), 'one\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
  return repo;
}

function runHook(
  repo: string,
  mode: 'baseline' | 'stop',
  sessionId: string | undefined = SESSION,
): { status: number | null; stderr: string } {
  const result = spawnSync(
    'sh',
    mode === 'baseline' ? [HOOK, 'baseline'] : [HOOK],
    {
      cwd: repo,
      encoding: 'utf8',
      input: JSON.stringify(sessionId ? { session_id: sessionId } : {}),
      env: { ...process.env, CLAUDE_PROJECT_DIR: repo },
    },
  );
  return { status: result.status, stderr: result.stderr };
}

function setAge(repo: string, path: string, secondsAgo: number): void {
  const time = new Date(Date.now() - secondsAgo * 1000);
  utimesSync(join(repo, path), time, time);
}

function baselinePath(repo: string): string {
  return join(repo, '.claude', 'evidence', `.baseline-${SESSION}`);
}

/** A tree another session left dirty, then this session's baseline taken a minute ago. */
function startSessionInDirtyTree(): string {
  const repo = createRepo();
  writeFileSync(join(repo, 'tracked.txt'), 'someone else\n');
  writeFileSync(join(repo, 'untracked.txt'), 'someone else\n');
  setAge(repo, 'tracked.txt', 120);
  setAge(repo, 'untracked.txt', 120);
  expect(runHook(repo, 'baseline').status).toBe(0);
  setAge(repo, `.claude/evidence/.baseline-${SESSION}`, 60);
  return repo;
}

function writeReport(repo: string, secondsAgo: number): void {
  mkdirSync(join(repo, '.claude', 'evidence'), { recursive: true });
  writeFileSync(join(repo, REPORT), '$ check\nok\n');
  setAge(repo, REPORT, secondsAgo);
}

afterEach(() => {
  for (const repo of repos.splice(0)) {
    rmSync(repo, { recursive: true, force: true });
  }
});

describe('require-evidence hook', () => {
  it('lets a session that changed nothing stop in a tree other sessions left dirty', () => {
    const repo = startSessionInDirtyTree();

    expect(runHook(repo, 'stop')).toEqual({ status: 0, stderr: '' });
  });

  it('blocks a session that created a file until it writes a report', () => {
    const repo = startSessionInDirtyTree();
    writeFileSync(join(repo, 'new.txt'), 'mine\n');

    const result = runHook(repo, 'stop');

    expect(result.status).toBe(2);
    expect(result.stderr).toContain(`Evidence report missing: ${REPORT}`);
  });

  it('blocks a session that edited a file that was already dirty when it started', () => {
    const repo = startSessionInDirtyTree();
    writeFileSync(join(repo, 'tracked.txt'), 'mine too\n');

    expect(runHook(repo, 'stop').status).toBe(2);
  });

  it('blocks a session that deleted a tracked file', () => {
    const repo = startSessionInDirtyTree();
    rmSync(join(repo, 'other.txt'));

    expect(runHook(repo, 'stop').status).toBe(2);
  });

  it('blocks when the report is older than the session change and passes once it is newer', () => {
    const repo = startSessionInDirtyTree();
    writeReport(repo, 30);
    writeFileSync(join(repo, 'new.txt'), 'mine\n');

    const stale = runHook(repo, 'stop');
    expect(stale.status).toBe(2);
    expect(stale.stderr).toContain('older than your latest change');

    writeReport(repo, 0);
    setAge(repo, 'new.txt', 10);
    expect(runHook(repo, 'stop').status).toBe(0);
  });

  it('ignores files other sessions left dirty when judging report freshness', () => {
    const repo = startSessionInDirtyTree();
    writeFileSync(join(repo, 'new.txt'), 'mine\n');
    setAge(repo, 'new.txt', 50);
    writeReport(repo, 40);

    expect(runHook(repo, 'stop').status).toBe(0);
  });

  it('keeps the first baseline when SessionStart fires again on resume', () => {
    const repo = startSessionInDirtyTree();
    const before = readFileSync(baselinePath(repo), 'utf8');
    writeFileSync(join(repo, 'new.txt'), 'mine\n');

    expect(runHook(repo, 'baseline').status).toBe(0);

    expect(readFileSync(baselinePath(repo), 'utf8')).toBe(before);
    expect(runHook(repo, 'stop').status).toBe(2);
  });

  it('counts every dirty file when the session has no baseline', () => {
    const repo = createRepo();
    writeFileSync(join(repo, 'untracked.txt'), 'someone else\n');

    expect(runHook(repo, 'stop', 'never-started').status).toBe(2);
    expect(runHook(repo, 'stop', undefined).status).toBe(2);
  });

  it('records no baseline for a session id that is not a plain token', () => {
    const repo = createRepo();

    expect(runHook(repo, 'baseline', '../escape').status).toBe(0);

    expect(existsSync(join(repo, '.claude', 'evidence'))).toBe(false);
  });
});
