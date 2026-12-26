"""Draws data/trees2.webp: sixteen leaf, flower and frond sprites for js/trees.js, 512 px a tile (fronds are two tiles wide).

Red, green: the leaf's own tilt (x right, y up), 0.5 = flat.   Alpha: cover.
Blue is a code shared with the tree shader: 0 to .2 wood, .25 to .6 leaf (dark to light), .65 to 1 flower (dark to light).
usage: python3 leaves.py out.webp [preview.png]
"""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

T, SS = 512, 4


class Tile:
    def __init__(s, seed, w=1, h=1):
        s.r = random.Random(seed)
        s.W, s.H = int(T * SS * w), int(T * SS * h)
        s.rgb = Image.new('RGB', (s.W, s.H), (128, 128, 90))
        s.a = Image.new('L', (s.W, s.H), 0)
        s.layer()

    def layer(s, shade=0.0, spread=26):
        """Start a new layer of leaves. What was drawn before falls into its shade."""
        if shade:
            m = s.la.filter(ImageFilter.GaussianBlur(spread * SS / 4))
            m = np.asarray(m, np.float32) / 255
            m = np.roll(m, int(6 * SS / 4), 0)
            c = np.asarray(s.base, np.float32).copy()
            b = c[..., 2] / 255
            lo = np.where(b < 0.22, 0.0, np.where(b < 0.63, 0.25, 0.65))
            c[..., 2] = (lo + (b - lo) * (1 - shade * np.clip(m * 1.3, 0, 1))) * 255
            under = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))
            s.rgb = Image.composite(s.rgb, under, s.la)
        s.base = s.rgb.copy()
        s.la = Image.new('L', (s.W, s.H), 0)
        s.d, s.da, s.dl = ImageDraw.Draw(s.rgb), ImageDraw.Draw(s.a), ImageDraw.Draw(s.la)

    def poly(s, P, n, b):
        q = [(x * s.W, y * s.H) for x, y in P]
        c = tuple(int(max(0, min(255, v))) for v in (127.5 + 127.5 * n[0], 127.5 + 127.5 * n[1], 255 * b))
        s.d.polygon(q, fill=c)
        s.da.polygon(q, fill=255)
        s.dl.polygon(q, fill=255)

    def line(s, P, w, n, b):
        k = s.H / T
        q = [(x * s.W, y * s.H) for x, y in P]
        c = tuple(int(max(0, min(255, v))) for v in (127.5 + 127.5 * n[0], 127.5 + 127.5 * n[1], 255 * b))
        w = max(1, int(w * k))
        for d, f in ((s.d, c), (s.da, 255), (s.dl, 255)):
            d.line(q, fill=f, width=w, joint='curve')

    def leaf(s, x, y, a, l, w, tone, code=0.25, span=0.35, prof=(0.0, 0.62, 1.0, 0.86, 0.42, 0.0), bend=0.0, rib=0.12, tilt=0.42, fold=0.34, ax=1.0):
        """One blade from (x, y) toward angle a (0 = right, 90 = up), in tile units; two halves folded along the rib."""
        r = s.r
        a = math.radians(a)
        n0 = (r.gauss(0, tilt) + 0.18 * math.cos(a), r.gauss(0, tilt) + 0.18 * math.sin(a))
        C, L, R = [], [], []
        k = len(prof) - 1
        for i, p in enumerate(prof):
            t = i / k
            aa = a + bend * t
            px = x + math.cos(a + bend * t * 0.5) * l * t * ax
            py = y - math.sin(a + bend * t * 0.5) * l * t
            nx, ny = -math.sin(aa) * w * 0.5 * p * ax, -math.cos(aa) * w * 0.5 * p
            C.append((px, py))
            L.append((px + nx, py + ny))
            R.append((px - nx, py - ny))
        px, py = -math.sin(a), math.cos(a)
        lim = lambda n: tuple(v / max(1.0, math.hypot(*n) / 0.93) for v in n)
        up = lambda sgn: lim((n0[0] + sgn * fold * px, n0[1] + sgn * fold * py))
        b = lambda t: code + span * max(0.0, min(1.0, t))
        s.poly(L + C[::-1], up(1), b(tone + 0.07))
        s.poly(R + C[::-1], up(-1), b(tone - 0.05))
        if rib and l * T > 14:
            s.line(C[: max(3, k)], max(0.6, w * T * rib * 0.35), lim(n0), b(tone + 0.24))

    def twig(s, P, w):
        for i in range(len(P) - 1):
            s.line(P[i : i + 2], w * (1 - 0.7 * i / len(P)), (0.0, 0.0), 0.10)

    def done(s):
        s.layer(0.0)
        rgb = np.asarray(s.rgb, np.float32) / 255
        a = np.asarray(s.a, np.float32)[..., None] / 255
        h, w = s.H // SS, s.W // SS
        f = lambda q: q.reshape(h, SS, w, SS, -1).mean((1, 3))
        A = f(a)
        C = f(rgb * a) / np.maximum(A, 1e-4)
        # grow the colours outward so that filtering at the edges never picks up the background
        m = (A > 0.02).astype(np.float32)
        C = C * m
        for _ in range(24):
            if m.min() > 0:
                break
            C2, m2 = C * m, m.copy()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                C2 = C2 + np.roll(C * m, (dy, dx), (0, 1))
                m2 = m2 + np.roll(m, (dy, dx), (0, 1))
            n = (m2 > 0).astype(np.float32)
            C = np.where(m > 0, C, C2 / np.maximum(m2, 1e-4))
            m = n
        C = np.where(m > 0, C, np.array([0.5, 0.5, 0.36], np.float32))
        return np.concatenate([C, A], -1)


