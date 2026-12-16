<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import IconX from '@tabler/icons-svelte/icons/x';
  import type { Part, SystemId } from '../data/catalogue';
  import { partTitle } from '../data/names';
  import { GAME_TARGETS, shuffled, type PlayMode } from '../data/play';
  import { SYSTEMS } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  /** What the game and the tours may do to the body. */
  export interface PlayApi {
    /** Switch the systems of these parts on, highlight them together and fly to them. */
    show: (ids: string[]) => Promise<void>;
    clear: () => void;
    /** Show parts again that were hidden one by one. */
    unhide: (ids: string[]) => void;
    setSystem: (id: SystemId, on: boolean) => Promise<void>;
    setFocusMode: (on: boolean) => void;
    resetView: () => void;
  }

  interface Props {
    mode: PlayMode;
    parts: Map<string, Part>;
    api: PlayApi;
    onclose: () => void;
  }

  let { mode, parts, api, onclose }: Props = $props();

  // --- Tour ---------------------------------------------------------------
  const steps = $derived(mode.kind === 'tour' ? mode.tour.steps.filter((step) => parts.has(step.part)) : []);
  let stepIndex = $state(0);
  const step = $derived(steps[stepIndex]);
  const stepName = $derived.by(() => {
    if (!step) return '';
    const part = parts.get(step.part);
    return step.name?.[i18n.language] ?? (part ? partTitle(part, i18n.language) : '');
  });

  function showStep(index: number) {
    stepIndex = index;
    const next = steps[index];
    api.setFocusMode(true);
    void api.show([next.part, ...(next.with ?? []).filter((id) => parts.has(id))]);
  }

  // --- Game ---------------------------------------------------------------
  const targets = untrack(() => shuffled(GAME_TARGETS.filter((target) => target.ids.every((id) => parts.has(id)))));
  let round = $state(0);
  let found = $state(0);
  let outcome = $state<'ask' | 'wrong' | 'right' | 'shown'>('ask');
  let wrongName = $state('');
  const target = $derived(targets[round % targets.length]);
  const solved = $derived(outcome === 'right' || outcome === 'shown');

  async function ask(index: number) {
    round = index;
    outcome = 'ask';
    const next = targets[index % targets.length];
    api.clear();
    api.setFocusMode(false);
    api.resetView();
    const own = parts.get(next.ids[0])!.system;
    // Everything that would lie over the target: the layers that start switched off, and what the round names.
    const covering = [...SYSTEMS.filter((system) => !system.initiallyVisible).map((system) => system.id), ...(next.without ?? [])];
    for (const system of covering) if (system !== own) await api.setSystem(system, false);
    api.unhide(next.ids);
    // The game may have been closed, or the next round started, while a system was switching.
    if (!alive || round !== index) return;
    await api.setSystem(own, true);
  }

  function solve(by: 'right' | 'shown') {
    outcome = by;
    if (by === 'right') found++;
    api.setFocusMode(true);
    void api.show(target.ids);
  }

  /** A tap on the body while the game runs. */
  export function pick(id: string | null): void {
    if (mode.kind !== 'game' || solved || !id) return;
    if (target.ids.includes(id)) return solve('right');
    const part = parts.get(id);
    wrongName = part ? partTitle(part, i18n.language) : '';
    outcome = 'wrong';
  }

  let alive = true;

  onMount(() => {
    if (mode.kind === 'tour') showStep(0);
    else void ask(0);
    return () => {
      alive = false;
    };
  });
</script>

<section
  class="bar surface"
  aria-label={mode.kind === 'tour' ? mode.tour.title[i18n.locale] : t('game')}
  data-target={mode.kind === 'game' ? target.ids[0] : undefined}
>
  <header>
    <p class="kicker">
      {#if mode.kind === 'tour'}
        {mode.tour.title[i18n.locale]} · {t('stepOf', { step: stepIndex + 1, total: steps.length })}
      {:else}
        {t('game')} · {t('gameFound', { count: found })}
      {/if}
    </p>
    <button class="icon-button close" aria-label={t('close')} onclick={onclose}>
      <IconX size={20} stroke={1.8} />
    </button>
  </header>

  {#if mode.kind === 'tour'}
    <h1>{stepName}</h1>
    <p class="text" aria-live="polite">{step[i18n.locale]}</p>
    <footer>
      <button class="pill" disabled={stepIndex === 0} onclick={() => showStep(stepIndex - 1)}>{t('previous')}</button>
      {#if stepIndex < steps.length - 1}
        <button class="pill primary" onclick={() => showStep(stepIndex + 1)}>{t('next')}</button>
      {:else}
        <button class="pill primary" onclick={onclose}>{t('done')}</button>
      {/if}
    </footer>
  {:else}
    <h1>{solved ? target.name[i18n.language] : target.question[i18n.locale]}</h1>
    <p class="text" class:good={outcome === 'right'} role="status">
      {#if outcome === 'ask'}
        {t('gameHint')}
      {:else if outcome === 'wrong'}
        {t('gameWrong', { name: wrongName })}
      {:else if outcome === 'right'}
        {t('gameRight')}
      {:else}
        {t('gameShown')}
      {/if}
    </p>
    <footer>
      <button class="pill" disabled={solved} onclick={() => solve('shown')}>{t('gameShow')}</button>
      <button class="pill" class:primary={solved} onclick={() => ask(round + 1)}>{t('next')}</button>
    </footer>
  {/if}
</section>

<style>
  .bar {
    position: absolute;
    z-index: 1;
    /* Where the part card would be, so the body stays free. */
    right: max(12px, env(safe-area-inset-right));
    top: max(12px, env(safe-area-inset-top));
    width: min(360px, calc(100% - 24px));
    padding: 10px 12px 12px 20px;
    border-radius: 22px;
  }

  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .kicker {
    flex: 1;
    margin: 0;
    font-size: 13px;
    color: var(--text-2);
  }

  .close {
    flex: none;
    margin: -2px 0;
  }

  h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }

  .text {
    margin: 6px 8px 0 0;
    font-size: 16px;
    color: var(--text-2);
  }

  .text.good {
    color: var(--accent);
    font-weight: 600;
  }

  footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin: 12px 8px 0 0;
  }

  .pill {
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font-size: 15px;
    color: var(--accent);
    background: var(--fill-hover);
  }

  .pill.primary {
    color: var(--surface-solid);
    background: var(--accent);
  }

  .pill:disabled {
    opacity: 0.4;
    cursor: default;
  }

  /* Phones: along the bottom edge. */
  @media (max-width: 700px) {
    .bar {
      top: auto;
      bottom: calc(max(12px, env(safe-area-inset-bottom)) + 56px);
    }
  }
</style>
