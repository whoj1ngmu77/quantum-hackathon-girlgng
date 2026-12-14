import json
import struct
from pathlib import Path
from typing import Any

GLB_MAGIC = 0x46546C67  # "glTF"
JSON_CHUNK = 0x4E4F534A  # "JSON"


def inspect_glb(file_path: str | Path) -> dict[str, Any]:
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"Asset file not found: {path}")

    raw = path.read_bytes()
    file_size = len(raw)

    if path.suffix.lower() == ".gltf":
        gltf_json = json.loads(raw.decode("utf-8"))
        version = gltf_json.get("asset", {}).get("version", "2.0")
    else:
        if file_size < 20:
            raise ValueError("File too small to be a valid GLB")
        magic, version, _ = struct.unpack_from("<3I", raw, 0)
        if magic != GLB_MAGIC:
            raise ValueError("Not a binary GLB file (invalid magic header)")

        offset = 12
        gltf_json = {}
        while offset + 8 <= len(raw):
            chunk_len, chunk_type = struct.unpack_from("<2I", raw, offset)
            offset += 8
            chunk_data = raw[offset : offset + chunk_len]
            offset += chunk_len
            if chunk_type == JSON_CHUNK:
                gltf_json = json.loads(chunk_data.decode("utf-8"))
                break

    accessors = gltf_json.get("accessors", [])
    meshes = gltf_json.get("meshes", [])
    textures = gltf_json.get("textures", [])
    images = gltf_json.get("images", [])

    triangle_count = 0
    vertex_count = 0
    primitive_count = 0

    for mesh in meshes:
        for prim in mesh.get("primitives", []):
            primitive_count += 1
            attrs = prim.get("attributes", {})
            pos_idx = attrs.get("POSITION")
            if pos_idx is not None and pos_idx < len(accessors):
                vertex_count += accessors[pos_idx].get("count", 0)

            mode = prim.get("mode", 4)  # 4 = TRIANGLES
            idx_acc = prim.get("indices")
            if mode == 4:
                if idx_acc is not None and idx_acc < len(accessors):
                    triangle_count += accessors[idx_acc].get("count", 0) // 3
                elif pos_idx is not None and pos_idx < len(accessors):
                    triangle_count += accessors[pos_idx].get("count", 0) // 3

    return {
        "file_name": path.name,
        "file_size_bytes": file_size,
        "gltf_version": version,
        "mesh_count": len(meshes),
        "primitive_count": primitive_count,
        "triangle_count": triangle_count,
        "vertex_count": vertex_count,
        "texture_count": len(textures),
        "image_count": len(images),
        "extensions_used": gltf_json.get("extensionsUsed", []),
    }


if __name__ == "__main__":
    print(json.dumps(inspect_glb("sample-assets/DamagedHelmet.glb"), indent=2))
