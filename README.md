# Monsoon Tuk-Tuk

[Play in your browser](https://monsoon-tuktuk.vercel.app/)

Drive a tuk-tuk, car, bike or passenger van on a fictional route through Sri Lanka. Pick up passengers, earn rupees and try to finish the shift with all three hearts.

![Driving through Pettah toward the first passenger](previews/driving.jpg)

## Locations

On the title screen, select the location beside the pin in the lower left to change your starting point. The game remembers your choice. All ten areas are available in both modes. Look below the score during a ride to see where you are.

The route connects Pettah, Fort, Galle Face, Colombo Port, Kandy, Nuwara Eliya, Port City, Kelani River, Katunayake and Ella. Distances are compressed for play. The route shuffles all ten areas and adjusts the order for your turns. Passenger fares draw from 30 stops based on the drop-off location.

## Playing on a phone or tablet

Use either orientation. Hold a steering arrow for precise positioning and release to hold your line. Tap to nudge sideways or drag on the road to choose a precise position. The yellow bar along the bottom of the GPS shows your width and position relative to the lane markings. Hold **Brake** for a normal stop or hold the road. In manual mode hold **Gas** while you steer with your other thumb. For a slide, hold **E-Brake** and steer at speed. Steer into the road you want at a fork. If you change orientation, lift and press the pedals again.

## Navigation

At a fork, green marks the recommended exit for your passenger and yellow previews where your steering will take you. The GPS shows the road ahead, nearby police and the passenger pickup (gold) or drop-off (green). Steer left or right at the split with A/D, arrows, drag, wheel or tilt. With steering released, the vehicle follows its position on the road. Stay in the centre to continue straight. A detour keeps the original passenger destination and adds time for extra distance.

Automatic graphics adapts the 3D rendering resolution to sustained frame rates during a ride. The controls and HUD stay at screen resolution. Choose Low, Medium or High in Settings to use a fixed rendering scale.

## First ride

Select a vehicle on the title screen, then choose **City taxi** for untimed street fares or **Classic** for a three-minute challenge. Your browser remembers your choice. All four vehicles are available immediately for passenger trips and Free Ride. Garage upgrades apply across the fleet.

| Vehicle | Passenger seats | Top speed | Handling |
| --- | ---: | ---: | --- |
| Tuk-tuk | 3 | 90 km/h | Balanced steering and acceleration |
| Car | 4 | 150 km/h | Faster acceleration and a wider body |
| Bike | 1 | 165 km/h | Quick steering and a narrow profile |
| Van | 6 | 115 km/h | Slower acceleration and extra room for groups |

Crossing a lane marking automatically flashes the matching rear indicator and cockpit arrow twice. The pickup prompt shows the group size. Each extra passenger adds Rs 15 to the base fare, up to Rs 330 before premiums, demand and tips. Group bookings count as one trip, and the career log counts everyone you deliver.

In career mode the vehicle accelerates automatically. Move left for the first passenger and brake when the yellow prompt appears. Keep holding until the pickup changes to a green destination. Release the brake, avoid traffic and drive through the marked green lane before time runs out.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer continuously | Hold Left / Right or A / D | Hold a steering arrow, drag the wheel or tilt |
| Fine adjustment | Tap Left / Right or A / D | Tap an arrow or drag on the road |
| Accelerate | Hold W or Up | Hold Gas in manual mode |
| Chase or cockpit view | C | Camera button |
| Brake | Hold Down or S | Hold Brake or hold the road |
| Horn | Space | Horn |
| Pause or resume | Esc | Pause, then Resume ride |
| Mute | M | Speaker on the title screen, or Sound in Settings |

A missed pickup or expired fare costs the fare. Close passes increase the score multiplier up to 8×. Collisions reset it and take one heart. Three collisions without repair end the run. Faster trips with fewer impacts, hard braking and sudden changes of direction earn larger tips.

**Free ride** starts with manual throttle. Keep left of the gold divider. The right lane carries oncoming traffic, marked red on GPS. Check for a gap before turning right or entering the service bay. Hold Gas, W or Up to move and release to coast. Explore without deadlines, fuel use or a crash limit. Pause and choose **End ride** to finish. Change the throttle mode and steering response in Settings.

Press Space or tap Horn to ask the nearest driver ahead to signal and move aside. If both lanes are blocked, the driver watches for a gap for 2.5 seconds. Vehicles wait at occupied crossings and buses finish their stops before merging. Buses stop on the left. Pedestrians wait on the curb when you approach at speed or police are chasing you. If you slow down to let someone cross, the passenger clock freezes while they walk. You control the brakes throughout the ride, including just after pickup. Career runs start with 1,200 m of fuel. Each delivery restores up to 400 m. An empty tank limits speed to about 32 km/h until the next delivery.

### Traffic lights and police

City traffic lights are about 298 metres apart. The GPS shows junction distance, and the signal indicator shows the colour and distance to the next stop line from at least 120 metres away. Green means go. On amber, stop if you have room. On red, hold Down or S or press and hold the road to stop before the white line. Keep braking until green in automatic mode. The fare timer pauses while you brake or wait near a red or amber light.

Crossing the line on red starts a police motorcycle chase in either mode. Escape by driving for 12 seconds without being caught. Another red-light violation resets the countdown. Stopping freezes the escape countdown. Pausing freezes the entire chase.

The red bar shows how close the officer is. Below 36 km/h the officer gains ground. Above 36 km/h the gap opens. A crash adds 30 percentage points to the bar. A full bar ends the ride in arrest. To surrender, hold the brake until the officer reaches you. An empty bar takes three seconds to fill at a standstill. You keep earnings from completed fares.

Mute silences the siren. Reduced motion or switching off flashes in Settings keeps the police lights steady.

Switch to the cockpit to see the wiper, speedometer, mirrors and turn signals. Impacts crack the glass and knock the plate out of alignment until you repair the vehicle. Settings has independent controls for changing rain, the day and night cycle and lightning. Reduced motion disables lightning.

![Driver view in the rain](previews/cockpit.jpg)

## Career and garage

New drivers get Rs 300. Open **Garage** to preview paint, rims, lights and engines. Buying a part equips it. Switching between owned parts is free. Engine upgrades improve acceleration.

Career runs award 1 XP per 10 m, 80 per delivery and 15 per near miss. Every 500 XP earns a level. Check **Career** for achievements, tips and daily earnings. Completing the daily goal pays Rs 200 and 100 XP once. Runs count toward the day they finish, with a reset at midnight in Colombo. Free rides are unranked and do not add earnings or XP.

The browser stores your career, purchases, best score and preferences locally. Clearing site data removes them. At the end of a career ride, **Post score** lets you submit a nickname and score to **Top 25**. The server checks the run totals and keeps one best result per browser ID. The public list shows only nicknames and scores. This is a casual leaderboard. Players control their browser and can alter local data.

**Save PNG** downloads a 1080 × 720 score card. Devices with file sharing also show **Share**. The title screen has four camera views, rain controls, fullscreen where available and a hide-interface button. Tap the scene to restore the controls.

## Local development

Use Node.js 24 or newer and npm. The committed GLB and textures are ready to load.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Use `npm run build` to run the strict TypeScript checks and generate `dist/`, then `npm run preview` to serve the build. The app needs WebGPU or WebGL 2 and an HTTP server. Audio begins after interaction.

## Verification

```sh
npm test
npx playwright install chromium
npm run check:scene
npm run check:ride
npm run check:features
npm run check:vehicles
npm run check:lights
npm run check:tour
npm run check:locations
npm run check:mobile
npm run check:touch
```

Keep the development server at `http://localhost:5173/` for the browser checks. The scene and mobile checks also accept a `URL` environment variable, including a trailing slash. The ride checks use development-only simulation access for deterministic collisions. The rules tests run without a server.

- The scene check saves screenshots to the system temporary directory or `SHOTS`. It exercises camera controls, fullscreen, WebGPU where available and forced WebGL 2.
- Run `node scripts/filtering.mjs` against the development server to check precise steering with a keyboard, touch arrows, wheel and simulated tilt.
- The ride checks cover steering, braking, fares, timers, collisions, pause, stored preferences, replay and PNG export.
- The feature checks cover the garage, cockpit, changing weather, free rides, local career progress and score sharing between two browser contexts.
- The vehicle check tests each selection, cockpit, pickup, replay and the saved selection. Locally it advances the simulation through each drop-off with traffic cleared.
- The traffic light check covers a red-light violation, the pursuit in both camera views, pausing, escape, surrender and arrest.
- The location check selects each area using touch, verifies saved choices after reload and starts a free ride.
- The mobile check sends touch events in Chromium, rotates the viewport and tests the pickup and replay flows. Emulation does not measure a physical phone's GPU or battery life.

## Rendering and assets

Three.js builds and caches 30 street blocks and signed junctions as you approach them. A moving window keeps three blocks active, plus one behind the cockpit for the mirrors. The game reuses vehicles, applies distance-based detail and instances the shop structures, palms, lamps, kerbs and weather particles. Skyline panoramas blend between areas. Shop interiors use textured elevations. The route is fictional.

Automatic quality uses screen width, input type and available CPU cores. The Settings menu overrides it. Low reduces resolution, reflection detail and rain density and disables bloom and lens effects. Use `?gl` to test WebGL 2 or `?low` to force the lightest preset. The client includes Three.js and both rendering backends, so the production build reports a large JavaScript chunk.

- `src/game/` contains driving, traffic, fares and input.
- `src/render/` handles the scene, vehicles, weather and camera effects.
- `src/ui/` contains the menus, HUD, score card and settings.
- `src/audio/` synthesizes sound effects with Web Audio.
- `npm run model` rebuilds the Meshopt-compressed models from `scripts/model.mjs`, `scripts/fleet.mjs` and `scripts/scenery.mjs`.

See [CREDITS.md](CREDITS.md) for sources, licences and image-generation prompts.

## Deployment

The GitHub repository is connected to the Vercel project `monsoon-tuktuk`. The production branch is `main`. Vercel runs `npm run build` and publishes `dist/`. The leaderboard runs at `api/leaderboard.js`. The linked private Vercel Blob store supplies `BLOB_READ_WRITE_TOKEN` to the production function. Keep that value server-side. The board uses conditional writes so simultaneous submissions can retry without losing another score.

Vite dev and preview each use an in-memory board that resets on restart. The game remains playable when the online board is unavailable. To verify the linked store, run `npx vercel env run -e production -- node scripts/blob-check.mjs`. It writes and deletes a temporary test file separate from the standings.

For a manual release from a linked, authenticated workspace, run `npx vercel deploy --prod`.

### Traffic and sights

Morning and evening rush hours bring slower queues to busy districts. Watch for parked cars with hazard lights, shown in orange on GPS. Look for the railway crossing in Fort, beach umbrellas along Galle Face, the lakeside dagoba in Kandy, tea village houses in Nuwara Eliya and the tunnel and waterfall in Ella.

### Enforcement

Posted game limits range from 40 km/h on hill roads to 100 km/h on expressways. Watch for a yellow roadside camera and a distance warning above the speedometer. Speeding past a camera or entering on red adds a star and restarts the chase. A second bike joins at two stars. At three, a patrol car can block one lane. Avoid the marked lane to prevent an arrest.

### Repairs and fuel

Each crash dents the vehicle and reduces top speed by 14% up to 28%. Two hits knock out the headlights and cause engine smoke. The green square on GPS marks a combined fuel and repair bay. Stop on the right under its canopy and hold the brake. Press **F** or tap **Repair + refuel** to restore the vehicle and fill the tank for free. Service is unavailable during a pursuit.

### Grip and braking

Rain reduces steering grip and increases braking distance. Hills affect acceleration, and the suspension reacts to bumps, braking and impacts. Hold **Shift** or **E-Brake** for emergency braking. Change lanes under emergency braking above 36 km/h to initiate a drift, then release to recover grip. You can hold a position between lanes. The clearance hint measures the tighter side of a gap in centimetres. Two adjacent cars leave 1.62 m for a 0.78 m bike or a 1.31 m tuk-tuk. The 1.82 m car and 1.90 m van need more room. Clear both vehicles in a tight gap to earn two near misses and an extra multiplier step, capped at ×8.

### Passenger requests

Tap the trip card to review, accept or skip a booking. A pickup also accepts the request. Tap again during the ride to reply to your passenger. VIP, tourist, group and airport requests depend on destination and capacity. Heavy rain and rush hour each add 25% to the quoted price. Driver ratings reflect speed, comfort and punctuality and appear in Career.

### City taxi

City taxi starts in the district shown on the home screen. Hold Gas or W to accelerate. Stop in the yellow pickup zone and the green drop-off zone. These paid shifts have no countdown or crash limit and are unranked.

**Classic** is a ranked sprint. Complete three fares in three minutes before losing all three hearts. The top-left counter tracks completed fares and time left in the shift. Each booking has its own shorter deadline. Stop in yellow with the brake held, follow the turn hint near forks and drive through green to deliver. Missed bookings cost time but you can try another. Pausing freezes the shift clock. Finish early to earn Rs 300 and 10 points for each full second left.

### Island taxi

Open the location picker and choose **Island taxi** to drive on the free-steering map. Pick up your first passenger in Mirissa and follow the GPS to Lotus Tower. Stop within 8 metres of both markers. Steer left or right within 26 metres of a junction to follow that street. Steer the opposite way or reverse to cancel. You control speed and braking throughout. At the roundabout give way to circulating traffic and choose the first, second or third exit clockwise.

Keep left, stop at red lights and give ambulances and fire engines room. Blocking responders for over four seconds while driving can start a police pursuit. Watch for the two striped pedestrian crossings. Rain reduces traction and increases flood depth. The gravel loop south of town links Wewa village and Paddy market. Slow down for mud, elephants, buffalo, cattle and monkeys.

### Explore island

Open the location picker and select Explore island. This unranked, stylized island brings four landmarks together on a fictional road grid. Hold A/D or the steering arrows to turn. Use W or Gas to accelerate, hold S or Brake to reverse and use Shift or E-Brake to stop. Switch views for an overhead camera. Stars mark landmarks. Stop by P (petrol), G (garage) or F (food) and tap the shop or press F for free service. Tea boosts acceleration for 30 seconds. Watch for changing road hazards and wait for the rail barriers to lift.

Rival taxis compete for later pickups worth Rs 260 or more. Watch their pink GPS dots and reach the passenger before the countdown ends. Cameras and unmarked radar officers can start a pursuit. A paid shift ending in surrender costs up to Rs 75 and one point. Arrest costs up to Rs 150 and two points. Six points suspend paid shifts for one minute and reset the tally. The island has a 60 km/h radar checkpoint and two mint-coloured southern alleys. All vehicles can use them to lose police faster.

### Mobile and business

Open Settings for wheel steering, tilt or vibration. Re-centre the wheel or phone to stop moving sideways. Tilt calibrates when driving begins and may require permission each session. Devices without sensor access retain touch controls. To install, use the browser’s install or Add to Home Screen command. Load the production build online and wait for “Offline play ready” in Settings. Leaderboards still require a connection.

Career → Dealership & fleet lets you buy one business vehicle per type, hire a driver, pause shifts and collect income. The four personal driving choices stay available. Each driver accumulates up to eight hours of earnings. The wallet, fleet and cabin trim are saved in this browser.

Run `npm run build`, then `npm run preview` and `npm run check:offline` to test an offline restart.

### Island navigation and traffic

Follow the GPS line and stop inside the yellow pickup and green destination rings. Release the pedals or hold the emergency brake to stay still. Tap the booking for the full route, fare and passenger dialogue. End the shift from Pause to bank earnings. Island shifts are excluded from the lane leaderboard.

For a self-guided drive, pick a Free drive GPS destination before launching Explore island. The twelve stops include Mirissa, Negombo, Jaffna, Dambulla, Arugam Bay and Nuwara Eliya. The eastern hill road connects two junctions via three hairpins and a 42 m summit. Locations are fictionalized and compressed.

Island traffic follows left-hand circuits through the coast, hills and city. Drivers slow for school traffic, the festival and rail gates. More impatient buses can signal, overtake and merge when there is space. Honk to ask the closest driver ahead to move over. Keep left around the planted roundabout. Radar checks also cover east–west routes and the pass.

### Street life

Look for trilingual food stalls and shops in Pettah and around the island. The southern island blocks have tiled homes, banana trees and painted garden walls. Explore the northern streets and the area west of Lotus Tower for a stupa, kovil, mosque and church. The locations are fictional. Market chopping and crow calls use locally generated effects. Conductor calls and station announcements use an installed English speech voice when available. The sound toggle also mutes these calls.

### Local traffic

Select the tuk-tuk and open Garage to choose a rear sticker. The choice is saved on this device. Red and private buses carry trilingual route boards. Watch for school vans, small goods carriers, heavy lorries, fish trucks along the coast and tractors in the hills. These are original stylized vehicles with fictional registrations. Bikes can filter between slow queues, and the first bus to reach the island school stop collects waiting passengers.
