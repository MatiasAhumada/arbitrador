import { DEMO_STORAGE_KEY } from "@/constants/arbitrage.constant";
import { DEFAULT_PERSISTED_STATE } from "@/constants/demo-defaults.constant";
import { persistedArbitrageStateSchema } from "@/schemas/arbitrage.schema";
import type { PersistedArbitrageState } from "@/types/arbitrage.types";

let memoryState = DEFAULT_PERSISTED_STATE;
let storageAvailable = true;

export const arbitrageStorageProvider = {
  load(): PersistedArbitrageState {
    try {
      const storedValue = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (!storedValue) {
        return memoryState;
      }
      const parsedValue: unknown = JSON.parse(storedValue);
      const validation = persistedArbitrageStateSchema.safeParse(parsedValue);
      if (!validation.success) {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
        storageAvailable = false;
        return DEFAULT_PERSISTED_STATE;
      }
      memoryState = validation.data;
      storageAvailable = true;
      return memoryState;
    } catch {
      storageAvailable = false;
      return memoryState;
    }
  },
  save(state: PersistedArbitrageState): boolean {
    const validation = persistedArbitrageStateSchema.safeParse(state);
    if (!validation.success) {
      return false;
    }
    memoryState = validation.data;
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(validation.data));
      storageAvailable = true;
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  },
  isAvailable(): boolean {
    return storageAvailable;
  },
  reset(): boolean {
    memoryState = DEFAULT_PERSISTED_STATE;
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      storageAvailable = true;
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  },
};
