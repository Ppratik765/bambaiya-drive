import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '../..');

const FORBIDDEN_BRAND = String.fromCharCode(71, 84, 65);
const FORBIDDEN_RE = new RegExp(`\\b${FORBIDDEN_BRAND}\\b`, 'i');

const FROZEN_PATHS = [
  /^contracts\//,
  /^cities\/mumbai\/landmarks\.yaml$/,
  /^docs\/PLAN\.md$/,
  /^package\.json$/,
  /^web\/package\.json$/,
  /^pipeline\/pyproject\.toml$/,
  /^pipeline\/uv\.lock$/,
  /^Makefile$/,
];

const WORKER_OWNERSHIP = {
  baker: [
    /^pipeline\/src\/sb_pipeline\/tiler\//,
    /^pipeline\/make\/tiler\.mk$/,
    /^pipeline\/tests\/tiler\//,
    /^cities\/mumbai\/redact\.yaml$/,
    /^docs\/reports\/redaction-review\.md$/,
    /^docs\/reports\/tile-sizes\.md$/,
    /^scripts\/compress-tiles\.mjs$/,
    /^web\/public\/world-fixture\//,
    /^web\/tests\/fixtures\/routes\//,
  ],
  streamer: [
    /^web\/src\/world\//,
    /^web\/src\/core\/floatingOrigin\.ts$/,
    /^web\/tests\/world\//,
    /^web\/src\/physics\//,
    /^web\/tests\/physics\//,
  ],
  physics: [
    /^web\/src\/physics\//,
    /^web\/tests\/physics\//,
  ],
  look: [
    /^web\/src\/render\//,
    /^web\/src\/weather\//,
    /^web\/tests\/render\//,
    /^web\/src\/vehicles\//,
    /^web\/src\/ui\//,
    /^web\/tests\/vehicles\//,
    /^assets\/ASSETS\.md$/,
  ],
  vehicle: [
    /^web\/src\/vehicles\//,
    /^web\/src\/ui\//,
    /^web\/tests\/vehicles\//,
    /^assets\/ASSETS\.md$/,
    /^web\/src\/render\/debugPanel\.ts$/,
  ],
  verifier: [
    /^scripts\/verify\//,
    /^web\/tests\/e2e\//,
    /^docs\/reports\/m2-screens\//,
    /^docs\/reports\/m3-screens\//,
  ],
};

const GPU_ALLOC_RE =
  /\bnew\s+THREE\.(BufferGeometry|PlaneGeometry|BoxGeometry|SphereGeometry|CylinderGeometry|ConeGeometry|ShaderMaterial|MeshStandardMaterial|MeshBasicMaterial|MeshLambertMaterial|PointsMaterial|Texture|DataTexture|CanvasTexture|CompressedTexture|WebGLRenderTarget|InstancedMesh)\b/;

const FRAME_ALLOC_RE =
  /\bnew\s+THREE\.(Vector2|Vector3|Vector4|Matrix3|Matrix4|Box2|Box3|Frustum|Color|Quaternion|Euler|Sphere|Ray)\b/;

const FRAME_METHOD_RE =
  /(?:function\s+(?:update|tick|render|step|cull)\b|\b(?:update|tick|render|step|cull)\s*(?:=|:)?\s*(?:\([^)]*\)|[A-Za-z_]\w*)\s*(?:=>|\{))/;

function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
}

function branchExists(ref) {
  try {
    git(['rev-parse', '--verify', ref]);
    return true;
  } catch {
    return false;
  }
}

function parseArgs(argv) {
  const targets = [];
  let baseRef = 'main';
  let ifExists = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--base=')) {
      baseRef = arg.slice('--base='.length);
    } else if (arg === '--if-exists') {
      ifExists = true;
    } else if (arg.startsWith('--worker=')) {
      const w = arg.slice('--worker='.length);
      targets.push({ worker: w, branch: `swarm/m2m3-${w}` });
    } else if (arg.startsWith('--branch=')) {
      const b = arg.slice('--branch='.length);
      const inferred = b.replace(/^swarm\/m\dm\d-/, '');
      targets.push({ worker: inferred, branch: b });
    } else if (!arg.startsWith('-')) {
      targets.push({ worker: arg, branch: `swarm/m2m3-${arg}` });
    }
  }

  if (targets.length === 0) {
    for (const w of ['baker', 'streamer', 'look']) {
      targets.push({ worker: w, branch: `swarm/m2m3-${w}` });
    }
  }
  return { baseRef, targets, ifExists };
}

