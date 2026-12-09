import { SettingsStore } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { openPluginModal } from "@components/settings";
import definePlugin from "@utils/types";
import { findByProps, findComponentByCodeLazy } from "@webpack";
import { ContextMenuApi, FluxDispatcher, Menu, showToast } from "@webpack/common";
import type { MouseEvent } from "react";

import Settings from "./settings";

const Button = findComponentByCodeLazy(".GREEN,positionKeyStemOverride:");

let enabled = false;
let originalSend: any;
let patchedSend: any;
let mutedByPlugin = false;

function getMediaEngineStore() {
    return findByProps("isDeaf", "isMute");
}

function setLocalMute(mute: boolean) {
    const MediaEngineStore = getMediaEngineStore();
    if (!MediaEngineStore || MediaEngineStore.isMute() === mute) return;

    try {
        FluxDispatcher.dispatch({
            type: "AUDIO_TOGGLE_SELF_MUTE",
            context: "default",
            syncRemote: true,
            playSoundEffect: false
        });
    } catch (error) {
        console.error("[FakeDeafen] failed to toggle local mute:", error);
    }
}

function onSyncMuteChanged() {
    if (!enabled) return;

    if (Settings.store.syncMute) {
        if (!getMediaEngineStore()?.isMute()) {
            setLocalMute(true);
            mutedByPlugin = true;
        }
    } else if (mutedByPlugin) {
        setLocalMute(false);
        mutedByPlugin = false;
    }
}

function patchSocket() {
    const socket = findByProps("getSocket")?.getSocket();
    if (!socket || socket.send === patchedSend) return;

    originalSend = socket.send;
    patchedSend = function (this: any, op: number, data: any, ...args: any[]) {
        if (op === 4 && enabled && data) {
            if (Settings.store.fakeMute) data.self_mute = true;
            if (Settings.store.fakeDeafen) data.self_deaf = true;
        }
        return originalSend.apply(this, [op, data, ...args]);
    };
    socket.send = patchedSend;
}

function unpatchSocket() {
    const socket = findByProps("getSocket")?.getSocket();
    if (socket && patchedSend && socket.send === patchedSend) {
        socket.send = originalSend;
        patchedSend = undefined;
    }
}

function refreshVoiceState(active: boolean) {
    const ChannelStore = findByProps("getChannel", "getDMFromUserId");
    const SelectedChannelStore = findByProps("getVoiceChannelId");
    const wsModule = findByProps("getSocket");
    const MediaEngineStore = getMediaEngineStore();

    if (!wsModule || !SelectedChannelStore) {
        console.error("[FakeDeafen] Required modules not found");
        return;
    }

    const socket = wsModule.getSocket();
    const channelId = SelectedChannelStore.getVoiceChannelId();
    const channel = channelId ? ChannelStore?.getChannel(channelId) : null;

    if (!socket || !channelId) return;

    try {
        socket.send(4, {
            guild_id: channel?.guild_id ?? null,
            channel_id: channelId,
            self_mute: (active && Settings.store.fakeMute) || (MediaEngineStore?.isMute() ?? false),
            self_deaf: (active && Settings.store.fakeDeafen) || (MediaEngineStore?.isDeaf() ?? false),
            self_video: MediaEngineStore?.isVideoEnabled?.() ?? false,
            flags: 0
        });
    } catch (error) {
        console.error("[FakeDeafen] failed to update voice state:", error);
    }
}

function fd_icon() {
    const iconColor = enabled ? "#ed4245" : "currentColor";

    return (
        <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
            <rect x="6" y="8" width="20" height="4" rx="2" fill={iconColor} />
            <rect x="11" y="3" width="10" height="8" rx="3" fill={iconColor} />
            {enabled ? (
                <>
                    <line x1="7" y1="18" x2="13" y2="24" stroke={iconColor} strokeWidth="2" />
                    <line x1="13" y1="18" x2="7" y2="24" stroke={iconColor} strokeWidth="2" />
                    <line x1="19" y1="18" x2="25" y2="24" stroke={iconColor} strokeWidth="2" />
                    <line x1="25" y1="18" x2="19" y2="24" stroke={iconColor} strokeWidth="2" />
                    <path d="M14 23c1-1 3-1 4 0" stroke={iconColor} strokeWidth="2" strokeLinecap="round" />
                </>
            ) : (
                <>
                    <circle cx="10" cy="21" r="4" stroke={iconColor} strokeWidth="2" fill="none" />
                    <circle cx="22" cy="21" r="4" stroke={iconColor} strokeWidth="2" fill="none" />
                    <path d="M14 21c1 1 3 1 4 0" stroke={iconColor} strokeWidth="2" strokeLinecap="round" />
                </>
            )}
        </svg>
    );
}

function disableFakeDeafen(toastText = "Fake Deafen disabled") {
    enabled = false;

    if (mutedByPlugin) {
        setLocalMute(false);
        mutedByPlugin = false;
    }

    refreshVoiceState(false);
    showToast({ text: toastText });
}

function toggleEnabled() {
    if (enabled) {
        disableFakeDeafen();
        return;
    }

    enabled = true;
    mutedByPlugin = false;

    if (Settings.store.syncMute && !getMediaEngineStore()?.isMute()) {
        setLocalMute(true);
        mutedByPlugin = true;
    }

    refreshVoiceState(true);
    showToast({ text: "Fake Deafen enabled" });
}

