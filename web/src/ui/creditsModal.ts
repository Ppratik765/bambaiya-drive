import {
  GENERATED_CREDIT_SOURCES,
  RADIO_LEGAL_NOTICE,
  SOFTWARE_AND_MODEL_CREDITS,
  STATIC_ATTRIBUTION_BLOCK,
} from '../game/creditsData.generated.ts';
import { STRINGS_EN } from '../game/strings.en.ts';

export interface CreditsModalOptions {
  readonly issueReportUrl?: string | null;
}

export interface CreditsModalHandle {
  open(): void;
  close(): void;
  isOpen(): boolean;
  setIssueReportUrl(url: string | null): void;
  dispose(): void;
}

export function createCreditsModal(
  container: HTMLElement,
  options: CreditsModalOptions = {},
): CreditsModalHandle {
  const backdrop = document.createElement('div');
  backdrop.className = 'bd-modal-backdrop is-hidden';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', STRINGS_EN.credits.heading);
  backdrop.dataset.testid = 'credits-modal';

  const card = document.createElement('div');
  card.className = 'bd-modal-card';

  const header = document.createElement('div');
  header.className = 'bd-modal-header';
  const title = document.createElement('h2');
  title.className = 'bd-modal-title';
  title.textContent = STRINGS_EN.credits.heading;
  const closeTop = document.createElement('button');
  closeTop.type = 'button';
  closeTop.className = 'bd-btn bd-btn-small';
  closeTop.textContent = STRINGS_EN.credits.close;
  header.append(title, closeTop);

  const body = document.createElement('div');
  body.className = 'bd-modal-body';

  const insp = document.createElement('p');
  insp.style.cssText = 'margin:0;font-size:0.84rem;color:#cbd5e1;line-height:1.45;';
  insp.textContent = STRINGS_EN.credits.inspirationNote;
  body.appendChild(insp);

  const staticSec = document.createElement('section');
  const staticH = document.createElement('h3');
  staticH.className = 'bd-section-title';
  staticH.textContent = STRINGS_EN.credits.staticBlockHeading;
  const staticList = document.createElement('ul');
  staticList.className = 'bd-bullet-list';
  for (const line of STATIC_ATTRIBUTION_BLOCK) {
    const li = document.createElement('li');
    li.textContent = line;
    staticList.appendChild(li);
  }
  staticSec.append(staticH, staticList);
  body.appendChild(staticSec);

  const swSec = document.createElement('section');
  const swH = document.createElement('h3');
  swH.className = 'bd-section-title';
  swH.textContent = STRINGS_EN.credits.softwareHeading;
  const swList = document.createElement('div');
  swList.className = 'bd-credit-list';
  swList.dataset.testid = 'credits-software-list';
  for (const sw of SOFTWARE_AND_MODEL_CREDITS) {
    const item = document.createElement('div');
    item.className = 'bd-credit-item';
    const nameEl = document.createElement('div');
    nameEl.className = 'bd-credit-name';
    nameEl.textContent = `${sw.name} (${sw.licence})`;
    const attrEl = document.createElement('div');
    attrEl.textContent = sw.attribution;
    const metaEl = document.createElement('div');
    metaEl.className = 'bd-credit-meta';
    metaEl.textContent = `${sw.author} · ${sw.version} · ${sw.url}`;
    const noteEl = document.createElement('div');
    noteEl.className = 'bd-credit-meta';
    noteEl.textContent = sw.notes;
    item.append(nameEl, attrEl, metaEl, noteEl);
    swList.appendChild(item);
  }
  swSec.append(swH, swList);
  body.appendChild(swSec);

  const dataSec = document.createElement('section');
  const dataH = document.createElement('h3');
  dataH.className = 'bd-section-title';
  dataH.textContent = STRINGS_EN.credits.dataHeading;
  const dataList = document.createElement('div');
  dataList.className = 'bd-credit-list';
  for (const src of GENERATED_CREDIT_SOURCES) {
    const item = document.createElement('div');
    item.className = 'bd-credit-item';
    const nameEl = document.createElement('div');
    nameEl.className = 'bd-credit-name';
    nameEl.textContent = `${src.name} (${src.licence})`;
    const attrEl = document.createElement('div');
    attrEl.textContent = src.attribution;
    const metaEl = document.createElement('div');
    metaEl.className = 'bd-credit-meta';
    metaEl.textContent = `Version: ${src.version} · Retrieved: ${src.retrievedOn}`;
    item.append(nameEl, attrEl, metaEl);
    dataList.appendChild(item);
  }
  dataSec.append(dataH, dataList);
  body.appendChild(dataSec);

  const radioSec = document.createElement('section');
  const radioH = document.createElement('h3');
  radioH.className = 'bd-section-title';
  radioH.textContent = STRINGS_EN.credits.radioLegalHeading;
  const radioList = document.createElement('ul');
  radioList.className = 'bd-bullet-list';
  for (const line of RADIO_LEGAL_NOTICE) {
    const li = document.createElement('li');
    li.textContent = line;
    radioList.appendChild(li);
  }
  radioSec.append(radioH, radioList);
  body.appendChild(radioSec);

  const footer = document.createElement('div');
  footer.className = 'bd-modal-footer';
  const issueSlot = document.createElement('div');
  issueSlot.style.fontSize = '0.78rem';
  const issueLink = document.createElement('a');
  issueLink.target = '_blank';
  issueLink.rel = 'noopener noreferrer';
  issueLink.style.color = '#fde68a';
  issueLink.textContent = STRINGS_EN.credits.reportIssue;
  issueSlot.appendChild(issueLink);

  const setIssueReportUrl = (url: string | null): void => {
    if (url && url.trim().length > 0) {
      issueLink.href = url.trim();
      issueSlot.style.visibility = 'visible';
    } else {
      issueLink.removeAttribute('href');
      issueSlot.style.visibility = 'hidden';
    }
  };
  setIssueReportUrl(options.issueReportUrl ?? null);

  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'bd-btn bd-btn-primary bd-btn-small';
  doneBtn.textContent = STRINGS_EN.credits.close;
  footer.append(issueSlot, doneBtn);

  card.append(header, body, footer);
  backdrop.appendChild(card);
  container.appendChild(backdrop);

  let openState = false;

  const open = (): void => {
    openState = true;
    backdrop.classList.remove('is-hidden');
  };

  const close = (): void => {
    openState = false;
    backdrop.classList.add('is-hidden');
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!openState) return;
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  closeTop.addEventListener('click', close);
  doneBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  window.addEventListener('keydown', onKeyDown, true);

  return {
    open,
    close,
    isOpen: () => openState,
    setIssueReportUrl,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
    },
  };
}
