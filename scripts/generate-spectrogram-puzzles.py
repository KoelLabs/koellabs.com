"""Build game plots from Koel's minimal-pair clips.

Usage: python3 scripts/generate-spectrogram-puzzles.py /path/to/minimal-pair-audios
Requires FFmpeg, NumPy and Pillow. The original clips stay in the speech app.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PALETTE = np.array(json.loads((ROOT / 'app/blog/spectrogram/palette.json').read_text()))
RATE = 16000
WINDOW = 320
HOP = 80
FFT = 1024
BANDS = 96
OUTPUT = ROOT / 'public/blog/spectrograms/game'


def mel(hz):
    return 2595 * np.log10(1 + hz / 700)


def plot(wav):
    samples = np.frombuffer(wav, dtype='<f4')
    # Center the first and last analysis frames near the corresponding clip edges.
    padded = np.pad(samples, WINDOW // 2)
    frames = np.lib.stride_tricks.sliding_window_view(padded, WINDOW)[::HOP]
    power = np.abs(np.fft.rfft(frames * np.hanning(WINDOW), FFT)) ** 2
    frequencies = mel(np.fft.rfftfreq(FFT, 1 / RATE))
    edges = np.linspace(0, mel(RATE / 2), BANDS + 2)
    rising = (frequencies - edges[:-2, None]) / (edges[1:-1, None] - edges[:-2, None])
    falling = (edges[2:, None] - frequencies) / (edges[2:, None] - edges[1:-1, None])
    weights = np.maximum(0, np.minimum(rising, falling))
    bands = power @ weights.T / weights.sum(axis=1)
    db = 10 * np.log10(np.maximum(bands, 1e-12))
    contrast = np.clip((db - np.max(db) + 65) / 65, 0, 1).T[::-1]
    shades = np.stack([np.interp(contrast, np.linspace(0, 1, len(PALETTE)), channel)
                       for channel in PALETTE.T], axis=-1)
    return Image.fromarray(shades.astype('uint8')).resize((768, 288), Image.Resampling.BILINEAR), len(samples) / RATE


def cover_card(plot_image, width, plot_height, opacity):
    pad = 9
    gutter = 24
    border = '#e5e5e5'
    plot_width = width - 2 * pad
    height = plot_height + 2 * pad
    size = (width + 2 * gutter, height + 2 * gutter)
    bounds = (gutter, gutter, gutter + width - 1, gutter + height - 1)
    inner = (bounds[0] + pad, bounds[1] + pad, bounds[2] - pad, bounds[3] - pad)

    shadow = Image.new('L', size)
    ImageDraw.Draw(shadow).rounded_rectangle(
        (bounds[0], bounds[1] + 4, bounds[2], bounds[3] + 4), radius=26, fill=30
    )
    card = Image.new('RGBA', size)
    card.putalpha(shadow.filter(ImageFilter.GaussianBlur(8)))
    draw = ImageDraw.Draw(card)
    draw.rounded_rectangle(bounds, radius=26, fill='#fafafa', outline=border, width=2)

    # Bring the quiet end of the plot palette to white for the cover.
    white = Image.new('RGB', plot_image.size, 'white')
    plot_image = plot_image.point([
        round(255 * min(value / quiet, 1)) for quiet in PALETTE[0] for value in range(256)
    ])
    plot_image = ImageOps.contain(
        Image.blend(white, plot_image, opacity), (plot_width, plot_height), Image.Resampling.LANCZOS
    )
    face = Image.new('RGB', (plot_width, plot_height), 'white')
    face.paste(plot_image, ((plot_width - plot_image.width) // 2, (plot_height - plot_image.height) // 2))
    mask = Image.new('L', face.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, plot_width - 1, plot_height - 1), radius=18, fill=255)
    card.paste(face, inner[:2], mask)
    draw.rounded_rectangle(inner, radius=18, outline=border, width=2)
    return card


def write_cover(plots):
    # Match the leaderboard thumbnail's level foreground and lower, angled cards.
    width, height = 1200, 630
    cover = Image.new('RGBA', (width, height), 'white')
    for plot_image, card_width, plot_height, opacity, angle, center in [
        (plots[1], 872, 294, 0.6, 5, (535, 423)),
        (plots[2], 872, 294, 0.6, -5, (665, 423)),
        (plots[0], 964, 300, 1, 0, (600, 374)),
    ]:
        card = cover_card(plot_image, card_width, plot_height, opacity)
        if angle:
            card = card.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        cover.alpha_composite(card, (center[0] - card.width // 2, center[1] - card.height // 2))
    # Fade the whole stack, including its borders and shadows, into the white canvas.
    fade_start, fade_end = 443, 539
    fade = Image.frombytes('L', (1, height), bytes(
        round(255 * max(0, min((y - fade_start) / (fade_end - fade_start), 1)))
        for y in range(height)
    )).resize((width, height))
    cover = Image.composite(Image.new('RGB', cover.size, 'white'), cover.convert('RGB'), fade)
    title_font = ImageFont.truetype(str(ROOT / 'public/fonts/OpenRunde-Semibold.woff2'), 64)
    ImageDraw.Draw(cover).text((width // 2, 91), 'Reading Spectrograms', font=title_font,
                              fill='#363636', anchor='mt')
    cover.save(OUTPUT.parent / 'cover.webp', 'WEBP', quality=93, method=6)


def main(source):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    puzzles = json.loads((ROOT / 'app/blog/spectrogram/puzzles.json').read_text())
    durations = {}
    covers = []
    for puzzle in puzzles:
        clip = source / f"{puzzle['word']}.mp3"
        path = OUTPUT / puzzle['id']
        # Retain quiet consonants at clip boundaries, including weak frication.
        wav = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(clip), '-ac', '1',
                                       '-ar', str(RATE), '-f', 'f32le', '-'])
        image, duration = plot(wav)
        image.save(path.with_suffix('.webp'), 'WEBP', quality=91, method=6)
        path.with_suffix('.mp3').write_bytes(clip.read_bytes())
        durations[puzzle['id']] = round(duration, 3)
        if len(covers) < 3:
            covers.append(image)
    write_cover(covers)
    (ROOT / 'app/blog/spectrogram/durations.json').write_text(json.dumps(durations, indent=2) + '\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
