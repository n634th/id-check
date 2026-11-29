# Copies the latest validation results (bench/out/validation.json) into the calibration constants,
# the explainer, the README and the page.
import json, re, math
d = json.load(open('bench/out/validation.json'))['report']
M = d['methods']; O = d['oracle']
pct = lambda x: f"{x*100:.1f}%"
cal = d['calibration']['ensemble']
p = 'src/model.js'; s = open(p).read()
for name in ['quick', 'event', 'ensemble']:
    s = re.sub(name + r": \{ k: [\d.]+, b: 0 \}", f"{name}: {{ k: {d['fits'][name]['k']:.2f}, b: 0 }}", s)
open(p, 'w').write(s)
ke = f"{d['fits']['event']['k']:.2f}"; kq = f"{d['fits']['quick']['k']:.2f}"
def row(name, m, bold=False):
    cells = [pct(m['pickSameFavourite']), pct(m['pickSameFavouriteClearFights']), pct(m['favouriteWinsSingleFight']), f"{m['brier']:.3f}"]
    if bold: cells = [f"**{c}**" for c in cells]
    return f"| {name} | " + " | ".join(cells) + " |\n"
p = 'docs/EQUATIONS.md'; s = open(p).read()
s = re.sub(r"\| Event equations, 7 runs \|.*\n", row('Event equations, 7 runs', M['ensemble'], True), s)
s = re.sub(r"\| Event equations, 1 run \|.*\n", row('Event equations, 1 run', M['event']), s)
s = re.sub(r"\| Quick equation \| \d.*\n", row('Quick equation', M['quick']), s)
s = re.sub(r"\| Gold on board \|.*\n", row('Gold on board', M['value']), s)
s = re.sub(r"\| Coin flip \|.*\n", f"| Coin flip | none | none | {pct(M['coin']['favouriteWinsSingleFight'])} | 0.250 |\n", s)
s = re.sub(r"\| \*Perfect knowledge of the odds\* \|.*\n", f"| *Perfect knowledge of the odds* | *{pct(O['pickSameFavourite'])}* | *100%* | *{pct(O['favouriteWinsSingleFight'])}* | *{O['brier']:.3f}* |\n", s)
s = re.sub(r"\*\*[\d.]+% of fights\*\* \(\d+% of clear-cut ones\)", f"**{pct(M['ensemble']['pickSameFavourite'])} of fights** ({M['ensemble']['pickSameFavouriteClearFights']*100:.0f}% of clear-cut ones)", s)
s = re.sub(r"the favourite only wins \*\*[\d.]+%\*\* of single fights in the test boards\. The equations' favourite wins \*\*[\d.]+%\*\*, so they're within about [\d.]+ points of perfect\.",
           f"the favourite only wins **{pct(O['favouriteWinsSingleFight'])}** of single fights in the test boards. The equations' favourite wins **{pct(M['ensemble']['favouriteWinsSingleFight'])}**, so they're within about {abs(O['favouriteWinsSingleFight']-M['ensemble']['favouriteWinsSingleFight'])*100:.1f} points of perfect.", s)
s = re.sub(r"−3\.\d+ × ln\(their wipe time", f"−{kq} × ln(their wipe time", s)
s = re.sub(r"The 3\.\d+ was fitted", f"The {kq} was fitted", s)
s = re.sub(r"> \*\*win chance = 1 / \(1 \+ e\^\(−[\d.]+ × margin\)\)\*\*", f"> **win chance = 1 / (1 + e^(−{ke} × margin))**", s)
s = re.sub(r"it improves agreement from [\d.]+% to [\d.]+% and makes the win chances more accurate \(Brier [\d.]+ → [\d.]+\)\.", f"it improves agreement from {pct(M['event']['pickSameFavourite'])} to {pct(M['ensemble']['pickSameFavourite'])} and makes the win chances more accurate (Brier {M['event']['brier']:.3f} → {M['ensemble']['brier']:.3f}).", s)
s = re.sub(r"When the event equations say 90–100%, team A won [\d.]+% of the simulated fights\. When they say 0–10%, it won [\d.]+%\.", f"When the event equations say 90–100%, team A won {cal[-1]['actual']*100:.1f}% of the simulated fights. When they say 0–10%, it won {cal[0]['actual']*100:.1f}%.", s)
s = re.sub(r"\| about 0\.4 ms \| \d+% of fights \|", f"| about 0.4 ms | {M['quick']['pickSameFavourite']*100:.0f}% of fights |", s)
open(p, 'w').write(s)
p = 'index.html'; s = open(p).read()
s = re.sub(r"≈10 ms · agrees [\d.]+% \(\d+% on clear-cut fights\)", f"≈10 ms · agrees {pct(M['ensemble']['pickSameFavourite'])} ({M['ensemble']['pickSameFavouriteClearFights']*100:.0f}% on clear-cut fights)", s)
s = re.sub(r"<code>1 / \(1 \+ e\^\(−[\d.]+ × margin\)\)</code>, where the margin is the winner's share of HP left\. The [\d.]+ was fitted", f"<code>1 / (1 + e^(−{ke} × margin))</code>, where the margin is the winner's share of HP left. The {ke} was fitted", s)
trow = lambda name, m: f"<tr><td>{name}</td><td class=\"n\">{pct(m['pickSameFavourite'])}</td><td class=\"n\">{pct(m['pickSameFavouriteClearFights'])}</td><td class=\"n\">{m['brier']:.3f}</td></tr>"
s = re.sub(r"<tr><td>Event equations, 7 runs</td>.*?</tr>", trow('Event equations, 7 runs', M['ensemble']), s)
s = re.sub(r"<tr><td>Event equations, 1 run</td>.*?</tr>", trow('Event equations, 1 run', M['event']), s)
s = re.sub(r"<tr><td>Quick equation</td>.*?</tr>", trow('Quick equation', M['quick']), s)
s = re.sub(r"<tr><td>Gold on the board</td>.*?</tr>", trow('Gold on the board', M['value']), s)
s = re.sub(r"<tr><td>Best possible \(the dice\)</td>.*?</tr>", f"<tr><td>Best possible (the dice)</td><td class=\"n\">{pct(O['pickSameFavourite'])}</td><td class=\"n\">100%</td><td class=\"n\">{O['brier']:.3f}</td></tr>", s)
s = re.sub(r"the favourite wins about \d+% of single fights in the test boards", f"the favourite wins about {O['favouriteWinsSingleFight']*100:.0f}% of single fights in the test boards", s)
s = re.sub(r"≈0\.4 ms · agrees with the simulator \d+%", f"≈0.4 ms · agrees with the simulator {M['quick']['pickSameFavourite']*100:.0f}%", s)
open(p, 'w').write(s)
p = 'README.md'; s = open(p).read()
s = re.sub(r"the same favourite as 200 simulated fights \*\*[\d.]+%\*\* of the time \(\d+% on clear-cut fights\)", f"the same favourite as 200 simulated fights **{pct(M['ensemble']['pickSameFavourite'])}** of the time ({M['ensemble']['pickSameFavouriteClearFights']*100:.0f}% on clear-cut fights)", s)
open(p, 'w').write(s)
print('fits', d['fits'])
for k in ['ensemble', 'event', 'quick', 'value']: print(k.ljust(8), M[k])
print('oracle', O)
