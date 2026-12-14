<template>
    <div class="page-header">
        <div class="flex flex-col gap-1">
            <h1 v-t="'titles.subscriptions'" />
            <i18n-t
                v-if="subscriptions.length > 0"
                keypath="subscriptions.subscribed_channels_count"
                tag="span"
                class="text-sm text-muted"
                >{{ subscriptions.length }}</i18n-t
            >
        </div>
        <div class="flex flex-wrap items-center gap-2">
            <router-link v-t="'actions.import_from_json_csv'" to="/import" class="pill" />
            <button v-t="'actions.export_to_json'" class="pill" @click="exportHandler" />
            <label
                for="fileSelector"
                class="pill"
                v-text="`${$t('actions.import_from_json')} (${$t('titles.channel_groups')})`"
            />
            <input
                id="fileSelector"
                ref="fileSelector"
                type="file"
                class="hidden"
                multiple="multiple"
                @change="importGroupsHandler"
            />
            <button
                class="pill"
                @click="exportGroupsHandler"
                v-text="`${$t('actions.export_to_json')} (${$t('titles.channel_groups')})`"
            />
        </div>
    </div>

    <div class="mx-2 mb-6 chip-row md:mx-0" role="group" :aria-label="$t('titles.channel_groups')">
        <button
            v-for="group in channelGroups"
            :key="group.groupName"
            class="inline-flex chip items-center gap-2"
            :aria-pressed="selectedGroup === group"
            @click="selectGroup(group)"
        >
            <span v-text="group.groupName !== '' ? group.groupName : $t('video.all')" />
            <template v-if="group.groupName != '' && selectedGroup == group">
                <i-fa6-solid-pen class="size-3 opacity-70 hover:opacity-100" @click="showEditGroupModal = true" />
                <i-fa6-solid-xmark
                    class="size-3.5 opacity-70 hover:opacity-100"
                    @click="groupToDelete = group.groupName"
                />
            </template>
        </button>
        <button
            class="chip"
            :aria-label="$t('actions.create_group')"
            :title="$t('actions.create_group')"
            @click="showCreateGroupModal = true"
        >
            <i-fa6-solid-plus />
        </button>
        <ConfirmModal
            v-if="groupToDelete != null"
            :message="$t('actions.delete_group_confirm')"
            @close="groupToDelete = null"
            @confirm="deleteGroup(groupToDelete)"
        />
    </div>

    <div class="mx-2 mb-8 grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-3 md:mx-0">
        <div
            v-for="subscription in filteredSubscriptions"
            :key="subscription.url"
            class="flex min-w-0 items-center gap-3 rounded-xl bg-gray-100 p-3 dark:bg-dark-700"
        >
            <router-link :to="subscription.url" class="flex min-w-0 grow items-center gap-3">
                <img
                    :src="subscription.avatar"
                    class="size-11 shrink-0 rounded-full"
                    width="44"
                    height="44"
                    alt=""
                    loading="lazy"
                />
                <span class="min-w-0 truncate font-semibold" v-text="subscription.name" />
            </router-link>
            <button
                v-t="`actions.${subscription.subscribed ? 'unsubscribe' : 'subscribe'}`"
                class="pill shrink-0 px-3! py-1.5! text-xs!"
                @click="handleButton(subscription)"
            />
        </div>
    </div>

    <CreateGroupModal
        v-if="showCreateGroupModal"
        :on-create-group="createGroup"
        @close="showCreateGroupModal = false"
    />

    <ModalComponent v-if="showEditGroupModal" @close="showEditGroupModal = false">
        <div class="mt-3 mb-5 flex justify-between">
            <input
                v-model="editedGroupName"
                type="text"
                class="h-8 rounded-md bg-gray-300 px-2.5 text-gray-600 focus:shadow-red-400 focus:outline-2 focus:outline-red-500 dark:bg-dark-400 dark:text-gray-400"
            />
            <button
                v-t="'actions.okay'"
                class="pill"
                :placeholder="$t('actions.group_name')"
                @click="editGroupName()"
            />
        </div>
        <div class="mt-3 mb-2 flex h-[80vh] flex-col overflow-y-scroll pr-2">
            <div v-for="subscription in subscriptions" :key="subscription.name">
                <div class="mr-3 flex items-center justify-between">
                    <a :href="subscription.url" target="_blank" class="flex items-center overflow-hidden">
                        <img :src="subscription.avatar" class="size-8 rounded-full" />
                        <span class="ml-2">{{ subscription.name }}</span>
                    </a>
                    <UiCheckbox
                        :model-value="selectedGroup.channels.includes(subscription.url.substr(-24))"
                        @update:model-value="checkedChange(subscription)"
                    />
                </div>
                <hr />
            </div>
        </div>
    </ModalComponent>
