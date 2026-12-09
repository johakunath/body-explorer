<script lang="ts">
  import IconFocusCentered from '@tabler/icons-svelte/icons/focus-centered';
  import IconX from '@tabler/icons-svelte/icons/x';
  import type { Part } from '../data/catalogue';
  import { partSubtitle, partTitle } from '../data/names';
  import { SYSTEM_BY_ID } from '../data/systems';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    part: Part;
    onfocus: () => void;
    onclose: () => void;
  }

  let { part, onfocus, onclose }: Props = $props();

  const system = $derived(SYSTEM_BY_ID.get(part.system));
  const title = $derived(partTitle(part, i18n.locale));
  const latin = $derived(partSubtitle(part, i18n.locale));
  const meta = $derived(
    [system?.label[i18n.locale], part.side ? t(part.side) : null].filter(Boolean).join(' · '),
  );
</script>

<aside class="card surface" aria-live="polite">
  <header>
    <div class="titles">
      <h1>{title}</h1>
      {#if latin}
        <p class="latin" lang="la">{latin}</p>
      {/if}
    </div>
    <button class="icon-button close" aria-label={t('close')} onclick={onclose}>
      <IconX size={20} stroke={1.8} />
    </button>
  </header>
  <p class="meta">{meta}</p>
  <button class="action" onclick={onfocus}>
    <IconFocusCentered size={20} stroke={1.6} />
    {t('showInBody')}
  </button>
</aside>

<style>
  .card {
    position: absolute;
    right: max(12px, env(safe-area-inset-right));
    top: max(12px, env(safe-area-inset-top));
    width: min(320px, calc(100% - 24px));
    padding: 18px 12px 14px 20px;
    border-radius: 22px;
    animation: enter 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  header {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .titles {
    flex: 1;
    min-width: 0;
    padding-top: 6px;
  }

  h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }

  .latin {
    margin: 4px 0 0;
    font-size: 15px;
    font-style: italic;
    color: var(--text-2);
  }

  .close {
    flex: none;
    margin-top: -6px;
  }

  .meta {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--text-2);
  }

  .action {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    margin: 10px 0 0 -10px;
    padding: 0 14px 0 10px;
    border-radius: 22px;
    font-size: 15px;
    color: var(--accent);
    transition: background-color 0.15s;
  }

  .action:active {
    background: var(--fill-hover);
  }

  @media (hover: hover) {
    .action:hover {
      background: var(--fill-hover);
    }
  }

  @keyframes enter {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
  }

  /* Phones: the card becomes a sheet along the bottom edge. */
  @media (max-width: 700px) {
    .card {
      top: auto;
      left: 12px;
      right: 12px;
      bottom: calc(max(12px, env(safe-area-inset-bottom)) + 56px);
      width: auto;
    }

    @keyframes enter {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
  }
</style>
