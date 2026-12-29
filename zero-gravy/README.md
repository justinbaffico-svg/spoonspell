# Spoonspell: Zero Gravy

**Play it:** https://zerogravy.baffico.me  ·  **Download it:** https://github.com/justinbaffico-svg/spoonspell/releases  ·  **About it:** https://baffico.me/projects/zero-gravy/

![Title screen: a tiny planet with the school on it](docs/title.jpg)

The cook of Clatterby Academy left the gravy on. It grew its own gravity, folded the school up like a napkin and put it in orbit. Collect the golden Ladles to bail out the gravy and unfold the school.

A 3D platform adventure for computers, phones and tablets: run around tiny planets, walk up walls, and take instructions from a goose. Play it in a web browser, from your phone's Home Screen or as a desktop app, with a keyboard and mouse, a keyboard and trackpad, two thumbs, or a PlayStation 5 controller. Everything is original and made in code. No accounts, no tracking.

## Play on a phone or tablet

![Two phones, one sideways and one upright, with the thumb buttons](docs/phone.jpg)

Open https://zerogravy.baffico.me on the phone. It is the same address and the same game: it notices the touch screen, puts the buttons under your thumbs and picks lighter graphics. It works upright or sideways. Sideways shows more.

**For the whole screen on an iPhone:** open the page in Safari, tap **Share**, then **Add to Home Screen**, and play from the new icon. After the first visit it also works without the internet. The tray you were playing goes along.

| Thumbs | What it does |
| --- | --- |
| Left thumb, anywhere on the left | A stick appears under it. Push to move |
| Right thumb, sliding on the right | Look around. Double tap there puts the camera behind you |
| Arrow up | Jump. Again in the air to hop, hold to glide |
| Spark | Zap. Hold for a big zap, and slide while holding to turn |
| Chevrons | Dash, or slam in the air |
| The plate with a utensil on it | Use it. The small plate beside it swaps utensils |
| Speech bubble (only when needed) | Talk, tidy, launch. Tapping the question does the same |

Options, then Camera has thumb speed, button size and a left-handed layout. If a phone is on silent, so is the game.

**With a PlayStation 5 controller:** hold **Create** and **PS** until the light flashes, choose the controller in **Settings → Bluetooth**, return to the game and press any button. The on-screen buttons step aside. Tap the screen once if there is no sound.

## Carry on somewhere else

Games are saved as lunch trays, on the device you play on. To move one: **Trays → Move**. That shows

- a **QR code** to point a phone's camera at,
- a **link** to send to yourself, and
- a **24-letter code** to type on the other device under **Trays → Enter a code**.

It works between browsers, phones and the desktop app, with no account and no server, because the code *is* the save. Best times travel with the link and the QR code but not with the short code. It is a copy: playing on afterwards does not change it.

**Continue** returns to the last checkpoint flag in Breakfast in Orbit, The Spin Cycle, The Upside-Down Pantry and The Cutlery Drawer. The other levels rearrange themselves as you play, so they begin again at the start. Ladles you have taken always stay taken.

## Before you start

You need **Node** (the free program that runs the helper commands), version 22.12 or newer. Get the "LTS" download from https://nodejs.org and install it.

Commands are typed into **Terminal** (Mac) or **PowerShell** (Windows), inside this folder. On a Mac: type `cd ` (with a space), drag this folder onto the Terminal window, press Return.

## Play in the browser

1. Type `npm start` and press Return. There is nothing to install.
2. Open http://localhost:5180 in Chrome or Edge.
3. Click the game once to give it your mouse. Press Esc to get the mouse back.
4. To stop, go to the Terminal window and press Control + C.

## Make the desktop app

The first time, this downloads a few hundred MB of building tools, so you need the internet. The finished app works offline.

