# FakeDeafen

A Vencord userplugin that makes you appear muted and deafened to everyone else while you can still hear voice chat. Optionally mutes your real microphone while it is active.

## Download

[![Download install.bat](https://img.shields.io/badge/Download-install.bat-2ea44f?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/achrafguemati/vencord-fakedeafen/releases/download/installer/install.bat)

Click the button to download `install.bat`. You do not need to download a ZIP or extract anything.

## How to run (Windows)

1. Click **Download install.bat** above.
2. Double-click the downloaded file. If Windows SmartScreen appears, choose **More info → Run anyway**.
3. Confirm when it asks to close Discord. It downloads the plugin and Vencord if needed, builds, injects, and restarts Discord.
4. Enable **FakeDeafen** in **Settings → Vencord → Plugins**.

Requirements: Windows, Git, Node.js 18+, Discord Desktop. pnpm is enabled automatically through corepack.

Advanced: add `-NoInject` to skip injection, or `-VencordDir <path>` to use an existing Vencord checkout.

## Features

- Fake mute and fake deafen server-side — others see you muted/deafened, you still hear voice
- Optional mic auto-mute: enabling Fake Deafen mutes your microphone, disabling it unmutes again
- Turning your mic back on automatically turns Fake Deafen off, with a friendly toast
- Mic sync works even outside voice channels and calls
- Reapplies the voice-state patch after a gateway reconnect
- Right-click the account panel button for a quick options menu
- Left-click the button or press `Ctrl+Shift+Q` to toggle
- Keeps your camera/video state when toggling
- Toast notifications and tooltips for clear feedback

## Install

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
- While active, the mic stays muted. If you unmute it, Fake Deafen turns itself off first so your mic and fake deafen are never active together.
- Changing "Mute my microphone while active" applies immediately, including from the settings modal.
- If you were already muted before enabling Fake Deafen, disabling it leaves you muted (it only unmutes the mute it applied itself).

## License

No license file is included in this repository. Use at your own risk.
