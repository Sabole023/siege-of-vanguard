# Siege Of Vanguard

**Play: https://sabole023.github.io/siege-of-vanguard/**

A dark medieval 3D lane-defence game for one player. It runs in the browser, in Vietnamese and English.

![Siege Of Vanguard](cover.jpg)

Read the scouting sheet, arm your soldiers in the smithy, then deploy them across five lanes and hold the castle gate. Two weapons in two hands make a combo, two identical items forge into a better one, and every weapon has its own battle skill.

- 7 battles on the grassland, from dawn to a night fight with torches, and the warlord Gorvak at the end
- 14 pieces of gear, 5 enemy types, 3 difficulties and an endless mode
- 28 different soldiers, women and men, young and old, each with a hand-painted face
- Spellcasting with sigils, bolts and frost, and blows with real weight behind them
- Soft shadows that follow the sun, wildlife by day and night, graphics presets from Low to Ultra

Needs a desktop browser with WebGL2 (recent Chrome or Edge works best). The campaign is saved in your browser.

## Run it locally

```
python -m http.server 8000
```

Then open http://localhost:8000. All balance numbers live in `js/data.js`.

## Credits

Game idea and direction: Ken (Sabole023). Base body: MakeHuman (CC0). Fonts: Grenze Gotisch and Be Vietnam Pro (OFL). Engine: three.js (MIT). Upscaling follows AMD FidelityFX Super Resolution 1 (MIT).