| Command | What you get, in `desktop/out/` |
| --- | --- |
| `npm run app` | Nothing to keep: opens the app straight away |
| `npm run app:mac` | `Spoonspell Zero Gravy-darwin-arm64/Spoonspell Zero Gravy.app` (Macs with an M-series chip), `...-darwin-x64/...` (older Intel Macs), and a zip of each |
| `npm run app:win` | `Spoonspell Zero Gravy-win32-x64/` folder and `SpoonspellZeroGravy-windows-x64.zip` |

Full screen: Control + Command + F (Mac), F11 or Alt + Enter (Windows), or the View menu. Quit: Command + Q (Mac) or close the window.

### Opening it on a Mac

On the Mac that built it, double-click the `.app`. You can drag it into Applications.

On another Mac (copied, downloaded or sent by AirDrop), the app is not registered with Apple, so the first time macOS blocks it:

1. Unzip it (`mac-arm64` for M-series, `mac-x64` for Intel) and double-click the app.
2. A box says **"Spoonspell Zero Gravy" Not Opened**: Apple could not verify it is free of malware. Click **Done** (not "Move to Trash").
3. Open **System Settings → Privacy & Security** and scroll down to **Security**.
4. Next to the message about Spoonspell Zero Gravy, click **Open Anyway**.
5. Click **Open Anyway** again and type your Mac password if asked. It opens normally from then on.

On older macOS you can instead right-click the app, choose **Open**, then **Open**. A work computer with security software may refuse unsigned apps altogether.

### Opening it on Windows

1. Copy the Windows zip to the PC, right-click it and choose **Extract All**. Do not run the game from inside the zip.
2. In the extracted folder, double-click **Spoonspell Zero Gravy.exe**. Keep the other files next to it.
3. A blue box says **Windows protected your PC**. Click **More info**, then **Run anyway**.

## Connect a PlayStation 5 controller

Connect the controller, open the game, then **press any button once** so the game notices it. In a browser, also click the game once so that sound can start.

### By USB cable (Mac or Windows)

1. Plug a USB-C cable into the controller and the computer. It must be a cable that carries data, not a charge-only one.
2. If a Mac asks **Allow accessory to connect?**, click **Allow**.
3. Press any button in the game.

### By Bluetooth on a Mac

1. Unplug the controller and turn it off (hold the PS button until the light goes out).
2. Open **System Settings → Bluetooth** and switch Bluetooth on.
3. Hold **Create** (the small button left of the touchpad) and **PS** together until the light flashes.
4. Under Nearby Devices, find **DualSense Wireless Controller** and click **Connect**.
5. Press any button in the game.

### By Bluetooth on Windows

1. Unplug the controller and turn it off.
2. Open **Settings → Bluetooth & devices** and switch Bluetooth on.
3. Click **Add device → Bluetooth**.
4. Hold **Create** and **PS** together until the light flashes.
5. Pick **DualSense Wireless Controller** (or "Wireless Controller"), then **Done**.
6. Press any button in the game.

## Controls

| What you do | Keyboard + mouse | Keyboard + trackpad | PS5 controller |
| --- | --- | --- | --- |
| Move | W A S D | W A S D | Left stick |
| Look around | Mouse (or arrow keys) | Two fingers (or arrow keys) | Right stick |
| Jump. Again in the air to whisk-hop, hold to glide | Space | Space | ✕ Cross |
| Zap. Tap for a bolt or combo, hold for a big zap | Left button, F or J | F or J (or click) | □ Square |
| Use the current utensil | Right button, G or K | G or K (or two-finger click) | R2 |
| Dash, or slam in the air | Shift or C | Shift or C | ○ Circle |
| Talk, tidy, launch | E | E | △ Triangle |
| Aim | Z | Z | L2 |
| Next / previous utensil | Q / X, or mouse wheel | Q / X | R1 / L1 |
| Pick a utensil directly | 1 2 3 4 | 1 2 3 4 | D-pad up, right, down, left |
| Camera behind you | R, or middle button | R | Press right stick (R3) |
| Camera distance | | Pinch | |
| Photo | V or O | V or O | Create, or press the touchpad |
| Pause | Esc or P | Esc or P | Options |

