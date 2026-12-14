import fs from 'node:fs/promises';
import path from 'node:path';
import { inspect, optimise } from '../model_pipeline.mjs';

function formatNumber(n) {
  return Number(n).toLocaleString('en-US');
}

function calcReductionPct(origBytes, optBytes) {
  if (!origBytes) return 0;
  return Math.round(((origBytes - optBytes) / origBytes) * 1000) / 10;
}

async function main() {
  const targetArg = process.argv[2];
  if (!targetArg) {
    console.error('Usage: node scripts/measure.mjs <path-to-glb>');
    process.exitCode = 1;
    return;
  }

  const filePath = path.resolve(process.cwd(), targetArg);
  const inputBuffer = await fs.readFile(filePath);
  const orig = await inspect(inputBuffer);

  const rows = [];
  for (const codec of ['meshopt', 'draco']) {
    const result = await optimise(inputBuffer, { compression: codec });
    rows.push({
      Model: path.basename(filePath),
      Codec: codec,
      'Original (B)': formatNumber(orig.bytes),
      'Optimised (B)': formatNumber(result.inspect.bytes),
      'Reduction %': `${calcReductionPct(orig.bytes, result.inspect.bytes)}%`,
      'Triangles (Before -> After)': `${formatNumber(orig.triangles)} -> ${formatNumber(result.inspect.triangles)}`,
      'Textures (Before -> After)': `${orig.textures} -> ${result.inspect.textures}`,
      'Time (ms)': result.processing_ms,
    });
  }

  console.log(`\nMeasurement report for ${filePath}`);
  console.table(rows);
}

main().catch((err) => {
  console.error('Measurement failed:', err.message);
  process.exitCode = 1;
});