def disc(r, R=0.5, sq=1.0):
    a, q = r.random() * 2 * math.pi, math.sqrt(r.random()) * R
    return math.cos(a) * q, math.sin(a) * q * sq


def bipinnate(t, x, y, a, l, tone, pairs=7, leaf=0.013, fat=0.5, code=0.25, spread=62):
    """The feathery double leaf of rain trees, flame trees and tamarinds."""
    r = t.r
    bend = r.uniform(-0.5, 0.5)
    for i in range(1, pairs + 1):
        q = i / pairs
        aa = math.radians(a) + bend * q
        px, py = x + math.cos(aa) * l * q, y - math.sin(aa) * l * q
        pl = l * 0.52 * math.sin(math.pi * min(1, 0.22 + q * 0.72))
        for sd in (-1, 1):
            b = math.degrees(aa) + sd * (spread - 22 * q)
            n = max(4, int(pl / (leaf * 0.72)))
            br = math.radians(b)
            droop = r.uniform(-0.35, 0.1)
            for j in range(1, n + 1):
                f = j / n
                bb = br + droop * f * sd
                lx, ly = px + math.cos(bb) * pl * f, py - math.sin(bb) * pl * f
                for s2 in (-1, 1):
                    t.leaf(lx, ly, math.degrees(bb) + s2 * 62, leaf * (1.05 - 0.25 * f), leaf * fat, tone + r.gauss(0, 0.09), code, prof=(0.3, 1, 0.9, 0.1), rib=0, fold=0.1, tilt=0.3)


def shoot(t, x, y, a, l, n, fn, wood=3.2):
    """A curved twig with fn(x, y, angle, i, share) called along it."""
    r = t.r
    b = r.uniform(-0.7, 0.7)
    P = []
    for i in range(n + 1):
        q = i / n
        aa = math.radians(a) + b * q
        P.append((x + math.cos(aa) * l * q, y - math.sin(aa) * l * q, math.degrees(aa)))
    t.twig([p[:2] for p in P], wood)
    for i, p in enumerate(P[1:]):
        fn(*p, i, (i + 1) / n)


