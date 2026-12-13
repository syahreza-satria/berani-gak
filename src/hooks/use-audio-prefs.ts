import { useLiveQuery } from "dexie-react-hooks";
import { AUDIO_PREFS_KEY, parseAudioPrefs } from "@/modules/settings/audio";
import { services } from "@/modules/services";

/** `undefined` while loading. */
export const useAudioPrefs = () =>
  useLiveQuery(async () => parseAudioPrefs(await services.settings.get(AUDIO_PREFS_KEY)));
