<template>
    <div v-if="showVideo">
        <PosterCard
            :to="watchLink(preferListen)"
            :thumbnail="item.thumbnail"
            :title="title"
            :dim="item.watched"
            :progress="item.watched && item.duration > 0 ? (item.currentTime / item.duration) * 100 : null"
        >
            <template #badges-left>
                <span v-if="item.isShort" v-t="'video.shorts'" class="badge bg-accent" />
                <span v-if="item.watched" v-t="'video.watched'" class="badge bg-black/70" />
            </template>
            <template #badges-right>
                <i18n-t
                    v-if="!(item.duration > 0) && !item.isShort"
                    keypath="video.live"
                    tag="span"
                    class="inline-flex items-center gap-1 badge bg-accent"
                >
                    <i-fa6-solid-tower-broadcast class="w-3" />
                </i18n-t>
            </template>

            <template v-if="item.uploaderName && !hideChannel" #eyebrow>
                <router-link
                    v-if="item.uploaderUrl"
                    class="pointer-events-auto relative inline-flex max-w-full items-center gap-1 hover:text-white"
                    :to="item.uploaderUrl"
                    :title="item.uploaderName"
                >
                    <span class="truncate" v-text="item.uploaderName" />
                    <i-fa6-solid-circle-check v-if="item.uploaderVerified" class="size-2.5 shrink-0" />
                </router-link>
                <span v-else v-text="item.uploaderName" />
            </template>

            <template #meta>{{ meta }}</template>

            <!-- Actions: on hover with a mouse, always shown on touch screens -->
            <template #actions>
                <div
                    class="pointer-events-auto relative flex shrink-0 items-center gap-3 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 *:hover:text-white pointer-fine:opacity-0"
                >
                    <router-link
                        :to="watchLink(!preferListen)"
                        :aria-label="preferListen ? title : 'Listen to ' + title"
                        :title="preferListen ? title : 'Listen to ' + title"
                    >
                        <i-fa6-solid-tv v-if="preferListen" />
                        <i-fa6-solid-headphones v-else />
                    </router-link>
                    <button :title="$t('actions.add_to_playlist')" @click="showPlaylistModal = !showPlaylistModal">
                        <i-fa6-solid-circle-plus />
                    </button>
                    <button :title="$t('actions.share')" @click="showShareModal = !showShareModal">
                        <i-fa6-solid-share />
                    </button>
                    <button
                        v-if="admin"
                        ref="removeButton"
                        :title="$t('actions.remove_from_playlist')"
                        @click="showConfirmRemove = true"
                    >
                        <i-fa6-solid-circle-minus />
                    </button>
                    <button
                        v-if="showMarkOnWatched && isFeed"
                        ref="watchButton"
                        @click="toggleWatched(item.url.substr(-11))"
                    >
                        <i-fa6-solid-eye-slash
                            v-if="item.watched && item.currentTime > item.duration * 0.9"
                            :title="$t('actions.mark_as_unwatched')"
                        />
                        <i-fa6-solid-eye v-else :title="$t('actions.mark_as_watched')" />
                    </button>
                </div>
            </template>
        </PosterCard>

        <ConfirmModal
            v-if="showConfirmRemove"
            :message="$t('actions.delete_playlist_video_confirm')"
            @close="showConfirmRemove = false"
            @confirm="removeVideo(item.url.substr(-11))"
        />
        <PlaylistAddModal
            v-if="showPlaylistModal"
            :video-id="item.url.substr(-11)"
            :video-info="item"
            @close="showPlaylistModal = false"
        />
        <ShareModal
            v-if="showShareModal"
            :video-id="item.url.substr(-11)"
            :current-time="0"
            @close="showShareModal = false"
        />
    </div>
</template>

