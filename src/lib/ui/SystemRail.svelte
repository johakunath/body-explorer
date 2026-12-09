<script lang="ts">
  import type { SystemId } from '../data/catalogue';
  import type { SystemInfo } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    systems: SystemInfo[];
    visible: Record<string, boolean>;
    ontoggle: (id: SystemId) => void;
  }

  let { systems, visible, ontoggle }: Props = $props();
</script>

<nav class="rail" aria-label={t('systems')}>
  {#each systems as system (system.id)}
    {@const Icon = system.icon}
    <button
      class="chip"
      class:on={visible[system.id]}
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
    top: max(12px, env(safe-area-inset-top));
    display: flex;
    /* On short screens the chips wrap into a second column instead of scrolling. */
    flex-flow: column wrap;
    align-items: flex-start;
    gap: 6px;
    max-height: calc(100% - 24px - env(safe-area-inset-top));
  }

  .chip {
    display: inline-flex;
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

  @media (hover: hover) {
    .chip:not(.on):hover {
      background: var(--fill-hover);
      color: var(--text);
    }
  }

  /* Phones: icons only, so the body keeps the width. */
  @media (max-width: 700px) {
    .chip {
      width: 44px;
      padding: 0;
      justify-content: center;
    }

    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
</style>
