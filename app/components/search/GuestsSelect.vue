<script setup lang="ts">
  type GuestFieldKey = 'total' | 'adults' | 'children'

  const DEFAULT_CHILD_AGE = 5
  const CHILD_AGE_RANGE = { min: 0, max: 17 }

  const props = withDefaults(
    defineProps<{
      modelValue: Guests
      showCabin?: boolean
      passengersOnly?: boolean
    }>(),
    { showCabin: false, passengersOnly: false }
  )

  const emit = defineEmits<{
    'update:modelValue': [guests: Guests]
  }>()

  const cabinClass = defineModel<FlightCabinClass | null>('cabinClass', { default: null })

  const open = ref(false)

  const adults = computed(() => props.modelValue.adults)

  const childrenAges = computed(() => props.modelValue.childrenAges)

  const childrenCount = computed(() => childrenAges.value.length)

  const cabinOptions: { value: FlightCabinClass | null; label: string }[] = [
    { value: null, label: 'Economy' },
    { value: 'premium_economy', label: 'Premium economy' },
    { value: 'business', label: 'Business' },
    { value: 'first', label: 'First' }
  ]

  const passengerTotal = computed(() => adults.value + childrenCount.value)

  const fields = computed<{ key: GuestFieldKey; label: string; hint: string }[]>(() =>
    props.passengersOnly
      ? [{ key: 'total', label: 'Passengers', hint: 'All travelers' }]
      : [
          { key: 'adults', label: 'Adults', hint: 'Ages 18 and above' },
          { key: 'children', label: 'Children', hint: 'Ages 0 to 17' }
        ]
  )

  const toast = useToast()

  function guestsLimitReached(): boolean {
    return passengerTotal.value >= GUESTS.total
  }

  function fieldValue(key: GuestFieldKey): number {
    switch (key) {
      case 'total':
        return passengerTotal.value
      case 'adults':
        return adults.value
      default:
        return childrenCount.value
    }
  }

  function fieldMin(key: GuestFieldKey): number {
    return key === 'total' ? GUESTS.adults.min : GUESTS[key].min
  }

  function setTotal(total: number) {
    emit('update:modelValue', { adults: total, childrenAges: [] })
  }

  function decrement(key: GuestFieldKey) {
    switch (key) {
      case 'adults':
        emit('update:modelValue', { adults: adults.value - 1, childrenAges: [...childrenAges.value] })
        return
      case 'children':
        emit('update:modelValue', { adults: adults.value, childrenAges: childrenAges.value.slice(0, -1) })
        return
      default:
        if (passengerTotal.value > GUESTS.adults.min) {
          setTotal(passengerTotal.value - 1)
        }
    }
  }

  function increment(key: GuestFieldKey) {
    switch (key) {
      case 'adults':
        if (!guestsLimitReached()) {
          emit('update:modelValue', { adults: adults.value + 1, childrenAges: [...childrenAges.value] })
        }
        return
      case 'children':
        if (!guestsLimitReached()) {
          emit('update:modelValue', {
            adults: adults.value,
            childrenAges: [...childrenAges.value, DEFAULT_CHILD_AGE]
          })
        }
        return
      default:
        if (!guestsLimitReached()) {
          setTotal(passengerTotal.value + 1)
        }
    }
  }

  function changeChildAge(index: number, delta: number) {
    const age = childrenAges.value[index]
    if (age == null) {
      return
    }
    const next = age + delta
    if (next >= CHILD_AGE_RANGE.min && next <= CHILD_AGE_RANGE.max) {
      emit('update:modelValue', {
        adults: adults.value,
        childrenAges: childrenAges.value.map((value, currentIndex) => (currentIndex === index ? next : value))
      })
    }
  }

  watch(passengerTotal, (total) => {
    if (total >= GUESTS.total) {
      toast.add({
        id: 'guest-limit',
        title: 'Guest limit reached',
        description: `You can add up to ${GUESTS.total} guests.`,
        color: 'info'
      })
    }
  })
</script>

<template>
  <UPopover v-model:open="open">
    <UButton
      icon="i-lucide-users"
      :label="
        passengersOnly
          ? pluralize(modelValue.adults + modelValue.childrenAges.length, 'passenger', 'passengers')
          : `${pluralize(modelValue.adults, 'adult', 'adults')} · ${pluralize(modelValue.childrenAges.length, 'child', 'children')}`
      "
      color="neutral"
      variant="ghost"
      class="h-11 w-full cursor-pointer justify-start px-4"
      :ui="{ base: 'text-default', leadingIcon: 'size-4 text-primary' }"
    />

    <template #content>
      <UCard class="w-80 max-w-[calc(100vw-2rem)]" :ui="{ body: 'p-3 sm:p-3' }">
        <div class="flex flex-col">
          <div
            v-for="field in fields"
            :key="field.key"
            class="flex items-center justify-between gap-3 rounded-lg px-2 py-2"
          >
            <div class="min-w-0">
              <p class="text-sm font-medium text-highlighted">{{ field.label }}</p>
              <p class="text-xs text-muted">{{ field.hint }}</p>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <UButton
                icon="i-lucide-minus"
                color="neutral"
                variant="outline"
                size="xs"
                square
                :disabled="fieldValue(field.key) <= fieldMin(field.key)"
                :aria-label="`Remove one ${field.label}`"
                @click="decrement(field.key)"
              />
              <span class="w-6 text-center text-sm font-semibold text-highlighted tabular-nums">
                {{ fieldValue(field.key) }}
              </span>
              <UButton
                icon="i-lucide-plus"
                color="neutral"
                variant="outline"
                size="xs"
                square
                :disabled="guestsLimitReached()"
                :aria-label="`Add one ${field.label}`"
                @click="increment(field.key)"
              />
            </div>
          </div>

          <div v-if="childrenCount > 0" class="mt-1 flex flex-col gap-1 border-t border-default px-2 pt-3">
            <div
              v-for="(age, index) in childrenAges"
              :key="index"
              class="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5"
            >
              <p class="text-sm font-medium text-highlighted">Child {{ index + 1 }} age</p>

              <div class="flex shrink-0 items-center gap-1">
                <UButton
                  icon="i-lucide-minus"
                  color="neutral"
                  variant="outline"
                  size="xs"
                  square
                  :disabled="age <= CHILD_AGE_RANGE.min"
                  :aria-label="`Lower age of child ${index + 1}`"
                  @click="changeChildAge(index, -1)"
                />
                <span class="w-6 text-center text-sm font-semibold text-highlighted tabular-nums">
                  {{ age }}
                </span>
                <UButton
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="outline"
                  size="xs"
                  square
                  :disabled="age >= CHILD_AGE_RANGE.max"
                  :aria-label="`Raise age of child ${index + 1}`"
                  @click="changeChildAge(index, 1)"
                />
              </div>
            </div>
          </div>

          <div v-if="showCabin" class="mt-1 border-t border-default px-2 pt-3">
            <p class="text-sm font-medium text-highlighted">Cabin class</p>
            <div class="mt-2 grid grid-cols-2 gap-1">
              <UButton
                v-for="option in cabinOptions"
                :key="option.label"
                :label="option.label"
                size="xs"
                :color="cabinClass === option.value ? 'primary' : 'neutral'"
                :variant="cabinClass === option.value ? 'soft' : 'outline'"
                class="cursor-pointer justify-center"
                @click="cabinClass = option.value"
              />
            </div>
          </div>
        </div>
      </UCard>
    </template>
  </UPopover>
</template>
