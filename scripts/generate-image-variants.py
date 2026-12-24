"""Generate smaller WebP copies without modifying source diagrams."""
from pathlib import Path
import hashlib, json
from PIL import Image, ImageChops

root = Path(__file__).resolve().parents[1]
manifest = {}
before = after = previews = 0
for path in sorted((root / "assets").rglob("*.png")):
    if "optimized" in path.parts or path.stat().st_size < 30000:
        continue
    rel = path.relative_to(root).as_posix()
    out = root / "assets" / "optimized"
    out.mkdir(exist_ok=True)
    with Image.open(path) as opened:
        original = opened.convert("RGBA" if "A" in opened.getbands() or "transparency" in opened.info else "RGB")
        width, height = original.size
        stem = path.parent.name + "-" + path.stem
        tag = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
        full = out / (stem + "." + tag + ".webp")
        original.save(full, "WEBP", lossless=True, method=6, exact=True)
        with Image.open(full) as decoded:
            assert decoded.convert(original.mode).tobytes() == original.tobytes(), rel
        entry = {"full": rel, "width": width}
        if full.stat().st_size < path.stat().st_size:
            entry["full"] = full.relative_to(root).as_posix()
        else:
            full.unlink()
        # Mobile preview only for wide textbook diagrams. Full-resolution
        # lossless image (or the unchanged PNG) remains available for zoom.
        if rel.startswith("assets/figure/") and width > 1250:
            preview_width = 1200
            preview_height = round(height * preview_width / width)
            small = original.resize((preview_width, preview_height), Image.Resampling.LANCZOS)
            preview = out / (stem + "-1200." + tag + ".webp")
            small.save(preview, "WEBP", lossless=True, method=6, exact=True)
            full_size = (root / entry["full"]).stat().st_size
            if preview.stat().st_size < full_size * .90:
                entry.update(preview=preview.relative_to(root).as_posix(), previewWidth=preview_width)
                previews += 1
            else:
                preview.unlink()
        if entry["full"] != rel or "preview" in entry:
            manifest[rel] = entry
            before += path.stat().st_size
            after += (root / entry["full"]).stat().st_size
            print(f"{rel}: {path.stat().st_size} -> {(root / entry['full']).stat().st_size}")
template = "/* Generated image variant manifest + runtime helpers. Original files stay unchanged. */\n(function(root){\n 'use strict';\n const variants = __VARIANTS__;\n function attributes(path,width){\n  const entry=variants[path];\n  if(!entry)return '';\n  if(!width||!entry.preview)return entry.full===path?'':' srcset=\"'+entry.full+'\"';\n  const size=Math.min(width,1440);\n  return ' srcset=\"'+entry.preview+' '+entry.previewWidth+'w, '+entry.full+' '+entry.width+'w\" sizes=\"(max-width: 767px) calc(100vw - 40px), (max-width: 1200px) 75vw, '+size+'px\"';\n }\n root.ExamImageVariants={attributes};\n // An unsupported format or incomplete deployment must never hide a diagram.\n if(root.document)root.document.addEventListener('error',event=>{\n  const img=event.target;\n  if(img?.tagName==='IMG'&&img.hasAttribute('srcset')&&variants[img.getAttribute('src')]){\n   img.removeAttribute('srcset');img.removeAttribute('sizes');\n  }\n },true);\n})(typeof window==='undefined'?globalThis:window);\n"
(root / "src/interaction/image-variants.js").write_text(template.replace("__VARIANTS__", json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))), encoding="utf-8")
print(f"IMAGE_STATS images={len(manifest)} originals={before} optimized_full={after} mobile_previews={previews}")
