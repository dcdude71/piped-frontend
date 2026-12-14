// Fork: keeps the watch history with the login, so it follows you between browsers.
// The backend (dcdude71/youtube-sync, patch 0003) stores it at GET / POST /history and POST /history/clear.
//
// Each browser keeps its own copy in IndexedDB (watch_history), as upstream Piped does. Code that changes
// that copy calls noteHistoryChange / noteHistoryDelete / noteHistoryCleared; the changes are sent every
// few seconds. Changes from other browsers are fetched with a cursor (the server numbers every change),
// at start, every minute and when the tab comes back into view.
import { authApiUrl, getAuthToken, hashCode, isAuthenticated } from "./useApi.js";
import { getPreferenceBoolean, testLocalStorage } from "./usePreferences.js";

const PUSH_INTERVAL = 10 * 1000;
const PULL_INTERVAL = 60 * 1000;
const PUSH_BATCH = 200;
const FIELDS = ["title", "duration", "thumbnail", "uploaderUrl", "uploaderName", "watchedAt", "currentTime"];

// Fired on window when entries from another browser were written to IndexedDB.
export const HISTORY_SYNCED_EVENT = "piped-history-synced";

let started = false;
let busy = false;
let lastPull = 0;

function enabled() {
    return testLocalStorage() && isAuthenticated() && getPreferenceBoolean("watchHistory", false);
}

// Per login: a new login (or another account) starts over with a full merge.
function stateKey() {
    return "historySync" + hashCode(authApiUrl() + "|" + getAuthToken());
}

// { cursor: last server seq seen, or null before the first sync;
//   pending: { videoId: [op "put" | "del", revision] }; clear: true if a clear is still to be sent; rev }
function loadState() {
    try {
        const state = JSON.parse(localStorage.getItem(stateKey()));
        if (state && typeof state === "object" && state.pending) return state;
    } catch {
        // unreadable: start over
    }
    return { cursor: null, pending: {}, clear: false, rev: 0 };
}

function saveState(state) {
    localStorage.setItem(stateKey(), JSON.stringify(state));
}

// Read, change and write back at once, so several tabs lose as little as possible.
function updateState(change) {
    const state = loadState();
    change(state);
    saveState(state);
    return state;
}

function mark(videoId, op) {
    if (!videoId || !enabled()) return;
    updateState(state => {
        state.rev = (state.rev ?? 0) + 1;
        state.pending[videoId] = [op, state.rev];
    });
}

/** An entry was added or changed in watch_history (watched, new position, marked watched). */
export function noteHistoryChange(videoId) {
    mark(videoId, "put");
}

/** An entry was removed from watch_history by the user. */
export function noteHistoryDelete(videoId) {
    mark(videoId, "del");
}

/** The whole watch_history was cleared by the user. */
export function noteHistoryCleared() {
    if (!enabled()) return;
    updateState(state => {
        state.pending = {};
        state.clear = true;
    });
}

// IndexedDB, as promises.
function idb(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function store(mode) {
    return window.db.transaction("watch_history", mode).objectStore("watch_history");
}

async function request(method, path, body) {
    const response = await fetch(authApiUrl() + path, {
        method,
        headers: { Authorization: getAuthToken(), "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        keepalive: method !== "GET" && body !== undefined && JSON.stringify(body).length < 60000,
    });
    if (!response.ok) throw new Error("history " + method + " " + path + ": HTTP " + response.status);
    return response.json();
}

function toServer(entry) {
    const out = { videoId: entry.videoId };
    for (const field of FIELDS) if (entry[field] !== undefined && entry[field] !== null) out[field] = entry[field];
    return out;
}

// Sends what changed here. Entries changed again while a request was on its way stay pending.
async function push() {
    let state = loadState();
    if (state.clear) {
        await request("POST", "/history/clear");
        state = updateState(s => (s.clear = false));
    }
    const ids = Object.keys(state.pending);
    for (let i = 0; i < ids.length; i += PUSH_BATCH) {
        const batch = ids.slice(i, i + PUSH_BATCH);
        const entries = [];
        const deleted = [];
        const read = store("readonly");
        const locals = await Promise.all(
            batch.map(id => (state.pending[id][0] === "put" ? idb(read.get(id)) : Promise.resolve(null))),
        );
        batch.forEach((id, n) => {
            if (locals[n]) entries.push(toServer(locals[n]));
            else deleted.push(id);
        });
        await request("POST", "/history", { entries, deleted });
        updateState(s => {
            for (const id of batch) if (s.pending[id]?.[1] === state.pending[id][1]) delete s.pending[id];
        });
    }
}

// Writes one server entry into IndexedDB, unless this browser has its own change still to send.
async function apply(entry, pending) {
    if (pending[entry.videoId]) return false;
    const write = store("readwrite");
    if (entry.deleted) {
        await idb(write.delete(entry.videoId));
        return true;
    }
    const local = await idb(write.get(entry.videoId));
    const merged = { ...(local ?? {}), videoId: entry.videoId };
    for (const field of FIELDS) if (entry[field] !== undefined && entry[field] !== null) merged[field] = entry[field];
    merged.watchedAt = Math.max(local?.watchedAt ?? 0, entry.watchedAt ?? 0);
    await idb(write.put(merged));
    return true;
}

// Takes the changes made elsewhere. The first time, also sends the entries the server doesn't know yet.
async function pull() {
    const first = loadState().cursor === null;
    let cursor = loadState().cursor ?? 0;
    const seen = new Set();
    let changed = false;
    for (;;) {
        const answer = await request("GET", "/history?after=" + cursor);
        const pending = loadState().pending;
        for (const entry of answer.entries ?? []) {
            seen.add(entry.videoId);
            if (await apply(entry, pending)) changed = true;
        }
        cursor = answer.cursor ?? cursor;
        if (!answer.more) break;
    }
    if (first) {
        const local = await idb(store("readonly").getAllKeys());
        updateState(s => {
            for (const id of local) {
                if (seen.has(id) || s.pending[id]) continue;
                s.rev = (s.rev ?? 0) + 1;
                s.pending[id] = ["put", s.rev];
            }
        });
    }
    updateState(s => (s.cursor = cursor));
    lastPull = Date.now();
    if (changed) window.dispatchEvent(new Event(HISTORY_SYNCED_EVENT));
}

async function sync(forcePull) {
    if (busy || !window.db || !enabled()) return;
    busy = true;
    try {
        const state = loadState();
        if (state.cursor === null || forcePull || Date.now() - lastPull > PULL_INTERVAL) await pull();
        const after = loadState();
        if (after.clear || Object.keys(after.pending).length > 0) await push();
    } catch (e) {
        console.warn("History sync:", e.message);
    } finally {
        busy = false;
    }
}

/** Fetches changes from other browsers now (the History page calls it when it opens). */
export function syncHistoryNow() {
    return sync(true);
}

export function startHistorySync() {
    if (started || !testLocalStorage()) return;
    started = true;
    // window.db opens asynchronously; sync() waits for it.
    const first = setInterval(() => {
        if (!window.db) return;
        clearInterval(first);
        sync(true);
    }, 200);
    setInterval(() => sync(false), PUSH_INTERVAL);
    document.addEventListener("visibilitychange", () => sync(document.visibilityState === "visible"));
}
