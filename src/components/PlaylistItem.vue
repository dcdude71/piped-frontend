<template>
    <PosterCard
        :to="props.item.url"
        :thumbnail="props.item.thumbnail"
        :title="props.item.name"
        :meta="props.item.videos >= 0 ? `${props.item.videos} ${$t('video.videos')}` : null"
    >
        <template #badges-right>
            <span class="inline-flex items-center gap-1 badge bg-black/70">
                <i-fa6-solid-list class="size-2.5" />
                {{ $t("titles.playlist", "Playlist") }}
            </span>
        </template>
        <template v-if="props.item.uploaderName" #eyebrow>
            <router-link
                v-if="props.item.uploaderUrl"
                class="pointer-events-auto relative inline-flex max-w-full items-center gap-1 hover:text-white"
                :to="props.item.uploaderUrl"
            >
                <span class="truncate" v-text="props.item.uploaderName" />
                <i-fa6-solid-circle-check v-if="props.item.uploaderVerified" class="size-2.5 shrink-0" />
            </router-link>
            <span v-else v-text="props.item.uploaderName" />
        </template>
    </PosterCard>
</template>

<script setup>
import PosterCard from "./PosterCard.vue";

const props = defineProps({
    item: {
        type: Object,
        required: true,
    },
});
</script>
