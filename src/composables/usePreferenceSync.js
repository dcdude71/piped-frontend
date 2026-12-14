// Fork: keeps the Preferences page's settings with the login, so they follow you between browsers.
// The backend (dcdude71/youtube-sync, patch 0002) stores them at GET / PUT /preferences.
import { authApiUrl, getAuthToken, isAuthenticated } from "./useApi.js";
import { setRawPreference, testLocalStorage } from "./usePreferences.js";

// Settings from the Preferences page that follow the login. Left out on purpose: the instance and login
// settings (needed before sync can work), and quality, buffering and codecs, which belong to one device.
// The "minimize by default" switches do follow the login (the Show/Minimize buttons on the watch page
// don't change them).
export const SYNCED_PREFERENCES = [
    "sponsorblock",
    "skipOptions",
    "showMarkers",
    "minSegmentLength",
    "dearrow",
    "playerAutoPlay",
    "autoDisplayCaptions",
    "autoPlayNextCountdown",
    "listen",
    "mobileChapterLayout",
    "region",
    "homepage",
    "showWatchOnYouTube",
    "searchSuggestions",
    "searchHistory",
    "hideWatched",
    "hl",
    "disableLBRY",
    "proxyLBRY",
    "prefetchLimit",
    "minimizeComments",
    "minimizeDescription",
    "minimizeRecommendations",
    "minimizeChapters",
    "theme",
    "preferHls",
    "watchHistory",
];

const CHECK_INTERVAL = 2000;

let started = false;
let lastSynced = null; // JSON of the settings as the server last had them
let busy = false;

// The settings this browser has set, as the raw text localStorage holds. Untouched ones are left out.
function localSettings() {
    const prefs = {};
    for (const key of SYNCED_PREFERENCES) {
        const raw = localStorage.getItem(key);
        if (raw !== null) prefs[key] = raw;
    }
    return prefs;
}

// Same settings in the same key order, so two copies compare as text.
function canonical(prefs) {
    const ordered = {};
    for (const key of SYNCED_PREFERENCES) if (typeof prefs[key] === "string") ordered[key] = prefs[key];
    return JSON.stringify(ordered);
}

async function request(method, body) {
    const response = await fetch(authApiUrl() + "/preferences", {
        method,
        headers: { Authorization: getAuthToken(), "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new Error("preferences " + method + ": HTTP " + response.status);
    return response.json();
}

async function push(prefs) {
    await request("PUT", { version: 1, prefs });
    lastSynced = canonical(prefs);
}

// Takes the server's copy, or gives it ours if it has none yet.
async function pull() {
    const answer = await request("GET");
    const remote = answer?.preferences?.prefs;
    if (!remote || typeof remote !== "object") return push(localSettings());
    for (const key of SYNCED_PREFERENCES) if (typeof remote[key] === "string") setRawPreference(key, remote[key]);
    // Settings this browser has that the server doesn't know yet go up.
    const merged = localSettings();
    if (canonical(merged) !== canonical(remote)) await push(merged);
    else lastSynced = canonical(merged);
}

// Sends local changes; when there are none, picks up changes made on another machine.
async function sync(pullIfUnchanged) {
    if (busy || !isAuthenticated()) return;
    busy = true;
    try {
        const prefs = localSettings();
        if (lastSynced === null) await pull();
        else if (canonical(prefs) !== lastSynced) await push(prefs);
        else if (pullIfUnchanged) await pull();
    } catch (e) {
        console.warn("Preference sync:", e.message);
    } finally {
        busy = false;
    }
}

export function startPreferenceSync() {
    if (started || !testLocalStorage()) return;
    started = true;
    sync(true);
    setInterval(() => sync(false), CHECK_INTERVAL);
    document.addEventListener("visibilitychange", () => sync(document.visibilityState === "visible"));
}
