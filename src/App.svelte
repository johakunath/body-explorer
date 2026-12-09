<script lang="ts">
  import { onMount } from 'svelte';
  import IconFocusCentered from '@tabler/icons-svelte/icons/focus-centered';
  import IconInfoCircle from '@tabler/icons-svelte/icons/info-circle';
  import { loadCatalogue, type Part, type SystemId } from './lib/data/catalogue';
  import { SYSTEM_BY_ID, SYSTEMS } from './lib/data/systems';
  import { i18n, setLocale, t } from './lib/i18n.svelte';
  import AboutSheet from './lib/ui/AboutSheet.svelte';
  import PartCard from './lib/ui/PartCard.svelte';
  import PartList from './lib/ui/PartList.svelte';
  import SearchBox from './lib/ui/SearchBox.svelte';
  import SystemRail from './lib/ui/SystemRail.svelte';
  import { Viewer } from './lib/viewer/Viewer';

  const MODELS_URL = `${import.meta.env.BASE_URL}models/`;

  let canvas: HTMLCanvasElement;
  let viewer: Viewer | undefined;

  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let progress = $state(0);
  let parts = $state.raw(new Map<string, Part>());
  let visible = $state<Record<string, boolean>>({});
  let busy = $state<Record<string, boolean>>({});
  /** Parts hidden one by one in a system's list. */
  let hidden = $state<Record<string, boolean>>({});
  /** Systems whose parts can be tapped, and therefore listed. */
  let listable = $state.raw<Record<string, boolean>>({});
  /** The system whose list of parts is open. */
  let listId = $state<SystemId | null>(null);
  let selectedId = $state<string | null>(null);
  let aboutOpen = $state(false);
  let notice = $state<string | null>(null);
  let noticeTimer = 0;

  const selected = $derived(selectedId ? (parts.get(selectedId) ?? null) : null);
  // Only offer systems that actually have parts in the catalogue.
  const systems = $derived(SYSTEMS.filter((s) => s.id in visible));
  const listSystem = $derived(listId ? (SYSTEM_BY_ID.get(listId) ?? null) : null);
  const listParts = $derived(listId ? [...parts.values()].filter((p) => p.system === listId) : []);

  async function start() {
    if (!viewer) return;
    status = 'loading';
    progress = 0;
    try {
      const catalogue = await loadCatalogue(MODELS_URL);
      const present = new Set(catalogue.parts.map((p) => p.system));
      const shown = SYSTEMS.filter((s) => s.initiallyVisible && present.has(s.id)).map((s) => s.id);
      await viewer.load(MODELS_URL, catalogue, shown, (fraction) => (progress = fraction));
      parts = new Map(catalogue.parts.map((p) => [p.id, p]));
      visible = Object.fromEntries([...present].map((id) => [id, shown.includes(id)]));
      const shells = new Set(catalogue.files.filter((f) => f.shell).map((f) => f.id));
      listable = Object.fromEntries(catalogue.parts.filter((p) => !shells.has(p.file)).map((p) => [p.system, true]));
      busy = {};
      hidden = {};
      listId = null;
      status = 'ready';
    } catch (error) {
      console.error(error);
      status = 'error';
    }
  }

  function select(id: string | null) {
    selectedId = id;
    viewer?.select(id);
  }

  function say(message: string) {
    notice = message;
    clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => (notice = null), 5000);
  }

  /** Show or hide a system. Showing may have to download it first. */
  async function setSystem(id: SystemId, on: boolean) {
    if (!viewer) return;
    visible[id] = on;
    if (!on) {
      void viewer.setSystemVisible(id, false);
      if (selected?.system === id) select(null);
      if (listId === id) listId = null;
      return;
    }
    busy[id] = true;
    try {
      await viewer.setSystemVisible(id, true);
    } catch (error) {
      console.error(error);
      visible[id] = false;
      say(t('systemLoadError'));
    } finally {
      busy[id] = false;
    }
  }

  let revealRun = 0;

  /** Bring a part on screen: switch its system on if needed, select it and fly to it. */
  async function reveal(id: string) {
    const part = parts.get(id);
    if (!part || !viewer) return;
    const run = ++revealRun;
    if (!visible[part.system]) {
      await setSystem(part.system, true);
    } else {
      // The system may have been switched on a moment ago and still be downloading.
      // Wait for it, so the part exists when it is highlighted.
      try {
        await viewer.setSystemVisible(part.system, true);
      } catch {
        return; // setSystem reports the failed download.
      }
    }
    // Skip if the system went off again, or a later choice overtook this one.
    if (run !== revealRun || !visible[part.system]) return;
    if (hidden[id]) setPartsVisible([id], true);
    select(id);
    viewer.focus(id);
  }

  /** Hide or show single parts of a system that stays switched on. */
  function setPartsVisible(ids: string[], show: boolean) {
    for (const id of ids) hidden[id] = !show;
    viewer?.setPartsVisible(ids, show);
    if (!show && selectedId && ids.includes(selectedId)) select(null);
  }

  /** Open the list of a system's parts; the system is switched on for it. */
  async function openList(id: SystemId) {
    listId = id;
    if (visible[id]) return;
    await setSystem(id, true);
    if (!visible[id] && listId === id) listId = null;
  }

  onMount(() => {
    document.documentElement.lang = i18n.locale;
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    viewer = new Viewer(canvas, darkQuery.matches);
    viewer.onPick = select;
    const onScheme = (event: MediaQueryListEvent) => viewer?.setDark(event.matches);
    darkQuery.addEventListener('change', onScheme);
    void start();

    // Lets the screenshot script and browser tests drive the scene.
    (window as unknown as { bodyExplorer: unknown }).bodyExplorer = {
      viewer,
      select,
      reveal,
      setSystem,
      setPartsVisible,
      openList,
    };

    return () => {
      darkQuery.removeEventListener('change', onScheme);
      viewer?.dispose();
    };
  });
