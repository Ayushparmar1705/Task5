"""Prepare the hero motion from the user-supplied screen recording.

Requires opencv-python-headless, numpy and imageio-ffmpeg. Run from the root:
  python scripts/prepare_hero_video.py

Only the reveal (2.3–8.1 seconds) is used. Small recorded interface regions are
inpainted; this cannot recover the original pixels obscured by text/cursors.
The scene and cloth motion otherwise come directly from the reference.
"""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / ".tmp" / "media-tools"))

import cv2
import imageio_ffmpeg
import numpy as np

SOURCE = ROOT / "WhatsApp Video 2026-12-21 at 3.50.45 PM.mp4"
OUTPUT = ROOT / "public" / "videos" / "hero-cloth-reveal.mp4"
POSTER = ROOT / "public" / "images" / "hero-cloth-poster.webp"
FINALE = ROOT / "public" / "images" / "hero-cloth-finale.webp"
FIRST, LAST, FPS = 69, 243, 30


def frame_at(capture, index):
    capture.set(cv2.CAP_PROP_POS_FRAMES, index)
    ok, frame = capture.read()
    if not ok:
        raise RuntimeError(f"Cannot read reference frame {index}")
    return frame


def main():
    capture = cv2.VideoCapture(str(SOURCE))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open {SOURCE}")
    reference = frame_at(capture, 75)
    gray_reference = cv2.cvtColor(reference, cv2.COLOR_BGR2GRAY)
    label = gray_reference[221:233, 800:925].copy()
    cursor = gray_reference[248:266, 808:826].copy()
    height, width = reference.shape[:2]
    base_mask = np.zeros((height, width), dtype=np.uint8)

    # Static recorded navigation, HUD and utility text. These regions never
    # contain the cloth's principal folds or silhouette during the opening.
    boxes = [
        (52, 26, 217, 49), (238, 22, 399, 55),
        (670, 29, 731, 47), (764, 29, 882, 47),
        (919, 29, 988, 47), (1021, 29, 1158, 47),
        (1203, 30, 1236, 45), (1071, 98, 1238, 115),
        (1122, 120, 1237, 137), (49, 713, 98, 730),
        (1166, 704, 1237, 737),
    ]
    for x1, y1, x2, y2 in boxes:
        base_mask[y1:y2, x1:x2] = 255
    cv2.line(base_mask, (50, 79), (1234, 79), 255, 3)

    # The hairline guide is fixed to the recording viewport, not the scene.
    ys = np.arange(171, 742)
    xs = 550 + 392 * np.sqrt(np.maximum(0, 1 - ((ys - 456) / 345) ** 2))
    arc = np.column_stack([xs, ys]).astype(np.int32)
    cv2.polylines(base_mask, [arc], False, 255, 5)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    command = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{width}x{height}",
        "-r", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
        "-preset", "slow", "-crf", "18", "-g", "1", "-bf", "0",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUTPUT),
    ]
    encoder = subprocess.Popen(command, stdin=subprocess.PIPE)
    capture.set(cv2.CAP_PROP_POS_FRAMES, FIRST)
    last_clean = None
    for index in range(FIRST, LAST + 1):
        ok, frame = capture.read()
        if not ok:
            raise RuntimeError(f"Cannot read reference frame {index}")
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        mask = base_mask.copy()

        # Captions occupy a fixed corner. Isolate their strokes instead of
        # replacing a large rectangle of reflected floor/car detail.
        region = gray[562:630, 45:200]
        strokes = cv2.morphologyEx(region, cv2.MORPH_TOPHAT, np.ones((9, 9), np.uint8))
        strokes = np.where(strokes > 32, 255, 0).astype(np.uint8)
        mask[562:630, 45:200] |= cv2.dilate(strokes, np.ones((3, 3), np.uint8))

        search = gray[145:752, 680:1060]
        match = cv2.matchTemplate(search, label, cv2.TM_CCOEFF_NORMED)
        _, confidence, _, (x, y) = cv2.minMaxLoc(match)
        if confidence > 0.42:
            x, y = x + 680, y + 145
            mask[max(0, y - 3):y + 16, x - 2:x + 129] = 255
            cv2.circle(mask, (x - 24, y + 6), 13, 255, -1)

        match = cv2.matchTemplate(search, cursor, cv2.TM_CCOEFF_NORMED)
        _, confidence, _, (x, y) = cv2.minMaxLoc(match)
        if confidence > 0.45:
            x, y = x + 680, y + 145
            mask[y - 2:y + 20, x - 2:x + 20] = 255

        clean = cv2.inpaint(frame, mask, 3, cv2.INPAINT_TELEA)
        encoder.stdin.write(clean.tobytes())
        if index == FIRST:
            cv2.imwrite(str(POSTER), clean, [cv2.IMWRITE_WEBP_QUALITY, 92])
        last_clean = clean
        if (index - FIRST) % 30 == 0:
            print(f"Prepared {index - FIRST + 1}/{LAST - FIRST + 1} frames", flush=True)
    encoder.stdin.close()
    if encoder.wait() != 0:
        raise RuntimeError("Video encoding failed")
    capture.release()
    cv2.imwrite(str(FINALE), last_clean, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(f"Saved {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size / 1024**2:.1f} MiB)")


if __name__ == "__main__":
    main()