<script setup>
import { noteHistoryChange } from "@/composables/useHistorySync.js";
import { ref, computed, onMounted } from "vue";
import PlaylistAddModal from "./PlaylistAddModal.vue";
import ShareModal from "./ShareModal.vue";
import ConfirmModal from "./ConfirmModal.vue";
import PosterCard from "./PosterCard.vue";
import { numberFormat, timeAgo, timeFormat } from "@/composables/useFormatting.js";
import { useI18n } from "vue-i18n";
import { getPreferenceBoolean } from "@/composables/usePreferences.js";
import { removeVideoFromPlaylist } from "@/composables/usePlaylists.js";

const props = defineProps({
    item: {
        type: Object,
        default: () => {
            return {};
        },
    },
    isFeed: {
        type: Boolean,
        default: false,
    },
    height: { type: String, default: "118" },
    width: { type: String, default: "210" },
    hideChannel: { type: Boolean, default: false },
    index: { type: Number, default: -1 },
    playlistId: { type: String, default: null },
    preferListen: { type: Boolean, default: false },
    admin: { type: Boolean, default: false },
});

const emit = defineEmits(["update:watched", "remove"]);

const removeButton = ref(null);
const showPlaylistModal = ref(false);
const showShareModal = ref(false);
const showVideo = ref(true);
const showConfirmRemove = ref(false);
const showMarkOnWatched = ref(false);

const { t } = useI18n();

function watchLink(listen) {
    return {
        path: "/watch",
        query: {
            v: props.item.url.substr(-11),
            ...(props.playlistId && { list: props.playlistId }),
            ...(props.index >= 0 && { index: props.index + 1 }),
            ...(listen && { listen: 1 }),
        },
    };
}

// "12:34 · 1.2M views · 3 days ago"
const meta = computed(() => {
    const parts = [];
    if (props.item.duration > 0) parts.push(timeFormat(props.item.duration));
    if (props.item.views >= 0) parts.push(t("video.views", { views: numberFormat(props.item.views) }));
    if (props.item.uploaded > 0) parts.push(timeAgo(props.item.uploaded));
    else if (props.item.uploadedDate) parts.push(props.item.uploadedDate);
    return parts.join(" · ");
});

const title = computed(() => {
    return props.item.dearrow?.titles[0]?.title ?? props.item.title;
});

function removeVideo() {
    removeButton.value.disabled = true;
    removeVideoFromPlaylist(props.playlistId, props.index).then(json => {
        if (json.error) alert(json.error);
        else emit("remove");
    });
}

function shouldShowVideo() {
    if (!props.isFeed || !getPreferenceBoolean("hideWatched", false)) return;

    const objectStore = window.db.transaction("watch_history", "readonly").objectStore("watch_history");
    const request = objectStore.get(props.item.url.substr(-11));
    request.onsuccess = event => {
        const video = event.target.result;
        if (video && (video.currentTime ?? 0) > video.duration * 0.9) {
            showVideo.value = false;
            return;
        }
    };
}

function shouldShowMarkOnWatched() {
    showMarkOnWatched.value = getPreferenceBoolean("watchHistory", false);
}

function toggleWatched(videoId) {
    if (window.db) {
        var tx = window.db.transaction("watch_history", "readwrite");
        var store = tx.objectStore("watch_history");
        var request = store.get(videoId);
        request.onsuccess = function (event) {
            var video = event.target.result;
            if (video) {
                video.watchedAt = Date.now();
            } else {
                video = {
                    videoId: videoId,
                    title: props.item.title,
                    duration: props.item.duration,
                    thumbnail: props.item.thumbnail,
                    uploaderUrl: props.item.uploaderUrl,
                    uploaderName: props.item.uploaderName,
                    watchedAt: Date.now(),
                };
            }
            video.currentTime = props.item.currentTime < props.item.duration * 0.9 ? props.item.duration : 0;
            store.put(video);
            noteHistoryChange(videoId);
            emit("update:watched", [props.item.url]);
            shouldShowVideo();
        };
    }
}

onMounted(() => {
    shouldShowVideo();
    shouldShowMarkOnWatched();
});
</script>
