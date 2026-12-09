import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export default definePluginSettings({
    fakeMute: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Appear muted to others while Fake Deafen is enabled",
    },
    fakeDeafen: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Appear deafened to others while Fake Deafen is enabled",
    },
    syncMute: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Mute your microphone while Fake Deafen is active. Turning the mic back on turns Fake Deafen off automatically. Works even outside voice channels",
    },
    showButton: {
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true,
        description: "Show the FakeDeafen button in the account area",
    },
    enableKeybind: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Enable Ctrl+Shift+Q to toggle Fake Deafen",
    }
});
