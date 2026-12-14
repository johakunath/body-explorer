<script lang="ts">
  import type { Body } from '../data/catalogue';
  import { t } from '../i18n.svelte';

  interface Props {
    body: Body;
    /** The other body is being downloaded right now. */
    busy: boolean;
    disabled: boolean;
    onchange: (body: Body) => void;
  }

  let { body, busy, disabled, onchange }: Props = $props();

  const OPTIONS = [
    { id: 'male', label: 'bodyMale', preview: false },
    // The female body is still being built: it works, but is shown muted.
    { id: 'female', label: 'bodyFemale', preview: true },
  ] as const;
</script>

<div class="switch surface" class:busy role="radiogroup" aria-label={t('bodyChoose')}>
  {#each OPTIONS as option (option.id)}
    <button
      role="radio"
      class:preview={option.preview}
      aria-checked={body === option.id}
      title={option.preview ? t('bodyPreview') : undefined}
      {disabled}
      onclick={() => onchange(option.id)}
    >
      {t(option.label)}
    </button>
  {/each}
</div>

<style>
  .switch {
    position: absolute;
    z-index: 1;
    left: max(12px, env(safe-area-inset-left));
    /* Between the search field and the system buttons. */
    top: calc(max(12px, env(safe-area-inset-top)) + 52px);
    display: flex;
    height: 40px;
    padding: 3px;
    border-radius: 20px;
  }

  button {
    min-width: 68px;
    padding: 0 14px;
    border-radius: 17px;
    color: var(--text-2);
    font-size: 15px;
    transition: background-color 0.18s, color 0.18s;
  }

  button[aria-checked='true'] {
    background: var(--accent);
    color: var(--surface-solid);
    font-weight: 600;
  }

  /* Still in development: paler when off, grey instead of the accent colour when on. */
  button.preview {
    color: color-mix(in srgb, var(--text-2) 60%, transparent);
  }

  button.preview[aria-checked='true'] {
    background: var(--text-2);
    color: var(--surface-solid);
  }

  button:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .busy button[aria-checked='true'] {
    animation: pulse 1s ease-in-out infinite;
  }

  @keyframes pulse {
    50% {
      opacity: 0.55;
    }
  }

  @media (hover: hover) {
    button:not(:disabled):not([aria-checked='true']):hover {
      background: var(--fill-hover);
      color: var(--text);
    }
  }
</style>
