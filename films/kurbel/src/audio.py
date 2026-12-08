"""Kurbel – score + ambience + foley + voices → mix.wav (45 s) and mix_test.wav (14 s: 9–17 s + 39–45 s).
Run from the library root: .venv/bin/python films/kurbel/src/audio.py"""
import sys, os, json, re
sys.path.insert(0, '.')
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, noise, brown, lp, hp, bp, env_exp, t_, step, ding, creak, click, rumble, compress, norm

D = os.path.dirname(os.path.abspath(__file__))
DUR = 45.0
story = open(os.path.join(D, 'story.js')).read()
VO = [dict(id=m[0], t=float(m[1]), dlg='dlg: true' in m[2]) for m in re.findall(r"\{ id: '(\w+)', t: ([\d.]+),(.*?)\}", story)]
B = .5   # one beat at 120 BPM
S.seed(7)

# —— score ——
ev = []
chords = [['D3', 'A3', 'D4', 'F#4'], ['C#3', 'A3', 'C#4', 'E4'], ['B2', 'F#3', 'B3', 'D4'], ['G2', 'D3', 'G3', 'B3']]
bass = ['D2', 'C#2', 'B1', 'G1']
def guitar(t0, t1, vel=.5, pan=-.25):
    t, k = t0, 0
    while t < t1 - 1e-6:
        c = chords[int((t // 2) % 4)]
        for i, p in enumerate([c[0], c[2], c[3], c[1], c[2], c[3], c[2], c[3]]):
            tt = t + i * .25
            if tt < t1: ev.append((tt, 'guitar_nylon', p, .9, vel * (1 if i == 0 else .78), pan))
        t += 2
def glock(t0, t1, vel=.3):
    t = t0
    while t < t1 - 1e-6:
        c = chords[int((t // 2) % 4)]
        for i, p in enumerate([c[2], c[3], c[2], c[3]]):
            ev.append((t + i * .5, 'glockenspiel', S.name(S.midi(p) + 12), .6, vel, .35))
        t += 2
def groove(t0, t1, vel=.6):
    t = t0
    while t < t1 - 1e-6:
        b = int(round(t / B))
        ev.append((t, 'frame_drum', None if b % 2 == 0 else 1, None, vel * (1 if b % 4 == 0 else .7), -.1))
        ev.append((t + .25, 'shaker', None, None, vel * .45, .3)); ev.append((t, 'shaker', None, None, vel * .3, .3))
        if b % 2 == 0: ev.append((t, 'contrabass_pizz', bass[int((t // 2) % 4)], .45, vel * .95, 0))
        t += B
mel = [('A4', 1), ('F#4', .5), ('A4', .5), ('B4', 1), ('A4', 1), ('F#4', .5), ('E4', .5), ('D4', 1), ('E4', 1), ('F#4', 1),
       ('G4', .5), ('F#4', .5), ('E4', 1), ('D4', .5), ('E4', .5), ('F#4', 1.5), ('A4', .5), ('B4', 1), ('C#5', 1), ('D5', 2)]
def melody(t0, t1, inst='recorder', oct=0, vel=.55, pan=.15):
    t = t0
    while t < t1 - 1e-6:
        for p, d in mel:
            if t >= t1 - 1e-6: break
            ev.append((t, inst, S.name(S.midi(p) + 12 * oct), d * .95, vel, pan)); t += d

guitar(0, 4, .38); guitar(4, 8, .45); glock(4, 8, .22)
guitar(9, 22, .5); groove(9, 22, .62); melody(9, 22, 'recorder', 0, .5)
melody(17, 22, 'flute', 0, .32, -.3); glock(17, 22, .2)
ev += [(21.5, 'sus_cymbal', None, None, .35, 0)]                      # swell into the cut-off
guitar(26, 32, .4, -.1)
guitar(32, 40, .5); groove(32, 40, .55); melody(32, 40, 'recorder', 0, .48); glock(34, 40, .18)
for i, p in enumerate(['D2', 'A2', 'D3', 'F#3', 'A3', 'D4']):         # final chord under the logo
    ev.append((40 + i * .04, 'guitar_nylon', p, 4.5, .6, -.2))
ev += [(40.0, 'contrabass', 'D2', 4.5, .5, 0), (40.0, 'glockenspiel', 'D6', 3, .35, .3), (40.25, 'glockenspiel', 'A6', 3, .25, .4), (40.0, 'frame_drum', None, None, .7, 0)]
mus = S.render(ev, dur=DUR)
mus = S.room(mus, size=.38, mix=.16)
# hard stop at 22 s into a reverb tail: cut the dry music, keep a tail from the room
cut = int(22.0 * SR); tail = S.room(np.concatenate([mus[:cut], np.zeros((int(3 * SR), 2), 'float32')]), size=.8, mix=1.0)[cut:cut + int(3 * SR)]
mus[cut:int(26 * SR)] = 0; mus[cut:cut + len(tail)] += tail * np.linspace(1, 0, len(tail))[:, None] * .5
mus[:int(.05 * SR)] *= np.linspace(0, 1, int(.05 * SR))[:, None]

# —— ambience beds ——
N = int(DUR * SR)
amb = np.zeros((N, 2), 'float32')
def bed(x, t0, t1, g, fi=.4, fo=.4):
    a, b = int(t0 * SR), int(t1 * SR); x = x[:b - a]; e = np.ones(len(x)); fi_, fo_ = int(fi * SR), int(fo * SR)
    e[:fi_] = np.linspace(0, 1, fi_); e[-fo_:] = np.minimum(e[-fo_:], np.linspace(1, 0, fo_)); add(amb, (x * e).astype('float32'), t0, g, 0)
room = lp(brown(46), 500) * .6 + bp(noise(46), 300, 2000) * .03
city = lp(brown(46), 300) + bp(noise(46), 200, 1200) * .05
rainx = hp(noise(46), 1800) * .25 + bp(noise(46), 400, 3000) * .1
bed(room, 0, 5.2, .25); bed(city, 3.8, 5.1, .18, .8, .2)                      # J-cut: the street comes in under the pharmacy
bed(city, 5.0, 9.0, .22); bed(city * 1.4, 9.0, 23.0, .35, .1, .3)
bed(rainx, 13.0, 31.5, .16, 2.0, 1.2)                                          # rain runs over the cut into the silence (L-cut)
bed(lp(brown(46), 900) * .6, 26.0, 31.5, .18, .2, .5)                        # stairwell
bed(city * .8, 31.0, 45.0, .2, 1.5, 2.0)

# —— foley ——
fx = np.zeros((N, 2), 'float32')
def horn(f=380, d=.5):
    x = t_(d); s = np.sign(np.sin(2 * np.pi * f * x)) + .6 * np.sign(np.sin(2 * np.pi * f * 1.26 * x)); return lp(s * np.minimum(1, x * 40) * np.minimum(1, (d - x) * 30), 2200) * .3
def tick(): return bp(noise(.012), 3000, 9000) * env_exp(.012, .002)
def paper(): return bp(noise(.35), 1500, 7000) * env_exp(.35, .12) * .5
def chime(): return S.render([(0, 'glockenspiel', 'A6', .5, .5, 0), (.08, 'glockenspiel', 'E7', .6, .4, 0)], dur=1.2).mean(1)
def bell(): return (S.render([(0, 'tubular_bells', 'E5', 1.0, .5, 0), (.45, 'tubular_bells', 'C5', 1.2, .45, 0)], dur=2.2).mean(1))
add(fx, ding(.4), 1.0, .15, .3)                                                 # register
add(fx, paper(), T_give := 2.9, .5, 0); add(fx, paper(), 3.3, .35, 0)
for i in range(6): add(fx, step(.5), 3.95 + i * .25, .25, .2)
add(fx, chime(), .25, .35, 0); add(fx, chime(), 2.75, .3, 0)                   # dialogue boxes
add(fx, chime(), 5.4, .35, 0)                                                   # chapter card
add(fx, bp(noise(2.8), 2500, 6000) * .08, 5.6, .5, 0)                           # route line drawing
for i in range(int(14 / .07)): add(fx, tick(), 9.0 + i * .07, .18 + .05 * (i % 2), .3)   # freewheel
add(fx, horn(), 11.2, .25, -.4); add(fx, horn(330, .7), 14.6, .2, .5); add(fx, ding(.6), 12.4, .25, .1)   # horns, bike bell
tr = rumble(6.5, .8) * np.sin(np.pi * np.linspace(0, 1, int(6.5 * SR)))       # train passing overhead
add(fx, tr, 15.0, .55, -.3)
for i in range(10): add(fx, np.concatenate([click(1.4, .8), np.zeros(int(.09 * SR))]) * .5, 17.0 + i * .42, .35, -.2 + i * .05)
add(fx, bp(noise(.4), 200, 1500) * env_exp(.4, .1), 20.5, .3, 0)              # puddle
add(fx, bp(noise(.5), 2000, 7000) * env_exp(.5, .2), 23.6, .3, 0)              # brake squeal
add(fx, click(.6, .7), 24.0, .4, 0)                                             # kickstand
for i in range(4): add(fx, step(.45), 24.05 + i * .25, .3, 0)
add(fx, bell(), 25.0, .6, 0)                                                    # the doorbell: first sound after the silence
add(fx, creak(.6), 26.2, .35, 0); add(fx, click(.9, 1), 26.4, .6, 0)          # door, light switch
add(fx, chime(), 26.6, .3, 0); add(fx, paper(), 28.0, .5, 0)
add(fx, S.render([(0, 'glockenspiel', 'D6', .4, .5, 0), (.12, 'glockenspiel', 'F#6', .4, .5, 0), (.24, 'glockenspiel', 'A6', .9, .55, 0)], dur=1.6).mean(1), 28.0, .45, 0)   # "delivered" save chime
for i in range(24): add(fx, S.render([(0, 'hand_chimes', ['D6', 'F#6', 'A6', 'E6'][i % 4], .3, .25, 0)], dur=.8).mean(1), 32.0 + i * .25, .12, (i % 5 - 2) * .2)   # windows
add(fx, chime(), 34.6, .3, 0); add(fx, chime(), 43.0, .3, 0)

# —— voices ——
vo = np.zeros((N, 2), 'float32'); vmask = np.zeros(N, 'float32')
for v in VO:
    x, sr = sf.read(os.path.join(D, 'voices', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    if v['dlg']: x = lp(x, 7000)                                                 # characters sit "in the world"
    x = compress(norm(x, .9), thr=.3, ratio=3)
    rms = np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) if np.any(np.abs(x) > .02) else .1; x = x * (.16 / rms)
    add(vo, x.astype('float32'), v['t'], 1.0, 0)
    a = int(v['t'] * SR); vmask[max(0, a - int(.2 * SR)):a + len(x) + int(.3 * SR)] = 1
# auto-duck music ~10 dB under voice (down only), smoothed
k = int(.15 * SR); sm = np.convolve(vmask, np.ones(k) / k, 'same'); duck = 1 - sm * (1 - 10 ** (-10 / 20))
mus *= duck[:, None]; amb *= (1 - sm * .4)[:, None]

mix = mus * .9 + amb + fx * .9 + vo
for c in range(2): mix[:, c] = limit(mix[:, c], .9)
mix[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]
sf.write(os.path.join(D, 'mix.wav'), mix, SR)
# test cut: 9–17 s, then 39–45 s, 60 ms crossfade
a, b = mix[int(9 * SR):int(17 * SR)].copy(), mix[int(39 * SR):int(45 * SR)].copy()
x = int(.06 * SR); a[-x:] *= np.linspace(1, 0, x)[:, None]; b[:x] *= np.linspace(0, 1, x)[:, None]; a[:x] *= np.linspace(0, 1, x)[:, None]
sf.write(os.path.join(D, 'mix_test.wav'), np.concatenate([a, b]), SR)
print('mix.wav', mix.shape[0] / SR, 's; instruments:', sorted({e[1] for e in ev}))
