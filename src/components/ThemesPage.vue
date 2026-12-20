<template>
    <div class="page-header">
        <h1>{{ $t("titles.themes", "Themes") }}</h1>
        <span v-if="updated" class="text-sm text-muted">
            {{ $t("info.themes_updated", "Learned from your watch history, updated") }}
            {{ new Date(updated).toLocaleString() }}
        </span>
    </div>

    <p v-if="!loggedIn" class="mx-2 text-muted md:mx-0">
        {{ $t("info.themes_login", "Log in to see themes learned from your watch history.") }}
        <router-link v-t="'titles.login'" to="/login" class="underline" />
    </p>

    <p v-else-if="error" class="mx-2 text-muted md:mx-0">{{ error }}</p>

    <p v-else-if="pending" class="mx-2 text-muted md:mx-0">
        {{
            $t(
                "info.themes_pending",
                "Your themes are being prepared from your watch history. The first time takes a few minutes; this page updates by itself.",
            )
        }}
    </p>

    <p v-else-if="loaded && themes.length == 0" class="mx-2 text-muted md:mx-0">
        {{ $t("info.themes_none", "No themes yet. They appear once you've watched a few videos on similar subjects.") }}
    </p>

    <section v-for="theme in themes" :key="theme.id" class="mb-10">
        <div class="mx-2 mb-3 flex flex-wrap items-baseline justify-between gap-2 md:mx-0">
            <div class="min-w-0">
                <h2 class="text-xl font-bold">{{ theme.name }}</h2>
                <p class="truncate text-sm text-muted">
                    {{
                        $t(
                            "info.themes_from",
                            { count: theme.watchedCount },
                            `From ${theme.watchedCount} videos you watched`,
                        )
                    }}
                    <template v-if="theme.channels.length"> · {{ theme.channels.slice(0, 3).join(", ") }}</template>
                </p>
            </div>
            <div class="flex gap-2">
                <router-link
                    class="pill"
                    :to="{ path: '/results', query: { search_query: theme.query } }"
                    :title="theme.query"
                    >{{ $t("actions.themes_more", "Search more") }}</router-link
                >
                <button class="pill" :disabled="busy" @click="hide(theme)">
                    {{ $t("actions.themes_hide", "Not interested") }}
                </button>
            </div>
        </div>
        <div
            class="grid snap-x snap-proximity auto-cols-[min(80%,16rem)] grid-flow-col gap-6 overflow-x-auto px-2 pb-3 md:px-0"
        >
            <VideoItem
                v-for="video in theme.videos"
                :key="video.url"
                :item="video"
                height="118"
                width="210"
                class="snap-start"
            />
        </div>
    </section>

    <div v-if="hiddenCount > 0" class="mx-2 mb-8 flex flex-wrap items-center gap-3 text-sm md:mx-0">
        <span class="text-muted">{{
            $t("info.themes_hidden", { count: hiddenCount }, `${hiddenCount} hidden themes`)
        }}</span>
        <button class="pill" :disabled="busy" @click="unhide">
            {{ $t("actions.themes_unhide", "Show them again") }}
        </button>
    </div>
</template>

<script setup>
import { computed, onActivated, onDeactivated, ref } from "vue";
import { useI18n } from "vue-i18n";
import VideoItem from "./VideoItem.vue";
import { authApiUrl, getAuthToken } from "@/composables/useApi.js";
import { updateWatched } from "@/composables/useMisc.js";
import { fetchDeArrowContent } from "@/composables/useSubscriptions.js";

const { t } = useI18n();

const themes = ref([]);
const updated = ref(null);
const pending = ref(false);
const hiddenCount = ref(0);
const loaded = ref(false);
const busy = ref(false);
const error = ref(null);
const loggedIn = computed(() => getAuthToken() != null);
let pollTimer = null;

async function call(path, method = "GET") {
    const response = await fetch(authApiUrl() + path, { method, headers: { Authorization: getAuthToken() } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    return data;
}

function show(data) {
    themes.value = data.themes || [];
    updated.value = data.updated;
    pending.value = data.pending;
    hiddenCount.value = data.hiddenCount || 0;
    loaded.value = true;
    error.value = null;
    const videos = themes.value.flatMap(theme => theme.videos);
    updateWatched(videos);
    fetchDeArrowContent(videos);
    clearTimeout(pollTimer);
    if (data.pending) pollTimer = setTimeout(load, 20000);
}

function fail(e) {
    error.value = t("info.themes_error", { error: e.message }, `Themes are unavailable right now (${e.message}).`);
}

function load() {
    if (!loggedIn.value) return;
    call("/themes").then(show).catch(fail);
}

function hide(theme) {
    busy.value = true;
    call(`/themes/${theme.id}/hide`, "POST")
        .then(show)
        .catch(fail)
        .finally(() => (busy.value = false));
}

function unhide() {
    busy.value = true;
    call("/themes/unhide", "POST")
        .then(data => {
            show(data);
            // the themes come back with the run the server has just started
            clearTimeout(pollTimer);
            pollTimer = setTimeout(load, 30000);
        })
        .catch(fail)
        .finally(() => (busy.value = false));
}

onActivated(() => {
    document.title = t("titles.themes", "Themes") + " - Piped";
    load();
});

onDeactivated(() => clearTimeout(pollTimer));
</script>
