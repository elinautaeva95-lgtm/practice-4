import { INITIAL_HOUSES } from "./data.js";
import { loadState, saveState, clearState, isStorageAvailable } from "./storage.js";
import { renderMap, renderList } from "./render.js";
import { renderHouseCard } from "./booking.js";

/* ---------- Состояние ---------- */
let houses = [];
let bookings = [];
let selectedId = null;
let filters = { minCapacity: 1, maxPrice: 20000, freeOnly: false };

/* ---------- DOM ---------- */
const mapEl = document.getElementById("map");
const listEl = document.getElementById("house-list");
const cardEl = document.getElementById("house-card");
const bookingsEl = document.getElementById("bookings");
const summaryEl = document.getElementById("filter-summary");
const toastEl = document.getElementById("toast");
const globalErrorEl = document.getElementById("global-error");
const mapEmptyEl = document.getElementById("map-empty");
const listEmptyEl = document.getElementById("list-empty");

const filterCapacity = document.getElementById("filter-capacity");
const filterPrice = document.getElementById("filter-price");
const filterFreeOnly = document.getElementById("filter-free-only");
const filterReset = document.getElementById("filter-reset");
const resetDemoBtn = document.getElementById("reset-demo-btn");

/* ---------- Утилиты ---------- */
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function showGlobalError(message) {
  if (!message) {
    globalErrorEl.style.display = "none";
    return;
  }
  globalErrorEl.textContent = message;
  globalErrorEl.style.display = "block";
}

function getHouse(id) {
  return houses.find(h => h.id === id) || null;
}

/* ---------- Инициализация данных ---------- */
function initData() {
  const { state, error } = loadState();
  
  if (error) showGlobalError(error);
  else showGlobalError(null);

  if (state) {
    houses = state.houses;
    bookings = state.bookings;
    // Синхронизация с обновлениями в коде (добавление новых домов)
    houses = houses.map(saved => {
      const original = INITIAL_HOUSES.find(h => h.id === saved.id);
      if (!original) return saved;
      return { ...original, isOccupied: saved.isOccupied };
    });
  } else {
    houses = INITIAL_HOUSES.map(h => ({ ...h }));
    bookings = [];
    persist();
  }
}

function persist() {
  const err = saveState({ houses, bookings });
  if (err) showGlobalError(err);
  else if (isStorageAvailable()) showGlobalError(null);
}

/* ---------- Фильтрация и рендер ---------- */
function refresh() {
  // 1. Фильтрация
  const filteredHouses = houses.filter(h => 
    h.capacity >= filters.minCapacity &&
    h.pricePerNight <= filters.maxPrice &&
    (!filters.freeOnly || !h.isOccupied)
  );

  // 2. Проверка выбранного (если скрылся — сброс)
  if (selectedId && !filteredHouses.some(h => h.id === selectedId)) {
    selectedId = null;
    showToast("Выбранный дом скрыт фильтрами. Выбор сброшен.");
  }

  // 3. Пустые состояния
  const isAllHidden = filteredHouses.length === 0;
  mapEmptyEl.style.display = isAllHidden ? "flex" : "none";
  listEmptyEl.style.display = isAllHidden ? "block" : "none";

  // 4. Сводка
  const totalVisible = filteredHouses.length;
  const freeVisible = filteredHouses.filter(h => !h.isOccupied).length;
  summaryEl.textContent = `Показано домов: ${totalVisible} из ${houses.length}. Свободно среди показанных: ${freeVisible}.`;

  // 5. Отрисовка карты и списка (полная перегенерация)
  renderMap(mapEl, filteredHouses, selectedId, handleSelectHouse);
  renderList(listEl, filteredHouses, selectedId, handleSelectHouse);

  // 6. Рендер карточки
  const selectedHouse = getHouse(selectedId);
  renderHouseCard(cardEl, selectedHouse, {
    busy: selectedHouse ? selectedHouse.isOccupied : false,
    onConfirm: handleConfirmBooking
  });

  // 7. Рендер броней
  renderBookings();
}

/* ---------- Обработчики ---------- */
function handleSelectHouse(id) {
  const house = getHouse(id);
  if (!house || house.isOccupied) return;
  selectedId = id;
  refresh();
}

function handleConfirmBooking(house, guests, nights) {
  if (house.isOccupied) {
    showToast("Этот дом уже занят.");
    return;
  }

  const total = house.pricePerNight * nights;
  const bookingId = Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

  const newBooking = {
    id: bookingId,
    houseId: house.id,
    houseName: house.name,
    guests,
    nights,
    total,
    createdAt: new Date().toISOString()
  };

  bookings.push(newBooking);
  house.isOccupied = true;
  selectedId = null; // Снимаем выделение после брони

  persist();
  refresh();
  showToast(`Бронь №${bookingId} создана.`);
}

function handleCancelBooking(bookingId) {
  const index = bookings.findIndex(b => b.id === bookingId);
  if (index === -1) return;

  const booking = bookings[index];
  const house = getHouse(booking.houseId);
  
  if (house) {
    house.isOccupied = false;
  }
  
  bookings.splice(index, 1);
  persist();
  refresh();
  showToast("Бронирование отменено. Дом снова свободен.");
}

function renderBookings() {
  if (bookings.length === 0) {
    bookingsEl.innerHTML = `<p class="placeholder">Пока нет бронирований.</p>`;
    return;
  }
  bookingsEl.innerHTML = "";
  
  bookings.forEach(b => {
    const div = document.createElement("div");
    div.className = "booking";
    div.innerHTML = `
      <div class="b-main">
        <div class="b-title">№${b.id} — ${b.houseName}</div>
        <div class="b-meta">Гостей: ${b.guests} · Ночей: ${b.nights}</div>
        <div class="b-meta">Создано: ${new Date(b.createdAt).toLocaleString("ru-RU")}</div>
      </div>
      <div class="b-sum">${new Intl.NumberFormat("ru-RU").format(b.total)} ₽</div>
      <div class="b-actions">
        <button type="button" class="btn btn-danger btn-sm" data-cancel="${b.id}">Отменить</button>
      </div>
    `;
    div.querySelector("[data-cancel]").addEventListener("click", () => handleCancelBooking(b.id));
    bookingsEl.appendChild(div);
  });
}

/* ---------- События ---------- */
filterCapacity.addEventListener("input", (e) => {
  filters.minCapacity = Math.max(1, Number(e.target.value) || 1);
  refresh();
});

filterPrice.addEventListener("input", (e) => {
  filters.maxPrice = Math.max(0, Number(e.target.value) || 20000);
  refresh();
});

filterFreeOnly.addEventListener("change", (e) => {
  filters.freeOnly = e.target.checked;
  refresh();
});

filterReset.addEventListener("click", () => {
  filters = { minCapacity: 1, maxPrice: 20000, freeOnly: false };
  filterCapacity.value = 1;
  filterPrice.value = 20000;
  filterFreeOnly.checked = false;
  refresh();
  showToast("Фильтры сброшены.");
});

resetDemoBtn.addEventListener("click", () => {
  if (confirm("Вы уверены? Все бронирования будут удалены, а дома освобождены.")) {
    clearState();
    initData();
    selectedId = null;
    refresh();
    showToast("Демо сброшено к исходному состоянию.");
  }
});

/* ---------- Запуск ---------- */
initData();
refresh(); // Теперь refresh сам вызывает renderMap и renderList. Никаких отдельных вызовов buildX.