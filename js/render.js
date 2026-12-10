export function formatPrice(value) {
  return new Intl.NumberFormat("ru-RU").format(value) + " ₽";
}

// Теперь функции рендера ПЕРЕСОЗДАЮТ элементы каждый раз, чтобы избежать багов с обработчиками
export function renderMap(mapEl, houses, selectedId, onSelect) {
  // Удаляем старые маркеры (всё, что с классом marker-house)
  mapEl.querySelectorAll(".marker-house").forEach(el => el.remove());

  houses.forEach(h => {
    const btn = document.createElement("button");
    btn.type = "button";
    
    // Формируем классы состояний
    let classes = "marker-house";
    if (h.isOccupied) classes += " is-busy";
    else classes += " is-free";
    if (selectedId === h.id && !h.isOccupied) classes += " is-selected";
    
    btn.className = classes;
    btn.dataset.id = h.id;
    btn.style.left = h.coordinates.x + "%";
    btn.style.top = h.coordinates.y + "%";
    
    const labelText = h.isOccupied ? "занят" : (selectedId === h.id ? "выбран" : "свободен");
    btn.innerHTML = `
      <span class="marker-label">${labelText}</span>
      <span class="visually-hidden">Дом ${h.name}</span>
    `;
    btn.setAttribute("aria-label", `Дом «${h.name}», ${labelText}`);
    
    // Навешиваем обработчик
    btn.addEventListener("click", () => onSelect(h.id));
    if (h.isOccupied) btn.disabled = true;

    mapEl.appendChild(btn);
  });
}

export function renderList(listEl, houses, selectedId, onSelect) {
  listEl.innerHTML = "";
  
  houses.forEach(h => {
    const li = document.createElement("li");
    let classes = "house-item";
    if (h.isOccupied) classes += " is-busy";
    if (selectedId === h.id && !h.isOccupied) classes += " is-selected";
    li.className = classes;
    li.dataset.id = h.id;
    
    const statusText = h.isOccupied ? "занят" : (selectedId === h.id ? "выбран" : "свободен");
    const statusClass = h.isOccupied ? "status-busy" : "status-free";
    
    li.innerHTML = `
      <div class="info">
        <div class="name">${h.name}</div>
        <div class="meta">до ${h.capacity} чел. · ${formatPrice(h.pricePerNight)}/ночь</div>
      </div>
      <div class="price">
        <span class="status ${statusClass}">${statusText}</span>
      </div>
      <button type="button" class="select-btn" ${h.isOccupied ? 'disabled' : ''}>
        ${h.isOccupied ? 'Занят' : 'Выбрать'}
      </button>
    `;
    
    const btn = li.querySelector(".select-btn");
    btn.addEventListener("click", () => onSelect(h.id));
    
    listEl.appendChild(li);
  });
}