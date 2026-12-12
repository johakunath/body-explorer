<script lang="ts">
  import IconRoute from '@tabler/icons-svelte/icons/route';
  import IconTarget from '@tabler/icons-svelte/icons/target';
  import { TOURS, type PlayMode } from '../data/play';
  import { i18n, t } from '../i18n.svelte';

  interface Props {
    onchoose: (mode: PlayMode) => void;
    onclose: () => void;
  }

  let { onchoose, onclose }: Props = $props();
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

<!-- A tap anywhere else closes the menu. -->
<button class="backdrop" aria-label={t('close')} tabindex="-1" onclick={onclose}></button>

<div class="menu surface" role="menu" aria-label={t('play')}>
  <button role="menuitem" onclick={() => onchoose({ kind: 'game' })}>
    <IconTarget size={22} stroke={1.6} />
    {t('game')}
  </button>
  <p>{t('tours')}</p>
  {#each TOURS as tour (tour.id)}
    <button role="menuitem" onclick={() => onchoose({ kind: 'tour', tour })}>
      <IconRoute size={22} stroke={1.6} />
      {tour.title[i18n.locale]}
    </button>
  {/each}
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    z-index: 3;
    cursor: default;
  }

  .menu {
    position: absolute;
    z-index: 4;
    right: max(12px, env(safe-area-inset-right));
    bottom: calc(max(12px, env(safe-area-inset-bottom)) + 58px);
    display: flex;
    flex-direction: column;
    min-width: 240px;
    padding: 6px;
    border-radius: 22px;
  }

  .menu button {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 0 16px 0 12px;
    border-radius: 16px;
    font-size: 16px;
    text-align: left;
  }

  .menu button:active {
    background: var(--fill-hover);
  }

  @media (hover: hover) {
    .menu button:hover {
      background: var(--fill-hover);
    }
  }

  p {
    margin: 8px 12px 2px;
    font-size: 13px;
    color: var(--text-2);
  }
</style>
