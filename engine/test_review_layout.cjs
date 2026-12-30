'use strict';
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

// 1. Public course home inside .shell must not add a second inline inset.
const shell = fs.readFileSync(path.join(root, 'engine', 'shell.html'), 'utf8');
const styleBlocks = [...shell.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match => match[1]);
assert.ok(styleBlocks.length > 0, 'engine/shell.html has at least one <style> block');
const css = styleBlocks.join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

const rules = [];
const stack = [];
let buf = '';
for (let i = 0; i < css.length; i++) {
  const ch = css[i];
  if (ch === '{') {
    const header = buf.trim().replace(/\s+/g, ' ');
    stack.push({ header, atRule: header.startsWith('@') });
    buf = '';
  } else if (ch === '}') {
    const top = stack.pop();
    if (top && !top.atRule) {
      rules.push({
        selectors: top.header.split(',').map(sel => sel.trim()),
        body: buf.trim(),
        inAtRule: stack.some(frame => frame.atRule)
      });
    }
    buf = '';
  } else {
    buf += ch;
  }
}
assert.equal(stack.length, 0, 'CSS braces in engine/shell.html must be balanced');

const parseDecls = body => body.split(';').map(item => item.trim()).filter(Boolean).map(item => {
  const colon = item.indexOf(':');
  return colon < 0 ? null : { prop: item.slice(0, colon).trim().toLowerCase(), val: item.slice(colon + 1).trim() };
}).filter(Boolean);
const isZeroPadding = val => /^(?:0(?:[a-z%]+)?)(?:\s+0(?:[a-z%]+)?)*$/i.test(val.replace(/\s*!important\s*$/i, '').trim());
const inlinePaddingProps = new Set([
  'padding',
  'padding-inline',
  'padding-inline-start',
  'padding-inline-end',
  'padding-left',
  'padding-right'
]);

let publicHomeIdx = -1;
for (let i = 0; i < rules.length; i++) {
  if (!rules[i].inAtRule && rules[i].selectors.includes('body.public-course .shell .course-home')) {
    publicHomeIdx = i;
  }
}
assert.ok(publicHomeIdx >= 0, 'engine/shell.html must define top-level body.public-course .shell .course-home');

let paddingInlineVal = null;
for (const { prop, val } of parseDecls(rules[publicHomeIdx].body)) {
  if (prop === 'padding-inline') {
    paddingInlineVal = val;
  } else if (inlinePaddingProps.has(prop)) {
    assert.ok(isZeroPadding(val), `body.public-course .shell .course-home must not set non-zero ${prop}: ${val}`);
  }
}
assert.ok(paddingInlineVal !== null && isZeroPadding(paddingInlineVal),
  `body.public-course .shell .course-home must keep padding-inline: 0 (got ${paddingInlineVal})`);

for (let i = publicHomeIdx + 1; i < rules.length; i++) {
  if (!rules[i].selectors.some(sel => /\.course-home$/.test(sel))) continue;
  for (const { prop, val } of parseDecls(rules[i].body)) {
    if (inlinePaddingProps.has(prop)) {
      assert.ok(isZeroPadding(val),
        `later rule "${rules[i].selectors.join(', ')}" must not add inline padding via ${prop}: ${val}`);
    }
  }
}

// 2. Public build stamp must be derived from git HEAD, never hand-typed, and flag dirty trees.
const publicBuildSource = fs.readFileSync(path.join(root, 'engine', 'public_build.py'), 'utf8');
assert.match(publicBuildSource, /\["git",\s*"-C",\s*str\(root\),\s*"rev-parse",\s*"HEAD"\]/,
  'public_build.py must derive the build stamp from git rev-parse HEAD');
assert.match(publicBuildSource, /\["git",\s*"-C",\s*str\(root\),\s*"status",\s*"--porcelain"\]/,
  'public_build.py must check working tree dirtiness with git status --porcelain');
assert.match(publicBuildSource, /prep-source-revision/,
  'public_build.py must stamp built pages with prep-source-revision');
assert.doesNotMatch(publicBuildSource, /content="[a-f0-9]{40}(?:-dirty)?"/i,
  'public_build.py must never hard-code a commit SHA');
assert.match(publicBuildSource, /course_html\s*=\s*course_html\.replace\("<\/head>",\s*revision_tag\s*\+\s*"<\/head>",\s*1\)/,
  'public_build.py must inject revision_tag into course.html');
