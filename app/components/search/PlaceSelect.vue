<script setup lang="ts" generic="T">
  import { deburr } from 'radashi'

  const props = withDefaults(
    defineProps<{
      modelValue: T | null
      items: PlaceSelectItem<T>[]
      invalid?: boolean
      icon?: string
      placeholder?: string
      searchPlaceholder?: string
      emptyText?: string
      emptyHint?: string
      size?: 'md' | 'lg'
      trailingClass?: string
      formatLabel: (value: T) => string
    }>(),
    {
      invalid: false,
      icon: 'i-lucide-map-pin',
      placeholder: 'Where to?',
      searchPlaceholder: 'Search',
      emptyText: 'No results found',
      emptyHint: 'Start typing to search',
      size: 'md',
      trailingClass: 'text-sm text-muted'
    }
  )

  const emit = defineEmits<{
    'update:modelValue': [value: T]
  }>()

  const open = ref(false)
  const query = ref('')

  const searchTerm = computed({
    get: () => deburr(query.value.toLowerCase()),
    set: (value: string) => {
      query.value = value
    }
  })

  const groups = computed(() => [
    {
      id: 'places',
      items: props.items.map((item) => ({
        label: item.label,
        description: item.description,
        search: deburr(item.search.toLowerCase()),
        flag: item.flag,
        trailing: item.trailing,
        onSelect: () => select(item.value)
      }))
    }
  ])

  const fuse = {
    fuseOptions: {
      threshold: 0.35,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: ['search']
    },
    resultLimit: 8,
    matchAllWhenSearchEmpty: false
  }

  function select(value: T) {
    emit('update:modelValue', value)
    open.value = false
    query.value = ''
  }

  function openPicker() {
    open.value = true
  }

  defineExpose({ openPicker })
</script>

<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', avoidCollisions: false }">
    <UButton
      :icon="icon"
      :label="modelValue ? formatLabel(modelValue) : placeholder"
      color="neutral"
      variant="ghost"
      class="h-11 w-full cursor-pointer justify-start px-4"
      :class="{ 'ring-2 ring-red-500': invalid }"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary' }"
    />

    <template #content>
      <UCard :class="['max-w-[calc(100vw-2rem)]', size === 'lg' ? 'w-96' : 'w-80']" :ui="{ body: 'p-1 sm:p-1' }">
        <UCommandPalette
          v-model:search-term="searchTerm"
          :groups="query.length > 0 ? groups : []"
          :fuse="fuse"
          :close="query.length > 0 && { variant: 'link', size: 'sm' }"
          close-icon="i-lucide-circle-x"
          :input="{
            variant: 'outline',
            ui: { base: 'h-auto! focus-visible:outline-none focus-visible:ring-accented' }
          }"
          icon="i-lucide-search"
          :placeholder="searchPlaceholder"
          :back="false"
          :ui="{
            input: 'm-3 border-b-0',
            content: 'h-80 overflow-y-auto border-t border-default',
            group: 'p-0',
            item: 'field-button gap-3 px-3 py-2 text-left',
            itemLabel: 'min-w-0 flex-1 text-highlighted',
            itemDescription: 'truncate text-xs text-muted',
            itemTrailing: 'shrink-0 self-center',
            itemTrailingIcon: 'hidden'
          }"
          @update:model-value="open = false"
          @update:open="query = ''"
        >
          <template #item-leading="{ item }">
            <AppFlag v-if="item.flag" :code="item.flag" />
          </template>

          <template #item-trailing="{ item }">
            <span v-if="item.trailing" :class="trailingClass">{{ item.trailing }}</span>
          </template>

          <template #empty="{ searchTerm }">
            <p class="flex h-full items-center justify-center px-3 text-center text-sm text-muted">
              {{ searchTerm ? emptyText : emptyHint }}
            </p>
          </template>
        </UCommandPalette>
      </UCard>
    </template>
  </UPopover>
</template>
