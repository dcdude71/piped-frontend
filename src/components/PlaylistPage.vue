<template>
    <ErrorHandler v-if="playlist && playlist.error" :message="playlist.message" :error="playlist.error" />

    <LoadingIndicatorPage v-show="!playlist?.error" :show-content="playlist != null">
        <div class="mx-2 mt-4 mb-6 flex flex-col gap-3 md:mx-0">
            <h1 class="text-[1.75rem]/9 font-bold" v-text="playlist.name" />
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <router-link class="flex items-center gap-2 hover:underline" :to="playlist.uploaderUrl || '/'">
                    <img loading="lazy" :src="playlist.uploaderAvatar" class="size-7 rounded-full" alt="" />
                    <span class="font-semibold text-gray-900 dark:text-gray-100" v-text="playlist.uploader" />
                </router-link>
                <span
                    v-text="
                        `${playlist.videos} ${$t('video.videos')} · ${timeFormat(totalDuration)}${
                            playlist.nextpage ? '+' : ''
                        }`
                    "
                />
            </div>
            <CollapsableText
                v-if="playlist?.description"
                :text="playlist.description"
                class="max-w-3xl text-sm text-gray-700 dark:text-gray-300"
            />
            <div class="flex flex-wrap items-center gap-2">
                <button v-if="!isPipedPlaylist" class="pill" @click="bookmarkPlaylist">
                    <i-fa6-solid-bookmark :class="{ 'text-accent': isBookmarked }" />
                    {{ $t(`actions.${isBookmarked ? "playlist_bookmarked" : "bookmark_playlist"}`) }}
                </button>
                <button v-if="authenticated && !isPipedPlaylist" class="pill" @click="clonePlaylist">
                    <i-fa6-solid-clone />
                    {{ $t("actions.clone_playlist") }}
                </button>
                <button class="pill" @click="downloadPlaylistAsTxt">
                    <i-fa6-solid-download />
                    {{ $t("actions.download_as_txt") }}
                </button>
                <a class="pill" :href="getRssUrl" :aria-label="$t('actions.playlist_rss_feed')">
                    <i-fa6-solid-rss />
                </a>
                <WatchOnButton :link="`https://www.youtube.com/playlist?list=${$route.query.list}`" />
            </div>
        </div>

        <div class="video-grid">
            <VideoItem
                v-for="(video, index) in playlist.relatedStreams"
                :key="video.url"
                :item="video"
                :index="index"
                :playlist-id="$route.query.list"
                :admin="admin"
                height="94"
                width="168"
                @remove="removeVideo(index)"
            />
        </div>
    </LoadingIndicatorPage>
</template>

<script setup>
import { ref, computed, onMounted, onActivated, onDeactivated } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import ErrorHandler from "./ErrorHandler.vue";
import LoadingIndicatorPage from "./LoadingIndicatorPage.vue";
import CollapsableText from "./CollapsableText.vue";
import VideoItem from "./VideoItem.vue";
import WatchOnButton from "./WatchOnButton.vue";
import { fetchJson, authApiUrl, getAuthToken, isAuthenticated } from "@/composables/useApi.js";
import { getPlaylists } from "@/composables/usePlaylists.js";
import { getPlaylist } from "@/composables/usePlaylists.js";
import { updateWatched, download } from "@/composables/useMisc.js";
import { fetchDeArrowContent } from "@/composables/useSubscriptions.js";
import { timeFormat } from "@/composables/useFormatting.js";

const route = useRoute();
const { t } = useI18n();

const playlist = ref(null);
const totalDuration = ref(0);
const admin = ref(false);
const isBookmarked = ref(false);
let loading = false;

const getRssUrl = computed(() => {
    return authApiUrl() + "/rss/playlists/" + route.query.list;
});

const isPipedPlaylist = computed(() => {
    return /[\da-fA-F]{8}-[\da-fA-F]{4}-[\da-fA-F]{4}-[\da-fA-F]{4}-[\da-fA-F]{12}/.test(route.query.list);
});

