# Siege Of Vanguard

**Play: https://sabole023.github.io/siege-of-vanguard/**

A dark medieval 3D lane-defence game for one player. It runs in the browser, in Vietnamese and English.

![Siege Of Vanguard](cover.jpg)

Read the scouting sheet, arm your soldiers in the smithy, then deploy them across five lanes and hold the castle gate. Two weapons in two hands make a combo, two identical items forge into a better one, and every weapon has its own battle skill.

- 7 battles on the grassland, from dawn to a night fight with torches, and the warlord Gorvak at the end
- 16 pieces of gear, 8 enemy types, 3 difficulties and an endless mode
- 28 different soldiers, women and men, young and old, with sculpted faces, real hair cuts and beards, and clothes that tear differently on every one
- Spellcasting with sigils, bolts and frost, and blows with real weight behind them
- Soft shadows that follow the sun, wildlife by day and night, graphics presets from Low to Ultra

Needs a desktop browser with WebGL2 (recent Chrome or Edge works best). The campaign is saved in your browser.

## Run it locally

```
python -m http.server 8000
```

Then open http://localhost:8000. All balance numbers live in `js/data.js`.

## Credits

Game idea and direction: Ken (Sabole023). Base body: MakeHuman (CC0). Skin scan: Lee Perry-Smith head by Infinite-Realities, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), modified. Face base: ICT Face Model Light, (c) 2020 USC ICT (MIT). Fonts: Grenze Gotisch and Be Vietnam Pro (OFL). Engine: three.js (MIT). Upscaling follows AMD FidelityFX Super Resolution 1 (MIT). Licence texts are in `licenses/`.