The on-screen hints change to match whatever you used last.

## Something is wrong

| Problem | Try |
| --- | --- |
| `npm: command not found` | Install Node (see "Before you start"), then close and reopen Terminal. |
| "Port 5180 is busy" | The game is already running in another window. Close it, or type `PORT=5190 npm start` (Mac). |
| Black screen or "cannot connect" | Keep the Terminal window open. Use Chrome or Edge, and turn on "hardware acceleration" in the browser settings. |
| Controller does nothing | Press a button with the game window in front. Unplug and replug, or remove it in Bluetooth settings and pair again. |
| Controller buttons are doubled or wrong on Windows | If it came through Steam, close Steam or turn off its PlayStation controller support. |
| No sound | Click the game once (browser only). Check the computer's volume and output device. |
| Mouse does not turn the camera | Click the game once. If the browser refuses, hold a button and drag. |
| Choppy | Close other tabs and apps, and plug a laptop into power. On a phone, turn off Low Power Mode, which halves the picture rate, or set Options → Quality to Low. |
| Home Screen game does not have my tray | It keeps its own saves, apart from Safari's. Use Trays → Move in Safari, then Trays → Enter a code in the Home Screen game. |
| Old version after updating | In the browser, close every tab of the game and open it again. |

## Check that everything works

```sh
npm test
```

Runs the shape and movement checks, then a robot plays the levels in Chrome. `node tests/resume.mjs` checks every checkpoint that can be returned to, and `node tests/phone.mjs <folder>` takes pictures of every screen on a phone. It needs Playwright (a browser robot). If it is not found, set `PLAYWRIGHT_CORE` to the folder where `playwright-core` is installed.

To check a built desktop app without playing it (it loads the game, saves a picture and quits):

```sh
"desktop/out/Spoonspell Zero Gravy-darwin-arm64/Spoonspell Zero Gravy.app/Contents/MacOS/Spoonspell Zero Gravy" --smoke="$PWD/desktop/out/smoke.png"
```

## Put it on the web

Nothing publishes by itself; you run each step.

1. `npm run build` puts the finished website in `dist/web/`.
2. `npm run preview` shows that copy at http://localhost:5181, including offline play.
3. When you want it online, run `npx wrangler@4 login` once (a free Cloudflare account), then `npm run deploy`. It publishes to https://zerogravy.baffico.me.
4. The address is set in `wrangler.jsonc`. To undo a release, run `npx wrangler@4 rollback`.


## The goose's voice

The goose's lines are recorded speech, made with Google's Gemini text-to-speech and stored in `assets/voice/`. The game never contacts Google; it only plays those files. If you change what the goose says, that line goes back to babbling until you record it:

1. Put your Gemini API key in a text file outside this folder. Keys come from https://aistudio.google.com/apikey
2. Run `GEMINI_KEY_FILE=/path/to/that/file node tools/voice.mjs --batch`. It records only new or changed lines and needs `ffmpeg`.
3. To try a different voice for everything, add `--voice en-gb-storyteller-4` (or any voice name Google lists).

Lines that show a button symbol need a spoken version in `tools/voice-spoken.json`; the tool tells you which.

## Project map

| Folder or file | What is in it |
| --- | --- |
| `index.html`, `style.css`, `src/main.js` | The page and startup |
| `src/engine/` | Drawing, gravity and movement, camera, controls, sound |
| `src/game/` | Hero, utensils, creatures, bosses, scenery |
| `src/levels/` | The levels |
| `src/ui/` | Menus and on-screen text |
| `desktop/` | The desktop app wrapper and its icons |
| `tools/` | Local server, website builder, app builder, icon drawer (`npm run icon`) |
| `tests/` | Automatic checks |
| `DESIGN.md` | The design and working rules |
| `vendor/` | three.js (3D library, MIT licence) |
