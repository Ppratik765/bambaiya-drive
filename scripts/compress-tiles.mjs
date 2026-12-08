import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const WEB_PKG_JSON = path.join(REPO_ROOT, 'web', 'package.json');
const requireFromWeb = createRequire(WEB_PKG_JSON);

async function importWebPkg(specifier) {
  const resolved = requireFromWeb.resolve(specifier);
  return import(pathToFileURL(resolved).href);
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const buf = fs.readFileSync(filePath);
  hash.update(buf);
  return { bytes: buf.length, sha256: hash.digest('hex') };
}

function writeFileAtomic(targetPath, data) {
  const tmpPath = `${targetPath}.part`;
  fs.writeFileSync(tmpPath, data);
  fs.renameSync(tmpPath, targetPath);
}

async function main() {
  const targetArg = process.argv[2];
  if (!targetArg) {
    console.error('Usage: node scripts/compress-tiles.mjs <world-dir>');
    process.exit(1);
  }
  const worldDir = path.resolve(targetArg);
  const manifestPath = path.join(worldDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error(`Missing manifest.json at ${manifestPath}`);
    process.exit(1);
  }

  const [{ NodeIO }, { EXTMeshoptCompression, KHRMeshQuantization }, { meshopt }, meshoptPkg] =
    await Promise.all([
      importWebPkg('@gltf-transform/core'),
      importWebPkg('@gltf-transform/extensions'),
      importWebPkg('@gltf-transform/functions'),
      importWebPkg('meshoptimizer'),
    ]);

  const MeshoptEncoder = meshoptPkg.MeshoptEncoder || meshoptPkg.default?.MeshoptEncoder;
  const MeshoptDecoder = meshoptPkg.MeshoptDecoder || meshoptPkg.default?.MeshoptDecoder;
  if (!MeshoptEncoder) {
    throw new Error('MeshoptEncoder export not found in meshoptimizer');
  }
  await MeshoptEncoder.ready;
  if (MeshoptDecoder?.ready) {
    await MeshoptDecoder.ready;
  }

  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({
      'meshopt.encoder': MeshoptEncoder,
      ...(MeshoptDecoder ? { 'meshopt.decoder': MeshoptDecoder } : {}),
    });

  // Silence verbose gltf-transform logger output for clean deterministic CLI runs
  const silentLogger = {
    debug() {},
    info() {},
    warn(msg) {
      if (typeof msg === 'string' && msg.includes('Skipping TEXCOORD_0; out of [0,1] range')) {
        return;
      }
      console.warn(msg);
    },
    error(msg) {
      console.error(msg);
    },
  };

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  let glbCount = 0;
  let bytesBefore = 0;
  let bytesAfter = 0;

  const contentHashAcc = crypto.createHash('sha256');
  const sortedTiles = [...(manifest.tiles || [])].sort((a, b) =>
    a.tx !== b.tx ? a.tx - b.tx : a.tz - b.tz,
  );

  for (const tile of sortedTiles) {
    for (const lodKey of ['l0', 'l1', 'l2']) {
      const lodPayload = tile.lods?.[lodKey];
      if (!lodPayload || !Array.isArray(lodPayload.files)) {
        continue;
      }
      let lodTotal = 0;
      for (const fileEntry of lodPayload.files) {
        const fullPath = path.join(worldDir, fileEntry.path);
        if (!fs.existsSync(fullPath)) {
          throw new Error(`Manifest file missing on disk: ${fullPath}`);
        }
        const preStat = fs.statSync(fullPath);
        bytesBefore += preStat.size;

        if (fileEntry.path.endsWith('.glb')) {
          const doc = await io.readBinary(new Uint8Array(fs.readFileSync(fullPath)));
          doc.setLogger(silentLogger);
          const alreadyCompressed = doc
            .getRoot()
            .listExtensionsUsed()
            .some((ext) => ext.extensionName === 'EXT_meshopt_compression');

          if (!alreadyCompressed) {
            await doc.transform(
              meshopt({
                encoder: MeshoptEncoder,
                level: 'high',
                pattern: /^(POSITION|NORMAL|TEXCOORD_0)$/,
              }),
            );
            const compressedBytes = await io.writeBinary(doc);
            writeFileAtomic(fullPath, compressedBytes);
          }
          glbCount += 1;
        }

        const { bytes, sha256 } = sha256File(fullPath);
        fileEntry.bytes = bytes;
        fileEntry.sha256 = sha256;
        lodTotal += bytes;
        bytesAfter += bytes;
        contentHashAcc.update(`${fileEntry.path}:${sha256}`);
      }
      lodPayload.total_bytes = lodTotal;
    }
  }

  manifest.content_hash = contentHashAcc.digest('hex').slice(0, 16);
  writeFileAtomic(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const beforeMb = (bytesBefore / (1024 * 1024)).toFixed(2);
  const afterMb = (bytesAfter / (1024 * 1024)).toFixed(2);
  const ratio = bytesBefore > 0 ? ((1 - bytesAfter / bytesBefore) * 100).toFixed(1) : '0.0';
  console.log(
    `Compressed ${glbCount} GLBs in ${worldDir}: ${beforeMb} MB -> ${afterMb} MB (-${ratio}%), content_hash=${manifest.content_hash}`,
  );
}

await main();
