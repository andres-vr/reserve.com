<script setup lang="ts">
  const props = withDefaults(defineProps<{ text: string; lines?: number }>(), { lines: 3 })

  const expanded = ref(false)
  const overflowing = ref(false)
  const content = ref<HTMLElement | null>(null)

  const clampStyle = computed(() => ({
    display: '-webkit-box' as const,
    WebkitLineClamp: props.lines,
    WebkitBoxOrient: 'vertical' as const,
    overflow: 'hidden' as const
  }))

  function measure() {
    const element = content.value
    if (!element || expanded.value) {
      return
    }
    overflowing.value = element.scrollHeight > element.clientHeight + 1
  }

  watch(() => [props.text, props.lines, expanded.value], measure, { flush: 'post' })

  onMounted(() => {
    measure()
    window.addEventListener('resize', measure)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', measure)
  })
</script>

<template>
  <div>
    <p ref="content" class="text-sm leading-relaxed text-muted" :style="expanded ? undefined : clampStyle">
      {{ text }}
    </p>
    <button
      v-if="overflowing || expanded"
      type="button"
      class="mt-1 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Read less' : 'Read more' }}
      <UIcon :name="expanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="size-4" />
    </button>
  </div>
</template>
