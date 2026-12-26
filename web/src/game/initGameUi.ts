import type {
  DriveTelemetry,
  LandmarkTeleportItem,
  NavigationHudState,
  WeatherKind,
} from '../core/worldInterfaces.ts';
import {
  CONTROLS_CARD_DISMISSED_KEY,
  SettingsStore,
  type GameSettings,
} from '../settings/index.ts';
import { createCreditsModal } from '../ui/creditsModal.ts';
import { createSettingsModal } from '../ui/settingsModal.ts';
import { createSpeedHud } from '../ui/speedHud.ts';
import './gameFlow.css';
import { STRINGS_EN } from './strings.en.ts';
import { shouldBypassTitleScreen } from './urlFlags.ts';

export interface GameUiContext {
  readonly container?: HTMLElement;
  readonly settingsStore?: SettingsStore;
  readonly bypassTitle?: boolean;
  readonly issueReportUrl?: string | null;
  readonly onPlay?: () => void;
  readonly onResume?: () => void;
  readonly onQuitToTitle?: () => void;
  readonly onRespawn?: () => void;
  readonly onTeleportLandmark?: (landmark: LandmarkTeleportItem) => void;
  readonly onSettingsChanged?: (settings: GameSettings) => void;
  readonly onRequestPointerLock?: () => void;
}

export interface DetailedLoadingProgress {
  readonly stage: string;
  readonly percent: number;
  readonly detail: string;
  readonly readyToStart: boolean;
}

export interface GameUiHandle {
  readonly settingsStore: SettingsStore;
  setLoadingProgress(loadedTiles: number, totalTiles?: number, ready?: boolean): void;
  setDetailedLoadingProgress(info: DetailedLoadingProgress): void;
  setMeasuredFps?(fps: number | null): void;
  setNavigationState(nav: NavigationHudState): void;
  setLandmarks(landmarks: readonly LandmarkTeleportItem[]): void;
  setTelemetry(telemetry: DriveTelemetry): void;
  setClockTime(hour: number): void;
  setWeatherKind(kind: WeatherKind): void;
  setPointerLockLost(lost: boolean): void;
  openSettings(): void;
  openCredits(): void;
  togglePause(): void;
  setPaused(paused: boolean): void;
  isPaused(): boolean;
  showTitleScreen(): void;
  hideLoadingScreen(): void;
  dispose(): void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target.isContentEditable;
}

