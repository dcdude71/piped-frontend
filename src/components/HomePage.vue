<template>
    <div class="mx-auto flex max-w-[1600px] flex-col gap-10 px-2 pt-2 pb-10 md:px-6">
        <!-- Newest video from your subscriptions -->
        <section
            v-if="featured"
            class="relative h-104 overflow-hidden rounded-2xl bg-dark-700 max-md:h-72"
            :aria-label="$t('titles.featured', 'Featured')"
        >
            <img
                :src="featuredImage"
                alt=""
                class="absolute inset-0 size-full object-cover"
                @error="featuredImageFailed = true"
            />
            <div class="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />
            <div
                class="absolute inset-x-6 bottom-6 flex max-w-2xl flex-col gap-2 text-white md:inset-x-10 md:bottom-10"
            >
                <router-link
                    :to="featured.uploaderUrl"
                    class="text-xs font-semibold tracking-wider text-gray-300 uppercase hover:text-white"
                >
                    {{ $t("info.new_from", { channel: featured.uploaderName }, `New from ${featured.uploaderName}`) }}
                </router-link>
                <router-link
                    :to="featured.url"
                    class="line-clamp-2 text-2xl/tight font-bold tracking-tight md:text-4xl"
                    >{{ featured.title }}</router-link
                >
                <div class="text-sm text-gray-300">{{ videoMeta(featured) }}</div>
                <div class="mt-3 flex gap-3">
                    <router-link
                        :to="featured.url"
                        class="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-gray-200"
                    >
                        <i-fa6-solid-play />
                        <span>{{ $t("actions.play", "Play") }}</span>
                    </router-link>
                    <router-link
                        :to="featured.uploaderUrl"
                        class="inline-flex items-center rounded-lg bg-white/20 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/30"
                    >
                        {{ $t("titles.channel", "Channel") }}
                    </router-link>
                </div>
            </div>
        </section>

        <!-- Continue watching (needs watch history, Preferences) -->
        <section v-if="resume.length > 0" class="flex flex-col gap-3">
            <h2 class="text-xl! font-semibold">{{ $t("titles.continue_watching", "Continue watching") }}</h2>
            <div class="shelf">
                <router-link
                    v-for="video in resume"
                    :key="video.url"
                    :to="video.url + '&t=' + Math.floor(video.currentTime)"
                    class="group flex flex-col gap-2"
                >
                    <div class="relative aspect-video overflow-hidden rounded-xl bg-dark-700">
                        <img
                            :src="video.thumbnail"
                            alt=""
                            loading="lazy"
                            class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div class="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                            <div class="h-1 bg-accent" :style="{ width: video.progress + '%' }" />
                        </div>
                    </div>
                    <div class="line-clamp-2 text-sm/snug font-medium" v-text="video.title" />
                    <div class="-mt-1 truncate text-xs text-muted">
                        {{ video.uploaderName }} ·
                        {{ $t("info.time_left", { time: timeFormat(video.left) }, timeFormat(video.left) + " left") }}
                    </div>
                </router-link>
            </div>
        </section>

        <!-- New from your channels -->
        <section v-if="latest.length > 0" class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between">
                <h2 class="text-xl! font-semibold">{{ $t("titles.new_from_channels", "New from your channels") }}</h2>
                <router-link to="/feed" class="text-sm text-accent hover:underline">
                    {{ $t("actions.see_all", "See all") }}
                </router-link>
            </div>
            <div class="shelf">
                <router-link v-for="video in latest" :key="video.url" :to="video.url" class="group flex flex-col gap-2">
                    <div class="relative aspect-video overflow-hidden rounded-xl bg-dark-700">
                        <img
                            :src="video.thumbnail"
                            alt=""
                            loading="lazy"
                            class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span
                            v-if="video.duration > 0"
                            class="absolute right-2 bottom-2 rounded-sm bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white"
                            v-text="timeFormat(video.duration)"
                        />
                    </div>
                    <div class="line-clamp-2 text-sm/snug font-medium" v-text="video.title" />
                    <div class="-mt-1 truncate text-xs text-muted">
                        {{ video.uploaderName
                        }}<template v-if="video.uploaded > 0"> · {{ timeAgo(video.uploaded) }}</template>
                    </div>
                </router-link>
            </div>
        </section>

        <!-- Your playlists -->
        <section v-if="playlists.length > 0" class="flex flex-col gap-3">
            <div class="flex items-baseline justify-between">
                <h2 class="text-xl! font-semibold">{{ $t("titles.your_playlists", "Your playlists") }}</h2>
                <router-link to="/playlists" class="text-sm text-accent hover:underline">
                    {{ $t("actions.see_all", "See all") }}
                </router-link>
            </div>
            <div class="shelf shelf-square">
                <router-link
                    v-for="playlist in playlists"
                    :key="playlist.id"
                    :to="'/playlist?list=' + playlist.id"
                    class="group flex flex-col gap-2"
                >
                    <div class="aspect-square overflow-hidden rounded-xl bg-dark-700 shadow-lg shadow-black/30">
                        <img
                            v-if="playlist.thumbnail"
                            :src="playlist.thumbnail"
                            alt=""
                            loading="lazy"
                            class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                    </div>
                    <div class="truncate text-sm font-semibold" v-text="playlist.name" />
                    <div class="-mt-1 text-xs text-muted">
                        {{ $t("info.video_count", { count: playlist.videos }, playlist.videos + " videos") }}
                    </div>
                </router-link>
            </div>
        </section>

        <!-- Nothing to show yet -->
        <section v-if="loaded && !featured && playlists.length == 0" class="mx-auto mt-16 max-w-md text-center">
            <h2 class="text-xl! font-semibold">{{ $t("titles.welcome", "Welcome") }}</h2>
            <p class="mt-3 text-muted">
                {{
                    $t(
                        "info.home_empty",
                        "Subscribe to a few channels and their new videos will show up here. Your playlists and the videos you're part-way through appear here too.",
                    )
                }}
            </p>
            <div class="mt-6 flex justify-center gap-3">
                <router-link to="/trending" class="rounded-lg bg-dark-400 px-4 py-2 text-sm hover:bg-dark-300">
                    {{ $t("titles.trending") }}
                </router-link>
                <router-link to="/import" class="rounded-lg bg-dark-400 px-4 py-2 text-sm hover:bg-dark-300">
                    {{ $t("actions.import_from_json", "Import subscriptions") }}
                </router-link>
            </div>
        </section>
    </div>
