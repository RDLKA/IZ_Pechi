document.addEventListener("DOMContentLoaded", () => {
  const toast = document.querySelector(".toast");
  let toastTimer;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  // Выпадающее меню аккаунта: работает по наведению и по нажатию.
  const accountWrap = document.querySelector(".account-wrap");
  const accountButton = document.querySelector(".account-button");
  if (accountWrap && accountButton) {
    accountButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = accountWrap.classList.toggle("open");
      accountButton.setAttribute("aria-expanded", String(isOpen));
    });
    document.addEventListener("click", (event) => {
      if (!accountWrap.contains(event.target)) {
        accountWrap.classList.remove("open");
        accountButton.setAttribute("aria-expanded", "false");
      }
    });
    accountWrap.querySelectorAll("[data-demo]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        showToast(`Раздел «${link.dataset.demo}» — демонстрационный элемент учебного проекта.`);
        accountWrap.classList.remove("open");
        accountButton.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Мобильная навигация.
  const mobileButton = document.querySelector(".mobile-menu-button");
  const mobileNav = document.querySelector(".mobile-nav");
  if (mobileButton && mobileNav) {
    mobileButton.addEventListener("click", () => {
      const isOpen = mobileNav.classList.toggle("open");
      mobileButton.setAttribute("aria-expanded", String(isOpen));
      mobileButton.textContent = isOpen ? "×" : "☰";
    });
  }

  // Фильтрация каталога по категориям.
  const filterButtons = document.querySelectorAll(".filter-button");
  const productCards = document.querySelectorAll(".catalog-product");
  const catalogCount = document.querySelector("#catalog-count");
  const emptyFilter = document.querySelector(".empty-filter");
  if (filterButtons.length && productCards.length) {
    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const selected = button.dataset.filter;
        let visibleCount = 0;
        filterButtons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        productCards.forEach((card) => {
          const show = selected === "Все" || card.dataset.category === selected;
          card.hidden = !show;
          if (show) visibleCount++;
        });
        if (catalogCount) catalogCount.textContent = `${visibleCount} ${visibleCount === 1 ? "товар" : visibleCount >= 2 && visibleCount <= 4 ? "товара" : "товаров"}`;
        if (emptyFilter) emptyFilter.hidden = visibleCount !== 0;
      });
    });
  }

  // Количество и итоговая цена на странице товара.
  document.querySelectorAll(".quantity-control").forEach((control) => {
    const unitPrice = Number(control.dataset.unitPrice || 0);
    const valueOutput = control.querySelector(".quantity-value");
    const detailInfo = control.closest(".detail-info");
    const totalOutput = detailInfo ? detailInfo.querySelector(".total-price") : null;
    let quantity = 1;
    const update = () => {
      if (valueOutput) valueOutput.textContent = String(quantity);
      if (totalOutput) totalOutput.textContent = `${(unitPrice * quantity).toLocaleString("ru-RU")} ₽`;
    };
    control.querySelector(".quantity-minus")?.addEventListener("click", () => {
      quantity = Math.max(1, quantity - 1);
      update();
    });
    control.querySelector(".quantity-plus")?.addEventListener("click", () => {
      quantity = Math.min(99, quantity + 1);
      update();
    });
  });

  // Демонстрационная форма контактов — без реальной отправки на сервер.
  const contactForm = document.querySelector("#contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = contactForm.elements.name.value.trim();
      const status = document.querySelector("#form-status");
      if (status) status.textContent = `Спасибо, ${name}! Форма работает в демонстрационном режиме — сообщение не отправлено.`;
      contactForm.reset();
    });
  }
});