assert.match(publicBuildSource, /index_html\s*=\s*index_html\.replace\("<\/head>",\s*revision_tag\s*\+\s*"<\/head>",\s*1\)/,
  'public_build.py must inject revision_tag into index.html');

const pyScript = [
  'import os, subprocess, sys, tempfile',
  'from pathlib import Path',
  'from unittest import mock',
  'root = Path(os.environ["PREP_TEST_ROOT"]).resolve()',
  'sys.path.insert(0, str(root))',
  'from engine import public_build',
  'sha = "a" * 40',
  'real_check_output = subprocess.check_output',
  'def fake_git(status_output, status_raises=False, head_raises=False):',
  '    def run(cmd, **kwargs):',
  '        if cmd[0] == "git" and len(cmd) > 3 and cmd[3] == "rev-parse":',
  '            if head_raises:',
  '                raise subprocess.CalledProcessError(1, cmd)',
  '            return sha + "\\n"',
  '        if cmd[0] == "git" and len(cmd) > 3 and cmd[3] == "status":',
  '            if status_raises:',
  '                raise subprocess.CalledProcessError(1, cmd)',
  '            return status_output',
  '        return real_check_output(cmd, **kwargs)',
  '    return run',
  'with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git("")):',
  '    clean = public_build.source_revision(root)',
  '    assert clean == sha, clean',
  '    assert public_build.revision_meta_tag(clean) == f\'<meta name="prep-source-revision" content="{sha}">\\n\'',
  'with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git(" M engine/shell.html\\n")):',
  '    dirty = public_build.source_revision(root)',
  '    assert dirty == sha + "-dirty", dirty',
  '    assert public_build.revision_meta_tag(dirty) == f\'<meta name="prep-source-revision" content="{sha}-dirty">\\n\'',
  'with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git("?? core/new.js\\n")):',
  '    assert public_build.source_revision(root) == sha + "-dirty"',
  'with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git("", status_raises=True)):',
  '    assert public_build.source_revision(root) == sha + "-dirty"',
  'with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git("", head_raises=True)):',
  '    assert public_build.source_revision(root) == ""',
  'assert public_build.revision_meta_tag("not-a-sha") == ""',
  'assert public_build.revision_meta_tag(sha + "-extra") == ""',
  'with tempfile.TemporaryDirectory() as tmp:',
  '    base = Path(tmp)',
  '    (base / "packs" / "course").mkdir(parents=True)',
  '    (base / "core").mkdir()',
  '    (base / "engine").mkdir()',
  '    owner = "window.PREP_CLOUD = { create: function () { return { enabled: false }; } };"',
  '    (base / "engine" / "cloud-progress.js").write_text(owner, encoding="utf-8")',
  '    (base / "engine" / "public-progress.js").write_text("window.PREP_PUBLIC_PROGRESS = {};", encoding="utf-8")',
  '    (base / "core" / "library.js").write_text("window.PREP_CORE = {};", encoding="utf-8")',
  '    (base / "packs" / "course" / "content.js").write_text("window.PREP_CONTENT = {meta:{id:\'course\',title:\'Course\'},topics:[],groups:[]};", encoding="utf-8")',
  '    def fake_build(args):',
  '        out = Path(args[args.index("--out") + 1])',
  '        out.write_text("<!doctype html><html><head><title>Course</title></head><body><script>\\n" + owner + "\\n</script><script>/*__PUBLIC_PROGRESS__*/</script></body></html>", encoding="utf-8")',
  '    for label, status_out, expected in [("clean", "", sha), ("dirty", " M engine/shell.html\\n", sha + "-dirty")]:',
  '        out_dir = base / ("out-" + label)',
  '        with mock.patch.object(public_build.subprocess, "check_call", side_effect=fake_build):',
  '            with mock.patch.object(public_build.subprocess, "check_output", side_effect=fake_git(status_out)):',
  '                public_build.build_public(root=base, output_dir=out_dir)',
  '        course_html = (out_dir / "course.html").read_text(encoding="utf-8")',
  '        index_html = (out_dir / "index.html").read_text(encoding="utf-8")',
  '        expected_tag = f\'<meta name="prep-source-revision" content="{expected}">\'',
  '        assert expected_tag in course_html, (label, "course")',
  '        assert expected_tag in index_html, (label, "index")',
].join('\n') + '\n';