</template>

<script setup>
import { computed, onActivated, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { fetchFeed } from "@/composables/useSubscriptions.js";
import { getPlaylists } from "@/composables/usePlaylists.js";
import { getPreferenceBoolean } from "@/composables/usePreferences.js";
import { numberFormat, timeAgo, timeFormat } from "@/composables/useFormatting.js";

const LATEST = 12;
const RESUME = 10;

const { t } = useI18n();

const feed = ref([]);
const resume = ref([]);
const playlists = ref([]);
const loaded = ref(false);
const featuredImageFailed = ref(false);

// Regular uploads only: shorts and live streams don't suit the shelves.
const videos = computed(() => feed.value.filter(v => !v.isShort && v.duration > 0));
const featured = computed(() => videos.value[0]);
const latest = computed(() => videos.value.slice(1, LATEST + 1));

// Feed thumbnails are often 480x360; try the full-size one for the banner, fall back if missing.
const featuredImage = computed(() => {
    const thumb = featured.value?.thumbnail ?? "";
    if (featuredImageFailed.value) return thumb;
    return thumb.replace(/\/(hq|mq|sd)default\.jpg/, "/maxresdefault.jpg");
});

function videoMeta(video) {
    const parts = [];
    if (video.duration > 0) parts.push(timeFormat(video.duration));
    if (video.views >= 0) parts.push(t("video.views", { views: numberFormat(video.views) }));
    if (video.uploaded > 0) parts.push(timeAgo(video.uploaded));
    return parts.join(" · ");
}

async function waitForDb() {
    for (let i = 0; i < 20 && !window.db; i++) await new Promise(r => setTimeout(r, 100));
    return window.db;
}

// Videos in the watch history that were left part-way (between 30 s and 95 %).
async function loadResume() {
    if (!getPreferenceBoolean("watchHistory", false) || !(await waitForDb())) return [];
    return new Promise(resolve => {
        const found = [];
        const cursorRequest = window.db
            .transaction("watch_history", "readonly")
            .objectStore("watch_history")
            .index("watchedAt")
            .openCursor(null, "prev");
        let scanned = 0;
        cursorRequest.onsuccess = e => {
            const cursor = e.target.result;
            if (!cursor || found.length >= RESUME || scanned++ > 300) return resolve(found);
            const v = cursor.value;
            if (v.duration > 0 && v.currentTime > 30 && v.currentTime < v.duration * 0.95)
                found.push({
                    url: "/watch?v=" + v.videoId,
                    title: v.title,
                    uploaderName: v.uploaderName,
                    thumbnail: v.thumbnail,
                    currentTime: v.currentTime,
                    left: v.duration - v.currentTime,
                    progress: Math.round((v.currentTime / v.duration) * 100),
                });
            cursor.continue();
        };
        cursorRequest.onerror = () => resolve(found);
    });
}

async function load() {
    const [feedResult, resumeResult, playlistResult] = await Promise.allSettled([
        fetchFeed(),
        loadResume(),
        getPlaylists(),
    ]);
    if (feedResult.status === "fulfilled" && Array.isArray(feedResult.value)) feed.value = feedResult.value;
    if (resumeResult.status === "fulfilled") resume.value = resumeResult.value;
    if (playlistResult.status === "fulfilled" && Array.isArray(playlistResult.value))
        playlists.value = playlistResult.value;
    loaded.value = true;
}

onMounted(() => {
    document.title = t("titles.home", "Home") + " - Piped";
    load();
});

// Kept alive by the router: refresh "continue watching" when coming back from a video.
onActivated(async () => {
    document.title = t("titles.home", "Home") + " - Piped";
    if (loaded.value) resume.value = await loadResume();
});
</script>
