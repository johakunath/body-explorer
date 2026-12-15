<script lang="ts">
  import IconChevronRight from '@tabler/icons-svelte/icons/chevron-right';
  import type { SystemId } from '../data/catalogue';
  import type { SystemInfo } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    systems: SystemInfo[];
    visible: Record<string, boolean>;
    /** Systems whose models are being downloaded right now. */
    busy: Record<string, boolean>;
    /** Systems whose parts can be listed one by one. */
    listable: Record<string, boolean>;
    ontoggle: (id: SystemId) => void;
    onlist: (id: SystemId) => void;
  }

  let { systems, visible, busy, listable, ontoggle, onlist }: Props = $props();
</script>

<nav class="rail" aria-label={t('systems')}>
  {#each systems as system (system.id)}
    {@const Icon = system.icon}
    <div class="chip" class:on={visible[system.id]} class:busy={busy[system.id]}>
      <button
        class="toggle"
        class:alone={!listable[system.id]}
        aria-busy={busy[system.id] || undefined}
        aria-pressed={visible[system.id]}
        title={system.label[i18n.locale]}
        onclick={() => ontoggle(system.id)}
      >
        <Icon size={22} stroke={1.6} />
        <span class="label">{system.label[i18n.locale]}</span>
      </button>
      {#if listable[system.id]}
        <button
          class="more"
          aria-label="{system.label[i18n.locale]}: {t('showParts')}"
          title={t('showParts')}
          onclick={() => onlist(system.id)}
        >
          <IconChevronRight size={18} stroke={1.8} />
        </button>
      {/if}
    </div>
  {/each}
</nav>

<style>
  .rail {
    position: absolute;
    left: max(12px, env(safe-area-inset-left));
    /* Below the search field (and the body switch, when it is shown). */
    top: calc(max(12px, env(safe-area-inset-top)) + var(--below-search, 54px));
    display: flex;
    /* On short screens the chips wrap into a second column instead of scrolling. */
    flex-flow: column wrap;
    align-items: flex-start;
    gap: 4px 6px;
    max-height: calc(100% - var(--below-search, 54px) - 24px - env(safe-area-inset-top));
  }

  .chip {
    display: inline-flex;
    flex: none;
    height: 44px;
    border-radius: 22px;
    border: 1px solid transparent;
    color: var(--text-2);
    font-size: 15px;
    white-space: nowrap;
    transition: background-color 0.18s, color 0.18s, border-color 0.18s, box-shadow 0.18s;
  }

  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 0 6px 0 12px;
    border-radius: 22px 8px 8px 22px;
  }

  .toggle.alone {
    padding-right: 16px;
    border-radius: 22px;
  }

  /* Opens the list of the system's parts. */
  .more {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    border-radius: 8px 22px 22px 8px;
  }

  .chip :global(svg) {
    flex: none;
    opacity: 0.55;
    transition: opacity 0.18s;
  }

  .chip.on {
    background: var(--surface);
    border-color: var(--hairline);
    box-shadow: var(--shadow);
    color: var(--text);
    -webkit-backdrop-filter: blur(18px) saturate(1.4);
    backdrop-filter: blur(18px) saturate(1.4);
  }

  .chip.on :global(svg) {
    opacity: 1;
  }

  /* A system that is still downloading breathes until it appears. */
  .chip.busy {
    animation: breathe 1.1s ease-in-out infinite;
  }

  @keyframes breathe {
    50% {
      opacity: 0.45;
    }
  }

  @media (hover: hover) {
    .chip:not(.on):hover {
      color: var(--text);
    }

    .toggle:hover,
    .more:hover {
      background: var(--fill-hover);
    }
  }

  .toggle:active,
  .more:active {
    background: var(--fill-hover);
  }

  /* Phones: one row of chips that scrolls sideways, so the body keeps the screen. */
  @media (max-width: 700px) {
    .rail {
      left: 0;
      right: 0;
      flex-flow: row nowrap;
      gap: 6px;
      padding: 0 max(12px, env(safe-area-inset-right)) 14px max(12px, env(safe-area-inset-left));
      overflow-x: auto;
      scrollbar-width: none;
      overscroll-behavior-x: contain;
    }

    .rail::-webkit-scrollbar {
      display: none;
    }

    .chip {
      height: 40px;
      font-size: 14px;
      background: var(--surface-muted);
    }

    .toggle {
      padding-left: 10px;
    }

    .toggle.alone {
      padding-right: 14px;
    }

    .more {
      width: 34px;
    }

    /* Blur inside a scrolling row leaves a visible box behind the chips; use solid fills here. */
    .chip.on {
      background: var(--surface-solid);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