const isWin = process.platform === 'win32';
const probeMarker = 'PREP_PYTHON_OK_3';
const probeScript = `import sys\nsys.stdout.write("${probeMarker}" if sys.version_info[0] == 3 else "")\n`;
const probeEnv = { ...process.env, PYTHONIOENCODING: 'utf-8' };

function quoteWinCmdArg(arg) {
  if (/[\0\r\n"%!]/.test(arg)) {
    throw new Error(`Cannot safely quote Windows shell argument: ${JSON.stringify(arg)}`);
  }
  return `"${arg.replace(/(\\+)$/, '$1$1')}"`;
}

function runPython(bin, script, env, useShell) {
  if (useShell) {
    return childProcess.spawnSync(`${quoteWinCmdArg(bin)} -`, {
      encoding: 'utf8',
      input: script,
      env,
      shell: true,
      windowsHide: true
    });
  }
  return childProcess.spawnSync(bin, ['-'], {
    encoding: 'utf8',
    input: script,
    env,
    windowsHide: true
  });
}

function isWorkingPython3(result) {
  return Boolean(
    result &&
    !result.error &&
    result.status === 0 &&
    typeof result.stdout === 'string' &&
    result.stdout.includes(probeMarker)
  );
}

function formatAttempt(bin, useShell, result) {
  const label = useShell ? `${bin} (shell)` : bin;
  if (!result) return `${label}: no result`;
  if (result.error) return `${label}: ${result.error.message}`;
  const detail = (result.stderr || result.stdout || '').trim().replace(/\s+/g, ' ');
  if (result.status !== 0) {
    const reason = result.signal ? `signal ${result.signal}` : `exit ${result.status}`;
    return detail ? `${label}: ${reason}: ${detail}` : `${label}: ${reason}`;
  }
  return detail ? `${label}: unexpected output: ${detail}` : `${label}: exit 0 (did not report Python 3)`;
}

function findPython(candidates) {
  const attempts = [];
  for (const bin of candidates) {
    const direct = runPython(bin, probeScript, probeEnv, false);
    if (isWorkingPython3(direct)) {
      return { bin, useShell: false, attempts };
    }
    attempts.push(formatAttempt(bin, false, direct));
    if (isWin && direct.error && (direct.error.code === 'ENOENT' || direct.error.code === 'EINVAL')) {
      let viaShell;
      try {
        viaShell = runPython(bin, probeScript, probeEnv, true);
      } catch (err) {
        attempts.push(`${bin} (shell): ${err.message}`);
        continue;
      }
      if (isWorkingPython3(viaShell)) {
        return { bin, useShell: true, attempts };
      }
      attempts.push(formatAttempt(bin, true, viaShell));
    }
  }
  return { bin: null, useShell: false, attempts };
}

const rawCandidates = process.argv[2]
  ? [process.argv[2]]
  : [process.env.PYTHON, 'python3', 'python', 'py'];
const pythonCandidates = [];
for (const raw of rawCandidates) {
  if (typeof raw !== 'string') continue;
  const trimmed = raw.trim();
  if (trimmed && !pythonCandidates.includes(trimmed)) pythonCandidates.push(trimmed);
}

const selected = findPython(pythonCandidates);
assert.ok(
  selected.bin,
  `Could not find a working Python 3 interpreter (tried: ${selected.attempts.join('; ')})`
);
const pyResult = runPython(
  selected.bin,
  pyScript,
  { ...probeEnv, PREP_TEST_ROOT: root },
  selected.useShell
);
assert.equal(
  pyResult && pyResult.status,
  0,
  (pyResult && (pyResult.stderr || (pyResult.error && pyResult.error.message) || pyResult.stdout)) || 'python execution failed'
);

// Text runs the full width of its column: no reading-measure cap on any text rule.
assert.match(css, /--measure\s*:\s*none\s*;/, '--measure must stay none');
for (const rule of rules) {
  const name = rule.selectors.join(', ');
  if (!/\.prose|\.home-intro|\.course-home h2|\.deeper|\.mcq|\.model|\.say|\.why|\.pd|\.sub|\.cap/.test(name)) continue;
  for (const { prop, val } of parseDecls(rule.body)) {
    if (prop === 'max-width') assert.ok(/^(none|100%|var\(--measure\))$/.test(val), `text rule "${name}" caps its width at ${val}`);
  }
}

console.log('Layout review checks passed: public course-home inline padding is 0 and public build stamp tracks git HEAD with -dirty detection.');
