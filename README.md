<div align="center">

**English** · [Deutsch](README.de.md)

<img src="docs/images/icon-studio.png" width="112" alt="ScriptSCAD Studio app icon">&nbsp;&nbsp;&nbsp;<img src="docs/images/icon-slicer.png" width="112" alt="ScriptSCAD Slicer app icon">

# ScriptSCAD

**Design 3D-printable parts and slice them for your printer. On your iPad, offline. Now with an AI chat on the Mac, too.**

[**⬇︎ Download ScriptSCAD**](https://github.com/DarthQuintus/ScriptSCAD-Suite/releases/latest)

iPad and iPhone with [Scriptable](https://scriptable.app) · Mac with [ScriptX](https://github.com/DarthQuintus/ScriptX) · English and German · free and open source

</div>

![ScriptSCAD Studio on the iPad: OpenSCAD code on the left, the rendered box in 3D on the right](docs/images/studio-code.png)

## What is ScriptSCAD?

ScriptSCAD is a small CAD workshop that runs as two scripts in the free app [Scriptable](https://scriptable.app):

- **ScriptSCAD Studio** – an OpenSCAD editor with a 3D view, a feature tree, parameter controls and STL/3MF export.
- **ScriptSCAD Slicer** – turns STL, 3MF and OBJ files into G-code for your printer, with the proven CuraEngine.

Most CAD apps on the iPad stop at the STL and need a desktop or cloud slicer. **ScriptSCAD goes from idea to G-code on the iPad**, without an
account, a server or an internet connection. You don't need to be able to code: drag a value, tap an object, or just describe what you want.

## What do you get?

- 🧊 **Real OpenSCAD, completely offline.** The official OpenSCAD engine runs right on your iPad. Every model stays readable `.scad` code that also opens in OpenSCAD on a Mac or PC.
- 🌳 **Click instead of code.** The feature tree shows your model as parts and groups. Drag one onto another to subtract or merge them, add shapes, holes and patterns, hide or rename parts. ScriptSCAD writes the code for you.
- 🎚️ **Every parameter at hand.** Width, wall, radius: change them with − / + or by typing, save presets, see the result immediately.
- 💬 **Say what you want.** *"Add a divider and make the walls thicker."* The AI changes your model, you compare old and new side by side and decide. Sketches, photos and the current 3D view can go along.
- 🖨️ **Slice on the iPad.** 654 printers (Prusa, Bambu Lab, Creality, Anycubic, Elegoo, Voron, Qidi …), 131 print settings, layer preview with playback, print time and filament use.
- 📡 **Straight to the printer.** Send G-code to OctoPrint, Klipper (Moonraker) or PrusaLink, or save `.gcode.3mf` for Bambu Lab printers.
- 🖥️ **Also on the Mac.** With [ScriptX](https://github.com/DarthQuintus/ScriptX) the same files run on your Mac – with a real AI chat in Studio *and* Slicer. [More below](#scriptscad-on-the-mac).
- ↩️ **Nothing gets lost.** Undo and redo, version history in Studio and Slicer, a trash for projects.
- ☁️ **Your files stay yours.** Everything lives as normal files in *iCloud Drive › Scriptable › ScriptSCAD*. No subscription, no ads, no tracking.

<p align="center">
  <img src="docs/images/studio-tree.png" width="49%" alt="Tree tab: parameters with − / + controls and the model as a tree of parts">
  <img src="docs/images/studio-ai.png" width="49%" alt="AI tab on the iPad: choose an AI, add a sketch, a photo or files">
</p>

<div align="center"><sub>Left: the tree with parameters and parts. Right: the AI tab on the iPad, which works through an Apple Shortcut.</sub></div>

![ScriptSCAD Slicer: print settings on the left, the sliced test cube with its toolpaths on the right](docs/images/slicer-preview.png)

<div align="center"><sub>ScriptSCAD Slicer with print time, filament, layers and a time slider for the preview.</sub></div>

## ScriptSCAD on the Mac

[**ScriptX**](https://github.com/DarthQuintus/ScriptX) runs Scriptable scripts on the Mac and reads the same iCloud folder. ScriptSCAD notices
when it runs there and adds an AI chat that works without shortcuts and without API keys:

- 💬 **Chat in Studio.** Describe a change, the answer streams in, the suggestion appears as a preview in 3D. Accept, discard, or keep asking. If the new code doesn't render, the AI repairs it by itself (up to twice).
- 🔧 **Chat in the Slicer.** *"My PETG print has thin strings."* The AI changes temperatures, retraction, material or start G-code itself, lists every change with **Undo** and slices again. Values outside the allowed range are rejected, never quietly capped.
- 🧠 **Your AI, your choice.** Whatever you chose in ScriptX: **Claude** (with Claude Code) or **ChatGPT** (with Codex) through your existing subscription, or fully local with **Ollama** or **Apple Intelligence** – then nothing leaves your Mac.
- 🔁 **One project, two devices.** Start a part on the iPad, let the AI refine it on the Mac, print from the iPad. Without ScriptX, everything works as before.

![ScriptSCAD Studio in ScriptX on the Mac: the AI added a divider, the preview shows the result with Accept and Discard](docs/images/mac-studio-ai.png)

![ScriptSCAD Slicer in ScriptX: the AI changed retraction and nozzle temperature, lists both changes with Undo and sliced again](docs/images/mac-slicer-ai.png)

<div align="center"><sub>Above: Studio and Slicer in ScriptX on the Mac, each with its own AI tab.</sub></div>

## Install

### On the iPad or iPhone (about 5 minutes)

1. Install [**Scriptable**](https://apps.apple.com/app/scriptable/id1405459188) (free) and open it once, so its folder in iCloud Drive is created.
2. On the iPad, open the [**latest release**](https://github.com/DarthQuintus/ScriptSCAD-Suite/releases/latest) and download **`ScriptSCAD-<version>.zip`**. In the **Files** app, tap the ZIP under *Downloads* to unzip it.
3. In the folder `ScriptSCAD-<version>`, select **`ScriptSCAD Studio.js`**, **`ScriptSCAD Slicer.js`** and the folder **`ScriptSCAD`**, tap **Move** and choose **iCloud Drive › Scriptable**.
4. Recommended for offline use: long-press the **Scriptable** folder › **Keep Downloaded**.
5. Open Scriptable and tap **ScriptSCAD Studio**. The first start takes a few seconds while OpenSCAD loads. Open *Example: Box*, change a value – done.

The slicer starts from Scriptable (**ScriptSCAD Slicer**) or from Studio with **Slicer**.

> 💡 **Tip:** Put the scripts on your Home Screen: in the Shortcuts app, create a shortcut with *Scriptable › Run Script* and choose *Add to Home Screen*.

### On the Mac

1. Install ScriptSCAD on your iPad as above – or copy the same files into the Scriptable folder in iCloud Drive on your Mac.
2. Install [**ScriptX**](https://github.com/DarthQuintus/ScriptX#install). It finds the Scriptable folder by itself, and *ScriptSCAD Studio* and *ScriptSCAD Slicer* appear as tiles.
3. For the AI chat, choose a provider in ScriptX (Settings › AI). Studio and Slicer use it under **As in ScriptX**, or you pick another one in the AI tab.

### AI on the iPad (optional)

On the iPad, the AI request runs through an Apple Shortcut with the AI apps you already use.

1. Tap **`ScriptSCAD KI.shortcut`** (in the release folder or [here](shortcut/ScriptSCAD%20KI.shortcut)) › **Add Shortcut**. Keep the name **ScriptSCAD KI** exactly.
2. In Studio, open the **AI** tab, choose an AI and tap **Send to AI**. The first time, iOS asks for access to the Scriptable folder and the AI app › **Allow**.

| AI | Notes |
|---|---|
| Apple Intelligence (Private Cloud) | Needs a device with Apple Intelligence. |
| ChatGPT via Apple Intelligence | Needs Apple Intelligence with the ChatGPT extension. |
| ChatGPT app | Needs the ChatGPT app and an account. |
| Claude app | Needs the Claude app. The app doesn't hand long answers back to shortcuts, so you copy the answer and Studio picks it up from the clipboard (Studio shows how). |

**Updates:** In Studio or Slicer, **Settings › Check for updates**. If there is a new version, it is downloaded only when you tap *Download*, and Studio
shows the three steps: unzip, replace the folder **`ScriptSCAD/app`**, restart Scriptable. Your projects, settings, printers and profiles are never touched.

## All features

<details>
<summary><b>ScriptSCAD Studio</b></summary>

- Code editor with syntax highlighting, autocompletion (OpenSCAD, your own modules, BOSL2/MCAD) and hardware-keyboard shortcuts
- Fast 3D view (rotate and zoom with your fingers), cross-section view, colors from `color()`
- **Tree tab:** the model as a feature tree with parameters, parts, groups and modules; selection follows between tree, 3D view and code cursor
- Drag and drop in the tree: subtract, merge, reorder; **+ Shape**, duplicate, delete, hole, linear and circular patterns, ungroup, turn into a module
- Show, hide and highlight parts (`*` `!` `#` `%`) and rename them (`// @name`) – all written to the code
- Parameter controls for the variables at the top of the file, with presets; object editor for position, rotation, size, chamfers and fillets
- Projects with version history (undo, compare, restore) and a trash
- **AI:** describe the change, add a sketch, a photo, files or the current 3D view, review the suggestion side by side; rendering errors can go back to the AI for repair
- Built-in library for threads, nuts, screws, chamfers and fillets, plus **BOSL2**, **MCAD** and **NopSCADlib**; fonts for `text()`
- Import STL/OBJ/3MF/SVG/DXF as parts (`import()`) – e.g. to add a hole to a downloaded model
- Export **STL**, **3MF with colors** or **one STL per body**; open in the slicer with one tap
- English and German, light and dark mode, iPad, iPhone and Mac (ScriptX)

</details>

<details>
<summary><b>ScriptSCAD Slicer</b></summary>

- **CuraEngine** (the slicing engine of UltiMaker Cura) running locally
- **654 printers** from the OrcaSlicer and Cura libraries, plus your own printers with start/end G-code
- **Bambu Lab** A1, A1 mini, P1P, P1S, X1, X1 Carbon, X1E, A2L, P2S, H2S: original start code, exported as **`.gcode.3mf`** to print from the microSD card
- **131 print settings** in sections (material, cooling, quality, walls, infill, speed, retraction, supports, adhesion, bridges, expert: seam, ironing, vase mode, fuzzy skin …); the important ones up front, the rest folded away
- Take over settings from G-code of Cura, PrusaSlicer/SuperSlicer, Bambu Studio/OrcaSlicer or Simplify3D; save your own profiles
- Start from an empty plate or a model; several objects per plate: move, rotate, scale, lay on a face, arrange; automatic mesh repair
- **Undo/redo** for plate and settings, **versions** of each plate
- Preview in 3D, by layer and as G-code, with a time slider and playback; print time and filament use
- Share or save G-code, or send it to **OctoPrint**, **Klipper (Moonraker)** or **PrusaLink**
- **AI tab on the Mac** (ScriptX): fix print problems in a chat, the AI changes settings, objects and G-code with undo

</details>

## Problems?

| What you see | Solution |
|---|---|
| "File missing … app/main.js" | The folder `ScriptSCAD` is incomplete or not directly in *iCloud Drive › Scriptable*. Copy it again. |
| First start is slow or hangs | Files may still be downloading from iCloud. Set the Scriptable folder to **Keep Downloaded** and start again. |
| The AI does nothing (iPad) | Check that the shortcut is named exactly **ScriptSCAD KI** and that you allowed its access requests. The *Test* agent checks the workflow without an AI. |
| No AI tab or "not ready" (Mac) | Check the provider in ScriptX (Settings › AI): Claude Code or Codex must be installed and signed in, Ollama must be running. |
| The AI answer cannot be applied | Tap *Let AI repair it* or rephrase the request. Some AIs write OpenSCAD more reliably than others – try another one. |
| Something else | Studio and Slicer have a **log** (page icon at the top right). [Open an issue](https://github.com/DarthQuintus/ScriptSCAD-Suite/issues) and attach it, or a screenshot. |

## Good to know

- **Check before you print.** Look at the layer preview and stay near the printer for your first prints, especially with a printer or profile you haven't used before.
- **Bambu Lab:** printing works via the microSD card only (LAN/cloud upload isn't possible from Scriptable). Two-nozzle models (H2D, H2C, X2D) aren't supported. Feedback from Bambu owners is very welcome.
- **Local AI on the Mac** (Ollama, Apple Intelligence) is great for small changes like "hole to 6 mm". For bigger redesigns, Claude or ChatGPT write more reliable OpenSCAD.
- Don't edit the same project on two devices at the same time (iCloud sync conflicts).
- **For developers:** how the scripts, the WebView, OpenSCAD and CuraEngine as WebAssembly, the shortcut and ScriptX work together, and how to rebuild everything from source: [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Privacy

There are no servers and no tracking in this project. Models, settings and logs are files in your iCloud Drive.

- **iPad:** only when you tap **Send to AI** is the prompt (your request, the current code and the attachments you chose) handed to the AI you selected, via the shortcut.
- **Mac:** the chat sends your request, the code or the slicer settings and the chosen images through ScriptX to the provider you selected. With Ollama or Apple Intelligence, it stays on your Mac.
- The optional update check reads one small file from GitHub, only when you tap the button. The **Donate** button only opens the Ko-fi page in Safari.

## Support ScriptSCAD

ScriptSCAD is free and will stay free – no subscription, no ads. If it saves you time, I'm happy about a small donation of any amount (Apple Pay, PayPal or card):

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20ScriptSCAD-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/darthquintus)

You can also donate from both apps: **Settings › Support ScriptSCAD**.

## License

ScriptSCAD Studio, ScriptSCAD Slicer and the shortcut are free software under the **[GNU General Public License v3.0 or later](LICENSE)**. © 2026 Anton Angierski. This program comes with **no warranty**.

ScriptSCAD includes these open source components (full texts in [`Scriptable/ScriptSCAD/licenses`](Scriptable/ScriptSCAD/licenses), also shown in both apps under **Settings › About & licenses**):

| Component | License | Used in |
|---|---|---|
| [OpenSCAD](https://github.com/openscad/openscad) 2025.03.25 (WebAssembly build via [openscad-playground](https://github.com/openscad/openscad-playground)) | GPL-2.0-or-later (contains CGAL, GPL-3.0-or-later) | Studio |
| [CuraEngine](https://github.com/Ultimaker/CuraEngine) 4.6.1 (WebAssembly build via [cura-wasm](https://github.com/Cloud-CNC/cura-wasm)) | AGPL-3.0-or-later (loader MIT) | Slicer |
| Printer definitions from [Ultimaker Cura](https://github.com/Ultimaker/Cura) (via [cura-wasm-definitions](https://github.com/Cloud-CNC/cura-wasm-definitions)) | LGPL-3.0-or-later | Slicer |
| Printer profiles from [OrcaSlicer](https://github.com/SoftFever/OrcaSlicer) (converted) | AGPL-3.0-or-later | Slicer |
| [three.js](https://github.com/mrdoob/three.js) r170 | MIT | both |
| [CodeMirror 6](https://codemirror.net) | MIT | Studio |
| [BOSL2](https://github.com/BelfrySCAD/BOSL2) | BSD-2-Clause | Studio |
| [MCAD](https://github.com/openscad/MCAD) | LGPL-2.1 | Studio |
| [NopSCADlib](https://github.com/nophead/NopSCADlib) | GPL-3.0 | Studio |
| Liberation, Noto Sans, Space Grotesk, JetBrains Mono fonts | SIL OFL 1.1 | both |

The sources and build scripts for all generated files are in [`source/`](source). Details: [docs/TECHNICAL.md](docs/TECHNICAL.md#licenses-and-source-code).

---

<sub>ScriptSCAD is an independent project, not affiliated with or endorsed by the OpenSCAD project, UltiMaker, Bambu Lab, Apple, OpenAI, Anthropic or the developer of Scriptable. All trademarks belong to their owners. Thanks to Simon B. Støvring for Scriptable, and to the OpenSCAD and Cura communities.</sub>
