import { useLiveQuery } from "dexie-react-hooks";
import { services } from "@/modules/services";

/**
 * Live views of IndexedDB. `undefined` means still loading; `null` means the
 * record does not exist.
 */
export const useOpenSession = () =>
  useLiveQuery(async () => (await services.sessions.getOpenSession()) ?? null);

export const useActiveSession = () =>
  useLiveQuery(async () => (await services.sessions.getActiveSession()) ?? null);

export const useCategories = () => useLiveQuery(() => services.categories.getCategories());

/** Every card that is not deleted. */
export const useContents = () => useLiveQuery(() => services.content.getContents());

export const useSessionList = () => useLiveQuery(() => services.history.getSessions());

export const useSessionDetail = (id: string | null) =>
  useLiveQuery(async () => (id ? await services.history.getSessionDetail(id) : null), [id]);
