<script lang="ts">
  import type { SystemId } from '../data/catalogue';
  import type { SystemInfo } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    systems: SystemInfo[];
    visible: Record<string, boolean>;
    /** Systems whose models are being downloaded right now. */
    busy: Record<string, boolean>;
    ontoggle: (id: SystemId) => void;
  }

  let { systems, visible, busy, ontoggle }: Props = $props();
</script>

<nav class="rail" aria-label={t('systems')}>
  {#each systems as system (system.id)}
    {@const Icon = system.icon}
    <button
      class="chip"
      class:on={visible[system.id]}
      class:busy={busy[system.id]}
      aria-busy={busy[system.id] || undefined}
      aria-pressed={visible[system.id]}
      title={system.label[i18n.locale]}
      onclick={() => ontoggle(system.id)}
    >
      <Icon size={22} stroke={1.6} />
      <span class="label">{system.label[i18n.locale]}</span>
    </button>
  {/each}
</nav>

<style>
  .rail {
    position: absolute;
    left: max(12px, env(safe-area-inset-left));
    /* Below the search field. */
    top: calc(max(12px, env(safe-area-inset-top)) + 54px);
    display: flex;
    /* On short screens the chips wrap into a second column instead of scrolling. */
    flex-flow: column wrap;
    align-items: flex-start;
    gap: 4px 6px;
    max-height: calc(100% - 78px - env(safe-area-inset-top));
  }

  .chip {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 16px 0 12px;
    border-radius: 22px;
    border: 1px solid transparent;
    color: var(--text-2);
    font-size: 15px;
    white-space: nowrap;
    transition: background-color 0.18s, color 0.18s, border-color 0.18s, box-shadow 0.18s;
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
      background: var(--fill-hover);
      color: var(--text);
    }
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
      padding: 0 14px 0 10px;
      font-size: 14px;
      background: var(--surface-muted);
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
