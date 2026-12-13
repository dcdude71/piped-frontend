<template>
    <div class="group flex flex-col items-center text-center">
        <router-link :to="item.url" class="flex w-full flex-col items-center gap-3">
            <div class="mt-2 aspect-square w-1/2 overflow-hidden rounded-full bg-dark-700 shadow-lg shadow-black/30">
                <img
                    loading="lazy"
                    class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    :src="item.thumbnail"
                    alt=""
                />
            </div>
            <p class="inline-flex max-w-full items-center gap-1 text-sm font-semibold">
                <span class="line-clamp-2" v-text="item.name" />
                <i-fa6-solid-circle-check v-if="item.verified" class="size-3 shrink-0 text-muted" />
            </p>
        </router-link>
        <div class="text-xs text-muted">
            <span
                v-if="item.subscribers >= 0"
                v-text="numberFormat(item.subscribers) + ' ' + $t('info.subscribers', 'subscribers')"
            />
            <template v-if="item.subscribers >= 0 && item.videos >= 0"> · </template>
            <span v-if="item.videos >= 0" v-text="`${item.videos} ${$t('video.videos')}`" />
        </div>
        <p v-if="item.description" class="mt-1 line-clamp-2 text-xs text-muted" v-text="item.description" />
        <button
            v-if="subscribed != null"
            class="mt-3 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold"
            :class="
                subscribed
                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-dark-400 dark:text-gray-200 dark:hover:bg-dark-300'
                    : 'bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-gray-200'
            "
            @click="subscribeHandler"
            v-text="$t('actions.' + (subscribed ? 'unsubscribe' : 'subscribe'))"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { fetchSubscriptionStatus, toggleSubscriptionState } from "@/composables/useSubscriptions.js";
import { numberFormat } from "@/composables/useFormatting.js";

const props = defineProps({
    item: {
        type: Object,
        required: true,
    },
});

const subscribed = ref(null);

const channelId = computed(() => props.item.url.substr(-24));

async function updateSubscribedStatus() {
    subscribed.value = await fetchSubscriptionStatus(channelId.value);
}

function subscribeHandler() {
    toggleSubscriptionState(channelId.value, subscribed.value).then(success => {
        if (success) subscribed.value = !subscribed.value;
    });
}

onMounted(() => {
    updateSubscribedStatus();
});
</script>
