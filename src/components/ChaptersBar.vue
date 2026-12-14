<template>
    <!-- desktop view -->
    <div v-if="!mobileLayout" class="mb-4 flex max-h-[60vh] flex-col gap-1 overflow-y-auto pr-1">
        <button
            v-for="(chapter, index) in chapters"
            :key="chapter.start"
            class="flex cursor-pointer items-center gap-3 rounded-lg p-1.5 text-left hover:bg-gray-200 dark:hover:bg-dark-400"
            :class="{ 'bg-accent/15 hover:bg-accent/20!': isCurrentChapter(index) }"
            @click="$emit('seek', chapter.start)"
        >
            <img class="aspect-video w-28 shrink-0 rounded-md object-cover" :src="chapter.image" alt="" />
            <span class="flex min-w-0 flex-col gap-0.5">
                <span class="line-clamp-2 text-sm/snug font-medium" :title="chapter.title" v-text="chapter.title" />
                <span
                    class="text-xs font-semibold"
                    :class="isCurrentChapter(index) ? 'text-accent' : 'text-muted'"
                    v-text="timeFormat(chapter.start)"
                />
            </span>
        </button>
    </div>

    <!-- mobile vertical view -->
    <div
        v-if="mobileLayout && getPreferenceString('mobileChapterLayout', 'Horizontal') == 'Vertical'"
        class="flex max-h-64 flex-col gap-1 overflow-y-auto"
    >
        <button
            v-for="(chapter, index) in chapters"
            :key="chapter.start"
            class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-gray-200 dark:hover:bg-dark-400"
            :class="{ 'bg-accent/15': isCurrentChapter(index) }"
            @click="$emit('seek', chapter.start)"
        >
            <img class="h-10 w-16 shrink-0 rounded-sm object-cover" :src="chapter.image" alt="" />
            <span class="flex min-w-0 flex-col">
                <span class="truncate text-sm" :title="chapter.title" v-text="chapter.title" />
                <span
                    class="text-xs font-semibold"
                    :class="isCurrentChapter(index) ? 'text-accent' : 'text-muted'"
                    v-text="timeFormat(chapter.start)"
                />
            </span>
        </button>
    </div>
    <!-- mobile Horizontal view -->
    <div
        v-if="getPreferenceString('mobileChapterLayout', 'Horizontal') == 'Horizontal' && mobileLayout"
        class="flex gap-2 overflow-x-auto pb-2"
    >
        <div
            v-for="(chapter, index) in chapters"
            :key="chapter.start"
            class="w-32 flex-none cursor-pointer rounded-lg p-1"
            :class="{ 'bg-accent/15': isCurrentChapter(index) }"
            @click="$emit('seek', chapter.start)"
        >
            <img class="aspect-video w-full rounded-sm object-cover" :src="chapter.image" :alt="chapter.title" />
            <div class="mt-1 px-0.5">
                <span class="line-clamp-2 text-xs/tight" :title="chapter.title" v-text="chapter.title" />
                <span
                    class="text-xs font-semibold"
                    :class="isCurrentChapter(index) ? 'text-accent' : 'text-muted'"
                    v-text="timeFormat(chapter.start)"
                />
            </div>
        </div>
    </div>
</template>

<script setup>
import { timeFormat } from "@/composables/useFormatting.js";
import { getPreferenceString } from "@/composables/usePreferences.js";

const props = defineProps({
    chapters: {
        type: Object,
        default: () => null,
    },
    mobileLayout: {
        type: Boolean,
        default: () => true,
    },
    playerPosition: {
        type: Number,
        default: () => 0,
    },
});

const isCurrentChapter = index => {
    return (
        props.playerPosition >= props.chapters[index].start &&
        props.playerPosition < (props.chapters[index + 1]?.start ?? Infinity)
    );
};

defineEmits(["seek"]);
</script>

<style scoped>
@reference "../app.css";

::-webkit-scrollbar {
    height: 5px;
}
</style>