function readControlsDismissed(): boolean {
  try {
    return window.localStorage.getItem(CONTROLS_CARD_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeControlsDismissed(): void {
  try {
    window.localStorage.setItem(CONTROLS_CARD_DISMISSED_KEY, '1');
  } catch {
    // Ignore privacy/storage errors
  }
}

/**
 * Full Bambaiya Drive UI shell in plain TypeScript + DOM/CSS:
 * - Loading screen with real tile progress + rotating Mumbai Hinglish tips
 * - Title screen (Play, Settings, Credits, optional issue report link slot)
 * - Pause menu (Esc: Resume, Settings, Respawn, Teleport to Landmark, Quit to Title)
 * - First-run dismissible controls card (persisted in localStorage)
 * - Graceful pointer-lock loss toast
 * - Upgraded bottom-right HUD (km/h, gear-less TAXI, place/road, clock, weather, nav ETA)
 * - Settings modal (volumes, quality, camera, clock/monsoon, reduceFlashes, key remapper)
 * - Credits modal (generated from data/SOURCES.yaml)
 */
export function initGameUi(ctx: GameUiContext = {}): GameUiHandle {
  const host = ctx.container ?? document.body;
  const settingsStore = ctx.settingsStore ?? new SettingsStore();
  const bypassTitle =
    ctx.bypassTitle ??
    (typeof window !== 'undefined' ? shouldBypassTitleScreen(window.location.search) : false);

  const root = document.createElement('div');
  root.className = 'bd-ui-root';
  host.appendChild(root);

  // HUD
  const hud = createSpeedHud(root);

  // Modals
  const settingsModal = createSettingsModal(root, settingsStore);
  const creditsModal = createCreditsModal(root, { issueReportUrl: ctx.issueReportUrl ?? null });

  // Loading screen
  const loadingOverlay = document.createElement('div');
  loadingOverlay.className = bypassTitle ? 'bd-loading-overlay is-hidden' : 'bd-loading-overlay';
  loadingOverlay.dataset.testid = 'loading-screen';
  const loadKicker = document.createElement('div');
  loadKicker.className = 'bd-brand-kicker';
  loadKicker.textContent = STRINGS_EN.app.title;
  const loadHeading = document.createElement('h1');
  loadHeading.className = 'bd-loading-title';
  loadHeading.textContent = STRINGS_EN.loading.heading;
  const stageRow = document.createElement('div');
  stageRow.className = 'bd-loading-stage-row';
  stageRow.dataset.testid = 'loading-stages';
  const stagePills = STRINGS_EN.loading.stages.map((label, idx) => {
    const pill = document.createElement('span');
    pill.className = idx === 0 ? 'bd-loading-stage-pill is-active' : 'bd-loading-stage-pill';
    pill.dataset.stage = label;
    pill.textContent = label;
    stageRow.appendChild(pill);
    return pill;
  });
  const barWrap = document.createElement('div');
  barWrap.className = 'bd-loading-bar-wrap';
  barWrap.setAttribute('role', 'progressbar');
  barWrap.setAttribute('aria-valuemin', '0');
  barWrap.setAttribute('aria-valuemax', '100');
  barWrap.setAttribute('aria-valuenow', '0');
  const barFill = document.createElement('div');
  barFill.className = 'bd-loading-bar-fill';
  barWrap.appendChild(barFill);
  const loadPct = document.createElement('div');
  loadPct.className = 'bd-loading-percent';
  loadPct.dataset.testid = 'loading-percent';
  loadPct.textContent = '0%';
  const loadMeta = document.createElement('div');
  loadMeta.className = 'bd-loading-meta';
  loadMeta.dataset.testid = 'loading-detail';
  loadMeta.textContent = STRINGS_EN.loading.tilesLabel(0, 0);
  const loadStartBtn = document.createElement('button');
  loadStartBtn.type = 'button';
  loadStartBtn.className = 'bd-btn bd-btn-primary bd-loading-start-btn';
  loadStartBtn.dataset.testid = 'loading-start';
  loadStartBtn.textContent = STRINGS_EN.loading.pressToStart;
  loadStartBtn.disabled = true;
  loadStartBtn.setAttribute('aria-disabled', 'true');
  const loadTip = document.createElement('div');
  loadTip.className = 'bd-loading-tip';
  loadTip.dataset.testid = 'loading-tip';
  let tipIndex = 0;
  loadTip.textContent = STRINGS_EN.loading.tips[0] ?? '';
  loadingOverlay.append(
    loadKicker,
    loadHeading,
    stageRow,
    barWrap,
    loadPct,
    loadMeta,
    loadStartBtn,
    loadTip,
  );

  // Title screen
  const titleOverlay = document.createElement('div');
  titleOverlay.className = 'bd-title-overlay is-hidden';
  titleOverlay.dataset.testid = 'title-screen';
  const titleCard = document.createElement('div');
  titleCard.className = 'bd-title-card';
  const titleHeading = document.createElement('h1');
  titleHeading.className = 'bd-title-heading';
  titleHeading.textContent = STRINGS_EN.app.title;
  const titleTagline = document.createElement('p');
  titleTagline.className = 'bd-title-tagline';
  titleTagline.textContent = STRINGS_EN.app.tagline;
  const titleSub = document.createElement('p');
  titleSub.className = 'bd-title-sub';
  titleSub.textContent = STRINGS_EN.app.subtitle;

  const btnStack = document.createElement('div');
  btnStack.className = 'bd-btn-stack';
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'bd-btn bd-btn-primary';
  playBtn.dataset.testid = 'title-play';
  playBtn.textContent = STRINGS_EN.title.play;
  const titleSettingsBtn = document.createElement('button');
  titleSettingsBtn.type = 'button';
  titleSettingsBtn.className = 'bd-btn';
  titleSettingsBtn.dataset.testid = 'title-settings';
  titleSettingsBtn.textContent = STRINGS_EN.title.settings;
  const titleCreditsBtn = document.createElement('button');
  titleCreditsBtn.type = 'button';
  titleCreditsBtn.className = 'bd-btn';
  titleCreditsBtn.dataset.testid = 'title-credits';
  titleCreditsBtn.textContent = STRINGS_EN.title.credits;
  btnStack.append(playBtn, titleSettingsBtn, titleCreditsBtn);

  const titleFooter = document.createElement('div');
  titleFooter.className = 'bd-title-footer';
  const attrLine = document.createElement('div');
  attrLine.textContent = STRINGS_EN.app.attributionShort;
  titleFooter.appendChild(attrLine);
  if (ctx.issueReportUrl) {
    const reportLink = document.createElement('a');
    reportLink.href = ctx.issueReportUrl;
    reportLink.target = '_blank';
    reportLink.rel = 'noopener noreferrer';
    reportLink.textContent = STRINGS_EN.title.reportIssue;
    titleFooter.appendChild(reportLink);
  }
  titleCard.append(titleHeading, titleTagline, titleSub, btnStack, titleFooter);
  titleOverlay.appendChild(titleCard);

  // Pause menu
  const pauseOverlay = document.createElement('div');
  pauseOverlay.className = 'bd-pause-overlay is-hidden';
  pauseOverlay.dataset.testid = 'pause-menu';
  const pauseCard = document.createElement('div');
  pauseCard.className = 'bd-pause-card';
  const pauseTitle = document.createElement('h2');
  pauseTitle.className = 'bd-pause-title';
  pauseTitle.textContent = STRINGS_EN.pause.heading;
  const resumeBtn = document.createElement('button');
  resumeBtn.type = 'button';
  resumeBtn.className = 'bd-btn bd-btn-primary';
  resumeBtn.dataset.testid = 'pause-resume';
  resumeBtn.textContent = STRINGS_EN.pause.resume;
  const pauseSettingsBtn = document.createElement('button');
  pauseSettingsBtn.type = 'button';
  pauseSettingsBtn.className = 'bd-btn';
  pauseSettingsBtn.dataset.testid = 'pause-settings';
  pauseSettingsBtn.textContent = STRINGS_EN.pause.settings;
  const pauseCreditsBtn = document.createElement('button');
  pauseCreditsBtn.type = 'button';
  pauseCreditsBtn.className = 'bd-btn';
  pauseCreditsBtn.dataset.testid = 'pause-credits';
  pauseCreditsBtn.textContent = STRINGS_EN.pause.credits;
  const respawnBtn = document.createElement('button');
  respawnBtn.type = 'button';
  respawnBtn.className = 'bd-btn';
  respawnBtn.dataset.testid = 'pause-respawn';
  respawnBtn.textContent = STRINGS_EN.pause.respawn;

  const teleportHeading = document.createElement('div');
  teleportHeading.className = 'bd-teleport-heading';
  teleportHeading.textContent = STRINGS_EN.pause.teleportHeading;
  const teleportList = document.createElement('div');
  teleportList.className = 'bd-teleport-list';
  teleportList.dataset.testid = 'pause-teleport-list';

  const quitBtn = document.createElement('button');
  quitBtn.type = 'button';
  quitBtn.className = 'bd-btn';
  quitBtn.dataset.testid = 'pause-quit';
  quitBtn.textContent = STRINGS_EN.pause.quitToTitle;

  pauseCard.append(
    pauseTitle,
    resumeBtn,
    pauseSettingsBtn,
    pauseCreditsBtn,
    respawnBtn,
    teleportHeading,
    teleportList,
    quitBtn,
  );
  pauseOverlay.appendChild(pauseCard);

  // First-run controls card
  const controlsCard = document.createElement('div');
  controlsCard.className = 'bd-controls-card is-hidden';
  controlsCard.dataset.testid = 'controls-card';
  const ccTitle = document.createElement('div');
  ccTitle.className = 'bd-section-title';
  ccTitle.style.margin = '0';
  ccTitle.textContent = STRINGS_EN.controlsCard.heading;
  const ccList = document.createElement('div');
  ccList.className = 'bd-controls-list';
  for (const item of STRINGS_EN.controlsCard.items) {
    const k = document.createElement('span');
    k.className = 'bd-controls-key';
    k.textContent = item.key;
    const d = document.createElement('span');
    d.textContent = item.desc;
    ccList.append(k, d);
  }
  const ccDismiss = document.createElement('button');
  ccDismiss.type = 'button';
  ccDismiss.className = 'bd-btn bd-btn-primary bd-btn-small';
  ccDismiss.textContent = STRINGS_EN.controlsCard.dismiss;
  ccDismiss.addEventListener('click', () => {
    controlsCard.classList.add('is-hidden');
    writeControlsDismissed();
  });
  controlsCard.append(ccTitle, ccList, ccDismiss);

  // Pointer-lock lost hint
  const pointerLockToast = document.createElement('button');
  pointerLockToast.type = 'button';
  pointerLockToast.className = 'bd-pointerlock-toast is-hidden';
  pointerLockToast.textContent = STRINGS_EN.pause.pointerLockHint;
  pointerLockToast.addEventListener('click', () => {
    pointerLockToast.classList.add('is-hidden');
    ctx.onRequestPointerLock?.();
  });

  root.append(loadingOverlay, titleOverlay, pauseOverlay, controlsCard, pointerLockToast);

  // State flags
  let inTitle = !bypassTitle;
  let paused = false;
  let tipTimer: ReturnType<typeof setInterval> | null = setInterval(() => {
    if (loadingOverlay.classList.contains('is-hidden')) return;
    tipIndex = (tipIndex + 1) % STRINGS_EN.loading.tips.length;
    loadTip.textContent = STRINGS_EN.loading.tips[tipIndex] ?? '';
  }, 4200);

  hud.setVisible?.(bypassTitle);

  const setLandmarks = (landmarks: readonly LandmarkTeleportItem[]): void => {
    teleportList.innerHTML = '';
    if (landmarks.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'grid-column:1/-1;font-size:0.78rem;color:#94a3b8;';
      empty.textContent = STRINGS_EN.pause.teleportEmpty;
      teleportList.appendChild(empty);
      return;
    }
    for (const lm of landmarks) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bd-btn bd-btn-small';
      btn.textContent = lm.name;
      btn.addEventListener('click', () => {
        setPaused(false);
        ctx.onTeleportLandmark?.(lm);
      });
      teleportList.appendChild(btn);
    }
  };
  setLandmarks([]);

  const showTitleScreen = (): void => {
    inTitle = true;
    paused = false;
    loadingOverlay.classList.add('is-hidden');
    pauseOverlay.classList.add('is-hidden');
    titleOverlay.classList.remove('is-hidden');
    pointerLockToast.classList.add('is-hidden');
    controlsCard.classList.add('is-hidden');
    hud.setVisible?.(false);
  };

  const hideLoadingScreen = (): void => {
    loadingOverlay.classList.add('is-hidden');
    if (tipTimer) {
      clearInterval(tipTimer);
      tipTimer = null;
    }
  };

  const enterPlaying = (): void => {
    inTitle = false;
    paused = false;
    loadingOverlay.classList.add('is-hidden');
    titleOverlay.classList.add('is-hidden');
    pauseOverlay.classList.add('is-hidden');
    hud.setVisible?.(true);
    if (!bypassTitle && !readControlsDismissed()) {
      controlsCard.classList.remove('is-hidden');
    }
    ctx.onPlay?.();
  };

  const setPaused = (next: boolean): void => {
    if (inTitle) return;
    paused = next;
    pauseOverlay.classList.toggle('is-hidden', !paused);
    if (paused) {
      pointerLockToast.classList.add('is-hidden');
    } else {
      ctx.onResume?.();
    }
  };

  const togglePause = (): void => {
    if (settingsModal.isOpen()) {
      settingsModal.close();
      return;
    }
    if (creditsModal.isOpen()) {
      creditsModal.close();
      return;
    }
    setPaused(!paused);
  };

  let readyToStart = bypassTitle;

  const updateStagePills = (stageName: string, doneAll: boolean): void => {
    const norm = stageName.trim().toLowerCase();
    let activeIdx = stagePills.findIndex(
      (pill) => (pill.dataset.stage ?? '').trim().toLowerCase() === norm,
    );
    if (activeIdx < 0) {
      activeIdx = stagePills.findIndex((pill) =>
        norm.includes((pill.dataset.stage ?? '').trim().toLowerCase()),
      );
    }
    if (doneAll) {
      activeIdx = stagePills.length - 1;
    }
    stagePills.forEach((pill, idx) => {
      const isDone = doneAll || (activeIdx >= 0 && idx < activeIdx);
      const isActive = !doneAll && activeIdx === idx;
      pill.classList.toggle('is-done', isDone);
      pill.classList.toggle('is-active', isActive);
    });
  };

  loadStartBtn.addEventListener('click', () => {
    if (!readyToStart) return;
    hideLoadingScreen();
    enterPlaying();
  });
  playBtn.addEventListener('click', enterPlaying);
  titleSettingsBtn.addEventListener('click', () => settingsModal.open());
  titleCreditsBtn.addEventListener('click', () => creditsModal.open());
  resumeBtn.addEventListener('click', () => setPaused(false));
  pauseSettingsBtn.addEventListener('click', () => settingsModal.open());
  pauseCreditsBtn.addEventListener('click', () => creditsModal.open());
  respawnBtn.addEventListener('click', () => {
    setPaused(false);
    ctx.onRespawn?.();
  });
  quitBtn.addEventListener('click', () => {
    showTitleScreen();
    ctx.onQuitToTitle?.();
  });

  const onKeyDown = (event: KeyboardEvent): void => {
    if (isEditableTarget(event.target)) return;
    if (settingsModal.isOpen() || creditsModal.isOpen()) return;
    const matcher = settingsStore.getActionMatcher();
    if (matcher('pause', event.code) && !event.repeat) {
      if (!inTitle) {
        event.preventDefault();
        togglePause();
      }
    } else if (matcher('respawn', event.code) && !event.repeat && !inTitle && !paused) {
      ctx.onRespawn?.();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const unsubSettings = settingsStore.subscribe((next) => {
    root.classList.toggle('reduce-motion', next.reduceMotion);
    ctx.onSettingsChanged?.(next);
  });

  const setDetailedLoadingProgress = (info: DetailedLoadingProgress): void => {
    const pct = Math.max(
      0,
      Math.min(100, Math.round(Number.isFinite(info.percent) ? info.percent : 0)),
    );
    readyToStart = info.readyToStart;
    barFill.style.width = `${pct}%`;
    barWrap.setAttribute('aria-valuenow', String(pct));
    loadPct.textContent = `${pct}%`;
    loadMeta.textContent = info.detail ? `${info.stage} — ${info.detail}` : info.stage;
    updateStagePills(info.stage, info.readyToStart);

    loadStartBtn.disabled = !info.readyToStart;
    loadStartBtn.setAttribute('aria-disabled', String(!info.readyToStart));

    if (info.readyToStart && bypassTitle) {
      hideLoadingScreen();
      hud.setVisible?.(true);
    }
  };

  const setLoadingProgress = (loadedTiles: number, totalTiles = 0, ready = false): void => {
    const pct = ready
      ? 100
      : totalTiles > 0
        ? Math.max(4, Math.min(100, Math.round((loadedTiles / totalTiles) * 100)))
        : Math.min(92, 12 + loadedTiles * 12);
    readyToStart = ready;
    barFill.style.width = `${pct}%`;
    barWrap.setAttribute('aria-valuenow', String(pct));
    loadPct.textContent = `${pct}%`;
    loadMeta.textContent = ready
      ? STRINGS_EN.loading.ready
      : STRINGS_EN.loading.tilesLabel(loadedTiles, totalTiles);
    updateStagePills(ready ? 'Ready' : 'Near-Ring Tiles', ready);
    loadStartBtn.disabled = !ready;
    loadStartBtn.setAttribute('aria-disabled', String(!ready));
    if (ready && !bypassTitle) {
      showTitleScreen();
    } else if (ready && bypassTitle) {
      hideLoadingScreen();
      hud.setVisible?.(true);
    }
  };

  return {
    settingsStore,
    setLoadingProgress,
    setDetailedLoadingProgress,
    setMeasuredFps: (fps) => settingsModal.setMeasuredFps?.(fps),
    setNavigationState: (nav) => hud.updateNavigation?.(nav),
    setLandmarks,
    setTelemetry: (t) => hud.update(t),
    setClockTime: (h) => hud.updateClock?.(h),
    setWeatherKind: (k) => hud.updateWeather?.(k),
    setPointerLockLost: (lost) => {
      if (inTitle || paused || settingsModal.isOpen() || creditsModal.isOpen()) {
        pointerLockToast.classList.add('is-hidden');
        return;
      }
      pointerLockToast.classList.toggle('is-hidden', !lost);
    },
    openSettings: () => settingsModal.open(),
    openCredits: () => creditsModal.open(),
    togglePause,
    setPaused,
    isPaused: () => paused,
    showTitleScreen,
    hideLoadingScreen,
    dispose: () => {
      if (tipTimer) {
        clearInterval(tipTimer);
        tipTimer = null;
      }
      unsubSettings();
      window.removeEventListener('keydown', onKeyDown);
      hud.dispose();
      settingsModal.dispose();
      creditsModal.dispose();
      root.remove();
    },
  };
}
