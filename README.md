# FakeDeafen

A Vencord userplugin that makes you appear muted and deafened to everyone else while you can still hear voice chat. Optionally mutes your real microphone while it is active.

Based on [hyyven/Vencord-FakeDeafen](https://github.com/hyyven/Vencord-FakeDeafen), with improvements.

## Features

- Fake mute and fake deafen server-side — others see you muted/deafened, you still hear voice
- Optional mic auto-mute: enabling Fake Deafen mutes your microphone, disabling it unmutes again
- Mic sync works even outside voice channels and calls
- Reapplies the voice-state patch after a gateway reconnect
- Right-click the account panel button for a quick options menu
- Left-click the button or press `Ctrl+Shift+Q` to toggle
- Keeps your camera/video state when toggling
- Toast notifications and tooltips for clear feedback

## Install

### One-click install (Windows)

Double-click `install.bat`. It clones Vencord to `%USERPROFILE%\Vencord` if needed, copies this plugin into `src/userplugins/fakeDeafen`, installs dependencies, builds, closes Discord, injects Vencord, and restarts Discord. It needs Git and Node.js 18+; pnpm is enabled through corepack automatically. Use `-VencordDir <path>` if your Vencord checkout lives elsewhere.

### Manual install

1. Copy the `fakeDeafen` folder into `Vencord/src/userplugins/fakeDeafen`
2. Run `pnpm install` (first time), then `pnpm build` and `pnpm inject`
3. Restart Discord and enable **FakeDeafen** in Settings → Vencord → Plugins

Or install it with the plugin pack: [achrafguemati/vencord-plugin-pack](https://github.com/achrafguemati/vencord-plugin-pack)

## Usage

- **Left click** the account panel button (bottom left) or press `Ctrl+Shift+Q` to toggle fake deafen.
- **Right click** the button for options:
  - Fake Deafen on/off
  - Appear muted
  - Appear deafened
  - Mute my microphone while active
  - Open FakeDeafen settings

## How it works

While active, the plugin patches the gateway socket (`voiceStateUpdate`, op 4) so outgoing voice states keep `self_mute`/`self_deaf` set. This changes only what other users see — your local audio is untouched unless the mic auto-mute option is enabled. The patch is reapplied automatically if Discord reconnects.

## Notes

- The mic auto-mute option works anywhere — it toggles your Discord mic mute even when you are not in a voice channel.
- Changing "Mute my microphone while active" applies immediately, including from the settings modal.
- If you were already muted before enabling Fake Deafen, disabling it leaves you muted (it only unmutes the mute it applied itself).

## Credits

Original plugin by [hyyven](https://github.com/hyyven). Improvements by [achrafguemati](https://github.com/achrafguemati).

## License

The upstream project does not include a license file. This repository is a modified copy published with attribution for personal use; all rights remain with the original author.
