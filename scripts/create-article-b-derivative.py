import hashlib
import os
from PIL import Image

SRC_PATH = '.wrangler/state/v3/r2/rancangloka-media/blobs/c8b8ce460c6aa9b94e2b345ee1918d625fad383b3b60604260f188e750a9b71a000001a119053ef8'
EXPECTED_SRC_SHA = 'f87275adaf3df50eb3a27982e54cf1fc9f5d27107e62560beff20da263613903'
TARGET_W = 1315
TARGET_H = 660

def main():
    # 1. Read & verify source hash
    with open(SRC_PATH, 'rb') as f:
        src_bytes = f.read()
    src_sha = hashlib.sha256(src_bytes).hexdigest()
    print(f"Source SHA-256: {src_sha}")
    if src_sha != EXPECTED_SRC_SHA:
        raise ValueError(f"Source SHA mismatch! Expected {EXPECTED_SRC_SHA}, got {src_sha}")

    # 2. Open and inspect source
    with Image.open(SRC_PATH) as img:
        src_w, src_h = img.size
        print(f"Source dimensions: {src_w} x {src_h}, format: {img.format}, mode: {img.mode}")

        target_ratio = TARGET_W / TARGET_H
        src_ratio = src_w / src_h

        if src_ratio > target_ratio:
            # Source wider than target -> crop sides symmetrically
            new_w = src_h * target_ratio
            left = (src_w - new_w) / 2
            crop_box = (left, 0, left + new_w, src_h)
            print(f"Crop box (cutting {src_w - (crop_box[2] - crop_box[0]):.3f}px width): {crop_box}")
        else:
            # Source taller than target -> crop top/bottom symmetrically
            new_h = src_w / target_ratio
            top = (src_h - new_h) / 2
            crop_box = (0, top, src_w, top + new_h)
            print(f"Crop box (cutting {src_h - (crop_box[3] - crop_box[1]):.3f}px height): {crop_box}")

        cropped = img.crop(crop_box)
        resized = cropped.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)

        os.makedirs('artifacts', exist_ok=True)
        out_path = 'artifacts/article-b-cover-1315x660.webp'
        resized.save(out_path, format='WEBP', quality=90, method=6)
        print(f"Saved derivative to: {out_path}")

    # 3. Verify derivative output
    with open(out_path, 'rb') as f:
        out_bytes = f.read()
    out_sha = hashlib.sha256(out_bytes).hexdigest()

    with Image.open(out_path) as out_img:
        out_w, out_h = out_img.size
        out_format = out_img.format

    print("\n--- DERIVATIVE VERIFICATION ---")
    print(f"Derivative Path:       {out_path}")
    print(f"Derivative SHA-256:    {out_sha}")
    print(f"Derivative Dimensions: {out_w} x {out_h}")
    print(f"Derivative Format:     {out_format}")
    print(f"Derivative Size:       {len(out_bytes)} bytes")
    print(f"Processing:            Lanczos, WebP quality=90, method=6")

if __name__ == '__main__':
    main()