function updateTitle() {
    document.title = playlist.value.name + " - Piped";
}

function updateTotalDuration() {
    totalDuration.value = playlist.value.relatedStreams.map(video => video.duration).reduce((a, b) => a + b);
}

async function getPlaylistData() {
    getPlaylist(route.query.list)
        .then(data => (playlist.value = data))
        .then(() => {
            updateTitle();
            updateTotalDuration();
            updateWatched(playlist.value.relatedStreams);
            fetchDeArrowContent(playlist.value.relatedStreams);
        });
}

function handleScroll() {
    if (loading || !playlist.value || !playlist.value.nextpage) return;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - window.innerHeight) {
        loading = true;
        fetchJson(authApiUrl() + "/nextpage/playlists/" + route.query.list, {
            nextpage: playlist.value.nextpage,
        }).then(json => {
            playlist.value.nextpage = json.nextpage;
            loading = false;
            playlist.value.relatedStreams.push(...json.relatedStreams);
            updateTotalDuration();
            fetchDeArrowContent(json.relatedStreams);
        });
    }
}

function removeVideo(index) {
    playlist.value.relatedStreams.splice(index, 1);
}

async function clonePlaylist() {
    fetchJson(authApiUrl() + "/import/playlist", null, {
        method: "POST",
        headers: {
            Authorization: getAuthToken(),
        },
        body: JSON.stringify({
            playlistId: route.query.list,
        }),
    }).then(resp => {
        if (!resp.error) {
            alert(t("actions.clone_playlist_success"));
        } else alert(resp.error);
    });
}

function downloadPlaylistAsTxt() {
    const data = playlist.value.relatedStreams
        .map(video => {
            return "https://piped.video" + video.url;
        })
        .join("\n");
    download(data, playlist.value.name + ".txt", "text/plain");
}

async function bookmarkPlaylist() {
    if (!playlist.value) return;

    if (isBookmarked.value) {
        removePlaylistBookmark();
        return;
    }

    if (window.db) {
        const playlistId = route.query.list;
        var tx = window.db.transaction("playlist_bookmarks", "readwrite");
        var store = tx.objectStore("playlist_bookmarks");
        store.put({
            playlistId: playlistId,
            name: playlist.value.name,
            uploader: playlist.value.uploader,
            uploaderUrl: playlist.value.uploaderUrl,
            thumbnail: playlist.value.thumbnailUrl,
            uploaderAvatar: playlist.value.uploaderAvatar,
            videos: playlist.value.videos,
        });
        isBookmarked.value = true;
    }
}

async function removePlaylistBookmark() {
    var tx = window.db.transaction("playlist_bookmarks", "readwrite");
    var store = tx.objectStore("playlist_bookmarks");
    store.delete(route.query.list);
    isBookmarked.value = false;
}

async function checkPlaylistBookmarked() {
    const playlistId = route.query.list;
    var tx = window.db.transaction("playlist_bookmarks", "readwrite");
    var store = tx.objectStore("playlist_bookmarks");
    var req = store.openCursor(playlistId);
    req.onsuccess = function (e) {
        var cursor = e.target.result;
        isBookmarked.value = cursor ? true : false;
    };
}

onMounted(() => {
    const playlistId = route.query.list;
    if (isAuthenticated() && playlistId?.length == 36)
        getPlaylists().then(json => {
            if (json.error) alert(json.error);
            else if (json.some(pl => pl.id === playlistId)) admin.value = true;
        });
    else if (playlistId?.startsWith("local")) admin.value = true;
    checkPlaylistBookmarked();
});

onActivated(() => {
    getPlaylistData();
    window.addEventListener("scroll", handleScroll);
    if (playlist.value) updateTitle();
});

onDeactivated(() => {
    window.removeEventListener("scroll", handleScroll);
});
</script>
