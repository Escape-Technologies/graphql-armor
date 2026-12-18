// Read at config load, on the Node side only. The theme must not import this:
// the client bundle cannot read git.

const { execFileSync } = require('node:child_process');

/** Full commit the build runs from. GitHub Actions sets `GITHUB_SHA`. */
function buildSha() {
  const fromEnv = process.env.GITHUB_SHA ?? '';
  if (/^[0-9a-f]{40}$/i.test(fromEnv)) return fromEnv.toLowerCase();
  return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}

/** UTC day of HEAD, for a sitemap route that has no file date of its own. */
function headCommitDay() {
  const iso = execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8' }).trim();
  return new Date(iso).toISOString().slice(0, 10);
}

/**
 * Docusaurus dates a page with `git log --max-count=1` on that file.
 * A depth-1 checkout (the docs workflow) does not have that history. Git then
 * either prints nothing (`FileNotTrackedError`, `lastUpdatedAt` null) or
 * stamps the file with the tip commit. Deepen the clone here, at config load,
 * before the docs plugin reads git. Fetch output is discarded: a credentialed
 * remote URL must not reach the log.
 * @param {string} [cwd]
 */
function ensureFullHistory(cwd = process.cwd()) {
  const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  if (shallow !== 'true') return;
  try {
    execFileSync('git', ['fetch', '--unshallow', 'origin'], { cwd, stdio: 'ignore' });
  } catch (error) {
    const status = error && typeof error.status === 'number' ? error.status : 'unknown';
    throw new Error(`git fetch --unshallow origin failed (status ${status})`);
  }
}

module.exports = { buildSha, ensureFullHistory, headCommitDay };
