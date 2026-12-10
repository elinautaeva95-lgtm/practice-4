const STORAGE_KEY = "eklektika_app_state_v1";

export function isStorageAvailable() {
  try {
    const testKey = "__test__";
    localStorage.setItem(testKey, testKey);
    localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

export function loadState() {
  if (!isStorageAvailable()) {
    return { state: null, error: "Сохранение недоступно. Данные не будут сохранены после обновления страницы." };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: null, error: null };

    const parsed = JSON.parse(raw);
    
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.houses) || !Array.isArray(parsed.bookings)) {
      throw new Error("Invalid structure");
    }

    const validHouses = parsed.houses.every(h => h.id && typeof h.isOccupied === "boolean");
    if (!validHouses) throw new Error("Invalid house data");

    return { state: parsed, error: null };
  } catch (e) {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    return { state: null, error: "Данные были повреждены и сброшены к исходным." };
  }
}

export function saveState(state) {
  if (!isStorageAvailable()) {
    return "Сохранение недоступно. Изменения будут потеряны при обновлении.";
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch (e) {
    return "Ошибка сохранения. Возможно, превышен лимит памяти.";
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}