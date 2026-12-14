<template>
    <!-- Apple TV-style card: the full 16:9 picture, and under it the text on a frosted panel
         made from a blurred copy of the same picture. -->
    <div
        class="group relative isolate flex flex-col overflow-hidden rounded-2xl bg-dark-700 shadow-lg ring-1 shadow-black/30 ring-black/5 dark:ring-white/10"
    >
        <!-- The whole card opens the item; only the channel link and buttons catch clicks above it. -->
        <router-link :to="to" class="absolute inset-0" :aria-label="title" />

        <div class="pointer-events-none relative aspect-video overflow-hidden">
            <img
                v-if="thumbnail"
                loading="lazy"
                :src="thumbnail"
                alt=""
                class="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                :class="{ 'opacity-60': dim }"
            />
            <div class="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                <div class="flex gap-1.5"><slot name="badges-left" /></div>
                <div class="flex gap-1.5"><slot name="badges-right" /></div>
            </div>
            <div v-if="progress != null" class="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                <div class="h-1 bg-accent" :style="{ width: `clamp(0%, ${progress}%, 100%)` }" />
            </div>
        </div>

        <div class="pointer-events-none relative isolate flex grow flex-col gap-0.5 overflow-hidden px-3.5 pt-2.5 pb-3">
            <img
                v-if="thumbnail"
                loading="lazy"
                :src="thumbnail"
                alt=""
                aria-hidden="true"
                class="absolute inset-0 -z-10 size-full scale-150 object-cover object-bottom blur-2xl saturate-150"
            />
            <div class="absolute inset-0 -z-10 bg-black/40" />
            <div
                v-if="eyebrow || $slots.eyebrow"
                class="truncate text-[11px] font-medium tracking-wide text-white/70 uppercase"
            >
                <slot name="eyebrow">{{ eyebrow }}</slot>
            </div>
            <p
                class="line-clamp-2 min-h-[2.75em] text-base/snug font-semibold text-white"
                :title="title"
                v-text="title"
            />
            <div class="mt-1 flex min-h-5 items-center gap-3 text-xs font-medium text-white/75">
                <span class="min-w-0 flex-1 truncate"
                    ><slot name="meta">{{ meta }}</slot></span
                >
                <slot name="actions" />
            </div>
        </div>
    </div>
</template>

<script setup>
defineProps({
    to: { type: [String, Object], required: true },
    thumbnail: { type: String, default: null },
    title: { type: String, default: "" },
    eyebrow: { type: String, default: null },
    meta: { type: String, default: null },
    progress: { type: Number, default: null },
    dim: { type: Boolean, default: false },
});
</script>
