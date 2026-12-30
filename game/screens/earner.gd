class_name Earner
extends RefCounted
## Watches the driving, 120 times a second, and pays for it. Ported from browser/src/garage/earn.ts.

## kind: near, overtake, drift, lost. amount: dollars; for `lost` the length of the chain that broke, 0 when only a drift
signal event(kind: String, amount: float)

static var PAY: Dictionary = Shop.data.pay
## near misses and drifts in a row
var chain := 0
## seconds left to add to the chain
var left := 0.0
var best := 0
## what the drift going on now is worth so far
var drift := 0.0
var bank: Bank
var _slid := 0.0
var _calm := 0.0
var _bad := 0.0
var _at := NAN

func _init(b: Bank) -> void: bank = b

func multiplier() -> float: return minf(PAY.most, 1.0 + chain * PAY.step)

func _pay(kind: String, amount: float, links: bool) -> void:
	var money := maxf(1.0, Shop.whole(amount * multiplier()))
	bank.earn(money)
	if links: chain += 1; best = maxi(best, chain); left = PAY.wait
	elif chain: left = maxf(left, 2.5)
	event.emit(kind, money)

func _lose() -> void:
	if chain or drift > 1.0: event.emit("lost", float(chain))
	chain = 0; left = 0.0; drift = 0.0; _slid = 0.0; _calm = 0.0
	_bad = 1.5

## One step. `u`: speed along the car. `steady`, `loose`: seconds of help after a crash. `hit`: a knock while driving.
## `shock`: speed change of the biggest hit in this step, m/s. `passes`: rows of side, gap, closing, near, from `first` on.
func step(s: float, speed: float, beta: float, u: float, steady: float, loose: float, hit: float, dead: bool, tumbling: bool, shock: float, passes: PackedFloat32Array, first: int, count: int, dt: float) -> void:
	var went := s - _at
	_at = s
	if tumbling or shock > 3.0 or hit > 4.0:
		if _bad <= 0.0: _lose()
		_bad = 1.5
		return
	if _bad > 0.0: _bad -= dt; return
	if left > 0.0 and drift == 0.0:
		left -= dt
		if left <= 0.0: chain = 0
	if dead or not (went > 0.0 and went < 2.0): return # standing, going backwards, or just put somewhere else
	if speed > PAY.slow: bank.earn(went * PAY.metre * minf(1.5, (speed - PAY.slow) / PAY.span) * multiplier())
	for i in range(first, first + count):
		if passes[i * 4 + 3] > 0.5: _pay("near", PAY.near * (1.9 - minf(0.9, passes[i * 4 + 1] * 0.8)) * minf(1.7, 0.5 + speed / 60.0), true)
		elif speed > 24.0: _pay("overtake", PAY.overtake, false)
	var angle := absf(beta)
	if angle > PAY.driftAngle and u > PAY.driftFrom and steady <= 0.0 and loose <= 0.0:
		_slid += dt; _calm = 0.0
		drift += PAY.drift * dt * minf(1.0, angle / 0.5) * minf(1.6, speed / 25.0)
	elif _slid > 0.0:
		_calm += dt
		if _calm > 0.35:
			if _slid >= PAY.driftMin: _pay("drift", drift, true)
			drift = 0.0; _slid = 0.0; _calm = 0.0

## Putting the car somewhere else ends what was going on, without a fine.
func reset() -> void: chain = 0; left = 0.0; drift = 0.0; _slid = 0.0; _calm = 0.0; _bad = 0.0; _at = NAN

## What fixing this much damage (0..1) costs right now.
func repair(hurt: float) -> float: return 0.0 if hurt < 0.03 else Shop.whole(minf(PAY.repair * minf(1.0, hurt), bank.money * PAY.share))
