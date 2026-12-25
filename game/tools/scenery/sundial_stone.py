# The one picture set both sundials share: seamless chalky stone, 512 px = 2 m. Writes sundial_{c,n,r}.webp
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
N = 512
rng = np.random.default_rng(7)
f = np.fft.fftfreq(N) * N
FX, FY = np.meshgrid(f, f)


def noise(lo, hi, slope=1.0, sx=1.0, sy=1.0):
    """Periodic noise with wavelengths between N/hi and N/lo pixels, scaled to unit deviation."""
    r = np.hypot(FX * sx, FY * sy)
    amp = np.where((r >= lo) & (r <= hi), 1 / np.maximum(r, 1) ** slope, 0)
    a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * amp).real
    return a / a.std()


ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

# hairline cracks: the borders of a few warped periodic cells
P = rng.random((9, 2)) * N
y, x = np.mgrid[0:N, 0:N].astype(float)
wx, wy = x + noise(3, 60, 1.4) * 9, y + noise(3, 60, 1.4) * 9
d = np.sort(np.stack([np.hypot((wx - p[0] + N / 2) % N - N / 2, (wy - p[1] + N / 2) % N - N / 2) for p in P]), 0)
crack = (1 - ss(.6, 2.4, d[1] - d[0])) * ss(-.2, .9, noise(2, 7))
pits = ss(1.5, 2.6, noise(30, 110, .6)) * ss(-.6, .8, noise(2, 9))
flakes = ss(.25, .4, noise(4, 40, 1.5))                       # where a thin skin has come off
beds = noise(3, 90, 1.0, sx=6)                               # faint layers
h = .9 * noise(2, 30, 1.6) + .55 * noise(20, 200, 1.0) + .35 * beds - 1.6 * pits - 2.0 * crack - .9 * flakes
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5
n = np.dstack([-gx * .55, gy * .55, np.ones_like(h)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
cav = h - gaussian_filter(h, 7, mode='wrap')
base = np.array([.835, .815, .765])
tone = 1 + .035 * noise(1, 6, 1.2) + .025 * beds + .03 * noise(60, 240, .5) + .05 * np.clip(cav, -2, 1.5)
col = base * tone[..., None]
col = col * (1 - .30 * crack[..., None]) * (1 - .22 * pits[..., None]) * (1 + .045 * flakes[..., None])
col += (noise(1, 5, 1.2) * .004)[..., None] * np.array([1, .3, -.9])
rough = np.clip(.93 + .02 * noise(4, 60) - .03 * flakes, .8, 1)
out = sys.argv[1]
save = lambda a, k, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/sundial_{k}.webp', quality=q, method=6)
save(col, 'c', 88)
save(n * .5 + .5, 'n', 88)
save(np.dstack([np.zeros_like(h), rough, np.zeros_like(h)]), 'r', 80)
