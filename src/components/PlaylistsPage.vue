<template>
    <div class="page-header">
        <h1 v-t="'titles.playlists'" />
        <div class="flex flex-wrap items-center gap-2">
            <button class="pill" @click="showCreatePlaylistModal = true">
                <i-fa6-solid-plus />
                <span v-t="'actions.create_playlist'" />
            </button>
            <button v-if="playlists.length > 0" v-t="'actions.export_to_json'" class="pill" @click="exportPlaylists" />
            <input
                id="fileSelector"
                ref="fileSelector"
                type="file"
                class="hidden"
                multiple="multiple"
                @change="importPlaylists"
            />
            <label v-t="'actions.import_from_json_csv'" for="fileSelector" class="pill" />
        </div>
    </div>

    <div class="video-grid">
        <div v-for="playlist in playlists" :key="playlist.id" class="group flex flex-col gap-2">
            <router-link :to="`/playlist?list=${playlist.id}`" class="flex flex-col gap-2">
                <div class="relative aspect-video overflow-hidden rounded-xl bg-gray-200 dark:bg-dark-400">
                    <img
                        class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        :src="playlist.thumbnail"
                        alt=""
                        loading="lazy"
                    />
                    <span
                        class="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-semibold text-white"
                    >
                        <i-fa6-solid-list />
                        {{ playlist.videos }}
                    </span>
                </div>
                <p class="line-clamp-2 text-sm font-semibold" :title="playlist.name" v-text="playlist.name" />
            </router-link>
            <div class="flex gap-2">
                <button class="pill px-3! py-1.5! text-xs!" @click="showPlaylistEditModal(playlist)">
                    <i-fa6-solid-pen />
                    <span v-t="'actions.edit_playlist'" />
                </button>
                <button
                    class="pill px-3! py-1.5! text-xs!"
                    :aria-label="$t('actions.delete_playlist')"
                    :title="$t('actions.delete_playlist')"
                    @click="playlistToDelete = playlist.id"
                >
                    <i-fa6-solid-trash />
                </button>
            </div>
            <ModalComponent v-if="playlist.id == playlistToEdit" @close="playlistToEdit = null">
                <div class="flex flex-col gap-2">
                    <h2 v-t="'actions.edit_playlist'" />
                    <input
                        v-model="newPlaylistName"
                        class="h-8 rounded-md bg-gray-300 px-2.5 text-gray-600 focus:shadow-red-400 focus:outline-2 focus:outline-red-500 dark:bg-dark-400 dark:text-gray-400"
                        type="text"
                        :placeholder="$t('actions.playlist_name')"
                    />
                    <input
                        v-model="newPlaylistDescription"
                        class="h-8 rounded-md bg-gray-300 px-2.5 text-gray-600 focus:shadow-red-400 focus:outline-2 focus:outline-red-500 dark:bg-dark-400 dark:text-gray-400"
                        type="text"
                        :placeholder="$t('actions.playlist_description')"
                    />
                    <button v-t="'actions.okay'" class="ml-auto pill" @click="editPlaylist(playlist)" />
                </div>
            </ModalComponent>
            <ConfirmModal
                v-if="playlistToDelete == playlist.id"
                :message="$t('actions.delete_playlist_confirm')"
                @close="playlistToDelete = null"
                @confirm="onDeletePlaylist(playlist.id)"
            />
        </div>
    </div>
    <h2 v-t="'titles.bookmarks'" class="mx-2 mt-10 mb-4 text-xl font-semibold md:mx-0" />

    <div v-if="bookmarks" class="video-grid">
        <router-link
            v-for="(playlist, index) in bookmarks"
            :key="playlist.playlistId"
            :to="`/playlist?list=${playlist.playlistId}`"
            class="group flex flex-col gap-2"
        >
            <div class="relative aspect-video overflow-hidden rounded-xl bg-gray-200 dark:bg-dark-400">
                <img
                    class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    :src="playlist.thumbnail"
                    alt=""
                    loading="lazy"
                />
                <span
                    class="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-semibold text-white"
                >
                    <i-fa6-solid-list />
                    {{ playlist.videos }}
                </span>
                <button
                    class="absolute top-1.5 right-1.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                    :aria-label="$t('actions.remove_bookmark', 'Remove bookmark')"
                    :title="$t('actions.remove_bookmark', 'Remove bookmark')"
                    @click.prevent="removeBookmark(index)"
                >
                    <i-fa6-solid-bookmark />
                </button>
            </div>
            <p class="line-clamp-2 text-sm font-semibold" :title="playlist.name" v-text="playlist.name" />
            <span class="flex items-center gap-2 text-sm text-muted">
                <img class="size-6 rounded-full" :src="playlist.uploaderAvatar" alt="" loading="lazy" />
                <span v-text="playlist.uploader" />
            </span>
        </router-link>
    </div>
    <br />
    <CreatePlaylistModal
        v-if="showCreatePlaylistModal"
        @close="showCreatePlaylistModal = false"
        @created="fetchPlaylistsList"
    />
</template>

