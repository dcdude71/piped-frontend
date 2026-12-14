<template>
    <ErrorHandler v-if="channel && channel.error" :message="channel.message" :error="channel.error" />

    <LoadingIndicatorPage :show-content="channel != null && !channel.error">
        <img
            v-if="channel.bannerUrl"
            loading="lazy"
            :src="channel.bannerUrl"
            alt=""
            class="mt-2 h-30 w-full rounded-2xl object-cover md:h-50"
        />
        <div class="mx-2 mt-5 mb-4 flex flex-col gap-4 md:mx-0 md:flex-row md:items-start">
            <img
                height="96"
                width="96"
                class="size-20 shrink-0 rounded-full md:size-24"
                :src="channel.avatarUrl"
                alt=""
            />
            <div class="flex min-w-0 flex-col gap-1.5">
                <div class="flex items-center gap-2">
                    <h1 class="text-[1.75rem]/9 font-bold" v-text="channel.name" />
                    <i-fa6-solid-circle-check v-if="channel.verified" class="text-muted" />
                </div>
                <span
                    v-if="channel.subscriberCount >= 0"
                    class="text-sm text-muted"
                    v-text="`${numberFormat(channel.subscriberCount)} ${$t('info.subscribers', 'subscribers')}`"
                />
                <CollapsableText
                    :text="channel.description"
                    class="mx-0! max-w-3xl py-0! text-sm text-gray-700 dark:text-gray-300"
                />
                <div class="mt-1 flex flex-wrap items-center gap-2">
                    <button
                        class="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold"
                        :class="
                            subscribed
                                ? 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-dark-400 dark:text-gray-200 dark:hover:bg-dark-300'
                                : 'bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-gray-200'
                        "
                        @click="subscribeHandler"
                        v-text="$t('actions.' + (subscribed ? 'unsubscribe' : 'subscribe'))"
                    />
                    <button
                        v-if="subscribed"
                        v-t="'actions.add_to_group'"
                        class="pill"
                        @click="showGroupModal = true"
                    />
                    <router-link :to="`/playlist?list=UU${channel.id.substring(2)}`" class="pill">
                        <i-fa6-solid-play />
                        {{ $t("actions.play_all", "Play all") }}
                    </router-link>
                    <a
                        v-if="channel.id"
                        :aria-label="$t('actions.rss_feed')"
                        :title="$t('actions.rss_feed')"
                        :href="`${apiUrl()}/feed/unauthenticated/rss?channels=${channel.id}`"
                        target="_blank"
                        class="pill"
                    >
                        <i-fa6-solid-rss />
                    </a>
                    <WatchOnButton :link="`https://youtube.com/channel/${channel.id}`" />
                </div>
            </div>
        </div>

        <div
            class="mx-2 mb-6 flex gap-6 overflow-x-auto border-b border-gray-200 md:mx-0 dark:border-dark-100"
            role="tablist"
        >
            <button
                v-for="(tab, index) in tabs"
                :key="tab.name"
                role="tab"
                :aria-selected="selectedTab == index"
                class="-mb-px shrink-0 cursor-pointer border-b-2 pb-2.5 text-sm font-semibold"
                :class="
                    selectedTab == index
                        ? 'border-gray-900 dark:border-white'
                        : 'border-transparent text-muted hover:text-gray-900 dark:hover:text-white'
                "
                @click="loadTab(index)"
                v-text="tab.translatedName"
            />
        </div>

        <div class="video-grid">
            <ContentItem
                v-for="item in contentItems"
                :key="item.url"
                :item="item"
                height="94"
                width="168"
                hide-channel
            />
        </div>

        <AddToGroupModal v-if="showGroupModal" :channel-id="channel.id.substr(-24)" @close="showGroupModal = false" />
    </LoadingIndicatorPage>
</template>

<script setup>
import { ref, onMounted, onActivated, onDeactivated, onUnmounted } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import ErrorHandler from "./ErrorHandler.vue";
import ContentItem from "./ContentItem.vue";
import WatchOnButton from "./WatchOnButton.vue";
import LoadingIndicatorPage from "./LoadingIndicatorPage.vue";
import CollapsableText from "./CollapsableText.vue";
import AddToGroupModal from "./AddToGroupModal.vue";
import { fetchJson, apiUrl } from "@/composables/useApi.js";
import { numberFormat } from "@/composables/useFormatting.js";
import {
    fetchSubscriptionStatus,
    toggleSubscriptionState,
    fetchDeArrowContent,
} from "@/composables/useSubscriptions.js";
import { updateWatched } from "@/composables/useMisc.js";

const route = useRoute();
const { t } = useI18n();

