import { NodeIO, Primitive } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  EXTTextureWebP,
  KHRDracoMeshCompression,
} from '@gltf-transform/extensions';
import {
  cloneDocument,
  compressTexture,
  dedup,
  draco,
  meshopt,
  prune,
  quantize,
  simplify,
  weld,
} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const MODE_NAMES = {
  [Primitive.Mode.POINTS]: 'POINTS',
  [Primitive.Mode.LINES]: 'LINES',
  [Primitive.Mode.LINE_LOOP]: 'LINE_LOOP',
  [Primitive.Mode.LINE_STRIP]: 'LINE_STRIP',
  [Primitive.Mode.TRIANGLES]: 'TRIANGLES',
  [Primitive.Mode.TRIANGLE_STRIP]: 'TRIANGLE_STRIP',
  [Primitive.Mode.TRIANGLE_FAN]: 'TRIANGLE_FAN',
};

const RASTER_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
]);

let ioInitPromise = null;

/**
 * Initializes and caches a NodeIO instance with all standard glTF extensions
 * plus Draco and Meshopt WASM codecs.
 */
export async function getIO() {
  if (!ioInitPromise) {
    ioInitPromise = (async () => {
      const [dracoDecoder, dracoEncoder] = await Promise.all([
        draco3d.createDecoderModule(),
        draco3d.createEncoderModule(),
        MeshoptDecoder.ready,
        MeshoptEncoder.ready,
        MeshoptSimplifier.ready,
      ]);

      return new NodeIO()
        .registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({
          'draco3d.decoder': dracoDecoder,
          'draco3d.encoder': dracoEncoder,
          'meshopt.decoder': MeshoptDecoder,
          'meshopt.encoder': MeshoptEncoder,
        });
    })();
  }
  return ioInitPromise;
}

/**
 * Validates that a buffer starts with the glTF 2.0 binary (GLB) header.
 * @param {Buffer|Uint8Array} buffer
 */
