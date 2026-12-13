<template>
    <!-- Fork: compact card for the watch page's Up next column (thumbnail beside the text). -->
    <router-link
        :to="{
            path: '/watch',
            query: { v: item.url.substr(-11), ...(preferListen && { listen: 1 }) },
        }"
        class="group -m-1 flex gap-3 rounded-xl p-1 hover:bg-gray-100 dark:hover:bg-dark-700"
    >
        <div class="w-40 shrink-0">
            <VideoThumbnail :item="item" :small="true" />
        </div>
        <div class="flex min-w-0 flex-col gap-1">
            <p class="line-clamp-2 text-sm/snug font-medium" :title="title" v-text="title" />
            <p class="inline-flex min-w-0 items-center gap-1 text-xs text-muted">
                <span class="truncate" v-text="item.uploaderName" />
                <i-fa6-solid-circle-check v-if="item.uploaderVerified" class="size-2.5 shrink-0" />
            </p>
            <p class="truncate text-xs text-muted">
                <template v-if="item.views >= 0">{{ $t("video.views", { views: numberFormat(item.views) }) }}</template>
                <template v-if="item.views >= 0 && (item.uploaded > 0 || item.uploadedDate)"> · </template>
                <template v-if="item.uploaded > 0">{{ timeAgo(item.uploaded) }}</template>
                <template v-else-if="item.uploadedDate">{{ item.uploadedDate }}</template>
            </p>
        </div>
    </router-link>
</template>

<script setup>
import { computed } from "vue";
import VideoThumbnail from "./VideoThumbnail.vue";
import { numberFormat, timeAgo } from "@/composables/useFormatting.js";

const props = defineProps({
    item: { type: Object, required: true },
    preferListen: { type: Boolean, default: false },
});

const title = computed(() => props.item.dearrow?.titles[0]?.title ?? props.item.title);
</script>
