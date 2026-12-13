import { useCallback } from "react";
import { toast } from "sonner";
import { playSfx } from "@/infrastructure/audio/engine";
import { errorMessage } from "@/lib/errors";
import { useUiStore } from "@/modules/game/stores/ui-store";

/**
 * Runs a service call with one shared busy flag and readable error toasts.
 * Resolves to `true` when the call succeeded.
 */
export function useAction() {
  const busy = useUiStore((state) => state.busy);
  const setBusy = useUiStore((state) => state.setBusy);

  const run = useCallback(
    async (work: () => Promise<unknown>, success?: string): Promise<boolean> => {
      setBusy(true);
      try {
        await work();
        if (success) {
          toast.success(success);
          playSfx("success");
        }
        return true;
      } catch (error) {
        toast.error(errorMessage(error));
        playSfx("error");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [setBusy],
  );

  return { run, busy };
}
