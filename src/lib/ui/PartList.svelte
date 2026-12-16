<script lang="ts">
  import IconChevronLeft from '@tabler/icons-svelte/icons/chevron-left';
  import IconEye from '@tabler/icons-svelte/icons/eye';
  import IconEyeOff from '@tabler/icons-svelte/icons/eye-off';
  import type { Part } from '../data/catalogue';
  import { partTitle } from '../data/names';
  import type { SystemInfo } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    system: SystemInfo;
    /** The parts of this system. */
    parts: Part[];
    hidden: Record<string, boolean>;
    selectedId: string | null;
    /** The system's model is still being downloaded. */
    busy: boolean;
    onreveal: (id: string) => void;
    onsetvisible: (ids: string[], visible: boolean) => void;
    onclose: () => void;
  }

  let { system, parts, hidden, selectedId, busy, onreveal, onsetvisible, onclose }: Props = $props();

  interface Row {
    title: string;
    /** One part, or the left and right one of a pair. */
    ids: string[];
  }

  /** One row per name; the left and right part of a pair share a row. */
  const rows = $derived.by(() => {
    const byTitle = new Map<string, Row>();
    for (const part of parts) {
      const title = partTitle(part, i18n.language);
      const row = byTitle.get(title);
      if (row) row.ids.push(part.id);
      else byTitle.set(title, { title, ids: [part.id] });
    }
    return [...byTitle.values()].sort((a, b) => a.title.localeCompare(b.title, i18n.locale, { numeric: true }));
  });

  const allIds = $derived(parts.map((part) => part.id));
  const anyVisible = $derived(allIds.some((id) => !hidden[id]));
  const Icon = $derived(system.icon);

  function isVisible(row: Row): boolean {
    return row.ids.some((id) => !hidden[id]);
  }

  let listElement: HTMLUListElement;

  // Keep the row of the selected part in view, also when it was tapped in the body.
  $effect(() => {
    if (!selectedId || !allIds.includes(selectedId)) return;
    listElement.querySelector('li.selected')?.scrollIntoView({ block: 'nearest' });
  });

  /** Show the part in the body. Tapping a pair again goes to its other side. */
  function reveal(row: Row) {
    const at = selectedId ? row.ids.indexOf(selectedId) : -1;
    onreveal(row.ids[(at + 1) % row.ids.length]);
  }
</script>

<section class="list surface" aria-label={system.label[i18n.locale]}>
  <header>
    <button class="icon-button" aria-label={t('back')} title={t('back')} onclick={onclose}>
      <IconChevronLeft size={22} stroke={1.8} />
    </button>
    <Icon size={22} stroke={1.6} />
    <h2>{system.label[i18n.locale]}</h2>
    <button
      class="icon-button"
      aria-label={anyVisible ? t('hideAll') : t('showAll')}
      title={anyVisible ? t('hideAll') : t('showAll')}
      onclick={() => onsetvisible(allIds, !anyVisible)}
    >
      {#if anyVisible}
        <IconEye size={20} stroke={1.6} />
      {:else}
        <IconEyeOff size={20} stroke={1.6} />
      {/if}
    </button>
  </header>

  <ul bind:this={listElement} class:busy>
    {#each rows as row (row.title)}
      {@const shown = isVisible(row)}
      <li class:off={!shown} class:selected={selectedId !== null && row.ids.includes(selectedId)}>
        <button class="name" onclick={() => reveal(row)}>{row.title}</button>
        <button
          class="icon-button eye"
          aria-label="{row.title}: {shown ? t('hidePart') : t('showPart')}"
          aria-pressed={shown}
          onclick={() => onsetvisible(row.ids, !shown)}
        >
          {#if shown}
            <IconEye size={20} stroke={1.6} />
          {:else}
            <IconEyeOff size={20} stroke={1.6} />
          {/if}
        </button>
      </li>
    {/each}
  </ul>
</section>

<style>
  .list {
    position: absolute;
    z-index: 1;
    left: max(12px, env(safe-area-inset-left));
    /* Below the search field (and the body switch, when it is shown), in place of the system buttons. */
    top: calc(max(12px, env(safe-area-inset-top)) + var(--below-search, 54px));
    display: flex;
    flex-direction: column;
    width: min(300px, calc(100% - 24px));
    max-height: calc(100% - var(--below-search, 54px) - 24px - env(safe-area-inset-top));
    border-radius: 22px;
    overflow: hidden;
    animation: enter 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  header {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding: 4px 4px 4px 2px;
    border-bottom: 1px solid var(--hairline);
  }

  h2 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ul {
    margin: 0;
    padding: 6px;
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
    transition: opacity 0.18s;
  }

  ul.busy {
    opacity: 0.45;
  }

  li {
    display: flex;
    align-items: center;
    border-radius: 12px;
  }

  li.selected {
    background: var(--fill-hover);
  }

  .name {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 6px 4px 6px 12px;
    border-radius: 12px;
    font-size: 15px;
    line-height: 1.25;
    text-align: left;
    overflow-wrap: anywhere;
  }

  li.off .name {
    color: var(--text-2);
  }

  li.selected .name {
    color: var(--accent);
  }

  .eye {
    flex: none;
  }

  li.off .eye {
    opacity: 0.6;
  }

  @media (hover: hover) {
    .name:hover {
      background: var(--fill-hover);
    }
  }

  .name:active {
    background: var(--fill-hover);
  }

  @keyframes enter {
    from {
      opacity: 0;
      transform: translateX(-8px);
    }
  }

  /* Phones: a sheet under the search field that leaves the lower half to the body. */
  @media (max-width: 700px) {
    .list {
      width: auto;
      right: max(12px, env(safe-area-inset-right));
      max-height: 40%;
    }
  }
</style>
