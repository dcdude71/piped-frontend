<template>
    <div class="flex gap-3 py-3">
        <router-link :to="comment.commentorUrl" class="shrink-0">
            <img loading="lazy" :src="comment.thumbnail" class="size-10 rounded-full" height="40" width="40" alt="" />
        </router-link>

        <div class="flex min-w-0 grow flex-col">
            <div v-if="comment.pinned" class="mb-1 flex items-center gap-1.5 text-xs text-muted">
                <i-fa6-solid-thumbtack />
                <span v-t="{ path: 'comment.pinned_by', args: { author: uploader } }" />
            </div>

            <div class="flex flex-wrap items-center gap-x-2 text-sm">
                <router-link
                    class="flex items-center gap-1 font-semibold hover:underline"
                    :class="{ 'rounded-full bg-gray-200 px-2 dark:bg-dark-400': comment.channelOwner }"
                    :to="comment.commentorUrl"
                >
                    {{ comment.author }}
                    <i-fa6-solid-circle-check v-if="comment.verified" class="size-3 text-muted" />
                </router-link>
                <span class="text-xs text-muted" v-text="comment.commentedTime" />
            </div>

            <CollapsableText
                :text="comment.commentText"
                :visible-limit="500"
                class="mx-0! py-1! text-sm/relaxed text-gray-800 dark:text-gray-200"
            />

            <div class="flex items-center gap-4 text-xs text-muted">
                <span class="flex items-center gap-1.5">
                    <i-fa6-solid-thumbs-up />
                    <span v-text="numberFormat(comment.likeCount)" />
                </span>
                <span v-if="comment.hearted" class="flex items-center gap-1" :title="$t('actions.creator_liked')">
                    <i-fa6-solid-heart class="text-accent" />
                </span>
                <img
                    v-if="comment.creatorReplied"
                    :src="uploaderAvatarUrl"
                    class="size-5 rounded-full"
                    alt=""
                    :title="$t('actions.creator_replied')"
                />
            </div>

            <button
                v-if="comment.repliesPage && (!loadingReplies || !showingReplies)"
                class="mt-2 -ml-3 flex w-fit cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
                @click="loadReplies"
            >
                <i-fa6-solid-chevron-down class="size-3" />
                <span v-text="$t('actions.reply_count', comment.replyCount)" />
            </button>
            <button
                v-if="showingReplies"
                class="mt-2 -ml-3 flex w-fit cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
                @click="hideReplies"
            >
                <i-fa6-solid-chevron-up class="size-3" />
                <span v-t="'actions.hide_replies'" />
            </button>

            <div v-show="showingReplies" v-if="replies">
                <!-- eslint-disable-next-line vue/no-undef-components -->
                <CommentItem
                    v-for="reply in replies"
                    :key="reply.commentId"
                    :comment="reply"
                    :uploader="uploader"
                    :uploader-avatar-url="uploaderAvatarUrl"
                    :video-id="videoId"
                />
                <button
                    v-if="nextpage"
                    class="-ml-3 flex w-fit cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
                    @click="loadReplies"
                >
                    <i-fa6-solid-turn-down class="size-3" />
                    <span v-t="'actions.load_more_replies'" />
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref } from "vue";
import CollapsableText from "./CollapsableText.vue";
import { fetchJson, apiUrl } from "@/composables/useApi.js";
import { numberFormat } from "@/composables/useFormatting.js";

const props = defineProps({
    comment: {
        type: Object,
        default: () => {
            return {};
        },
    },
    uploader: { type: String, default: null },
    uploaderAvatarUrl: { type: String, default: null },
    videoId: { type: String, default: null },
});

const loadingReplies = ref(false);
const showingReplies = ref(false);
const replies = ref([]);
const nextpage = ref(null);

async function loadReplies() {
    if (!showingReplies.value && loadingReplies.value) {
        showingReplies.value = true;
        return;
    }
    loadingReplies.value = true;
    showingReplies.value = true;
    fetchJson(apiUrl() + "/nextpage/comments/" + props.videoId, {
        nextpage: nextpage.value || props.comment.repliesPage,
    }).then(json => {
        replies.value = replies.value.concat(json.comments);
        nextpage.value = json.nextpage;
    });
}

async function hideReplies() {
    showingReplies.value = false;
}
</script>