export function isValidGlbBuffer(buffer) {
  if (!buffer || buffer.byteLength < 12) return false;
  const view = new Uint8Array(buffer.buffer, buffer.byteOffset, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46;
}

/**
 * Computes triangle count for a glTF Primitive based on its indices (or POSITION count)
 * and draw mode. Returns { triangles, unsupportedMode }.
 */
function countPrimitiveTriangles(prim) {
  const mode = prim.getMode();
  const indices = prim.getIndices();
  const pos = prim.getAttribute('POSITION');
  const elementCount = indices ? indices.getCount() : pos ? pos.getCount() : 0;

  switch (mode) {
    case Primitive.Mode.TRIANGLES:
      return { triangles: Math.floor(elementCount / 3), unsupportedMode: null };
    case Primitive.Mode.TRIANGLE_STRIP:
    case Primitive.Mode.TRIANGLE_FAN:
      return {
        triangles: elementCount >= 3 ? elementCount - 2 : 0,
        unsupportedMode: null,
      };
    default:
      return {
        triangles: 0,
        unsupportedMode: MODE_NAMES[mode] ?? `UNKNOWN(${mode})`,
      };
  }
}

/**
 * Inspects a parsed glTF Transform Document without re-reading the binary.
 */
function inspectDocument(doc, byteLength) {
  const root = doc.getRoot();
  const meshes = root.listMeshes();
  const materials = root.listMaterials();
  const textures = root.listTextures();
  const extensionsUsed = root.listExtensionsUsed().map((ext) => ext.extensionName);

  let primitiveCount = 0;
  let totalTriangles = 0;
  let totalVertices = 0;
  const unsupportedModes = new Set();

  for (const mesh of meshes) {
    for (const prim of mesh.listPrimitives()) {
      primitiveCount += 1;
      const pos = prim.getAttribute('POSITION');
      if (pos) {
        totalVertices += pos.getCount();
      }
      const { triangles, unsupportedMode } = countPrimitiveTriangles(prim);
      totalTriangles += triangles;
      if (unsupportedMode) {
        unsupportedModes.add(unsupportedMode);
      }
    }
  }

  const textureDetails = textures.map((tex) => {
    const size = tex.getSize();
    const image = tex.getImage();
    return {
      name: tex.getName() || tex.getURI() || null,
      mimeType: tex.getMimeType() || null,
      width: size ? size[0] : null,
      height: size ? size[1] : null,
      bytes: image ? image.byteLength : null,
    };
  });

  const unsupportedPrimitiveModes = [...unsupportedModes];
  const warnings = [];
  if (unsupportedPrimitiveModes.length > 0) {
    warnings.push(
      `Unsupported primitive draw mode(s) excluded from triangle count: ${unsupportedPrimitiveModes.join(', ')}`
    );
  }

  return {
    bytes: byteLength,
    meshes: meshes.length,
    primitives: primitiveCount,
    triangles: totalTriangles,
    vertices: totalVertices,
    materials: materials.length,
    textures: textures.length,
    textureDetails,
    compression: {
      draco: extensionsUsed.includes(KHRDracoMeshCompression.EXTENSION_NAME),
      meshopt: extensionsUsed.includes(EXTMeshoptCompression.EXTENSION_NAME),
    },
    extensionsUsed,
    unsupportedPrimitiveModes,
    warnings,
  };
}

/**
 * Inspects a GLB buffer and returns measured geometry, material, texture, and
 * compression extension metadata.
 * @param {Buffer|Uint8Array} inputBuffer
 */
export async function inspect(inputBuffer) {
  const bytes = inputBuffer instanceof Uint8Array ? inputBuffer : new Uint8Array(inputBuffer);
  if (!isValidGlbBuffer(bytes)) {
    throw new Error('Invalid GLB file: missing glTF binary magic header');
  }

  const io = await getIO();
  const doc = await io.readBinary(bytes);
  return inspectDocument(doc, bytes.byteLength);
}

/**
 * Converts eligible raster textures to WebP and enforces maxTextureSize,
 * safely skipping missing, empty, or pre-compressed (e.g. KTX2) textures.
 */
async function compressTexturesSafely(doc, maxTextureSize, warnings) {
  const textures = doc.getRoot().listTextures();

  for (let i = 0; i < textures.length; i += 1) {
    const texture = textures[i];
    const label = texture.getName() || texture.getURI() || `texture_${i}`;
    const mimeType = texture.getMimeType();
    const image = texture.getImage();

    if (!image || image.byteLength === 0) {
      warnings.push(`Skipped texture "${label}": missing image data`);
      continue;
    }

    if (!RASTER_MIME_TYPES.has(mimeType)) {
      warnings.push(
        `Skipped texture "${label}": unsupported or pre-compressed format "${mimeType || 'unknown'}"`
      );
      continue;
    }

    const size = texture.getSize();
    const exceedsCap = Boolean(size && (size[0] > maxTextureSize || size[1] > maxTextureSize));

    if (mimeType === 'image/webp' && !exceedsCap) {
      continue;
    }

    try {
      await compressTexture(texture, {
        encoder: sharp,
        targetFormat: 'webp',
        resize: size ? [maxTextureSize, maxTextureSize] : undefined,
      });
    } catch (err) {
      warnings.push(`Failed to compress texture "${label}": ${err.message}`);
    }
  }

  const webpExtension = doc.createExtension(EXTTextureWebP);
  if (textures.some((tex) => tex.getMimeType() === 'image/webp')) {
    webpExtension.setRequired(true);
  } else {
    webpExtension.dispose();
  }
}

/**
 * Optimises a GLB buffer using dedup, prune, weld, optional simplification,
 * WebP texture compression via sharp, and meshopt (default) or draco compression.
 *
 * @param {Buffer|Uint8Array} inputBuffer
 * @param {{ compression?: 'meshopt' | 'draco', maxTextureSize?: number, simplify?: boolean | { ratio?: number, error?: number } }} [options]
 */
export async function optimise(inputBuffer, options = {}) {
  const bytes = inputBuffer instanceof Uint8Array ? inputBuffer : new Uint8Array(inputBuffer);
  if (!isValidGlbBuffer(bytes)) {
    throw new Error('Invalid GLB file: missing glTF binary magic header');
  }

  const compression = options.compression === 'draco' ? 'draco' : 'meshopt';
  const maxTextureSize =
    Number.isFinite(Number(options.maxTextureSize)) && Number(options.maxTextureSize) > 0
      ? Math.floor(Number(options.maxTextureSize))
      : 2048;

  const startMs = performance.now();
  const io = await getIO();
  const doc = await io.readBinary(bytes);
  const warnings = [];

  await doc.transform(dedup(), prune(), weld());

  if (options.simplify) {
    const simplifyOpts = typeof options.simplify === 'object' ? options.simplify : {};
    await doc.transform(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: simplifyOpts.ratio ?? 0.75,
        error: simplifyOpts.error ?? 0.001,
      })
    );
  }

  await compressTexturesSafely(doc, maxTextureSize, warnings);

  // Clear conflicting geometry compression extension if input already used the other codec.
  const unusedExtName =
    compression === 'draco'
      ? EXTMeshoptCompression.EXTENSION_NAME
      : KHRDracoMeshCompression.EXTENSION_NAME;
  const unusedExt = doc
    .getRoot()
    .listExtensionsUsed()
    .find((ext) => ext.extensionName === unusedExtName);
  if (unusedExt) {
    unusedExt.dispose();
  }

  if (compression === 'draco') {
    await doc.transform(draco({ method: 'edgebreaker' }));
  } else {
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  }

  const outputUint8 = await io.writeBinary(doc);
  const outputBuffer = Buffer.from(
    outputUint8.buffer,
    outputUint8.byteOffset,
    outputUint8.byteLength
  );
  const processing_ms = Math.round(performance.now() - startMs);

  const outputInspect = await inspect(outputBuffer);
  const mergedWarnings = [...new Set([...warnings, ...outputInspect.warnings])];

  return {
    buffer: outputBuffer,
    inspect: outputInspect,
    compression,
    processing_ms,
    warnings: mergedWarnings,
  };
}