<script setup>
import { ref, onMounted, onActivated } from "vue";
import { useI18n } from "vue-i18n";
import ConfirmModal from "./ConfirmModal.vue";
import ModalComponent from "./ModalComponent.vue";
import CreatePlaylistModal from "./CreatePlaylistModal.vue";
import {
    getPlaylists,
    getPlaylist,
    createPlaylist,
    deletePlaylist,
    renamePlaylist,
    changePlaylistDescription,
    addVideosToPlaylist,
} from "@/composables/usePlaylists.js";
import { download } from "@/composables/useMisc.js";

const { t } = useI18n();

const fileSelector = ref(null);
const playlists = ref([]);
const bookmarks = ref([]);
const playlistToDelete = ref(null);
const playlistToEdit = ref(null);
const newPlaylistName = ref("");
const newPlaylistDescription = ref("");
const showCreatePlaylistModal = ref(false);

function fetchPlaylistsList() {
    getPlaylists().then(json => {
        playlists.value = json;
    });
}

function showPlaylistEditModal(playlist) {
    newPlaylistName.value = playlist.name;
    newPlaylistDescription.value = playlist.description;
    playlistToEdit.value = playlist.id;
}

function editPlaylist(selectedPlaylist) {
    const newName = newPlaylistName.value;
    const newDescription = newPlaylistDescription.value;
    if (newName != selectedPlaylist.name) {
        renamePlaylist(selectedPlaylist.id, newName).then(json => {
            if (json.error) alert(json.error);
            else selectedPlaylist.name = newName;
        });
    }
    if (newDescription != selectedPlaylist.description) {
        changePlaylistDescription(selectedPlaylist.id, newDescription).then(json => {
            if (json.error) alert(json.error);
            else selectedPlaylist.description = newDescription;
        });
    }
    playlistToEdit.value = null;
}

function onDeletePlaylist(id) {
    deletePlaylist(id).then(json => {
        if (json.error) alert(json.error);
        else playlists.value = playlists.value.filter(playlist => playlist.id !== id);
    });
    playlistToDelete.value = null;
}

async function exportPlaylists() {
    if (!playlists.value) return;
    let json = {
        format: "Piped",
        version: 1,
        playlists: [],
    };
    let tasks = playlists.value.map(playlist => fetchPlaylistJson(playlist.id));
    json.playlists = await Promise.all(tasks);
    download(JSON.stringify(json), "playlists.json", "application/json");
}

async function fetchPlaylistJson(playlistId) {
    let playlist = await getPlaylist(playlistId);
    return {
        name: playlist.name,
        type: "playlist",
        visibility: "private",
        videos: playlist.relatedStreams.map(stream => "https://youtube.com" + stream.url),
    };
}

async function importPlaylists() {
    const files = fileSelector.value.files;
    for (let file of files) {
        await importPlaylistFile(file);
    }
    window.location.reload();
}

async function importPlaylistFile(file) {
    let text = (await file.text()).trim();
    let tasks = [];
    if (file.name.slice(-4).toLowerCase() == ".csv") {
        const lines = text.split("\n");

        const playlistInfo = lines[1].split(",");
        let videoListStartIndex = 0;
        let playlistName = null;
        if (playlistInfo.length > 2) {
            playlistName = playlistInfo[4];
            videoListStartIndex = 4;
        }

        const playlist = {
            name: playlistName ?? file.name.replace(".csv", ""),
            videos: lines
                .slice(videoListStartIndex, lines.length)
                .filter(line => line != "")
                .slice(1)
                .map(line => `https://youtube.com/watch?v=${line.split(",")[0]}`),
        };
        tasks.push(createPlaylistWithVideos(playlist));
    } else if (text.includes('"Piped"')) {
        let parsedPlaylists = JSON.parse(text).playlists;
        if (!parsedPlaylists.length) {
            alert(t("actions.no_valid_playlists"));
            return;
        }
        for (let playlist of parsedPlaylists) {
            tasks.push(createPlaylistWithVideos(playlist));
        }
    } else {
        alert(t("actions.no_valid_playlists"));
        return;
    }
    await Promise.all(tasks);
}

async function createPlaylistWithVideos(playlist) {
    let newPlaylist = await createPlaylist(playlist.name);
    let videoIds = playlist.videos.map(url => url.substr(-11));
    await addVideosToPlaylist(newPlaylist.playlistId, videoIds);
}

async function loadPlaylistBookmarks() {
    if (!window.db) return;
    var tx = window.db.transaction("playlist_bookmarks", "readonly");
    var store = tx.objectStore("playlist_bookmarks");
    const cursorRequest = store.openCursor();
    cursorRequest.onsuccess = e => {
        const cursor = e.target.result;
        if (cursor) {
            bookmarks.value.push(cursor.value);
            cursor.continue();
        }
    };
}

async function removeBookmark(index) {
    var tx = window.db.transaction("playlist_bookmarks", "readwrite");
    var store = tx.objectStore("playlist_bookmarks");
    store.delete(bookmarks.value[index].playlistId);
    bookmarks.value.splice(index, 1);
}

onMounted(() => {
    fetchPlaylistsList();
    loadPlaylistBookmarks();
});

onActivated(() => {
    document.title = t("titles.playlists") + " - Piped";
});
</script>
