from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

RAW = Path("images_raw")
OUT = Path("public/images")
OUT.mkdir(parents=True, exist_ok=True)

NAMES = [
    "baf-mig29",
    "navy-f25",
    "j10ce-zhuhai",
    "t129-airshow",
    "j10-airshow",
    "eurofighter",
    "navy-jetty",
]

MIN_WIDTH = 1400  # smaller photos are enlarged to this width
MAX_WIDTH = 2200  # very big photos are made smaller (faster video)
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def find_file(stem: str):
    for path in RAW.iterdir():
        if path.stem.lower() == stem and path.suffix.lower() in EXTENSIONS:
            return path
    return None


for name in NAMES:
    path = find_file(name)
    if path is None:
        print(f"MISSING: {name} (not found in images_raw)")
        continue

    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    width, height = image.size
    note = "kept"

    if width < MIN_WIDTH:
        scale = MIN_WIDTH / width
        image = image.resize((round(width * scale), round(height * scale)), Image.LANCZOS)
        image = image.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
        note = f"enlarged x{scale:.1f} + sharpened"
    elif width > MAX_WIDTH:
        scale = MAX_WIDTH / width
        image = image.resize((round(width * scale), round(height * scale)), Image.LANCZOS)
        note = "made smaller"

    image.save(OUT / f"{name}.jpg", quality=92)
    print(f"{name}: {width}x{height} -> {image.size[0]}x{image.size[1]} ({note})")

print("Done. Clean photos are in public/images")