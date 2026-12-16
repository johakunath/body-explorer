<script lang="ts">
  import IconChevronDown from '@tabler/icons-svelte/icons/chevron-down';
  import IconChevronUp from '@tabler/icons-svelte/icons/chevron-up';
  import IconFocusCentered from '@tabler/icons-svelte/icons/focus-centered';
  import IconShare from '@tabler/icons-svelte/icons/share';
  import IconStackFront from '@tabler/icons-svelte/icons/stack-front';
  import IconX from '@tabler/icons-svelte/icons/x';
  import type { Part } from '../data/catalogue';
  import { partSubtitle, partTitle } from '../data/names';
  import { SYSTEM_BY_ID } from '../data/systems';
  import { textFor } from '../data/texts';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    part: Part;
    /** The rest of the body is faded while a part is selected. */
    focusMode: boolean;
    /** The longer text for adults is unfolded. */
    moreText: boolean;
    onmoretext: (on: boolean) => void;
    onfocus: () => void;
    onfocusmode: (on: boolean) => void;
    onshare: () => void;
    onclose: () => void;
  }

  let { part, focusMode, moreText, onmoretext, onfocus, onfocusmode, onshare, onclose }: Props = $props();

  const system = $derived(SYSTEM_BY_ID.get(part.system));
  const title = $derived(partTitle(part, i18n.language));
  const subtitle = $derived(partSubtitle(part, i18n.language));
  const text = $derived(textFor(part.id));
  const meta = $derived(
    [system?.label[i18n.locale], part.side ? t(part.side) : null].filter(Boolean).join(' · '),
  );
</script>

<aside class="card surface" aria-live="polite">
  <header>
    <div class="titles">
      <h1 lang={i18n.language === 'la' ? 'la' : undefined}>{title}</h1>
      {#if subtitle}
        <p class="subtitle" class:latin={i18n.language !== 'la'} lang={i18n.language === 'la' ? undefined : 'la'}>{subtitle}</p>
      {/if}
    </div>
    <button class="icon-button close" aria-label={t('share')} title={t('share')} onclick={onshare}>
      <IconShare size={20} stroke={1.6} />
    </button>
    <button class="icon-button close" aria-label={t('close')} onclick={onclose}>
      <IconX size={20} stroke={1.8} />
    </button>
  </header>
  <p class="meta">{meta}</p>
  {#if text}
    <div class="text">
      <p>{text.kids[i18n.locale]}</p>
      {#if moreText}
        <p class="more" id="part-more">{text.adults[i18n.locale]}</p>
      {/if}
    </div>
    <button class="action toggle" aria-expanded={moreText} aria-controls="part-more" onclick={() => onmoretext(!moreText)}>
      {#if moreText}
        <IconChevronUp size={20} stroke={1.6} />
        {t('lessText')}
      {:else}
        <IconChevronDown size={20} stroke={1.6} />
        {t('moreText')}
      {/if}
    </button>
  {/if}
  <div class="actions">
    <button class="action" onclick={onfocus}>
      <IconFocusCentered size={20} stroke={1.6} />
      {t('showInBody')}
    </button>
    <button class="action" class:on={focusMode} aria-pressed={focusMode} onclick={() => onfocusmode(!focusMode)}>
      <IconStackFront size={20} stroke={1.6} />
      {t('focusMode')}
    </button>
  </div>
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

  .subtitle {
    margin: 4px 0 0;
    font-size: 15px;
    color: var(--text-2);
  }

  .latin {
    font-style: italic;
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

  .text {
    /* A long text scrolls inside the card instead of pushing it off the screen. */
    max-height: 38vh;
    margin: 12px 8px 0 0;
    overflow-y: auto;
    font-size: 15px;
    line-height: 1.45;
    -webkit-user-select: text;
    user-select: text;
  }

  .text p {
    margin: 0;
  }

  .text .more {
    margin-top: 8px;
    color: var(--text-2);
  }

  .toggle {
    margin: 4px 0 0 -10px;
  }

  .action {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 0 14px 0 10px;
    border-radius: 22px;
    font-size: 15px;
    color: var(--accent);
    transition: background-color 0.15s;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    margin: 6px 0 0 -10px;
  }

  .action.on {
    background: var(--fill-hover);
    font-weight: 600;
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