</template>

<script setup>
import { ref, computed, onMounted, onActivated } from "vue";
import ModalComponent from "./ModalComponent.vue";
import CreateGroupModal from "./CreateGroupModal.vue";
import ConfirmModal from "./ConfirmModal.vue";
import UiCheckbox from "./ui/Checkbox.vue";
import { fetchJson, authApiUrl, getAuthToken, isAuthenticated } from "@/composables/useApi.js";
import { fetchSubscriptions, handleLocalSubscriptions } from "@/composables/useSubscriptions.js";
import { getChannelGroups, createOrUpdateChannelGroup, deleteChannelGroup } from "@/composables/useChannelGroups.js";
import { download } from "@/composables/useMisc.js";

const fileSelector = ref(null);
const subscriptions = ref([]);
const selectedGroup = ref({
    groupName: "",
    channels: [],
});
const channelGroups = ref([]);
const showCreateGroupModal = ref(false);
const showEditGroupModal = ref(false);
const editedGroupName = ref("");
const groupToDelete = ref(null);

const filteredSubscriptions = computed(() => {
    return selectedGroup.value.groupName == ""
        ? subscriptions.value
        : subscriptions.value.filter(channel => selectedGroup.value.channels.includes(channel.url.substr(-24)));
});

function handleButton(subscription) {
    const channelId = subscription.url.split("/")[2];
    if (isAuthenticated()) {
        fetchJson(authApiUrl() + (subscription.subscribed ? "/unsubscribe" : "/subscribe"), null, {
            method: "POST",
            body: JSON.stringify({
                channelId: channelId,
            }),
            headers: {
                Authorization: getAuthToken(),
                "Content-Type": "application/json",
            },
        });
    } else {
        handleLocalSubscriptions(channelId);
    }
    subscription.subscribed = !subscription.subscribed;
}

function exportHandler() {
    const subs = [];
    subscriptions.value.forEach(subscription => {
        subs.push({
            url: "https://www.youtube.com" + subscription.url,
            name: subscription.name,
            service_id: 0,
        });
    });
    const json = JSON.stringify({
        app_version: "",
        app_version_int: 0,
        subscriptions: subs,
    });
    download(json, "subscriptions.json", "application/json");
}

function selectGroup(group) {
    selectedGroup.value = group;
    editedGroupName.value = group.groupName;
}

function createGroup(newGroupName) {
    if (!newGroupName || channelGroups.value.some(group => group.groupName == newGroupName)) return;

    const newGroup = {
        groupName: newGroupName,
        channels: [],
    };
    channelGroups.value.push(newGroup);
    createOrUpdateChannelGroup(newGroup);

    showCreateGroupModal.value = false;
}

function editGroupName() {
    const oldGroupName = selectedGroup.value.groupName;
    const newGroupName = editedGroupName.value;

    if (!newGroupName || newGroupName == oldGroupName) return;
    if (channelGroups.value.some(group => group.groupName == newGroupName)) return;

    selectedGroup.value.groupName = newGroupName;
    createOrUpdateChannelGroup(selectedGroup.value);
    deleteChannelGroup(oldGroupName);

    showEditGroupModal.value = false;
}

function deleteGroup(group) {
    deleteChannelGroup(group);
    channelGroups.value = channelGroups.value.filter(g => g.groupName != group);
    selectedGroup.value = channelGroups.value[0] || {};
    groupToDelete.value = null;
}

function checkedChange(subscription) {
    const channelId = subscription.url.substr(-24);
    selectedGroup.value.channels = selectedGroup.value.channels.includes(channelId)
        ? selectedGroup.value.channels.filter(channel => channel != channelId)
        : selectedGroup.value.channels.concat(channelId);
    createOrUpdateChannelGroup(selectedGroup.value);
}

async function importGroupsHandler() {
    const files = fileSelector.value.files;
    for (let file of files) {
        const groups = JSON.parse(await file.text()).groups;
        for (let group of groups) {
            createOrUpdateChannelGroup(group);
            channelGroups.value.push(group);
        }
    }
}

function exportGroupsHandler() {
    const json = {
        format: "Piped",
        version: 1,
        groups: channelGroups.value.slice(1),
    };
    download(JSON.stringify(json), "channel_groups.json", "application/json");
}

onMounted(() => {
    fetchSubscriptions().then(json => {
        if (json.error) {
            alert(json.error);
            return;
        }

        subscriptions.value = json;
        subscriptions.value.forEach(subscription => (subscription.subscribed = true));
    });

    channelGroups.value.push(selectedGroup.value);
    if (!window.db) return;

    (async () => {
        const groups = await getChannelGroups();
        channelGroups.value.push(...groups);
    })();
});

onActivated(() => {
    document.title = "Subscriptions - Piped";
});
</script>