function onSelfMuteChanged() {
    if (!enabled || !Settings.store.syncMute) return;
    if (getMediaEngineStore()?.isMute()) return;

    // The user turned the microphone back on. Leave fake deafen first so the
    // mic and fake deafen are never active together.
    disableFakeDeafen("Your microphone is on, so Fake Deafen was turned off");
}

function handleKeyDown(event: KeyboardEvent) {
    if (Settings.store.enableKeybind && event.ctrlKey && event.shiftKey && event.code === "KeyQ") {
        event.preventDefault();
        toggleEnabled();
    }
}

const FakeDeafenMenu = ErrorBoundary.wrap(() => (
    <Menu.Menu navId="vc-fakedeafen" onClose={ContextMenuApi.closeContextMenu}>
        <Menu.MenuCheckboxItem
            id="vc-fakedeafen-toggle"
            label="Fake Deafen"
            checked={enabled}
            action={toggleEnabled}
        />
        <Menu.MenuSeparator />
        <Menu.MenuCheckboxItem
            id="vc-fakedeafen-appear-muted"
            label="Appear muted"
            checked={Settings.store.fakeMute}
            action={() => {
                Settings.store.fakeMute = !Settings.store.fakeMute;
                if (enabled) refreshVoiceState(true);
            }}
        />
        <Menu.MenuCheckboxItem
            id="vc-fakedeafen-appear-deafened"
            label="Appear deafened"
            checked={Settings.store.fakeDeafen}
            action={() => {
                Settings.store.fakeDeafen = !Settings.store.fakeDeafen;
                if (enabled) refreshVoiceState(true);
            }}
        />
        <Menu.MenuSeparator />
        <Menu.MenuCheckboxItem
            id="vc-fakedeafen-sync-mute"
            label="Mute my microphone while active"
            checked={Settings.store.syncMute}
            action={() => {
                Settings.store.syncMute = !Settings.store.syncMute;
                onSyncMuteChanged();
            }}
        />
        <Menu.MenuItem
            id="vc-fakedeafen-settings"
            label="FakeDeafen settings"
            action={() => openPluginModal(plugin)}
        />
    </Menu.Menu>
), { noop: true });

function fd_button(props: { nameplate?: any; }) {
    function onContextMenu(event: MouseEvent) {
        event.preventDefault();
        ContextMenuApi.openContextMenu(event, FakeDeafenMenu);
    }

    return (
        <span style={{ display: "contents" }} onContextMenu={onContextMenu}>
            <Button
                tooltipText={`Fake Deafen (${enabled ? "enabled" : "disabled"}) — right click for options`}
                icon={fd_icon}
                role="switch"
                aria-checked={enabled}
                redGlow={enabled}
                plated={props?.nameplate != null}
                onClick={toggleEnabled}
            />
        </span>
    );
}

const plugin = definePlugin({
    name: "FakeDeafen",
    description: "Appear muted and deafened to others while still hearing voice. Optionally mutes your mic while active.",
    authors: [{ name: "achrafguemati", id: 1566179859367989291n }],
    settings: Settings,

    start() {
        patchSocket();
        FluxDispatcher.subscribe("CONNECTION_OPEN", patchSocket);
        FluxDispatcher.subscribe("AUDIO_TOGGLE_SELF_MUTE", onSelfMuteChanged);
        FluxDispatcher.subscribe("AUDIO_SET_SELF_MUTE", onSelfMuteChanged);
        SettingsStore.addChangeListener("plugins.FakeDeafen.syncMute", onSyncMuteChanged);
        window.addEventListener("keydown", handleKeyDown);
    },

    stop() {
        FluxDispatcher.unsubscribe("CONNECTION_OPEN", patchSocket);
        FluxDispatcher.unsubscribe("AUDIO_TOGGLE_SELF_MUTE", onSelfMuteChanged);
        FluxDispatcher.unsubscribe("AUDIO_SET_SELF_MUTE", onSelfMuteChanged);
        SettingsStore.removeChangeListener("plugins.FakeDeafen.syncMute", onSyncMuteChanged);
        unpatchSocket();

        if (enabled) {
            enabled = false;
            if (mutedByPlugin) {
                setLocalMute(false);
                mutedByPlugin = false;
            }
            refreshVoiceState(false);
        }

        window.removeEventListener("keydown", handleKeyDown);
    },

    patches: [
        {
            find: "#{intl::USER_PROFILE_ACCOUNT_POPOUT_BUTTON_A11Y_LABEL}",
            predicate: () => Settings.store.showButton,
            replacement: {
                match: /children:\[(?=[^}]*accountContainerRef)/,
                replace: "children:[$self.fd_button(arguments[0]),"
            }
        },
        {
            find: "isSelfMutedTemporarily(),selfDeaf:",
            replacement: {
                match: /(\i)\.merge\(\{selfMute:\i,selfDeaf:\i\}\)/,
                replace: "($self.isEnabled()?$1:$&)"
            }
        }
    ],

    isEnabled: () => enabled,
    fd_button: ErrorBoundary.wrap(fd_button, { noop: true }),
});

export default plugin;
