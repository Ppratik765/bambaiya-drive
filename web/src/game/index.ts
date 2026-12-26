export {
  GENERATED_CREDIT_SOURCES,
  RADIO_LEGAL_NOTICE,
  SOFTWARE_AND_MODEL_CREDITS,
  STATIC_ATTRIBUTION_BLOCK,
  type CreditSoftwareEntry,
  type CreditSourceEntry,
} from './creditsData.generated.ts';
export {
  initGameUi,
  type DetailedLoadingProgress,
  type GameUiContext,
  type GameUiHandle,
} from './initGameUi.ts';
export { STRINGS_EN, type StringsTable } from './strings.en.ts';
export { shouldBypassTitleScreen } from './urlFlags.ts';
export { formatClockTime, WorldClock, wrapHour24, type WorldClockOptions } from './worldClock.ts';
