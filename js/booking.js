import { formatPrice } from "./render.js";

export function renderHouseCard(container, house, options) {
  if (!house) {
    container.innerHTML = `<p class="placeholder">Выберите дом на схеме или в списке.</p>`;
    return;
  }
  
  const isBusy = options.busy;
  container.innerHTML = `
    <h3>${house.name}</h3>
    <p class="card-desc">${house.description}</p>
    <div class="facts">
      <div class="fact">
        <b>${house.capacity} чел.</b>
        Вместимость
      </div>
      <div class="fact">
        <b>${formatPrice(house.pricePerNight)}</b>
        Цена за ночь
      </div>
    </div>
    
    ${isBusy 
      ? `<p class="error-msg" style="color: var(--danger); font-weight: 500;">Этот дом уже занят. Выберите другой.</p>` 
      : `
      <form id="booking-form" novalidate>
        <div class="form-row">
          <label for="guest-count">
            Число гостей
            <input type="number" id="guest-count" name="guests" min="1" max="${house.capacity}" value="1" required />
            <span class="field-error" id="error-guests"></span>
          </label>
          <label for="night-count">
            Число ночей
            <input type="number" id="night-count" name="nights" min="1" max="30" value="2" required />
            <span class="field-error" id="error-nights"></span>
          </label>
        </div>
        <div class="total-box">
          <span>Итого к оплате:</span>
          <span class="total-value" id="total-value">${formatPrice(house.pricePerNight * 2)}</span>
        </div>
        <p class="error-msg" id="form-error" style="color: var(--danger); font-size: 0.85rem; margin: 0; min-height: 1.2em;"></p>
        <button type="submit" class="btn btn-primary">Подтвердить бронирование</button>
        <p class="hint">Учебное демо, реальная бронь не оформляется. Бронирования сохраняются только в этом браузере.</p>
      </form>
    `}
  `;

  if (isBusy) return;

  const form = container.querySelector("#booking-form");
  const guestsInput = container.querySelector("#guest-count");
  const nightsInput = container.querySelector("#night-count");
  const totalEl = container.querySelector("#total-value");
  const errorGuests = container.querySelector("#error-guests");
  const errorNights = container.querySelector("#error-nights");
  const formError = container.querySelector("#form-error");

  function validate() {
    let isValid = true;
    formError.textContent = "";
    errorGuests.textContent = "";
    errorNights.textContent = "";
    guestsInput.classList.remove("invalid");
    nightsInput.classList.remove("invalid");

    const guests = Number(guestsInput.value);
    const nights = Number(nightsInput.value);

    if (!guestsInput.value || !Number.isInteger(guests) || guests < 1 || guests > house.capacity) {
      errorGuests.textContent = `От 1 до ${house.capacity}`;
      guestsInput.classList.add("invalid");
      isValid = false;
    }

    if (!nightsInput.value || !Number.isInteger(nights) || nights < 1 || nights > 30) {
      errorNights.textContent = "От 1 до 30";
      nightsInput.classList.add("invalid");
      isValid = false;
    }

    return { isValid, guests, nights };
  }

  function recalc() {
    const { isValid, nights } = validate();
    if (isValid) {
      totalEl.textContent = formatPrice(house.pricePerNight * nights);
    } else {
      totalEl.textContent = formatPrice(0);
    }
  }

  guestsInput.addEventListener("input", recalc);
  nightsInput.addEventListener("input", recalc);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { isValid, guests, nights } = validate();
    
    if (!isValid) {
      formError.textContent = "Пожалуйста, исправьте ошибки в форме.";
      if (guestsInput.classList.contains("invalid")) guestsInput.focus();
      else nightsInput.focus();
      return;
    }

    options.onConfirm(house, guests, nights);
  });
}