const channel = ref(null);
const subscribed = ref(false);
const tabs = ref([]);
const selectedTab = ref(0);
const contentItems = ref([]);
const showGroupModal = ref(false);
let loading = false;

async function fetchSubscribedStatus() {
    if (!channel.value.id) return;
    subscribed.value = await fetchSubscriptionStatus(channel.value.id);
}

async function fetchChannel() {
    const url = route.path.includes("@")
        ? apiUrl() + "/@/" + route.params.channelId
        : apiUrl() + "/" + route.params.path + "/" + route.params.channelId;
    return await fetchJson(url);
}

async function getChannelData() {
    fetchChannel()
        .then(data => (channel.value = data))
        .then(() => {
            if (!channel.value.error) {
                document.title = channel.value.name + " - Piped";
                contentItems.value = channel.value.relatedStreams;
                fetchSubscribedStatus();
                updateWatched(channel.value.relatedStreams);
                fetchDeArrowContent(channel.value.relatedStreams);
                tabs.value.push({
                    translatedName: t("video.videos"),
                });
                const tabQuery = route.query.tab;
                for (let i = 0; i < channel.value.tabs.length; i++) {
                    let tab = channel.value.tabs[i];
                    tab.translatedName = getTranslatedTabName(tab.name);
                    tabs.value.push(tab);
                    if (tab.name === tabQuery) loadTab(i + 1);
                }
            }
        });
}

function handleScroll() {
    if (
        loading ||
        !channel.value ||
        !channel.value.nextpage ||
        (selectedTab.value != 0 && !tabs.value[selectedTab.value].tabNextPage)
    )
        return;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - window.innerHeight) {
        loading = true;
        if (selectedTab.value == 0) {
            fetchChannelNextPage();
        } else {
            fetchChannelTabNextPage();
        }
    }
}

function fetchChannelNextPage() {
    fetchJson(apiUrl() + "/nextpage/channel/" + channel.value.id, {
        nextpage: channel.value.nextpage,
    }).then(json => {
        channel.value.nextpage = json.nextpage;
        loading = false;
        updateWatched(json.relatedStreams);
        contentItems.value.push(...json.relatedStreams);
        fetchDeArrowContent(json.relatedStreams);
    });
}

function fetchChannelTabNextPage() {
    fetchJson(apiUrl() + "/channels/tabs", {
        data: tabs.value[selectedTab.value].data,
        nextpage: tabs.value[selectedTab.value].tabNextPage,
    }).then(json => {
        tabs.value[selectedTab.value].tabNextPage = json.nextpage;
        loading = false;
        contentItems.value.push(...json.content);
        fetchDeArrowContent(json.content);
        tabs.value[selectedTab.value].content = contentItems.value;
    });
}

function subscribeHandler() {
    toggleSubscriptionState(channel.value.id, subscribed.value).then(success => {
        if (success) subscribed.value = !subscribed.value;
    });
}

function getTranslatedTabName(tabName) {
    let translatedTabName = tabName;
    switch (tabName) {
        case "livestreams":
            translatedTabName = t("titles.livestreams");
            break;
        case "playlists":
            translatedTabName = t("titles.playlists");
            break;
        case "albums":
            translatedTabName = t("titles.albums");
            break;
        case "shorts":
            translatedTabName = t("video.shorts");
            break;
        default:
            console.error(`Tab name "${tabName}" is not translated yet!`);
            break;
    }
    return translatedTabName;
}

function loadTab(index) {
    selectedTab.value = index;

    // update the tab query in the url path
    const url = new URL(window.location);
    url.searchParams.set("tab", tabs.value[index].name ?? "videos");
    window.history.replaceState(window.history.state, "", url);

    if (index == 0) {
        contentItems.value = channel.value.relatedStreams;
        return;
    }

    if (tabs.value[index].content) {
        contentItems.value = tabs.value[index].content;
        return;
    }
    fetchJson(apiUrl() + "/channels/tabs", {
        data: tabs.value[index].data,
    }).then(tab => {
        contentItems.value = tabs.value[index].content = tab.content;
        fetchDeArrowContent(tab.content);
        tabs.value[selectedTab.value].tabNextPage = tab.nextpage;
    });
}

onMounted(() => {
    getChannelData();
});

onActivated(() => {
    if (channel.value && !channel.value.error) document.title = channel.value.name + " - Piped";
    window.addEventListener("scroll", handleScroll);
    if (channel.value && !channel.value.error) updateWatched(channel.value.relatedStreams);
});

onDeactivated(() => {
    window.removeEventListener("scroll", handleScroll);
});

onUnmounted(() => {
    window.removeEventListener("scroll", handleScroll);
});
</script>
