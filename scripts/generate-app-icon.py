#!/usr/bin/env python3
"""
Erzeugt das MiraNovel-App-Icon (Master 1024x1024 PNG + SVG-Quelle).

Voraussetzung: Pycairo (pip install pycairo)
Aufruf:  python3 scripts/generate-app-icon.py

Das Ergebnis wird als src-tauri/icons/miranovel.png abgelegt und mit
"npx tauri icon src-tauri/icons/miranovel.png" in den Icon-Satz umgewandelt.
"""

import math
import os

import cairo

SIZE = 1024
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_PNG = os.path.join(HERE, "..", "src-tauri", "icons", "miranovel.png")
OUT_SVG = os.path.join(HERE, "..", "src-tauri", "icons", "miranovel.svg")


def rounded_rect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def leaf(ctx, base, tip, half_width):
    """Blattform (Feder) zwischen base und tip."""
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    c1 = (bx + ux * length * 0.32 + nx * half_width, by + uy * length * 0.32 + ny * half_width)
    c2 = (bx + ux * length * 0.74 + nx * half_width * 0.62, by + uy * length * 0.74 + ny * half_width * 0.62)
    c3 = (bx + ux * length * 0.32 - nx * half_width, by + uy * length * 0.32 - ny * half_width)
    c4 = (bx + ux * length * 0.74 - nx * half_width * 0.62, by + uy * length * 0.74 - ny * half_width * 0.62)
    ctx.new_sub_path()
    ctx.move_to(bx, by)
    ctx.curve_to(*c1, *c2, tx, ty)
    ctx.curve_to(*c4, *c3, bx, by)
    ctx.close_path()


