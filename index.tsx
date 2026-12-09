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
let mutedByPlugin = false;

function getMediaEngineStore() {
    return findByProps("isDeaf", "isMute");
}

function getVoiceChannelId(): string | null {
    return findByProps("getVoiceChannelId")?.getVoiceChannelId() ?? null;
}

function setLocalMute(mute: boolean) {
    const MediaEngineStore = getMediaEngineStore();
    if (!MediaEngineStore || MediaEngineStore.isMute() === mute) return;

    FluxDispatcher.dispatch({
        type: "AUDIO_TOGGLE_SELF_MUTE",
        context: "default",
        syncRemote: true,
        playSoundEffect: false
    });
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

function toggleEnabled() {
    enabled = !enabled;

    if (enabled) {
        mutedByPlugin = false;

        if (Settings.store.syncMute && getVoiceChannelId() != null && !getMediaEngineStore()?.isMute()) {
            setLocalMute(true);
            mutedByPlugin = true;
        }

        refreshVoiceState(true);
    } else {
        if (mutedByPlugin) {
            setLocalMute(false);
            mutedByPlugin = false;
        }

        refreshVoiceState(false);
    }

    showToast({ text: enabled ? "Fake Deafen enabled" : "Fake Deafen disabled" });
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

                if (!Settings.store.syncMute && mutedByPlugin) {
                    setLocalMute(false);
                    mutedByPlugin = false;
                }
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
    authors: [{ name: "hyyven", id: 449282863582412850n }],
    settings: Settings,

    start() {
        const wsModule = findByProps("getSocket");
        if (!wsModule) {
            console.error("[FakeDeafen] ws module not found");
            return;
        }
        const socket = wsModule.getSocket();
        if (!socket) {
            console.error("[FakeDeafen] socket not found");
            return;
        }

        originalSend = socket.send;
        socket.send = function (op: number, data: any, ...args: any[]) {
            if (op === 4 && enabled && data) {
                if (Settings.store.fakeMute) data.self_mute = true;
                if (Settings.store.fakeDeafen) data.self_deaf = true;
            }
            return originalSend.apply(this, [op, data, ...args]);
        };
        window.addEventListener("keydown", handleKeyDown);
    },

    stop() {
        const wsModule = findByProps("getSocket");
        if (wsModule) {
            const socket = wsModule.getSocket();
            if (socket && originalSend) {
                socket.send = originalSend;
            }
        }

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