function checkFileContentForHeuristics(filePath, content, issues, warnings) {
  const lines = content.split(/\r?\n/);

  if (filePath.startsWith('web/src/')) {
    if (GPU_ALLOC_RE.test(content) && !content.includes('.dispose(')) {
      issues.push(`${filePath}: creates Three.js GPU resource(s) without any .dispose() call in file`);
    }

    // Track whether we are inside a per-frame method (brace-depth heuristic)
    let inFrameFn = false;
    let frameBraceDepth = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;

      if (!inFrameFn && FRAME_METHOD_RE.test(line)) {
        inFrameFn = true;
        frameBraceDepth = 0;
      }

      if (inFrameFn) {
        for (const ch of line) {
          if (ch === '{') frameBraceDepth += 1;
          else if (ch === '}') frameBraceDepth -= 1;
        }
        if (FRAME_ALLOC_RE.test(line)) {
          warnings.push(`${filePath}:${i + 1}: potential per-frame Three.js allocation (${trimmed})`);
        }
        if (frameBraceDepth <= 0 && line.includes('}')) {
          inFrameFn = false;
        }
      }

      if (/\bfor\s*\(/.test(line) && /building/i.test(line)) {
        const windowSlice = lines.slice(i, Math.min(i + 15, lines.length)).join('\n');
        if (/\bnew\s+THREE\.Mesh\b/.test(windowSlice)) {
          issues.push(`${filePath}:${i + 1}: naive per-building THREE.Mesh creation inside loop`);
        }
      }
    }
  }

  if (filePath.startsWith('pipeline/src/sb_pipeline/tiler/')) {
    if (/building_\{/i.test(content) || /f["']building_/i.test(content)) {
      warnings.push(
        `${filePath}: check node naming — buildings must use merged "buildings_{group}_t_{tx}_{tz}", never per-building nodes`,
      );
    }
  }

  if (filePath === 'web/src/vehicles/vehicleProfiles.ts') {
    if (/auto[-_]?rickshaw/i.test(content)) {
      issues.push(`${filePath}: auto-rickshaw must NOT be included in South Mumbai v1 profiles`);
    }
    const seatMatch = content.match(/driverSeatOffset\s*:\s*\[\s*([-+]?\d*\.?\d+)/);
    if (seatMatch && Number(seatMatch[1]) >= 0) {
      issues.push(
        `${filePath}: driverSeatOffset X=${seatMatch[1]} should be < 0 (RIGHT side facing +z for left-hand traffic)`,
      );
    }
    const exitMatch = content.match(/exitKerbOffset\s*:\s*\[\s*([-+]?\d*\.?\d+)/);
    if (exitMatch && Number(exitMatch[1]) <= 0) {
      issues.push(
        `${filePath}: exitKerbOffset X=${exitMatch[1]} should be > 0 (LEFT kerb side facing +z for left-hand traffic)`,
      );
    }
  }

  if (filePath.startsWith('web/src/physics/') && content.includes('new RAPIER.World')) {
    if (!content.includes('.free()')) {
      issues.push(`${filePath}: creates RAPIER.World without calling .free()`);
    }
    if (content.includes('createCollider') && !content.includes('removeCollider')) {
      issues.push(`${filePath}: creates Rapier colliders without removeCollider cleanup`);
    }
  }
}

function inspectBranch(baseRef, worker, branch) {
  const issues = [];
  const warnings = [];

  const changedRaw = git(['diff', '--name-status', `${baseRef}...${branch}`]).trim();
  if (!changedRaw) {
    return { branch, files: 0, issues, warnings, empty: true };
  }

  const changedEntries = changedRaw.split(/\r?\n/).map((line) => {
    const parts = line.split('\t');
    return { status: parts[0], filePath: parts[parts.length - 1] };
  });

  const ownershipRules = WORKER_OWNERSHIP[worker];

  for (const { status, filePath } of changedEntries) {
    if (FORBIDDEN_RE.test(filePath)) {
      issues.push(`Forbidden brand string in path: ${filePath}`);
    }
    if (FROZEN_PATHS.some((re) => re.test(filePath))) {
      issues.push(`Modified frozen path: ${filePath}`);
    }
    if (ownershipRules && !ownershipRules.some((re) => re.test(filePath))) {
      warnings.push(`Path outside ${worker} owned paths: ${filePath} (${status})`);
    }
  }

  const patch = git(['diff', '--unified=0', `${baseRef}...${branch}`]);
  let currentFile = '';
  for (const line of patch.split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6);
      continue;
    }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    const added = line.slice(1);
    if (FORBIDDEN_RE.test(added)) {
      issues.push(`${currentFile}: forbidden brand string in added line: ${added.trim()}`);
    }
    if (
      (currentFile.startsWith('pipeline/src/') || currentFile.startsWith('web/src/')) &&
      /traffic_side\s*[:=]\s*['"]right['"]/.test(added)
    ) {
      issues.push(`${currentFile}: hardcoded right-hand traffic_side: ${added.trim()}`);
    }
  }

  for (const { status, filePath } of changedEntries) {
    if (status === 'D') continue;
    if (!/\.(ts|tsx|js|mjs|py)$/.test(filePath)) continue;
    try {
      const content = git(['show', `${branch}:${filePath}`]);
      checkFileContentForHeuristics(filePath, content, issues, warnings);
    } catch {
      // Ignore unreadable/binary entries
    }
  }

  const changedPaths = new Set(changedEntries.map((e) => e.filePath));
  if (changedPaths.has('web/src/vehicles/taxiModel.ts') && !changedPaths.has('assets/ASSETS.md')) {
    issues.push('web/src/vehicles/taxiModel.ts added/modified without updating assets/ASSETS.md');
  }

  return { branch, files: changedEntries.length, issues, warnings, empty: false };
}

function main() {
  const { baseRef, targets, ifExists } = parseArgs(process.argv.slice(2));
  let hasFailure = false;

  for (const { worker, branch } of targets) {
    if (!branchExists(branch)) {
      const msg = `[check-diffs] ${branch}: branch not found`;
      if (ifExists) {
        console.log(`${msg} (skipped)`);
        continue;
      }
      console.error(`${msg} (FAIL)`);
      hasFailure = true;
      continue;
    }

    const res = inspectBranch(baseRef, worker, branch);
    if (res.empty) {
      console.log(`[check-diffs] ${branch}: no diff against ${baseRef}`);
      continue;
    }

    console.log(
      `[check-diffs] ${branch}: ${res.files} changed file(s), ${res.issues.length} issue(s), ${res.warnings.length} warning(s)`,
    );
    for (const w of res.warnings) {
      console.log(`  WARN: ${w}`);
    }
    for (const issue of res.issues) {
      console.error(`  FAIL: ${issue}`);
      hasFailure = true;
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
  } else {
    console.log('[check-diffs] PASS');
  }
}

main();
