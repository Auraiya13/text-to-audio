# Text to Audio — Hindi & English

Browser-based Text-to-Speech app. Free, works offline for playback.

## Run
```
cd text-to-audio && python3 -m http.server 8125
```
Open http://localhost:8125

## Features
- Hindi + English (India/US/UK)
- 3-4 voice options (male/female, depends on device)
- Speed, pitch, volume controls
- Play / Pause / Stop
- Download MP3 (via Google Translate TTS, up to 200 chars, needs internet)

## Notes
- Playback uses browser Web Speech API — voice availability depends on installed TTS engines.
- On Android, install Google TTS / voices from Settings for best Hindi quality.
- Download limited to 200 chars; longer text: use Play.
