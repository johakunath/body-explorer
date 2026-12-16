<script lang="ts">
  import IconSearch from '@tabler/icons-svelte/icons/search';
  import IconX from '@tabler/icons-svelte/icons/x';
  import type { Part } from '../data/catalogue';
  import { partTitle } from '../data/names';
  import { SYSTEM_BY_ID } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';
  import { buildIndex, search } from '../search';

  interface Props {
    parts: Map<string, Part>;
    onselect: (id: string) => void;
  }

  let { parts, onselect }: Props = $props();

  let input: HTMLInputElement;
  let query = $state('');
  let active = $state(0);

  const index = $derived(buildIndex(parts.values()));
  const results = $derived(search(index, query));
  const open = $derived(query.trim().length >= 2);

  function meta(part: Part): string {
    return [SYSTEM_BY_ID.get(part.system)?.label[i18n.locale], part.side ? t(part.side) : null]
      .filter(Boolean)
      .join(' · ');
  }

  function choose(part: Part) {
    query = '';
    // Dropping focus closes the on-screen keyboard, so the body is visible again.
    input.blur();
    onselect(part.id);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      query = '';
      input.blur();
    } else if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault();
      active = (active + 1) % results.length;
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault();
      active = (active - 1 + results.length) % results.length;
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      choose(results[active]);
    }
  }
</script>

<div class="search" role="search">
  <div class="field surface">
    <IconSearch size={20} stroke={1.7} />
    <input
      bind:this={input}
      bind:value={query}
      oninput={() => (active = 0)}
      {onkeydown}
      type="search"
      placeholder={t('search')}
      aria-label={t('search')}
      role="combobox"
      aria-expanded={open}
      aria-controls="search-results"
      aria-autocomplete="list"
      aria-activedescendant={open && results[active] ? `search-result-${active}` : undefined}
      autocomplete="off"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
      enterkeyhint="search"
    />
    {#if query}
      <button
        class="icon-button clear"
        aria-label={t('clearSearch')}
        onclick={() => {
          query = '';
          input.focus();
        }}
      >
        <IconX size={18} stroke={1.8} />
      </button>
    {/if}
  </div>

  {#if open}
    <ul id="search-results" class="results surface" role="listbox" aria-label={t('searchResults')}>
      {#each results as part, i (part.id)}
        <!-- Keys are handled on the input (combobox pattern), which keeps focus while the list is open. -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id="search-result-{i}"
          role="option"
          aria-selected={i === active}
          class:active={i === active}
          onpointermove={() => (active = i)}
          onclick={() => choose(part)}
        >
          <span class="name">{partTitle(part, i18n.language)}</span>
          <span class="meta">{meta(part)}</span>
        </li>
      {:else}
        <li class="empty" role="presentation">{t('noResults')}</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .search {
    position: absolute;
    z-index: 2;
    left: max(12px, env(safe-area-inset-left));
    top: max(12px, env(safe-area-inset-top));
    width: min(300px, calc(100% - 24px));
  }

  .field {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 4px 0 14px;
    border-radius: 22px;
    color: var(--text-2);
  }

  .field:focus-within {
    border-color: var(--accent);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: 0;
    background: none;
    color: var(--text);
    font: inherit;
    /* 16px keeps mobile browsers from zooming the page when the field gets focus. */
    font-size: 16px;
    -webkit-user-select: text;
    user-select: text;
  }

  input::placeholder {
    color: var(--text-2);
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  .clear {
    width: 36px;
    height: 36px;
  }

  .results {
    margin: 6px 0 0;
    padding: 6px;
    list-style: none;
    border-radius: 18px;
    max-height: min(420px, calc(100vh - 140px));
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  li {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 48px;
    padding: 6px 12px;
    border-radius: 12px;
    cursor: pointer;
  }

  li.active {
    background: var(--fill-hover);
  }

  .name {
    font-size: 15px;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .meta {
    font-size: 13px;
    color: var(--text-2);
  }

  .empty {
    color: var(--text-2);
    font-size: 15px;
    cursor: default;
  }

  @media (max-width: 700px) {
    .search {
      width: auto;
      right: max(12px, env(safe-area-inset-right));
    }
  }
</style>