</script>

<canvas bind:this={canvas} aria-label="3D"></canvas>

{#if status === 'ready'}
  <SearchBox {parts} onselect={reveal} />
  {#if listSystem}
    {#key listSystem.id}
      <PartList
        system={listSystem}
        parts={listParts}
        {hidden}
        {selectedId}
        busy={busy[listSystem.id] ?? false}
        onreveal={reveal}
        onsetvisible={setPartsVisible}
        onclose={() => (listId = null)}
      />
    {/key}
  {:else}
    <SystemRail
      {systems}
      {visible}
      {busy}
      {listable}
      ontoggle={(id) => setSystem(id, !visible[id])}
      onlist={openList}
    />
  {/if}

  {#if selected}
    {#key selected.id}
      <PartCard part={selected} onfocus={() => viewer?.focus(selected.id)} onclose={() => select(null)} />
    {/key}
  {/if}

  <div class="controls surface">
    <button class="icon-button" aria-label={t('resetView')} title={t('resetView')} onclick={() => viewer?.resetView()}>
      <IconFocusCentered size={22} stroke={1.6} />
    </button>
    <button
      class="icon-button language"
      aria-label={t('switchLanguage')}
      title={t('switchLanguage')}
      onclick={() => setLocale(i18n.locale === 'de' ? 'en' : 'de')}
    >
      {i18n.locale.toUpperCase()}
    </button>
    <button class="icon-button" aria-label={t('about')} title={t('about')} onclick={() => (aboutOpen = true)}>
      <IconInfoCircle size={22} stroke={1.6} />
    </button>
  </div>
{:else}
  <div class="status" role="status">
    {#if status === 'loading'}
      <p>{t('loading')}</p>
      <div class="bar" aria-hidden="true"><div style:width="{Math.round(progress * 100)}%"></div></div>
    {:else}
      <p>{t('loadError')}</p>
      <button class="retry surface" onclick={start}>{t('retry')}</button>
    {/if}
  </div>
{/if}

{#if notice}
  <p class="notice surface" role="alert">{notice}</p>
{/if}

{#if aboutOpen}
  <AboutSheet onclose={() => (aboutOpen = false)} />
{/if}

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
    outline: none;
  }

  .controls {
    position: absolute;
    right: max(12px, env(safe-area-inset-right));
    bottom: max(12px, env(safe-area-inset-bottom));
    display: flex;
    padding: 2px;
    border-radius: 24px;
  }

  .notice {
    position: absolute;
    left: 50%;
    bottom: max(16px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    max-width: calc(100% - 140px);
    margin: 0;
    padding: 10px 18px;
    border-radius: 20px;
    font-size: 14px;
    text-align: center;
  }

  .language {
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .status {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    color: var(--text-2);
    font-size: 15px;
    pointer-events: none;
  }

  .status p {
    margin: 0;
  }

  .bar {
    width: 160px;
    height: 3px;
    border-radius: 2px;
    background: var(--hairline);
    overflow: hidden;
  }

  .bar div {
    height: 100%;
    border-radius: 2px;
    background: var(--text-2);
    transition: width 0.2s;
  }

  .retry {
    pointer-events: auto;
    height: 44px;
    padding: 0 20px;
    border-radius: 22px;
    color: var(--text);
  }
</style>
