<template>
    <nav class="relative flex h-16 w-full items-center gap-3 px-3 sm:px-4">
        <button
            class="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-gray-200 dark:hover:bg-dark-400"
            :aria-label="$t('titles.menu', 'Menu')"
            :title="$t('titles.menu', 'Menu')"
            @click="emit('toggle-menu')"
        >
            <i-fa6-solid-bars />
        </button>
        <router-link class="flex items-center text-xl font-bold tracking-tight" to="/">Piped</router-link>
        <div class="flex flex-1 justify-center max-md:hidden">
            <div class="relative inline-flex w-full max-w-md items-center">
                <i-fa6-solid-magnifying-glass class="pointer-events-none absolute left-4 text-muted" />
                <input
                    ref="videoSearch"
                    v-model="searchText"
                    class="h-10 w-full rounded-full bg-gray-200 pr-10 pl-10 text-sm text-gray-700 placeholder:text-muted focus:outline-2 focus:outline-accent dark:bg-dark-400 dark:text-gray-200"
                    type="text"
                    role="search"
                    :title="$t('actions.search')"
                    :placeholder="$t('actions.search')"
                    @keyup="onKeyUp"
                    @keypress="onKeyPress"
                    @focus="onInputFocus"
                    @blur="onInputBlur"
                />
                <ClearButton v-if="searchText" @clear="searchText = ''" />
            </div>
        </div>
        <div class="w-24 flex-none max-md:hidden"></div>
    </nav>
    <!-- search suggestions for mobile devices -->
    <div class="relative mb-2 inline-flex w-full items-center px-3 md:hidden">
        <input
            v-model="searchText"
            class="h-10 w-full rounded-full bg-gray-200 px-4 text-sm text-gray-700 placeholder:text-muted focus:outline-2 focus:outline-accent dark:bg-dark-400 dark:text-gray-200"
            type="text"
            role="search"
            :title="$t('actions.search')"
            :placeholder="$t('actions.search')"
            @keyup="onKeyUp"
            @keypress="onKeyPress"
            @focus="onInputFocus"
            @blur="onInputBlur"
        />
        <ClearButton v-if="searchText" @clear="searchText = ''" />
    </div>
    <SearchSuggestions
        v-show="(searchText || showSearchHistory) && suggestionsVisible"
        ref="searchSuggestions"
        :search-text="searchText"
        @searchchange="onSearchTextChange"
    />
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import SearchSuggestions from "./SearchSuggestions.vue";
import ClearButton from "./ui/ClearButton.vue";
import hotkeys from "hotkeys-js";
import { getPreferenceBoolean } from "@/composables/usePreferences.js";

const emit = defineEmits(["toggle-menu"]);
const router = useRouter();
const route = useRoute();

const videoSearch = ref(null);
const searchSuggestions = ref(null);

const searchText = ref("");
const suggestionsVisible = ref(false);
const showSearchHistory = computed(() => {
    return getPreferenceBoolean("searchHistory", false) && localStorage.getItem("search_history");
});

watch(
    () => route.fullPath,
    () => {
        updateSearchTextFromURLSearchParams();
    },
);

function updateSearchTextFromURLSearchParams() {
    const query = new URLSearchParams(window.location.search).get("search_query");
    if (query) onSearchTextChange(query);
}

function focusOnSearchBar() {
    hotkeys("ctrl+k", event => {
        event.preventDefault();
        videoSearch.value.focus();
    });
}

function onKeyUp(e) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
    }
    searchSuggestions.value.onKeyUp(e);
}

function onKeyPress(e) {
    if (e.key === "Enter") {
        submitSearch(e);
    }
}

function onInputFocus() {
    if (showSearchHistory.value) searchSuggestions.value.refreshSuggestions();
    suggestionsVisible.value = true;
}

function onInputBlur() {
    setTimeout(() => (suggestionsVisible.value = false), 200);
}

function onSearchTextChange(text) {
    searchText.value = text;
}

function submitSearch(e) {
    e.target.blur();
    if (searchText.value) {
        router.push({
            name: "SearchResults",
            query: { search_query: searchText.value },
        });
    } else {
        router.push("/");
    }
    return;
}

onMounted(() => {
    updateSearchTextFromURLSearchParams();
    focusOnSearchBar();
});
</script>

<style></style>
