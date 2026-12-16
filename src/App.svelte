<script lang="ts">
  import { onMount } from 'svelte';
  import IconFocusCentered from '@tabler/icons-svelte/icons/focus-centered';
  import IconInfoCircle from '@tabler/icons-svelte/icons/info-circle';
  import IconTarget from '@tabler/icons-svelte/icons/target';
  import { inBody, loadCatalogue, type Body, type Part, type SystemId } from './lib/data/catalogue';
  import { partTitle } from './lib/data/names';
  import { linkToPart, partFromHash } from './lib/data/partLinks';
  import type { PlayMode } from './lib/data/play';
  import { SYSTEM_BY_ID, SYSTEMS } from './lib/data/systems';
  import { i18n, nextLanguage, setLanguage, switchLanguageLabel, t } from './lib/i18n.svelte';
  import AboutSheet from './lib/ui/AboutSheet.svelte';
  import BodySwitch from './lib/ui/BodySwitch.svelte';
  import { FEMALE_BODY } from './lib/data/features';
  import PartCard from './lib/ui/PartCard.svelte';
  import PartList from './lib/ui/PartList.svelte';
  import PlayBar, { type PlayApi } from './lib/ui/PlayBar.svelte';
  import PlayMenu from './lib/ui/PlayMenu.svelte';
  import SearchBox from './lib/ui/SearchBox.svelte';
  import SystemRail from './lib/ui/SystemRail.svelte';
  import { Viewer } from './lib/viewer/Viewer';

  const MODELS_URL = `${import.meta.env.BASE_URL}models/`;
  const BODY_KEY = 'body-explorer.body';

  // The switch takes a row under the search field; the panels below move down by it.
  if (FEMALE_BODY) document.documentElement.style.setProperty('--below-search', '100px');

  function storedBody(): Body {
    if (!FEMALE_BODY) return 'male';
    try {
      return localStorage.getItem(BODY_KEY) === 'female' ? 'female' : 'male';
    } catch {
      return 'male'; // Storage can be unavailable (private mode).
    }
  }

  let canvas: HTMLCanvasElement;
  let viewer: Viewer | undefined;

  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let progress = $state(0);
  /** Every part of both bodies. */
  let allParts = $state.raw(new Map<string, Part>());
  /** The body on screen: male or female. */
  let body = $state<Body>(storedBody());
  let bodyBusy = $state(false);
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
  /** Fade the rest of the body while a part is selected. */
  let focusMode = $state(false);
  /** The longer text for adults is unfolded in the part card; stays that way from part to part. */
  let moreText = $state(false);
  let playMenuOpen = $state(false);
  /** The running game or tour. */
  let play = $state.raw<PlayMode | null>(null);
  let playBar = $state<PlayBar>();
  /** What the game or tour found when it started, to put back when it ends. */
  let beforePlay: { visible: Record<string, boolean>; hidden: Record<string, boolean>; focusMode: boolean } | null = null;
  let notice = $state<string | null>(null);
  let noticeTimer = 0;

  /** The parts of the body on screen. */
  const parts = $derived(new Map([...allParts].filter(([, part]) => inBody(part, body))));
  /**
   * What the search offers: the body on screen, and what only the other body
   * has (choosing that switches over). Parts with a twin are left to the twin.
   */
  const searchable = $derived(new Map([...allParts].filter(([, part]) => inBody(part, body) || !part.twin)));
  const selected = $derived(selectedId ? (parts.get(selectedId) ?? null) : null);
  // Only offer systems that actually have parts in the body on screen.
  const bodySystems = $derived(new Set([...parts.values()].map((part) => part.system)));
  const systems = $derived(SYSTEMS.filter((s) => s.id in visible && bodySystems.has(s.id)));
  const listSystem = $derived(listId ? (SYSTEM_BY_ID.get(listId) ?? null) : null);
  const listParts = $derived(listId ? [...parts.values()].filter((p) => p.system === listId) : []);

  async function start() {
    if (!viewer) return;
    status = 'loading';
    progress = 0;
    try {
      const catalogue = await loadCatalogue(MODELS_URL, FEMALE_BODY);
      const present = new Set(catalogue.parts.map((p) => p.system));
      const shown = SYSTEMS.filter((s) => s.initiallyVisible && present.has(s.id)).map((s) => s.id);
      await viewer.load(MODELS_URL, catalogue, shown, (fraction) => (progress = fraction), body);
      allParts = new Map(catalogue.parts.map((p) => [p.id, p]));
      visible = Object.fromEntries([...present].map((id) => [id, shown.includes(id)]));
      const shells = new Set(catalogue.files.filter((f) => f.shell).map((f) => f.id));
      listable = Object.fromEntries(catalogue.parts.filter((p) => !shells.has(p.file)).map((p) => [p.system, true]));
      busy = {};
      hidden = {};
      listId = null;
      play = null;
      beforePlay = null;
      status = 'ready';
      openLinkedPart();
    } catch (error) {
      console.error(error);
      status = 'error';
    }
  }

  function select(id: string | null, extra: string[] = []) {
    selectedId = id;
    viewer?.select(id, extra);
    // Keep the address in step, so it can be shared or bookmarked as it is.
    if (!play) history.replaceState(null, '', id ? `#${encodeURIComponent(id)}` : location.pathname + location.search);
  }

  function setFocusMode(on: boolean) {
    focusMode = on;
    viewer?.setFocusMode(on);
  }

  /** Open the part named after the `#` of the address, if there is one. */
  function openLinkedPart() {
    if (play) return;
    const id = partFromHash(location.hash, allParts);
    if (id) void reveal(id);
    // Going back to the plain address closes the card again.
    else if (!location.hash && selectedId) select(null);
  }

  async function share() {
    if (!selected) return;
    const url = linkToPart(selected.id, location);
    try {
      if (navigator.share) await navigator.share({ title: partTitle(selected, i18n.language), url });
      else {
        await navigator.clipboard.writeText(url);
        say(t('linkCopied'));
      }
    } catch {
      // Sharing was cancelled, or the clipboard is not available; the address bar still has the link.
    }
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

  let bodyRun = 0;

  /** What the body on screen does not have cannot stay selected; a twin takes its place. */
  function keepSelectionInBody() {
    if (selected === null && selectedId) select(allParts.get(selectedId)?.twin ?? null);
  }

  /** Show the male or the female body. The other body's parts may have to be downloaded first. */
  async function setBody(next: Body) {
    if (!viewer || next === body) return;
    const run = ++bodyRun;
    const previous = body;
    body = next;
    keepSelectionInBody();
    for (const system of SYSTEMS) {
      if (visible[system.id] && !bodySystems.has(system.id)) void setSystem(system.id, false);
    }
    if (listId && !bodySystems.has(listId)) listId = null;
    bodyBusy = true;
    try {
      await viewer.setBody(next);
      // A later switch overtook this one; its outcome is the one that counts.
      if (run !== bodyRun) return;
      // The old body could still be tapped while the new one was downloading.
      keepSelectionInBody();
      try {
        localStorage.setItem(BODY_KEY, next);
      } catch {
        // Not persisted; the choice still holds for this visit.
      }
    } catch (error) {
      console.error(error);
      if (run === bodyRun) {
        body = previous;
        keepSelectionInBody();
        say(t('systemLoadError'));
      }
    } finally {
      if (run === bodyRun) bodyBusy = false;
    }
  }

  let revealRun = 0;

  /**
   * Bring a part on screen: switch its system on if needed, select it and fly to it.
   * `extra` parts are highlighted and framed together with it.
   */
  async function reveal(id: string, extra: string[] = []) {
    const wanted = allParts.get(id);
    if (!wanted || !viewer) return;
    const run = ++revealRun;
    if (!inBody(wanted, body)) {
      // The other body has this part: show its twin here, or switch over if there is none.
      if (wanted.twin) id = wanted.twin;
      else {
        if (play) return;
        await setBody(wanted.body!);
        if (run !== revealRun || !parts.has(id)) return;
      }
    }
    const ids = [id, ...extra].filter((partId) => parts.has(partId));
    if (!parts.has(id)) return;
    for (const system of new Set(ids.map((partId) => parts.get(partId)!.system))) {
      if (!visible[system]) {
        await setSystem(system, true);
      } else {
        // The system may have been switched on a moment ago and still be downloading.
        // Wait for it, so the part exists when it is highlighted.
        try {
          await viewer.setSystemVisible(system, true);
        } catch {
          return; // setSystem reports the failed download.
        }
      }
      // Skip if the system went off again, or a later choice overtook this one.
      if (run !== revealRun || !visible[system]) return;
    }
    const off = ids.filter((partId) => hidden[partId]);
    if (off.length) setPartsVisible(off, true);
    select(id, ids.slice(1));
    viewer.focus(ids);
  }

  /** What the game and the tours may do to the body. */
  const playApi: PlayApi = {
    // Nothing a game or tour still has under way may change the body once it has ended.
    show: async (ids) => {
      if (play) await reveal(ids[0], ids.slice(1));
    },
    clear: () => {
      revealRun++;
      select(null);
    },
    unhide: (ids) => {
      const off = ids.filter((id) => hidden[id]);
      if (off.length) setPartsVisible(off, true);
    },
    setSystem: async (id, on) => {
      if (play && id in visible && visible[id] !== on) await setSystem(id, on);
    },
    setFocusMode,
    resetView: () => viewer?.resetView(),
  };

  function startPlay(mode: PlayMode) {
    playMenuOpen = false;
    beforePlay ??= { visible: { ...visible }, hidden: { ...hidden }, focusMode };
    // Whatever was selected, or still on its way, belongs to what came before.
    revealRun++;
    select(null);
    listId = null;
    play = mode;
  }

  /** End the game or tour and put the body back the way it was. */
  function stopPlay() {
    play = null;
    revealRun++;
    select(null);
    if (!beforePlay) return;
    setFocusMode(beforePlay.focusMode);
    for (const [id, on] of Object.entries(beforePlay.visible)) {
      if (visible[id] !== on) void setSystem(id as SystemId, on);
    }
    const hideAgain = Object.keys(beforePlay.hidden).filter((id) => beforePlay!.hidden[id] && !hidden[id]);
    if (hideAgain.length) setPartsVisible(hideAgain, false);
    viewer?.resetView();
    beforePlay = null;
  }

  /** A tap on the body. The game judges it; a tour ignores it. */
  function onPick(id: string | null) {
    if (!play) select(id);
    else if (play.kind === 'game') playBar?.pick(id);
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
    viewer.onPick = onPick;
    viewer.setFocusMode(focusMode);
    window.addEventListener('hashchange', openLinkedPart);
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
      setFocusMode,
      startPlay,
      setBody,
    };

    return () => {
      darkQuery.removeEventListener('change', onScheme);
      window.removeEventListener('hashchange', openLinkedPart);
      viewer?.dispose();
    };
  });
