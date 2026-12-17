# First Pour

[![make.fun bounty](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![rank](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/aditisstillalive/mkfn-owl_latte/rank.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)
[![reward](https://make.fun/badge/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db/aditisstillalive/mkfn-owl_latte/reward.svg)](https://make.fun/bounty/u-anhtan7d123-brewed-to-perfection-a-sleepy-owl-ce6116db)

Entry for the make.fun bounty **Brewed to Perfection: A Sleepy Owl Barista's First Latte Art**.

A tiny tawny owl in a green café apron (badge: TRAINEE), one eye half-shut and head feathers
ruffled, tips a steel pitcher and pours steamed milk into a big ceramic mug. The foam heart comes
out hilariously crooked: one lobe about twice the size of the other, its tip swerving off in a
wobbly drip trail that ends right where the milk stream is still landing.

## Run

```
node main.ts            # Node 22.18+; writes /output/entry.png
OUT_DIR=out node main.ts
```

No dependencies and no network: everything is drawn by this repository's own code.

- `main.ts`: the café, the mug and its crooked heart, the owl, the pour, the light
- `src/raster.ts`: supersampled polygon rasterizer, gradients, noise, blur layers
- `src/letters.ts`: a small stroke font for the badge
- `src/png.ts`: PNG encoder over `node:zlib`

## License

MIT
