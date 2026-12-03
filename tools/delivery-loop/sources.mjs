import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { digest, source, requireThat } from './contracts.mjs';
export function git(root, ...args) {
  return execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}
export function checkRepository(root, identity) {
  const real = realpathSync(root);
  requireThat(
    git(real, 'rev-parse', '--show-toplevel').toString().trim() === real,
    'repository root required'
  );
  requireThat(
    git(real, 'config', '--get', 'remote.origin.url').toString().trim() === identity,
    'repository identity mismatch'
  );
  return real;
}
export function localFile(root, path) {
  const full = realpathSync(resolve(root, path));
  const rel = relative(realpathSync(root), full);
  requireThat(
    rel &&
      !isAbsolute(rel) &&
      rel !== '..' &&
      !rel.startsWith(`..${sep}`) &&
      statSync(full).isFile(),
    'source path outside repository or not file'
  );
  return readFileSync(full);
}
export function observeSource(root, identity, ref) {
  source(ref);
  const result = {
    expected: ref,
    observedCommitDigest: null,
    observedWorktreeDigest: null,
    authorization: 'unknown',
    reasons: [],
  };
  try {
    checkRepository(root, identity);
    requireThat(ref.repositoryIdentity === identity, 'source repository mismatch');
    checkCommit(root, ref.commit);
    // Reject Git symlink blobs, submodules and trees even if worktree target happens to match.
    const entry = git(root, 'ls-tree', ref.commit, '--', ref.path).toString();
    requireThat(/^100(?:644|755) blob /.test(entry), 'source must be a tracked regular file');
    result.observedCommitDigest = digest(git(root, 'show', `${ref.commit}:${ref.path}`));
    result.observedWorktreeDigest = digest(localFile(root, ref.path));
    result.authorization =
      result.observedCommitDigest === ref.sha256 && result.observedWorktreeDigest === ref.sha256
        ? 'current'
        : 'stale';
    if (result.authorization !== 'current') result.reasons.push('source digest mismatch');
  } catch {
    result.reasons.push('source missing, unreadable, outside repository or wrong identity');
  }
  return result;
}
export function currentSource(root, identity, ref) {
  const observed = observeSource(root, identity, ref);
  requireThat(observed.authorization === 'current', 'source is not current');
  return observed;
}
export function checkCommit(root, commit) {
  requireThat(
    git(root, 'cat-file', '-t', commit).toString().trim() === 'commit',
    'base must be a commit'
  );
}
