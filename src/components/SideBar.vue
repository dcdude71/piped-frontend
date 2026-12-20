<template>
    <nav
        :aria-label="$t('titles.menu', 'Menu')"
        class="flex flex-col gap-0.5 overflow-y-auto border-r border-gray-200 bg-gray-50 px-3 py-4 text-sm dark:border-dark-400 dark:bg-dark-800"
    >
        <router-link to="/home" :class="linkClass" active-class="side-active">
            <i-fa6-solid-house class="w-5" />
            <span>{{ $t("titles.home", "Home") }}</span>
        </router-link>
        <router-link to="/feed" :class="linkClass" active-class="side-active">
            <i-fa6-solid-play class="w-5" />
            <span v-t="'titles.subscriptions'" />
        </router-link>
        <router-link to="/trending" :class="linkClass" active-class="side-active">
            <i-fa6-solid-fire class="w-5" />
            <span v-t="'titles.trending'" />
        </router-link>
        <router-link v-if="loggedIn" to="/themes" :class="linkClass" active-class="side-active">
            <i-fa6-solid-compass class="w-5" />
            <span>{{ $t("titles.themes", "Themes") }}</span>
        </router-link>

        <div :class="headingClass">{{ $t("titles.library", "Library") }}</div>
        <router-link to="/playlists" :class="linkClass" active-class="side-active">
            <i-fa6-solid-list class="w-5" />
            <span v-t="'titles.playlists'" />
        </router-link>
        <router-link to="/history" :class="linkClass" active-class="side-active">
            <i-fa6-solid-clock-rotate-left class="w-5" />
            <span v-t="'titles.history'" />
        </router-link>

        <template v-if="channels.length > 0">
            <div v-t="'titles.channels'" :class="headingClass" />
            <router-link
                v-for="channel in shownChannels"
                :key="channel.url"
                :to="channel.url"
                :class="linkClass"
                active-class="side-active"
                :title="channel.name"
            >
                <img
                    :src="channel.avatar"
                    alt=""
                    loading="lazy"
                    width="24"
                    height="24"
                    class="size-6 flex-none rounded-full bg-gray-300 dark:bg-dark-300"
                />
                <span class="truncate">{{ channel.name }}</span>
            </router-link>
            <router-link to="/subscriptions" :class="linkClass" class="text-muted">
                <span class="w-5" />
                <span>{{ $t("actions.view_subscriptions") }} ({{ channels.length }})</span>
            </router-link>
        </template>

        <div class="mt-auto pt-4">
            <router-link to="/preferences" :class="linkClass" active-class="side-active">
                <i-fa6-solid-gear class="w-5" />
                <span v-t="'titles.preferences'" />
            </router-link>
            <router-link v-if="!loggedIn" to="/login" :class="linkClass" active-class="side-active">
                <i-fa6-solid-user class="w-5" />
                <span v-t="'titles.login'" />
            </router-link>
            <router-link
                v-if="!loggedIn && !registrationDisabled"
                to="/register"
                :class="linkClass"
                active-class="side-active"
            >
                <i-fa6-solid-user-plus class="w-5" />
                <span v-t="'titles.register'" />
            </router-link>
        </div>
    </nav>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { getAuthToken } from "@/composables/useApi.js";
import { fetchSubscriptions } from "@/composables/useSubscriptions.js";
import { useConfig } from "@/composables/useConfig.js";

const MAX_CHANNELS = 12;

const linkClass =
    "flex items-center gap-3 rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-dark-400";
const headingClass = "px-3 pt-5 pb-1.5 text-xs font-semibold tracking-wider text-muted uppercase";

const { authConfig } = useConfig();
const registrationDisabled = computed(() => authConfig.value?.registrationDisabled === true);
const loggedIn = computed(() => getAuthToken() != null);

const channels = ref([]);
const shownChannels = computed(() => channels.value.slice(0, MAX_CHANNELS));

onMounted(async () => {
    try {
        const subs = await fetchSubscriptions();
        if (Array.isArray(subs))
            channels.value = subs.toSorted((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    } catch {
        // No subscriptions (or the API is unreachable): the menu just has no channel list.
    }
});
</script>
