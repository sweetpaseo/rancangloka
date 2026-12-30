import hashlib
import os
from PIL import Image

SRC_PATH = '.wrangler/state/v3/r2/rancangloka-media/blobs/1b8d90dd98fe44a1f77d6048df72afdba607cf710ca406502e023e69c5a1539f000001a1169dbb7b'
EXPECTED_SRC_SHA = 'cb5c343af17ef91b13e63c23a818604040512ad6a79282ffd3d1c2520c956144'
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

    # 2. Open and inspect
    with Image.open(SRC_PATH) as img:
        src_w, src_h = img.size
        print(f"Source dimensions: {src_w} x {src_h}, format: {img.format}, mode: {img.mode}")

        target_ratio = TARGET_W / TARGET_H
        src_ratio = src_w / src_h

        if src_ratio > target_ratio:
            # Source wider than target -> crop sides
            new_w = src_h * target_ratio
            left = (src_w - new_w) / 2
            crop_box = (left, 0, left + new_w, src_h)
        else:
            # Source taller than target -> crop top/bottom
            new_h = src_w / target_ratio
            top = (src_h - new_h) / 2
            crop_box = (0, top, src_w, top + new_h)

        print(f"Crop box: {crop_box} (cutting only {src_h - (crop_box[3] - crop_box[1]):.2f}px height)")
        cropped = img.crop(crop_box)
        resized = cropped.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)

        os.makedirs('artifacts', exist_ok=True)
        out_path = 'artifacts/cover-1315x660.webp'
        resized.save(out_path, format='WEBP', quality=90, method=6)

    # 3. Verify derivative output
    with open(out_path, 'rb') as f:
        out_bytes = f.read()
    out_sha = hashlib.sha256(out_bytes).hexdigest()

    with Image.open(out_path) as out_img:
        print(f"Derivative dimensions: {out_img.size}")
        print(f"Derivative format: {out_img.format}")
        print(f"Derivative byte size: {len(out_bytes)}")
        print(f"Derivative SHA-256: {out_sha}")

if __name__ == '__main__':
    main()
