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

module.exports = { buildSha, headCommitDay };