def draw(ctx):
    # Hintergrund: abgerundete Kachel mit Verlauf
    ctx.save()
    rounded_rect(ctx, 0, 0, SIZE, SIZE, 205)
    ctx.clip()
    bg = cairo.LinearGradient(0, 0, SIZE, SIZE)
    bg.add_color_stop_rgb(0.00, 0.055, 0.090, 0.235)
    bg.add_color_stop_rgb(0.55, 0.078, 0.130, 0.330)
    bg.add_color_stop_rgb(1.00, 0.043, 0.063, 0.176)
    ctx.set_source(bg)
    ctx.paint()
    glow = cairo.RadialGradient(SIZE * 0.28, SIZE * 0.18, 0, SIZE * 0.28, SIZE * 0.18, SIZE * 0.80)
    glow.add_color_stop_rgba(0, 0.38, 0.47, 0.98, 0.50)
    glow.add_color_stop_rgba(1, 0.38, 0.47, 0.98, 0.0)
    ctx.set_source(glow)
    ctx.paint()
    ctx.restore()

    # Kantenlicht
    ctx.save()
    rounded_rect(ctx, 1.5, 1.5, SIZE - 3, SIZE - 3, 203)
    ctx.set_source_rgba(1, 1, 1, 0.10)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()

    # Feder
    base = (356, 660)
    tip = (748, 192)
    ctx.save()
    leaf(ctx, base, tip, 92)
    feather = cairo.LinearGradient(base[0], base[1], tip[0], tip[1])
    feather.add_color_stop_rgb(0.00, 0.780, 0.596, 0.290)
    feather.add_color_stop_rgb(0.45, 0.949, 0.792, 0.486)
    feather.add_color_stop_rgb(1.00, 0.988, 0.918, 0.729)
    ctx.set_source(feather)
    ctx.fill_preserve()
    ctx.set_source_rgba(0.45, 0.31, 0.10, 0.55)
    ctx.set_line_width(4)
    ctx.stroke()
    ctx.restore()

    # Federbarben
    ctx.save()
    ctx.set_source_rgba(0.50, 0.35, 0.13, 0.28)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_width(6)
    for i in range(8):
        t = 0.26 + i * 0.082
        bx = base[0] + (tip[0] - base[0]) * t
        by = base[1] + (tip[1] - base[1]) * t
        ctx.move_to(bx - 40, by + 30)
        ctx.line_to(bx + 24, by - 26)
        ctx.stroke()
    ctx.restore()

    # Federschaft
    ctx.save()
    ctx.set_source_rgba(0.40, 0.26, 0.07, 0.85)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_width(12)
    ctx.move_to(base[0] - 30, base[1] + 36)
    ctx.line_to(tip[0] - 4, tip[1] + 10)
    ctx.stroke()
    ctx.restore()

    # Tinten-Federkiel
    ctx.save()
    nib = cairo.LinearGradient(base[0] - 30, base[1] + 36, base[0] + 20, base[1] - 20)
    nib.add_color_stop_rgb(0, 0.85, 0.88, 0.94)
    nib.add_color_stop_rgb(1, 0.62, 0.68, 0.80)
    ctx.move_to(base[0] - 52, base[1] + 62)
    ctx.line_to(base[0] + 16, base[1] - 6)
    ctx.line_to(base[0] + 2, base[1] + 30)
    ctx.close_path()
    ctx.set_source(nib)
    ctx.fill()
    ctx.set_source_rgba(0.25, 0.28, 0.36, 0.9)
    ctx.set_line_width(5)
    ctx.move_to(base[0] - 52, base[1] + 62)
    ctx.line_to(base[0] + 2, base[1] + 30)
    ctx.stroke()
    ctx.restore()

    # Buch: Schatten
    ctx.save()
    ctx.set_source_rgba(0, 0, 0, 0.32)
    ctx.translate(0, 24)
    ctx.move_to(150, 700)
    ctx.curve_to(300, 660, 420, 700, 512, 742)
    ctx.curve_to(604, 700, 724, 660, 874, 700)
    ctx.line_to(874, 812)
    ctx.curve_to(724, 772, 604, 812, 512, 852)
    ctx.curve_to(420, 812, 300, 772, 150, 812)
    ctx.close_path()
    ctx.fill()
    ctx.restore()

    # Linke Buchseite
    ctx.save()
    ctx.move_to(512, 726)
    ctx.curve_to(430, 676, 320, 646, 176, 664)
    ctx.line_to(176, 764)
    ctx.curve_to(320, 746, 430, 776, 512, 826)
    ctx.close_path()
    page = cairo.LinearGradient(176, 646, 512, 826)
    page.add_color_stop_rgb(0, 0.969, 0.949, 0.906)
    page.add_color_stop_rgb(1, 0.839, 0.796, 0.706)
    ctx.set_source(page)
    ctx.fill()
    ctx.restore()

    # Rechte Buchseite
    ctx.save()
    ctx.move_to(512, 726)
    ctx.curve_to(594, 676, 704, 646, 848, 664)
    ctx.line_to(848, 764)
    ctx.curve_to(704, 746, 594, 776, 512, 826)
    ctx.close_path()
    page = cairo.LinearGradient(848, 646, 512, 826)
    page.add_color_stop_rgb(0, 0.984, 0.965, 0.929)
    page.add_color_stop_rgb(1, 0.855, 0.812, 0.725)
    ctx.set_source(page)
    ctx.fill()
    ctx.restore()

    # Buchrücken
    ctx.save()
    ctx.set_source_rgba(0.33, 0.27, 0.17, 0.55)
    ctx.set_line_width(7)
    ctx.move_to(512, 726)
    ctx.line_to(512, 826)
    ctx.stroke()
    ctx.restore()

    # Glanzpunkte
    ctx.save()
    ctx.set_source_rgba(1, 1, 1, 0.20)
    ctx.arc(772, 246, 15, 0, 2 * math.pi)
    ctx.fill()
    ctx.set_source_rgba(1, 1, 1, 0.13)
    ctx.arc(286, 268, 9, 0, 2 * math.pi)
    ctx.fill()
    ctx.restore()


def main():
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, SIZE, SIZE)
    ctx = cairo.Context(surface)
    draw(ctx)
    os.makedirs(os.path.dirname(OUT_PNG), exist_ok=True)
    surface.write_to_png(OUT_PNG)
    print("PNG:", os.path.normpath(OUT_PNG))

    svg = cairo.SVGSurface(OUT_SVG, SIZE, SIZE)
    draw(cairo.Context(svg))
    svg.finish()
    print("SVG:", os.path.normpath(OUT_SVG))


if __name__ == "__main__":
    main()