/**
 * Measures real geometry and texture byte costs for a single Mesh within a Document.
 */
function measureMeshStats(doc, mesh) {
  const graph = doc.getGraph();
  const accessors = new Set();
  const materials = new Set();
  const textures = new Set();
  let triangles = 0;
  let vertices = 0;

  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    if (pos) {
      vertices += pos.getCount();
    }
    const { triangles: primTris } = countPrimitiveTriangles(prim);
    triangles += primTris;

    const indices = prim.getIndices();
    if (indices) accessors.add(indices);
    for (const attr of prim.listAttributes()) {
      accessors.add(attr);
    }
    for (const target of prim.listTargets()) {
      for (const attr of target.listAttributes()) {
        accessors.add(attr);
      }
    }

    const mat = prim.getMaterial();
    if (mat) materials.add(mat);
  }

  for (const mat of materials) {
    for (const child of graph.listChildren(mat)) {
      if (child.propertyType === 'Texture') {
        textures.add(child);
      }
    }
  }

  let geometry_bytes = 0;
  for (const acc of accessors) {
    const arr = acc.getArray();
    if (arr) geometry_bytes += arr.byteLength;
  }

  let texture_bytes = 0;
  for (const tex of textures) {
    const img = tex.getImage();
    if (img) texture_bytes += img.byteLength;
  }

  return {
    primitives: mesh.listPrimitives().length,
    triangles,
    vertices,
    geometry_bytes,
    texture_bytes,
    total_bytes: geometry_bytes + texture_bytes,
  };
}

/**
 * Measures per-mesh high-detail and low-detail byte sizes from a real GLB file
 * for the QAOA bandwidth-allocation module.
 *
 * @param {Buffer|Uint8Array} inputBuffer
 * @param {{ lowTextureSize?: number, simplifyRatio?: number, simplifyError?: number }} [options]
 */
export async function measureComponents(inputBuffer, options = {}) {
  const bytes = inputBuffer instanceof Uint8Array ? inputBuffer : new Uint8Array(inputBuffer);
  if (!isValidGlbBuffer(bytes)) {
    throw new Error('Invalid GLB file: missing glTF binary magic header');
  }

  const lowTextureSize =
    Number.isFinite(Number(options.lowTextureSize)) && Number(options.lowTextureSize) > 0
      ? Math.floor(Number(options.lowTextureSize))
      : 512;
  const simplifyRatio =
    Number.isFinite(Number(options.simplifyRatio)) &&
    Number(options.simplifyRatio) > 0 &&
    Number(options.simplifyRatio) <= 1
      ? Number(options.simplifyRatio)
      : 0.5;
  const simplifyError =
    Number.isFinite(Number(options.simplifyError)) && Number(options.simplifyError) >= 0
      ? Number(options.simplifyError)
      : 0.01;

  const startMs = performance.now();
  const io = await getIO();
  const highDoc = await io.readBinary(bytes);
  const lowDoc = cloneDocument(highDoc);
  const warnings = [];

  await lowDoc.transform(
    weld(),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: simplifyRatio,
      error: simplifyError,
    }),
    quantize()
  );
  await compressTexturesSafely(lowDoc, lowTextureSize, warnings);

  const highMeshes = highDoc.getRoot().listMeshes();
  const lowMeshes = lowDoc.getRoot().listMeshes();

  const components = highMeshes.map((mesh, index) => {
    const highStats = measureMeshStats(highDoc, mesh);
    const lowMesh = lowMeshes[index];
    const lowStats = lowMesh ? measureMeshStats(lowDoc, lowMesh) : highStats;

    return {
      index,
      name: mesh.getName() || `mesh_${index}`,
      primitives: highStats.primitives,
      triangles: highStats.triangles,
      vertices: highStats.vertices,
      geometry_bytes: highStats.geometry_bytes,
      texture_bytes: highStats.texture_bytes,
      high_detail_bytes: highStats.total_bytes,
      low_triangles: lowStats.triangles,
      low_vertices: lowStats.vertices,
      low_geometry_bytes: lowStats.geometry_bytes,
      low_texture_bytes: lowStats.texture_bytes,
      low_detail_bytes: lowStats.total_bytes,
    };
  });

  return {
    total_bytes: bytes.byteLength,
    component_count: components.length,
    low_texture_size: lowTextureSize,
    simplify_ratio: simplifyRatio,
    processing_ms: Math.round(performance.now() - startMs),
    components,
    warnings: [...new Set(warnings)],
  };
}