</script>

<canvas bind:this={canvas} aria-label="3D"></canvas>

{#if status === 'ready'}
  <SearchBox parts={searchable} onselect={reveal} />
  {#if FEMALE_BODY}
    <BodySwitch {body} busy={bodyBusy} disabled={play !== null} onchange={setBody} />
  {/if}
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

  {#if play}
    {#key play}
      <PlayBar bind:this={playBar} mode={play} {parts} api={playApi} onclose={stopPlay} />
    {/key}
  {:else if selected}
    {#key selected.id}
      <PartCard
        part={selected}
        {focusMode}
        {moreText}
        onmoretext={(on) => (moreText = on)}
        onfocus={() => viewer?.focus(selected.id)}
        onfocusmode={setFocusMode}
        onshare={share}
        onclose={() => select(null)}
      />
    {/key}
  {/if}

  {#if playMenuOpen}
    <PlayMenu onchoose={startPlay} onclose={() => (playMenuOpen = false)} />
  {/if}

  <div class="controls surface">
    <button
      class="icon-button"
      aria-label={t('play')}
      title={t('play')}
      aria-haspopup="menu"
      aria-expanded={playMenuOpen}
      onclick={() => (playMenuOpen = !playMenuOpen)}
    >
      <IconTarget size={22} stroke={1.6} />
    </button>
    <button class="icon-button" aria-label={t('resetView')} title={t('resetView')} onclick={() => viewer?.resetView()}>
      <IconFocusCentered size={22} stroke={1.6} />
    </button>
    <button
      class="icon-button language"
      aria-label={switchLanguageLabel()}
      title={switchLanguageLabel()}
      onclick={() => setLanguage(nextLanguage())}
    >
      {i18n.language.toUpperCase()}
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
