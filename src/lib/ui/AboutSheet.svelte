<script lang="ts">
  import { FEMALE_BODY } from '../data/features';
  import IconX from '@tabler/icons-svelte/icons/x';
  import { LINKS } from '../data/links';
  import { t } from '../i18n.svelte';

  interface Props {
    onclose: () => void;
  }

  let { onclose }: Props = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    dialog.showModal();
  });

  function onBackdropClick(event: MouseEvent) {
    if (event.target === dialog) dialog.close();
  }
</script>

<dialog bind:this={dialog} class="surface" onclose={onclose} onclick={onBackdropClick} aria-labelledby="about-title">
  <div class="content">
    <header>
      <h1 id="about-title">Body Explorer</h1>
      <button class="icon-button" aria-label={t('close')} onclick={() => dialog.close()}>
        <IconX size={20} stroke={1.8} />
      </button>
    </header>
    <p>{t('aboutIntro')}</p>

    <h2>{t('aboutModels')}</h2>
    <p>{t('aboutModelsText')}</p>
    <p class="links">
      <a href={LINKS.zAnatomy} target="_blank" rel="noopener">Z-Anatomy</a>
      <a href={LINKS.bodyParts3d} target="_blank" rel="noopener">BodyParts3D</a>
      <a href={LINKS.ccBySa} target="_blank" rel="noopener">CC BY-SA 4.0</a>
    </p>

    {#if FEMALE_BODY}
      <h2>{t('aboutFemale')}</h2>
      <p>{t('aboutFemaleText')}</p>
      <p class="links">
        <a href={LINKS.humanReferenceAtlas} target="_blank" rel="noopener">Human Reference Atlas</a>
        <a href={LINKS.ccBy} target="_blank" rel="noopener">CC BY 4.0</a>
      </p>
    {/if}

    <h2>{t('aboutNames')}</h2>
    <p>{t('aboutNamesText')}</p>

    <h2>{t('aboutCode')}</h2>
    <p>{t('aboutCodeText')}</p>
    <p class="links">
      <a href={LINKS.repository} target="_blank" rel="noopener">GitHub</a>
    </p>

    <p class="disclaimer">{t('aboutDisclaimer')}</p>
  </div>
</dialog>

<style>
  dialog {
    width: min(480px, calc(100% - 24px));
    max-height: calc(100% - 24px);
    padding: 0;
    border-radius: 24px;
    color: var(--text);
    background: var(--surface-solid);
    -webkit-user-select: text;
    user-select: text;
  }

  dialog::backdrop {
    background: rgba(0, 0, 0, 0.32);
  }

  .content {
    padding: 20px 16px 24px 24px;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  h2 {
    margin: 20px 0 4px;
    font-size: 15px;
    font-weight: 600;
  }

  p {
    margin: 6px 8px 0 0;
    font-size: 15px;
    color: var(--text-2);
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }

  a {
    color: var(--accent);
    text-decoration: none;
    padding: 6px 0;
  }

  .disclaimer {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--hairline);
    font-size: 14px;
  }
</style>
