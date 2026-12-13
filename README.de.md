<div align="center">

[English](README.md) · **Deutsch**

<img src="docs/images/icon-studio.png" width="112" alt="App-Symbol von ScriptSCAD Studio">&nbsp;&nbsp;&nbsp;<img src="docs/images/icon-slicer.png" width="112" alt="App-Symbol von ScriptSCAD Slicer">

# ScriptSCAD

**3D-Druckteile konstruieren und für deinen Drucker slicen. Auf dem iPad, offline. Jetzt auch mit KI-Chat auf dem Mac.**

[**⬇︎ ScriptSCAD laden**](https://github.com/DarthQuintus/ScriptSCAD-Suite/releases/latest)

iPad und iPhone mit [Scriptable](https://scriptable.app) · Mac mit [ScriptX](https://github.com/DarthQuintus/ScriptX) · Deutsch und Englisch · kostenlos und quelloffen

</div>

![ScriptSCAD Studio auf dem iPad: links OpenSCAD-Code, rechts die gerenderte Box in 3D](docs/images/studio-code.png)

## Was ist ScriptSCAD?

ScriptSCAD ist eine kleine CAD-Werkstatt, die als zwei Scripts in der kostenlosen App [Scriptable](https://scriptable.app) läuft:

- **ScriptSCAD Studio** – ein OpenSCAD-Editor mit 3D-Ansicht, Feature-Baum, Parameter-Reglern und STL/3MF-Export.
- **ScriptSCAD Slicer** – macht aus STL-, 3MF- und OBJ-Dateien G-Code für deinen Drucker, mit der bewährten CuraEngine.

Die meisten CAD-Apps auf dem iPad hören beim STL auf und brauchen danach einen Slicer am Computer oder in der Cloud. **ScriptSCAD kommt auf dem iPad
von der Idee bis zum G-Code**, ohne Konto, Server oder Internet. Programmieren musst du dafür nicht können: Wert ziehen, Objekt antippen oder einfach sagen, was du willst.

## Was bringt es dir?

- 🧊 **Echtes OpenSCAD, komplett offline.** Die offizielle OpenSCAD-Engine läuft direkt auf dem iPad. Jedes Modell bleibt lesbarer `.scad`-Code, der auch in OpenSCAD auf Mac oder PC aufgeht.
- 🌳 **Klicken statt Code.** Der Feature-Baum zeigt dein Modell als Teile und Gruppen. Zieh ein Teil auf ein anderes, um es abzuziehen oder zu vereinigen, füge Formen, Bohrungen und Muster hinzu, blende Teile aus oder benenne sie um. Den Code schreibt ScriptSCAD.
- 🎚️ **Jeder Parameter griffbereit.** Breite, Wand, Radius: mit − / + oder per Eingabe ändern, als Vorlage sichern, das Ergebnis sofort sehen.
- 💬 **Sag einfach, was du willst.** *„Füg eine Trennwand ein und mach die Wände dicker.“* Die KI ändert dein Modell, du vergleichst alt und neu nebeneinander und entscheidest. Skizzen, Fotos und die aktuelle 3D-Ansicht können mit.
- 🖨️ **Slicen auf dem iPad.** 654 Drucker (Prusa, Bambu Lab, Creality, Anycubic, Elegoo, Voron, Qidi …), 131 Druckeinstellungen, Schichtvorschau mit Abspielen, Druckzeit und Filamentverbrauch.
- 📡 **Direkt zum Drucker.** G-Code an OctoPrint, Klipper (Moonraker) oder PrusaLink schicken, oder `.gcode.3mf` für Bambu-Lab-Drucker sichern.
- 🖥️ **Auch auf dem Mac.** Mit [ScriptX](https://github.com/DarthQuintus/ScriptX) laufen dieselben Dateien auf deinem Mac – mit echtem KI-Chat in Studio *und* Slicer. [Mehr dazu unten](#scriptscad-auf-dem-mac).
- ↩️ **Nichts geht verloren.** Rückgängig und Wiederholen, Versionen in Studio und Slicer, ein Papierkorb für Projekte.
- ☁️ **Deine Dateien bleiben deine.** Alles liegt als normale Dateien in *iCloud Drive › Scriptable › ScriptSCAD*. Kein Abo, keine Werbung, kein Tracking.

<p align="center">
  <img src="docs/images/studio-tree.png" width="49%" alt="Reiter Baum: Parameter mit − / + und das Modell als Baum aus Teilen">
  <img src="docs/images/studio-ai.png" width="49%" alt="Reiter KI auf dem iPad: KI wählen, Skizze, Foto oder Dateien anhängen">
</p>

<div align="center"><sub>Links: der Baum mit Parametern und Teilen. Rechts: der KI-Reiter auf dem iPad, der über einen Apple-Kurzbefehl arbeitet. (Bilder aus der englischen Oberfläche)</sub></div>

![ScriptSCAD Slicer: links die Druckeinstellungen, rechts der geslicte Testwürfel mit seinen Bahnen](docs/images/slicer-preview.png)

<div align="center"><sub>ScriptSCAD Slicer mit Druckzeit, Filament, Schichten und Zeitregler für die Vorschau.</sub></div>

## ScriptSCAD auf dem Mac

[**ScriptX**](https://github.com/DarthQuintus/ScriptX) führt Scriptable-Scripts auf dem Mac aus und liest denselben iCloud-Ordner. ScriptSCAD merkt,
wenn es dort läuft, und bekommt einen KI-Chat, der ohne Kurzbefehle und ohne API-Schlüssel auskommt:

- 💬 **Chat im Studio.** Änderung beschreiben, die Antwort läuft live ein, der Vorschlag erscheint als Vorschau in 3D. Übernehmen, verwerfen oder weiterfragen. Rendert der neue Code nicht, repariert die KI ihn selbst (bis zu zweimal).
- 🔧 **Chat im Slicer.** *„Mein PETG-Druck zieht feine Fäden.“* Die KI ändert Temperaturen, Rückzug, Material oder Start-G-Code selbst, listet jede Änderung mit **Rückgängig** und slict neu. Werte außerhalb des erlaubten Bereichs werden abgelehnt, nie stillschweigend gekappt.
- 🧠 **Deine KI, deine Wahl.** Was du in ScriptX gewählt hast: **Claude** (mit Claude Code) oder **ChatGPT** (mit Codex) über dein vorhandenes Abo, oder ganz lokal mit **Ollama** oder **Apple Intelligence** – dann verlässt nichts deinen Mac.
- 🔁 **Ein Projekt, zwei Geräte.** Teil auf dem iPad anfangen, am Mac mit der KI verfeinern, vom iPad aus drucken. Ohne ScriptX bleibt alles wie gewohnt.

![ScriptSCAD Studio in ScriptX auf dem Mac: Die KI hat eine Trennwand eingefügt, die Vorschau zeigt das Ergebnis mit Übernehmen und Verwerfen](docs/images/mac-studio-ai.png)

![ScriptSCAD Slicer in ScriptX: Die KI hat Rückzug und Düsentemperatur geändert, listet beide Änderungen mit Rückgängig und hat neu geslict](docs/images/mac-slicer-ai.png)

<div align="center"><sub>Oben: Studio und Slicer in ScriptX auf dem Mac, jeweils mit eigenem KI-Reiter.</sub></div>

## Installieren

### Auf iPad oder iPhone (etwa 5 Minuten)

1. [**Scriptable**](https://apps.apple.com/app/scriptable/id1405459188) (kostenlos) installieren und einmal öffnen, damit sein Ordner in iCloud Drive entsteht.
2. Auf dem iPad das [**neueste Release**](https://github.com/DarthQuintus/ScriptSCAD-Suite/releases/latest) öffnen und **`ScriptSCAD-<Version>.zip`** laden. In der App **Dateien** unter *Downloads* auf die ZIP tippen, sie wird entpackt.
3. Im Ordner `ScriptSCAD-<Version>` **`ScriptSCAD Studio.js`**, **`ScriptSCAD Slicer.js`** und den Ordner **`ScriptSCAD`** auswählen, **Bewegen** tippen und **iCloud Drive › Scriptable** wählen.
4. Empfohlen für offline: Ordner **Scriptable** lange drücken › **Geladen lassen**.
5. Scriptable öffnen und **ScriptSCAD Studio** antippen. Der erste Start dauert ein paar Sekunden, während OpenSCAD lädt. *Beispiel: Box* öffnen, einen Wert ändern – fertig.

Den Slicer startest du in Scriptable (**ScriptSCAD Slicer**) oder im Studio mit **Slicer**.

> 💡 **Tipp:** Leg die Scripts auf den Home-Bildschirm: In der Kurzbefehle-App einen Kurzbefehl mit *Scriptable › Skript ausführen* anlegen und *Zum Home-Bildschirm* wählen.

### Auf dem Mac

1. ScriptSCAD wie oben auf dem iPad installieren – oder dieselben Dateien am Mac in den Scriptable-Ordner in iCloud Drive kopieren.
2. [**ScriptX installieren**](https://github.com/DarthQuintus/ScriptX/blob/main/README.de.md#installieren). Es findet den Scriptable-Ordner von selbst, *ScriptSCAD Studio* und *ScriptSCAD Slicer* erscheinen als Kacheln.
3. Für den KI-Chat in ScriptX einen Anbieter wählen (Einstellungen › KI). Studio und Slicer nehmen ihn unter **Wie in ScriptX**, oder du wählst im KI-Reiter einen anderen.

### KI auf dem iPad (optional)

Auf dem iPad läuft die KI-Anfrage über einen Apple-Kurzbefehl mit den KI-Apps, die du schon benutzt.

1. **`ScriptSCAD KI.shortcut`** antippen (im Release-Ordner oder [hier](shortcut/ScriptSCAD%20KI.shortcut)) › **Kurzbefehl hinzufügen**. Den Namen **ScriptSCAD KI** genau so lassen.
2. Im Studio den Reiter **KI** öffnen, eine KI wählen und **An KI senden** tippen. Beim ersten Mal fragt iOS nach Zugriff auf den Scriptable-Ordner und die KI-App › **Erlauben**.

| KI | Hinweise |
|---|---|
| Apple Intelligence (Private Cloud) | Braucht ein Gerät mit Apple Intelligence. |
| ChatGPT über Apple Intelligence | Braucht Apple Intelligence mit ChatGPT-Erweiterung. |
| ChatGPT-App | Braucht die ChatGPT-App und ein Konto. |
| Claude-App | Braucht die Claude-App. Sie gibt lange Antworten nicht an Kurzbefehle zurück; du kopierst die Antwort, und Studio holt sie aus der Zwischenablage (Studio zeigt, wie). |

**Updates:** In Studio oder Slicer **Einstellungen › Nach Updates suchen**. Gibt es eine neue Version, wird sie erst geladen, wenn du *Laden* tippst, und Studio
zeigt die drei Schritte: entpacken, Ordner **`ScriptSCAD/app`** ersetzen, Scriptable neu starten. Projekte, Einstellungen, Drucker und Profile bleiben unberührt.

## Alle Funktionen

<details>
<summary><b>ScriptSCAD Studio</b></summary>

- Code-Editor mit Syntaxfarben, Autovervollständigung (OpenSCAD, eigene Module, BOSL2/MCAD) und Tastaturkürzeln
- Schnelle 3D-Ansicht (drehen und zoomen mit den Fingern), Schnittansicht, Farben aus `color()`
- **Reiter Baum:** das Modell als Feature-Baum mit Parametern, Teilen, Gruppen und Modulen; die Auswahl folgt zwischen Baum, 3D-Ansicht und Code-Cursor
- Ziehen und Ablegen im Baum: abziehen, vereinigen, umsortieren; **+ Form**, Duplizieren, Löschen, Bohrung, lineare und kreisförmige Muster, Gruppe auflösen, Zum Modul
- Teile ein-, ausblenden und hervorheben (`*` `!` `#` `%`) und umbenennen (`// @name`) – alles im Code
- Parameter-Regler für die Variablen am Dateianfang, mit Vorlagen; Objekt-Editor für Lage, Drehung, Größe, Fasen und Rundungen
- Projekte mit Versionen (rückgängig, vergleichen, wiederherstellen) und Papierkorb
- **KI:** Änderung beschreiben, Skizze, Foto, Dateien oder die 3D-Ansicht anhängen, Vorschlag nebeneinander prüfen; Renderfehler kann die KI reparieren
- Eingebaute Bibliothek für Gewinde, Muttern, Schrauben, Fasen und Rundungen, dazu **BOSL2**, **MCAD** und **NopSCADlib**; Schriften für `text()`
- STL/OBJ/3MF/SVG/DXF als Teile importieren (`import()`) – z. B. um ein geladenes Modell mit einer Bohrung zu versehen
- Export als **STL**, **3MF mit Farben** oder **eine STL je Körper**; mit einem Tipp im Slicer öffnen
- Deutsch und Englisch, hell und dunkel, iPad, iPhone und Mac (ScriptX)

</details>

<details>
<summary><b>ScriptSCAD Slicer</b></summary>

- **CuraEngine** (die Slicing-Engine von UltiMaker Cura), lokal
- **654 Drucker** aus den Bibliotheken von OrcaSlicer und Cura, dazu eigene Drucker mit Start-/End-G-Code
- **Bambu Lab** A1, A1 mini, P1P, P1S, X1, X1 Carbon, X1E, A2L, P2S, H2S: originaler Start-Code, Export als **`.gcode.3mf`** zum Drucken von der microSD-Karte
- **131 Druckeinstellungen** in Abschnitten (Material, Kühlung, Qualität, Wände, Füllung, Geschwindigkeit, Rückzug, Stützen, Haftung, Brücken, Experte: Naht, Bügeln, Vasen-Modus, raue Oberfläche …); die wichtigen direkt, der Rest zugeklappt
- Einstellungen aus G-Code von Cura, PrusaSlicer/SuperSlicer, Bambu Studio/OrcaSlicer oder Simplify3D übernehmen; eigene Profile sichern
- Mit leerer Druckplatte oder einem Modell beginnen; mehrere Objekte je Platte: verschieben, drehen, skalieren, auf eine Fläche legen, anordnen; Netze werden automatisch repariert
- **Rückgängig/Wiederholen** für Platte und Einstellungen, **Versionen** jeder Platte
- Vorschau in 3D, je Schicht und als G-Code, mit Zeitregler und Abspielen; Druckzeit und Filamentverbrauch
- G-Code teilen, sichern oder an **OctoPrint**, **Klipper (Moonraker)** oder **PrusaLink** schicken
- **KI-Reiter auf dem Mac** (ScriptX): Druckprobleme im Chat lösen, die KI ändert Einstellungen, Objekte und G-Code mit Rückgängig

</details>

## Probleme?

| Was du siehst | Lösung |
|---|---|
| „Datei fehlt … app/main.js“ | Der Ordner `ScriptSCAD` ist unvollständig oder liegt nicht direkt in *iCloud Drive › Scriptable*. Noch einmal kopieren. |
| Erster Start ist langsam oder hängt | Dateien werden evtl. noch aus iCloud geladen. Scriptable-Ordner auf **Geladen lassen** stellen und neu starten. |
| Die KI tut nichts (iPad) | Prüfen, ob der Kurzbefehl genau **ScriptSCAD KI** heißt und du seine Zugriffe erlaubt hast. Der Agent *Test* prüft den Ablauf ohne KI. |
| Kein KI-Reiter oder „nicht bereit“ (Mac) | Anbieter in ScriptX prüfen (Einstellungen › KI): Claude Code oder Codex müssen installiert und angemeldet sein, Ollama muss laufen. |
| Die KI-Antwort lässt sich nicht übernehmen | *Von KI reparieren lassen* tippen oder den Wunsch anders formulieren. Manche KIs schreiben zuverlässiger OpenSCAD als andere – probier eine andere. |
| Etwas anderes | Studio und Slicer haben ein **Protokoll** (Seiten-Symbol oben rechts). [Issue anlegen](https://github.com/DarthQuintus/ScriptSCAD-Suite/issues) und es oder einen Screenshot anhängen. |

## Gut zu wissen

- **Vor dem Drucken prüfen.** Schau dir die Schichtvorschau an und bleib bei den ersten Drucken in der Nähe, besonders mit einem neuen Drucker oder Profil.
- **Bambu Lab:** Drucken geht nur über die microSD-Karte (LAN-/Cloud-Upload ist aus Scriptable nicht möglich). Modelle mit zwei Düsen (H2D, H2C, X2D) werden nicht unterstützt. Rückmeldungen von Bambu-Besitzern sind sehr willkommen.
- **Lokale KI auf dem Mac** (Ollama, Apple Intelligence) eignet sich gut für Kleines wie „Bohrung auf 6 mm“. Für größere Umbauten schreiben Claude oder ChatGPT zuverlässigeres OpenSCAD.
- Dasselbe Projekt nicht gleichzeitig auf zwei Geräten bearbeiten (iCloud-Konflikte).
- **Für Entwickler:** wie Scripts, WebView, OpenSCAD und CuraEngine als WebAssembly, Kurzbefehl und ScriptX zusammenspielen und wie man alles aus den Quellen baut: [docs/TECHNICAL.md](docs/TECHNICAL.md) (Englisch).

## Datenschutz

In diesem Projekt gibt es keine Server und kein Tracking. Modelle, Einstellungen und Protokolle sind Dateien in deinem iCloud Drive.

- **iPad:** Erst wenn du **An KI senden** tippst, geht der Auftrag (dein Wunsch, der aktuelle Code und die gewählten Anhänge) über den Kurzbefehl an die gewählte KI.
- **Mac:** Der Chat schickt deinen Wunsch, den Code bzw. die Slicer-Einstellungen und die gewählten Bilder über ScriptX an den gewählten Anbieter. Mit Ollama oder Apple Intelligence bleibt alles auf deinem Mac.
- Die optionale Update-Prüfung liest eine kleine Datei von GitHub, nur wenn du den Knopf tippst. Der Knopf **Spenden** öffnet nur die Ko-fi-Seite in Safari.

## ScriptSCAD unterstützen

ScriptSCAD ist kostenlos und bleibt es – kein Abo, keine Werbung. Wenn es dir Zeit spart, freue ich mich über eine kleine Spende in beliebiger Höhe (Apple Pay, PayPal oder Karte):

[![Auf Ko-fi unterstützen](https://img.shields.io/badge/Ko--fi-ScriptSCAD%20unterst%C3%BCtzen-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/darthquintus)

Spenden geht auch aus beiden Apps: **Einstellungen › ScriptSCAD unterstützen**.

## Lizenz

ScriptSCAD Studio, ScriptSCAD Slicer und der Kurzbefehl sind freie Software unter der **[GNU General Public License v3.0 oder später](LICENSE)**. © 2026 Anton Angierski. Dieses Programm kommt **ohne jede Gewährleistung**.

ScriptSCAD enthält diese Open-Source-Bestandteile (volle Texte in [`Scriptable/ScriptSCAD/licenses`](Scriptable/ScriptSCAD/licenses), auch in beiden Apps unter **Einstellungen › Über & Lizenzen**):

| Bestandteil | Lizenz | Verwendet in |
|---|---|---|
| [OpenSCAD](https://github.com/openscad/openscad) 2025.03.25 (WebAssembly-Build über [openscad-playground](https://github.com/openscad/openscad-playground)) | GPL-2.0-or-later (enthält CGAL, GPL-3.0-or-later) | Studio |
| [CuraEngine](https://github.com/Ultimaker/CuraEngine) 4.6.1 (WebAssembly-Build über [cura-wasm](https://github.com/Cloud-CNC/cura-wasm)) | AGPL-3.0-or-later (Lader MIT) | Slicer |
| Druckerdefinitionen aus [Ultimaker Cura](https://github.com/Ultimaker/Cura) (über [cura-wasm-definitions](https://github.com/Cloud-CNC/cura-wasm-definitions)) | LGPL-3.0-or-later | Slicer |
| Druckerprofile aus [OrcaSlicer](https://github.com/SoftFever/OrcaSlicer) (umgewandelt) | AGPL-3.0-or-later | Slicer |
| [three.js](https://github.com/mrdoob/three.js) r170 | MIT | beide |
| [CodeMirror 6](https://codemirror.net) | MIT | Studio |
| [BOSL2](https://github.com/BelfrySCAD/BOSL2) | BSD-2-Clause | Studio |
| [MCAD](https://github.com/openscad/MCAD) | LGPL-2.1 | Studio |
| [NopSCADlib](https://github.com/nophead/NopSCADlib) | GPL-3.0 | Studio |
| Schriften Liberation, Noto Sans, Space Grotesk, JetBrains Mono | SIL OFL 1.1 | beide |

Quellen und Bauskripte aller erzeugten Dateien liegen in [`source/`](source). Details: [docs/TECHNICAL.md](docs/TECHNICAL.md#licenses-and-source-code).

---

<sub>ScriptSCAD ist ein unabhängiges Projekt und steht in keiner Verbindung zum OpenSCAD-Projekt, zu UltiMaker, Bambu Lab, Apple, OpenAI, Anthropic oder dem Entwickler von Scriptable. Alle Marken gehören ihren Inhabern. Danke an Simon B. Støvring für Scriptable und an die OpenSCAD- und Cura-Community.</sub>
