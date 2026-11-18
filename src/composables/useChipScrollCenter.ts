import { nextTick, type Ref } from 'vue'

/**
 * Centraliza horizontalmente o chip clicado dentro do seu container rolável.
 */
export function useChipScrollCenter() {
  async function centerChip(
    containerRef: Ref<HTMLElement | null> | HTMLElement | null,
    event: MouseEvent
  ): Promise<void> {
    const target = event.currentTarget
    await nextTick()

    const container =
      containerRef && 'value' in containerRef ? containerRef.value : containerRef
    if (!container || !(target instanceof HTMLElement)) return

    const containerRect = container.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const scrollOffset =
      targetRect.left + targetRect.width / 2 - (containerRect.left + containerRect.width / 2)

    container.scrollTo({
      left: container.scrollLeft + scrollOffset,
      behavior: 'smooth',
    })
  }

  return {
    centerChip,
  }
}