def feathery(seed, count=36, leaf=0.0150, L=0.22):
    t = Tile(seed)
    r = t.r
    for k in range(5):
        t.layer(0.5 if k else 0)
        n = count // 5 + (1 if k < 3 else 0)
        for i in range(n):
            x, y = disc(r, 0.37 - 0.02 * k)
            a = math.degrees(math.atan2(-y, x)) + r.uniform(-60, 60)
            l = L * r.uniform(0.8, 1.15)
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            bipinnate(t, 0.5 + x - ca * l * 0.55, 0.5 + y + sa * l * 0.55, a, l, 0.05 + 0.2 * k + r.gauss(0, 0.06), leaf=leaf)
    return t.done()


def broad(seed, L=0.062, W=0.031, twigs=54, per=7, droop=0.0, prof=(0.0, 0.62, 1.0, 0.86, 0.42, 0.0), R=0.35):
    t = Tile(seed)
    r = t.r
    for k in range(6):
        t.layer(0.5 if k else 0)
        for i in range(twigs // 6 + 2):
            x, y = disc(r, R + 0.05 - 0.02 * k)
            a = math.degrees(math.atan2(-y, x)) + r.uniform(-50, 50)
            tone = 0.02 + 0.165 * k + r.gauss(0, 0.06)

            def f(px, py, aa, j, q):
                for sd in (-1, 1):
                    b = aa + sd * r.uniform(35, 70) * (1 - 0.55 * q)
                    b += droop * (((-90 - b + 180) % 360) - 180)
                    t.leaf(px, py, b, L * r.uniform(0.75, 1.15), W * r.uniform(0.8, 1.1), tone + r.gauss(0, 0.10), prof=prof, bend=r.uniform(-0.3, 0.3))

            l = r.uniform(0.13, 0.19)
            shoot(t, 0.5 + x - math.cos(math.radians(a)) * l * 0.6, 0.5 + y + math.sin(math.radians(a)) * l * 0.6, a, l, per, f, 2.2)
    return t.done()


def whorls(seed, n=26, L=0.17, W=0.034, per=13, tip=0.0):
    """Mango: long leaves fanning down from each twig end; the newest are pale."""
    t = Tile(seed)
    r = t.r
    for k in range(5):
        t.layer(0.5 if k else 0)
        for i in range(n // 5 + (1 if k > 1 else 0)):
            x, y = disc(r, 0.35 - 0.02 * k)
            x, y = 0.5 + x, 0.45 + y
            t.twig([(x, y), (x + r.uniform(-0.03, 0.03), y + 0.1)], 4)
            for j in range(per):
                a = 360 * j / per + r.uniform(-14, 14)
                d = ((-90 - a + 180) % 360) - 180
                a += 0.34 * d
                f = 0.62 + 0.38 * abs(math.cos(math.radians(a)))
                t.leaf(x, y, a, L * r.uniform(0.75, 1.1) * f, W * r.uniform(0.85, 1.1), 0.03 + 0.19 * k + r.gauss(0, 0.10) + tip * (r.random() < 0.2), prof=(0.12, 0.62, 0.98, 1.0, 0.78, 0.4, 0.0), bend=-0.02 * d * 0.4, rib=0.16)
    return t.done()


def hanging(seed):
    """The mast tree: long wavy leaves, all pointing down."""
    t = Tile(seed)
    r = t.r
    for k in range(6):
        t.layer(0.5 if k else 0)
        for i in range(7):
            x, y = 0.5 + r.uniform(-0.36, 0.36), r.uniform(0.02, 0.6)

            def f(px, py, aa, j, q):
                for sd in (-1, 1):
                    t.leaf(px, py, -90 + sd * r.uniform(8, 42), r.uniform(0.13, 0.2), r.uniform(0.024, 0.032), 0.10 + 0.13 * k + r.gauss(0, 0.1), prof=(0.1, 0.75, 1, 0.92, 1, 0.7, 0.35, 0), bend=r.uniform(-0.3, 0.3), rib=0.16)

            shoot(t, x, y, -90 + r.uniform(-35, 35), r.uniform(0.14, 0.22), 6, f, 2)
    return t.done()


def flower5(t, x, y, R, tone, petal=0.62, squash=1.0, span=0.35):
    r = t.r
    a0 = r.uniform(0, 72)
    for i in range(5):
        a = a0 + 72 * i
        t.leaf(x, y, a, R, R * petal, tone + r.gauss(0, 0.07), 0.65, span, prof=(0.25, 0.75, 1.0, 0.8, 0.0), rib=0, tilt=0.2, fold=0.2)


def frangipani(seed):
    t = Tile(seed)
    r = t.r
    C = [(0.30, 0.56), (0.69, 0.60), (0.50, 0.36)]
    for x, y in C:
        t.twig([(0.5, 1.0), ((0.5 + x) / 2, 0.82), (x, y)], 26)
    for k in range(3):
        t.layer(0.45 if k else 0)
        for x, y in C:
            for j in range(9):
                a = 40 * j + k * 13 + r.uniform(-9, 9)
                d = ((-90 - a + 180) % 360) - 180
                a += (0.22 - 0.1 * k) * d
                l = 0.27 * r.uniform(0.8, 1.1) * (0.6 + 0.4 * abs(math.cos(math.radians(a)))) * (1 - 0.18 * k)
                t.leaf(x, y, a, l, 0.075 * r.uniform(0.85, 1.1), 0.22 + 0.24 * k + r.gauss(0, 0.07), prof=(0.12, 0.4, 0.8, 1, 0.92, 0.55, 0), bend=-0.004 * d, rib=0.13)
    t.layer(0.35)
    for x, y in C:
        for j in range(8):
            q = disc(r, 0.085)
            flower5(t, x + q[0], y - 0.03 + q[1] * 0.8, 0.034, 0.75)
    return t.done()


def bamboo(seed):
    t = Tile(seed)
    r = t.r
    for k in range(6):
        t.layer(0.45 if k else 0)
        for i in range(13):
            x, y = disc(r, 0.40)
            x, y = 0.5 + x * 0.95, 0.42 + y * 0.9
            a = r.uniform(-60, 60) + (180 if r.random() < 0.5 else 0)
            t.twig([(x - math.cos(math.radians(a)) * 0.1, y + math.sin(math.radians(a)) * 0.1), (x, y)], 1.6)
            for j in range(r.randint(5, 8)):
                b = a + r.uniform(-55, 55)
                b += 0.45 * (((-90 - b + 180) % 360) - 180)
                t.leaf(x, y, b, r.uniform(0.09, 0.16), r.uniform(0.011, 0.016), 0.15 + 0.13 * k + r.gauss(0, 0.12), prof=(0.3, 1, 0.9, 0.6, 0.25, 0), bend=r.uniform(-0.3, 0.3), rib=0, fold=0.2)
    return t.done()


def flame(seed):
    t = Tile(seed)
    r = t.r
    for i in range(9):
        x, y = disc(r, 0.33)
        bipinnate(t, 0.5 + x, 0.5 + y, r.uniform(0, 360), 0.2, 0.25 + r.gauss(0, 0.08), leaf=0.0125)
    for k in range(5):
        t.layer(0.45)
        for i in range(8):
            x, y = disc(r, 0.35 - 0.02 * k)
            for j in range(r.randint(9, 15)):
                q = disc(r, 0.075, 0.8)
                flower5(t, 0.5 + x + q[0], 0.5 + y + q[1], r.uniform(0.016, 0.023), 0.12 + 0.15 * k + r.gauss(0, 0.13), 0.75)
        for i in range(2):
            x, y = disc(r, 0.36)
            bipinnate(t, 0.5 + x, 0.5 + y, r.uniform(0, 360), 0.16, 0.45, leaf=0.0125, pairs=6)
    return t.done()


def shower(seed):
    """Golden shower: strings of yellow flowers hanging a forearm long, with a few leaves between."""
    t = Tile(seed)
    r = t.r
    for i in range(16):
        x, y = 0.5 + r.uniform(-0.36, 0.36), r.uniform(0.05, 0.42)
        for j in range(5):
            for sd in (-1, 1):
                t.leaf(x, y + j * 0.032, -20 if sd > 0 else 200, 0.075, 0.036, 0.35 + r.gauss(0, 0.12))
    for k in range(5):
        t.layer(0.42)
        for i in range(6):
            x, y0, L = 0.5 + r.uniform(-0.40, 0.40), r.uniform(0.01, 0.34), r.uniform(0.34, 0.56)
            sway = r.uniform(-0.05, 0.05)
            n = int(L / 0.021)
            t.line([(x, y0), (x + sway, y0 + L)], 1.6, (0, 0), 0.45)
            for j in range(n):
                q = j / n
                w = 0.036 * (1 - 0.72 * q**1.5)
                for sd in (-1, 1):
                    fx, fy = x + sway * q + sd * w * r.uniform(0.2, 1), y0 + L * q + r.uniform(-0.01, 0.01)
                    if q < 0.75:
                        flower5(t, fx, fy, 0.021 * (1 - 0.35 * q), 0.2 + 0.14 * k + r.gauss(0, 0.1), 0.85)
                    else:
                        t.leaf(fx, fy, r.uniform(0, 360), 0.013, 0.012, 0.4, 0.65, prof=(0.6, 1, 0.6), rib=0)
    return t.done()


def trumpet(seed):
    t = Tile(seed)
    r = t.r
    for i in range(9):
        x, y = disc(r, 0.4)
        t.twig([(0.5, 0.95), (0.5 + x * 0.4, 0.62 + y * 0.3), (0.5 + x, 0.5 + y)], 2.6)
    for k in range(5):
        t.layer(0.45)
        for i in range(8):
            x, y = disc(r, 0.40 - 0.02 * k)
            for j in range(16):
                q = disc(r, 0.072)
                a = math.degrees(math.atan2(-q[1], q[0]))
                x1, y1 = 0.5 + x + q[0], 0.5 + y + q[1]
                t.leaf(x1 - q[0] * 0.4, y1 - q[1] * 0.4, a, 0.042, 0.02, 0.1 + 0.13 * k, 0.65, prof=(0.3, 0.5, 0.9, 1), rib=0)
                flower5(t, x1, y1, r.uniform(0.017, 0.023), 0.2 + 0.15 * k + r.gauss(0, 0.12), 0.95)
    return t.done()


def banana(seed):
    """One torn leaf, stalk at the bottom."""
    t = Tile(seed)
    r = t.r
    W = lambda q: 0.20 * math.sin(math.pi * min(1, 0.12 + 0.86 * q)) ** 0.6 * (1 if q < 0.93 else (1 - q) / 0.07 * 0.8 + 0.2)
    for sd in (-1, 1):
        q = 0.10
        while q < 0.985:
            dq = r.choice([0.012, 0.018, 0.03, 0.05, 0.08])
            q2 = min(0.99, q + dq)
            gap = 0.004 if r.random() < 0.6 else 0
            lift = 0.05 + r.uniform(-0.01, 0.025)
            e = r.uniform(0.86, 1.05)
            n = (sd * 0.42 + r.gauss(0, 0.12), r.gauss(0.1, 0.2))
            k = max(1, int((q2 - q) / 0.008))
            for i in range(k):
                a, b = q + (q2 - q) * i / k, q + (q2 - q) * (i + 1) / k
                g0, g1 = (gap if i == 0 else 0), (gap if i == k - 1 else 0)
                y0, y1 = 0.99 - a * 0.97, 0.99 - b * 0.97
                t.poly([(0.5, y0), (0.5 + sd * W(a) * e, y0 - lift - g0), (0.5 + sd * W(b) * e, y1 - lift + g1), (0.5, y1)], n, 0.25 + 0.35 * (0.52 + 0.09 * (i % 2) + r.gauss(0, 0.05)))
            q = q2
    t.line([(0.5, 1.0), (0.5, 0.05)], 9, (0, 0.1), 0.25 + 0.35 * 0.85)
    return t.done()


def frond(seed, n=78, L=0.40, hang=30, plume=False, w=9):
    """Two tiles wide, stalk at the left, tip at the right."""
    t = Tile(seed, 2, 1)
    r = t.r
    sp = [(i / 24 * 0.95, 0.5) for i in range(25)]
    for k in range(3 if plume else 2):
        t.layer(0.35 if k else 0, 12)
        for i in range(n):
            q = 0.13 + 0.80 * (i + r.random() * 0.7) / n
            env = math.sin(math.pi * min(1, 0.20 + 0.72 * q)) ** 0.7
            for sd in (-1, 1):
                a = sd * (74 - 46 * q + r.gauss(0, 7 if plume else 4))
                l = L * env * r.uniform(0.86, 1.05) * (1 - 0.1 * k)
                t.leaf(q, 0.5, a, l, 0.030 * w / 9, 0.18 + 0.3 * k + r.gauss(0, 0.13), prof=(0.35, 0.9, 1, 0.9, 0.7, 0.42, 0.0), bend=-sd * r.uniform(0.02, 0.4), rib=0.12, ax=0.5, tilt=0.26, fold=0.24)
    t.layer(0.2, 8)
    for i in range(24):
        t.line(sp[i : i + 2], 9 * (1 - 0.75 * i / 24), (0, 0.1), 0.25 + 0.35 * 0.8)
    return t.done()


def main(out, preview=None):
    A = np.zeros((4 * T, 4 * T, 4), np.float32)
    A[..., :3] = (0.5, 0.5, 0.36)
    put = lambda i, im: A.__setitem__((slice(i // 4 * T, i // 4 * T + T), slice(i % 4 * T, i % 4 * T + im.shape[1])), im)
    put(0, feathery(11))
    put(1, broad(12))
    put(2, whorls(13, tip=0.35))
    put(3, broad(14, L=0.050, W=0.032, twigs=66, per=8, droop=0.22, prof=(0.1, 0.8, 1.0, 0.9, 0.5, 0.0), R=0.36))
    put(4, hanging(15))
    put(5, frangipani(16))
    put(6, bamboo(17))
    put(7, broad(18, L=0.075, W=0.036, twigs=38, per=6, R=0.35))
    put(8, flame(19))
    put(9, shower(20))
    put(10, trumpet(21))
    put(11, banana(22))
    put(12, frond(23))
    put(14, frond(24, n=92, L=0.36, plume=True, w=7))
    im = Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    im.save(out, 'WEBP', quality=88, alpha_quality=85, method=6, exact=True)
    if preview:
        bg = np.array([0.55, 0.65, 0.8])
        b = A[..., 2:3]
        leaf = np.array([0.10, 0.22, 0.04]) + (b - 0.25) * np.array([1.1, 1.5, 0.35])
        fl = np.array([0.6, 0.1, 0.1]) + (b - 0.65) * np.array([1.0, 1.6, 1.0])
        c = np.where(b < 0.22, np.array([0.3, 0.22, 0.15]), np.where(b < 0.63, leaf, fl))
        n = A[..., :2] * 2 - 1
        nz = np.sqrt(np.clip(1 - (n**2).sum(-1), 0, 1))
        li = 0.45 + 0.75 * np.clip(n[..., 0] * -0.4 + n[..., 1] * 0.6 + nz * 0.7, 0, 1)
        o = c * li[..., None] * A[..., 3:] + bg * (1 - A[..., 3:])
        Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)).save(preview)


if __name__ == '__main__':
    main(*sys.argv[1:])
