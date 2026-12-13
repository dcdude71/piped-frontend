<template>
    <div class="group flex flex-col">
        <router-link :to="props.item.url" class="flex flex-col gap-2">
            <div class="relative aspect-video overflow-hidden rounded-xl bg-dark-700">
                <img
                    loading="lazy"
                    class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    :src="props.item.thumbnail"
                    alt=""
                />
                <span
                    v-if="props.item.videos >= 0"
                    class="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white"
                >
                    <i-fa6-solid-list class="size-2.5" />
                    <span v-text="`${props.item.videos} ${$t('video.videos')}`" />
                </span>
            </div>
            <p class="line-clamp-2 text-sm/snug font-medium" :title="props.item.name" v-text="props.item.name" />
        </router-link>
        <div class="pt-1 text-xs text-muted">
            <router-link
                v-if="props.item.uploaderUrl"
                class="inline-flex max-w-full items-center gap-1 hover:text-gray-900 dark:hover:text-white"
                :to="props.item.uploaderUrl"
            >
                <span class="truncate" v-text="props.item.uploaderName" />
                <i-fa6-solid-circle-check v-if="props.item.uploaderVerified" class="size-3 shrink-0" />
            </router-link>
            <div v-else-if="props.item.uploaderName" class="truncate" v-text="props.item.uploaderName" />
            <p v-if="props.item.description" class="mt-0.5 line-clamp-2" v-text="props.item.description" />
        </div>
    </div>
</template>

<script setup>
const props = defineProps({
    item: {
        type: Object,
        required: true,
    },
});
</script>
