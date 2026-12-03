<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { translate, type UiTextKey } from "../../shared/localization";
import type { Language } from "../../shared/types";
import type { MarkdownBlock, ReadingWord } from "../../shared/types";

const props = defineProps<{
  blocks: MarkdownBlock[];
  words: ReadingWord[];
  cursor: number;
  focusHeight: number;
  interfaceLanguage: Language;
}>();
const t = (key: UiTextKey) => translate(props.interfaceLanguage, key);

const wordElements = new Map<number, HTMLElement>();
const viewport = ref<HTMLElement | null>(null);
const text = ref<HTMLElement | null>(null);
let resizeObserver: ResizeObserver | undefined;
let lastAppliedCursor = -1;

function indexes(block: MarkdownBlock): number[] {
  return Array.from({ length: Math.max(0, block.tokenEnd - block.tokenStart) }, (_, offset) => block.tokenStart + offset);
}

function blockTag(block: MarkdownBlock): string {
  if (block.kind === "heading") return `h${Math.max(1, Math.min(6, block.level ?? 1))}`;
  return block.kind === "quote" ? "blockquote" : "p";
}

function setWordElement(element: unknown, index: number) {
  if (element instanceof HTMLElement) wordElements.set(index, element);
  else wordElements.delete(index);
}

function scrollToCursor(behavior: "auto" | "smooth" = "auto") {
  const container = viewport.value;
  if (!container) return;
  const word = wordElements.get(Math.min(props.cursor, props.words.length - 1));
  const line = word?.getClientRects()[0];
  if (!line) return;
  const focus = container.getBoundingClientRect().top + container.clientHeight * props.focusHeight / 100;
  const top = container.scrollTop + line.top + line.height / 2 - focus;
  container.scrollTo({ top, behavior });
}

function syncCursor(resetAll = false) {
  const start = resetAll || lastAppliedCursor < 0 ? 0 : Math.min(lastAppliedCursor, props.cursor);
  const end = resetAll || lastAppliedCursor < 0
    ? props.words.length - 1
    : Math.max(lastAppliedCursor, props.cursor);
  for (let index = start; index <= end; index += 1) {
    const element = wordElements.get(index);
    if (!element) continue;
    element.classList.toggle("word-current", index === props.cursor);
    element.classList.toggle("word-spoken", index < props.cursor);
    if (index === props.cursor) element.setAttribute("aria-current", "step");
    else element.removeAttribute("aria-current");
  }
  lastAppliedCursor = props.cursor;
  const smooth = !resetAll && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  scrollToCursor(smooth ? "smooth" : "auto");
}

watch(() => props.cursor, () => syncCursor(), { flush: "post" });
watch(() => props.words, () => syncCursor(true), { flush: "post" });
watch(() => props.focusHeight, () => scrollToCursor(), { flush: "post" });
watch(text, (element, previous) => {
  if (previous) resizeObserver?.unobserve(previous);
  if (element) resizeObserver?.observe(element);
});
onMounted(() => {
  syncCursor(true);
  resizeObserver = new ResizeObserver(() => scrollToCursor());
  if (viewport.value) resizeObserver.observe(viewport.value);
  if (text.value) resizeObserver.observe(text.value);
});
onBeforeUnmount(() => resizeObserver?.disconnect());
</script>

<template>
  <section
    ref="viewport"
    class="prompter-view"
    :style="{ '--focus-height': `${focusHeight}dvh` }"
    :aria-label="t('prompter')"
  >
    <div
      v-if="words.length"
      ref="text"
      v-memo="[words]"
      class="prompter-text"
    >
      <component
        :is="blockTag(block)"
        v-for="(block, blockIndex) in blocks"
        :key="`${block.kind}-${blockIndex}-${block.tokenStart}`"
        class="prompter-block"
        :class="[`block-${block.kind}`, block.kind === 'heading' ? `block-heading-${block.level}` : '']"
      >
        <template
          v-for="wordIndex in indexes(block)"
          :key="`${wordIndex}-${words[wordIndex]?.displayText}`"
        >
          <span
            v-if="words[wordIndex]"
            :ref="(element) => setWordElement(element, wordIndex)"
            :class="words[wordIndex].emphasisStyles.map((style) => `word-${style}`)"
          >{{ words[wordIndex].displayText }}</span>{{ wordIndex < block.tokenEnd - 1 ? ' ' : '' }}
        </template>
      </component>
    </div>
    <p
      v-else
      class="empty-prompter"
    >
      {{ t('emptyPrompter') }}
    </p>
  </section>
</template>
