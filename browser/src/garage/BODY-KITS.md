# 3D parts still needed for body kits

The car model already is a wide-body car, so the garage does not pretend to swap it. The three kits in `parts.ts` (slot `body`)
are shown as "Coming later". Their prices, weights and effects are ready. To unlock one: add its 3D parts, show and hide them,
then remove its `later` line.

| Kit | 3D parts it needs |
| --- | --- |
| Extra wide body (`wide`) | front fenders L and R, rear quarter panels L and R (the rear ones are part of `body` today and must be cut free), front bumper with lip, rear bumper with diffuser, side skirts L and R, wider rims and tires front and rear |
| Tall race wing (`gtwing`) | wing blade, two end plates, two stands, trunk lid with mounting points; today's `spoiler` part is hidden |
| Narrow street body (`street`) | factory front fenders L and R, rear quarter panels L and R, front and rear bumper, side skirts L and R, hood, small factory spoiler, narrow rims and tires |

Every part must fit how the car is built now:

- metres, front is -Z, up is +Y, ground at 0, same origin as `public/rx7/car.glb.packed` (a gzip file)
- the same names as today (`bumper_front`, `fender_L`, ...), one object per part, pivot where the part hangs, so it dents and falls off
- the materials the game knows: `orange` (takes the paint colour), `black`, `gloss`, `carbon`, `plastic`, `mesh`; baked shading in `_AO`
- closed on the inside where a panel can bend open, and no maker names or logos
- about the same number of triangles as the part it replaces (front bumper 6,000, rear bumper 7,500, fender 1,500, door 6,400)

The code still needs, once parts exist: loading them in `src/render/rx7.ts` before `assembleRx7` joins the car into one mesh per
material (changing a kit means joining again, which is fine inside the garage), and the crash box width `HALF_BODY` in
`src/sim/car.ts` if a kit is wider than 1.9 m.

Also without their own 3D parts today, so only felt and not seen: big brake kit, race wheels, lowered ride height, stripped
cabin, carbon panels, wing blade and diffuser. Useful next: a larger brake disc, two more rim designs, bucket seats.
