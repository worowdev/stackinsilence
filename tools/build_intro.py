#!/usr/bin/env python3
"""
STACK IN SILENCE — Intro Media & Manifest Build Pipeline
Builds:
  - public/assets/intro/intro.mp4       (H.264 High, 30fps, 1280x720, +faststart, AAC ~128k)
  - public/assets/intro/intro.webm      (VP9, 30fps, 1280x720, Opus ~112k)
  - public/assets/intro/intro-poster.webp (Frame 1 WebP poster for immediate LCP paint)
  - public/assets/intro/intro.manifest.json (Duration + normalized 0..1 final-frame & live-sprite bboxes)
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave
import zipfile

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image

RAW_FRAMES_ZIP = os.path.join("assets", "raw", "brand_intro_frames_30fps_smooth_1.zip")
RAW_AUDIO_SRC = os.path.join("assets", "raw", "intro-original.mp4")
OUT_DIR = os.path.join("public", "assets", "intro")
FPS = 30
EXPECTED_WIDTH = 1280
EXPECTED_HEIGHT = 720
MAX_SIZE_BYTES = 8 * 1024 * 1024  # 8 MB


def get_ffmpeg() -> str:
    sys_ffmpeg = shutil.which("ffmpeg")
    if sys_ffmpeg:
        return sys_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def run_ffmpeg(cmd: list[str], desc: str, check: bool = True) -> subprocess.CompletedProcess:
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if check and proc.returncode != 0:
        print(f"ERROR during {desc}:\n{proc.stderr}", file=sys.stderr)
        sys.exit(proc.returncode)
    return proc


def extract_frames(zip_path: str, dest_dir: str) -> tuple[int, str, str]:
    """Extract frame_0001..frame_N PNGs and return count, first path, last path."""
    with zipfile.ZipFile(zip_path, "r") as z:
        pngs = sorted(n for n in z.namelist() if n.lower().endswith(".png"))
        if not pngs:
            raise RuntimeError(f"No PNG frames found in {zip_path}")
        for idx, member in enumerate(pngs, start=1):
            out_path = os.path.join(dest_dir, f"frame_{idx:04d}.png")
            with open(out_path, "wb") as f:
                f.write(z.read(member))
    return len(pngs), os.path.join(dest_dir, "frame_0001.png"), os.path.join(dest_dir, f"frame_{len(pngs):04d}.png")


def measure_audio_duration(ffmpeg_exe: str, media_path: str, tmp_dir: str) -> tuple[float, str]:
    """Decode audio stream to PCM WAV to measure exact sample duration."""
    wav_path = os.path.join(tmp_dir, "raw_audio.wav")
    run_ffmpeg([
        ffmpeg_exe, "-y", "-i", media_path,
        "-vn", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", wav_path
    ], "extract raw WAV audio")
    with wave.open(wav_path, "rb") as w:
        dur = w.getnframes() / float(w.getframerate())
    return dur, wav_path


def process_audio(ffmpeg_exe: str, raw_wav: str, duration_s: float, out_wav: str) -> dict:
    """Two-pass EBU R128 loudness normalization (I=-17, TP=-1.9 headroom for AAC/Opus <= -1.5 dBTP, LRA=9) + 150ms fade-in + 300ms fade-out."""
    p1 = run_ffmpeg([
        ffmpeg_exe, "-y", "-i", raw_wav,
        "-af", "loudnorm=I=-17:TP=-2.5:LRA=9:print_format=json",
        "-f", "null", "-"
    ], "loudnorm pass 1")

    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if not m:
        raise RuntimeError(f"Could not parse loudnorm JSON:\n{p1.stderr}")
    stats = json.loads(m.group(0))

    fade_out_start = max(0.0, duration_s - 0.30)
    af = (
        f"loudnorm=I=-17:TP=-2.5:LRA=9:"
        f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']},"
        f"afade=t=in:st=0:d=0.15,"
        f"afade=t=out:st={fade_out_start:.4f}:d=0.30"
    )
    run_ffmpeg([
        ffmpeg_exe, "-y", "-i", raw_wav,
        "-af", af,
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", out_wav
    ], "loudnorm pass 2 + fades")
    return stats


def check_ebur128(ffmpeg_exe: str, media_path: str) -> dict:
    """Verify integrated loudness (LUFS) and true peak (dBTP) of an audio/video file."""
    proc = run_ffmpeg([
        ffmpeg_exe, "-i", media_path, "-vn",
        "-af", "ebur128=peak=true", "-f", "null", "-"
    ], f"ebur128 verify {os.path.basename(media_path)}")
    i_match = re.findall(r"I:\s*([-\d.]+)\s*LUFS", proc.stderr)
    tp_match = re.findall(r"Peak:\s*([-\d.]+)\s*dBFS", proc.stderr)
    return {
        "integratedLufs": float(i_match[-1]) if i_match else None,
        "truePeakDbtp": float(tp_match[-1]) if tp_match else None,
    }


def measure_manifest_bboxes(final_frame_path: str, frame_count: int) -> dict:
    """Measure precise normalized 0..1 bboxes from frame_0238 and live sprite content fractions."""
    f = cv2.imread(final_frame_path)
    if f is None:
        raise RuntimeError(f"Failed to read final frame {final_frame_path}")
    H, W, _ = f.shape
    gray = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)

    # Side-margin studio wall background ramp
    left_bg = np.median(f[:, 40:180, :], axis=1)
    right_bg = np.median(f[:, 1100:1240, :], axis=1)
    ramp = np.linspace(0, 1, W)[None, :, None]
    bg = (1.0 - ramp) * left_bg[:, None, :] + ramp * right_bg[:, None, :]
    diff = np.linalg.norm(f.astype(float) - bg, axis=-1)

    # 1. Wordmark ink bbox
    wm_mask = gray[10:230, 460:860] < 140
    wys, wxs = np.where(wm_mask)
    wx0, wx1 = int(wxs.min()) + 460, int(wxs.max()) + 460
    wy0, wy1 = int(wys.min()) + 10, int(wys.max()) + 10

    # 2. Horizontal steel rail bbox
    r_means = gray[245:290, 50:1230].mean(axis=1)
    r_idx = np.where(r_means < 150)[0]
    ry0, ry1 = int(r_idx.min()) + 245, int(r_idx.max()) + 245

    # 3. Three garments (anchored cleanly from rail midpoint/bottom where hooks attach down to hem/sleeves)
    garment_defs = [
        ("arch-longsleeve", 295, 535, "public/assets/seq/arch-longsleeve/0001.webp"),
        ("all-we-need-tee", 545, 780, "public/assets/seq/all-we-need-tee/0001.webp"),
        ("money-rose-shirt", 785, 1025, "public/assets/seq/money-rose-shirt/0001.webp"),
    ]
    garments = []
    shadows = []

    hook_top_y = ry0 + 7  # inside rail bar where hanger hook originates (matching live sprite y=17/800)

    for idx, (slug, x0, x1, live_sprite_path) in enumerate(garment_defs):
        sub = (diff[274:560, x0:x1] > 10.0).astype(np.uint8)
        sub = cv2.morphologyEx(sub, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        ys, xs = np.where(sub > 0)
        gx0, gx1 = int(xs.min()) + x0, int(xs.max()) + x0
        gy1 = int(ys.max()) + 274
        gy0 = hook_top_y

        # Live sprite visible-content fraction inside 720x800 canvas
        sprite_box = [0.0, 0.0, 1.0, 1.0]
        if os.path.exists(live_sprite_path):
            sp = cv2.imread(live_sprite_path, cv2.IMREAD_UNCHANGED)
            sh, sw = sp.shape[:2]
            ays, axs = np.where(sp[:, :, 3] > 20)
            if len(axs) > 0:
                sprite_box = [
                    round(float(axs.min()) / sw, 5),
                    round(float(ays.min()) / sh, 5),
                    round(float(axs.max() - axs.min() + 1) / sw, 5),
                    round(float(ays.max() - ays.min() + 1) / sh, 5),
                ]

        garments.append({
            "index": idx,
            "slug": slug,
            "bboxPx": [gx0, gy0, gx1 - gx0 + 1, gy1 - gy0 + 1],
            "bbox": [
                round(gx0 / W, 5),
                round(gy0 / H, 5),
                round((gx1 - gx0 + 1) / W, 5),
                round((gy1 - gy0 + 1) / H, 5),
            ],
            "liveSpriteContentBox": sprite_box,
        })

        # Shadow bbox directly below garment
        sh_wall = left_bg[568:615].mean(axis=1)[:, None]
        sh_diff = sh_wall - gray[568:615, x0:x1]
        sys, sxs = np.where(sh_diff > 6.0)
        sx0, sx1 = int(sxs.min()) + x0, int(sxs.max()) + x0
        sy0, sy1 = int(sys.min()) + 568, int(sys.max()) + 568
        shadows.append({
            "index": idx,
            "slug": slug,
            "bboxPx": [sx0, sy0, sx1 - sx0 + 1, sy1 - sy0 + 1],
            "bbox": [
                round(sx0 / W, 5),
                round(sy0 / H, 5),
                round((sx1 - sx0 + 1) / W, 5),
                round((sy1 - sy0 + 1) / H, 5),
            ],
        })

    return {
        "duration": round(frame_count / float(FPS), 4),
        "fps": FPS,
        "frames": frame_count,
        "width": W,
        "height": H,
        "objectFit": "cover",
        "objectPosition": [0.5, 0.4],
        "finalFrame": {
            "wordmark": {
                "bboxPx": [wx0, wy0, wx1 - wx0 + 1, wy1 - wy0 + 1],
                "bbox": [
                    round(wx0 / W, 5),
                    round(wy0 / H, 5),
                    round((wx1 - wx0 + 1) / W, 5),
                    round((wy1 - wy0 + 1) / H, 5),
                ],
            },
            "rail": {
                "bboxPx": [0, ry0, W, ry1 - ry0 + 1],
                "bbox": [0.0, round(ry0 / H, 5), 1.0, round((ry1 - ry0 + 1) / H, 5)],
                "centerY": round(((ry0 + ry1) / 2.0) / H, 5),
            },
            "garments": garments,
            "shadows": shadows,
        },
    }


def main():
    parser = argparse.ArgumentParser(description="Build Stack In Silence brand intro media & manifest.")
    parser.add_argument("--frames-zip", default=RAW_FRAMES_ZIP, help="Path to 30fps smooth PNG frames zip")
    parser.add_argument("--audio-src", default=RAW_AUDIO_SRC, help="Path to audio source video/audio file")
    parser.add_argument("--out-dir", default=OUT_DIR, help="Output directory for web-served intro assets")
    parser.add_argument("--audio-only", action="store_true", help="Re-mux new audio onto existing video frames without re-encoding video")
    parser.add_argument("--crf-mp4", type=int, default=17, help="x264 CRF (default: 17)")
    parser.add_argument("--crf-webm", type=int, default=26, help="VP9 CRF (default: 26)")
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    ffmpeg_exe = get_ffmpeg()
    print(f"Using ffmpeg: {ffmpeg_exe}")

    with tempfile.TemporaryDirectory() as tmp:
        # 1. Extract PNG frames & verify duration
        frames_dir = os.path.join(tmp, "frames")
        os.makedirs(frames_dir, exist_ok=True)
        print(f"Extracting frames from {args.frames_zip}...")
        frame_count, first_frame, final_frame = extract_frames(args.frames_zip, frames_dir)
        video_dur = frame_count / float(FPS)
        print(f"Frames: {frame_count} @ {FPS}fps -> {video_dur:.4f}s")

        # 2. Measure audio duration & verify <= 0.1s mismatch
        audio_dur, raw_wav = measure_audio_duration(ffmpeg_exe, args.audio_src, tmp)
        diff_s = abs(video_dur - audio_dur)
        print(f"Audio duration: {audio_dur:.4f}s (diff vs video: {diff_s:.4f}s)")
        if diff_s > 0.1:
            print(f"ABORT: Video duration ({video_dur:.3f}s) and audio ({audio_dur:.3f}s) differ by {diff_s:.3f}s (> 0.1s)!", file=sys.stderr)
            sys.exit(2)

        # 3. Process audio (two-pass loudnorm + 150ms fade-in + 300ms fade-out)
        clean_wav = os.path.join(tmp, "clean_audio.wav")
        orig_stats = process_audio(ffmpeg_exe, raw_wav, min(video_dur, audio_dur), clean_wav)
        wav_check = check_ebur128(ffmpeg_exe, clean_wav)
        print(f"Processed audio -> I={wav_check['integratedLufs']} LUFS, TP={wav_check['truePeakDbtp']} dBTP (from orig I={orig_stats['input_i']}, TP={orig_stats['input_tp']})")

        # 4. Generate poster WebP from Frame 1
        poster_out = os.path.join(args.out_dir, "intro-poster.webp")
        Image.open(first_frame).save(poster_out, "WEBP", quality=88, method=6)
        poster_kb = os.path.getsize(poster_out) / 1024.0
        print(f"Saved {poster_out} ({poster_kb:.1f} KB)")

        # 5. Encode MP4 (H.264 High, yuv420p, CRF ~17, slower, +faststart, dither grain against dark/fog banding)
        mp4_out = os.path.join(args.out_dir, "intro.mp4")
        webm_out = os.path.join(args.out_dir, "intro.webm")
        frame_pattern = os.path.join(frames_dir, "frame_%04d.png")
        vf_chain = "noise=alls=1.5:allf=t+u:c0_seed=42,format=yuv420p"

        if args.audio_only and os.path.exists(mp4_out) and os.path.exists(webm_out):
            print("Audio-only remux onto existing video streams...")
            mp4_tmp = os.path.join(tmp, "intro_remux.mp4")
            webm_tmp = os.path.join(tmp, "intro_remux.webm")
            run_ffmpeg([
                ffmpeg_exe, "-y", "-i", mp4_out, "-i", clean_wav,
                "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-shortest",
                "-movflags", "+faststart", mp4_tmp
            ], "remux MP4 audio")
            shutil.move(mp4_tmp, mp4_out)

            run_ffmpeg([
                ffmpeg_exe, "-y", "-i", webm_out, "-i", clean_wav,
                "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                "-c:a", "libopus", "-b:a", "112k", "-shortest", webm_tmp
            ], "remux WebM audio")
            shutil.move(webm_tmp, webm_out)
        else:
            print(f"Encoding {mp4_out} (x264 High CRF {args.crf_mp4}, slower, +faststart)...")
            run_ffmpeg([
                ffmpeg_exe, "-y",
                "-framerate", str(FPS), "-i", frame_pattern,
                "-i", clean_wav,
                "-vf", vf_chain,
                "-c:v", "libx264", "-profile:v", "high", "-level:v", "4.1",
                "-pix_fmt", "yuv420p", "-crf", str(args.crf_mp4),
                "-preset", "slower", "-tune", "film", "-aq-mode", "2",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                "-c:a", "aac", "-b:a", "128k", "-ar", "48000",
                "-shortest", "-movflags", "+faststart",
                mp4_out
            ], "encode intro.mp4")

            print(f"Encoding {webm_out} (VP9 2-pass CRF {args.crf_webm} + Opus 112k)...")
            pass_log = os.path.join(tmp, "vp9_pass")
            run_ffmpeg([
                ffmpeg_exe, "-y",
                "-framerate", str(FPS), "-i", frame_pattern,
                "-vf", vf_chain,
                "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", str(args.crf_webm),
                "-pass", "1", "-passlogfile", pass_log,
                "-row-mt", "1", "-tile-columns", "2", "-threads", "8", "-speed", "4",
                "-an", "-f", "null", "NUL" if os.name == "nt" else "/dev/null"
            ], "encode intro.webm pass 1")
            run_ffmpeg([
                ffmpeg_exe, "-y",
                "-framerate", str(FPS), "-i", frame_pattern,
                "-i", clean_wav,
                "-vf", vf_chain,
                "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", str(args.crf_webm),
                "-pass", "2", "-passlogfile", pass_log,
                "-row-mt", "1", "-tile-columns", "2", "-threads", "8", "-speed", "2",
                "-auto-alt-ref", "1", "-lag-in-frames", "25", "-aq-mode", "0",
                "-pix_fmt", "yuv420p",
                "-c:a", "libopus", "-b:a", "112k",
                "-shortest", webm_out
            ], "encode intro.webm pass 2")

        # 6. Verify encoded file sizes & loudness/true peak
        mp4_bytes = os.path.getsize(mp4_out)
        webm_bytes = os.path.getsize(webm_out)
        mp4_eb = check_ebur128(ffmpeg_exe, mp4_out)
        webm_eb = check_ebur128(ffmpeg_exe, webm_out)

        print(f"intro.mp4 : {mp4_bytes / (1024*1024):.2f} MB | I={mp4_eb['integratedLufs']} LUFS | TP={mp4_eb['truePeakDbtp']} dBTP")
        print(f"intro.webm: {webm_bytes / (1024*1024):.2f} MB | I={webm_eb['integratedLufs']} LUFS | TP={webm_eb['truePeakDbtp']} dBTP")

        assert mp4_bytes <= MAX_SIZE_BYTES, f"intro.mp4 exceeds 8MB ({mp4_bytes})"
        assert webm_bytes <= MAX_SIZE_BYTES, f"intro.webm exceeds 8MB ({webm_bytes})"

        # 7. Generate intro.manifest.json
        manifest = measure_manifest_bboxes(final_frame, frame_count)
        manifest["audio"] = {
            "source": "assets/raw/intro-original.mp4",
            "mp4": mp4_eb,
            "webm": webm_eb,
        }
        manifest["files"] = {
            "mp4": {"url": "/assets/intro/intro.mp4", "bytes": mp4_bytes},
            "webm": {"url": "/assets/intro/intro.webm", "bytes": webm_bytes},
            "poster": {"url": "/assets/intro/intro-poster.webp", "bytes": os.path.getsize(poster_out)},
        }
        manifest_out = os.path.join(args.out_dir, "intro.manifest.json")
        with open(manifest_out, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)
        print(f"Saved {manifest_out}")


if __name__ == "__main__":
    main()
