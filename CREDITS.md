# Monsoon Tuk-Tuk artwork and licences

## Original work

The tuk-tuk is an original model authored in `scripts/model.mjs`. Run `npm run model` to rebuild `public/art/three-wheeler.glb`. The yellow enamel, oilcloth canopy, interior, plate, lotus motif, light textures, signage, lettering layout, favicon, interface icons, street geometry, palms, rain, lens and reflection effects were made for this project. No external model or logo was imported. All rain, tyre spray, engine, passing traffic, horn, thunder, impact and interface sounds are generated in real time in `src/audio/street.ts` using Web Audio. No recordings or music are included.

The three WebP textures below are original outputs made for this project with OpenAI's built-in image generation tool. They are subject to the applicable OpenAI output terms. The shopfronts are fictional art, and their lettering is illustrative. The skyline serves as a scenic backdrop.

## External assets

| Asset | Source | Licence and adaptation |
| --- | --- | --- |
| `public/art/city.hdr` | [Modern Buildings Night](https://polyhaven.com/a/modern_buildings_night) by Greg Zaal, Poly Haven | [CC0 1.0](https://polyhaven.com/license), 1K HDR lighting environment |
| `public/art/pavement.ktx2` | [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel, Poly Haven | [CC0 1.0](https://polyhaven.com/license), 1K OpenGL normal RG and combined roughness and diffuse in B, transcoded to mipmapped UASTC |
| Barlow 600, Barlow Condensed 800 and 900 italic | [Barlow Project Authors](https://github.com/jpt/barlow), served locally via Fontsource | [SIL Open Font License 1.1](public/licenses/Barlow.txt) |
| Three.js and add-ons | [Three.js authors](https://github.com/mrdoob/three.js) | [MIT](public/licenses/Three.txt) |
| Meshopt decoder | [Arseny Kapoulkine](https://github.com/zeux/meshoptimizer), via Three.js | [MIT](public/licenses/meshoptimizer.txt) |
| Basis Universal transcoder | [Binomial](https://github.com/BinomialLLC/basis_universal), via Three.js KTX2Loader | [Apache 2.0](public/licenses/Basis.txt) |

## Image generation prompts

### `public/art/rasa.webp`

Create a seamless edge-to-edge flat architectural photographic texture for a realistic video game. Wide 2.5:1 horizontal composition. Orthographic elevation straight on, directly facing an adjoining row of 3 old two-storey Sri Lankan shophouses in Pettah Colombo at NIGHT. Frame filled from very bottom ground level thresholds up through first floor balconies. No street, no sky or ground visible. Continuous adjacent building faces, no side perspective. Cinematic realistic moody night film photography: dark weathered plaster, colonial arched windows, rusty wrought iron rail balconies, wires, old ACs above. Ground floor takes up lower half of image: left open busy short eats restaurant under deep orange striped awning with hot amber pendant lights, warm glass snack cases, luminous red neon Sinhala sign reading "රස" and English "RASA HOTEL"; middle narrow shuttered shop covered with posters with a faded red awning; right a turquoise and white fluorescent lit grocery with racks of goods, signs in Sinhala and English "NILA STORES". Extremely detailed shabby tropical city patina. Blue black humid shadows, glistening surfaces, warm vivid lighting on merchandise. Real shop interiors. No cars, no foreground poles, no people, no logos, no brands, no borders, no layout, single full bleed realistic photograph.

### `public/art/kavi.webp`

An orthographic front elevation photographic street facade texture for 3D game. Wide 2.5:1 seamless horizontal photograph full bleed. Entire frame filled edge to edge by a single row of three attached Colombo, Sri Lanka two-storey shop facades at NIGHT, seen from directly in front, flat, straight parallel lines, NO perspective, no road or sky. Upper half is dark detailed weathered tropical concrete walls, balconies, grills and window shutters, AC fans, cable bundles; lower half is the little shops. Left a dark pharmacy with glowing teal green cross and cyan fluorescent sign 'ARUNA PHARMACY', middle a brightly lit tiny local fruit shop piled with tropical fruits and bunches of hanging bananas underneath an ochre awning, hand painted Sinhala lettering, warm bare bulbs. Right a tatty atmospheric late night tea shop with smoky interiors, bright red orange sign 'KAVI TEA', a lit glass cabinet of rolls, steel kettle. Photojournalistic, incredibly detailed dark gritty wet urban look, high contrast amber and teal light, monsoon at midnight. No foreground objects, no cars, no people, no real brands, no border, no margin. Bottom of image ends at shop thresholds.

### `public/art/colombo.webp`

Photoreal cinematic rainy nocturnal skyline of Colombo Sri Lanka, wide horizontal landscape 2:1. A distant telephoto view from ground level looking across rooftops towards the Lotus Tower with a glowing magenta lotus-flower bulb and a slim lit antenna, off-center just right of middle at 56% across the frame. Tower from rooftop to tip is 53% of frame height. Distant towers of city apartment blocks on either side dotted with tiny warm window lights, hazy layers of silhouettes disappearing into blue rainy fog. Dark atmospheric blue steel stormy sky covered in textured clouds, deep dark navy above and soft luminous petrol blue rain mist near horizon. Atmospheric moody real night, dense dark city with scattered lights. Lowest 15% of frame very dark silhouettes of low flat rooftops and some coconut palms. No roads, no foreground objects, no sea, no letters or text, no lightning. Realistic grainy night photography with subtle neon bloom.

## Traffic

The three-wheeler, saloon, bus and motorbike with rider share one compressed GLB. Original geometry and materials are authored locally in `scripts/model.mjs` and `scripts/fleet.mjs`. No third-party vehicle assets are required.

The waiting passenger with a raincoat and umbrella is an original mesh in the same GLB, authored in `scripts/fleet.mjs`. The fare marker and road markings are generated in `src/render/stop.ts`.

The original shophouse frames, street lamps and coconut palms in `scripts/scenery.mjs` are instanced from the shared Meshopt GLB. Three.js adds the shop elevations, canopies, lamp lenses, signs, railings and overhead wiring when assembling the route.

The bold Sinhala and Tamil subsets of Noto Sans are distributed under the SIL Open Font License 1.1. The game includes the [Sinhala](public/licenses/noto-sinhala.txt) and [Tamil](public/licenses/noto-tamil.txt) license notices. WOFF2 files were obtained from Fontsource via jsDelivr.
