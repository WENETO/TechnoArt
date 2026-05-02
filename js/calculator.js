/**
 * Логика онлайн-калькулятора стоимости.
 * Формула: ((база + дополнительные страницы) × множитель дизайна + опции) × срочность.
 */
(function () {
    const $ = (id) => document.getElementById(id);
    const totalEl    = $('totalPrice');
    const totalSubEl = $('totalSub');
    const ctaEl      = $('ctaPrice');
    const sumBase    = $('sumBase');
    const sumPages   = $('sumPages');
    const sumDesign  = $('sumDesign');
    const sumOptions = $('sumOptions');
    const sumUrgency = $('sumUrgency');

    if (!totalEl) return;

    const pagesSlider = $('pagesSlider');
    const pagesValue  = $('pagesValue');

    function fmt(n) {
        return new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' ₽';
    }

    function getSelected(name) {
        return document.querySelector(`input[name="${name}"]:checked`);
    }

    function calculate() {
        const typeInput = getSelected('type');
        const designInput = getSelected('design');
        const urgencyInput = getSelected('urgency');

        const base       = parseInt(typeInput.dataset.price, 10);
        const basePages  = parseInt(typeInput.dataset.pages, 10);
        const pages      = parseInt(pagesSlider.value, 10);
        const designMult = parseFloat(designInput.dataset.mult);
        const urgencyMult = parseFloat(urgencyInput.dataset.mult);

        const extraPages    = Math.max(0, pages - basePages);
        const extraPagesCost = extraPages * 5000;

        const features = Array.from(document.querySelectorAll('.calc-feature input:checked'));
        const featuresCost = features.reduce((s, el) => s + parseInt(el.dataset.price, 10), 0);
        const featuresList = features.map(el => el.dataset.name);

        // ((база + страницы) × дизайн + опции) × срочность
        const beforeUrgency = (base + extraPagesCost) * designMult + featuresCost;
        const total = beforeUrgency * urgencyMult;

        // Сроки (примерные)
        const baseDays = { landing: 7, corporate: 21, shop: 35, webapp: 60 }[typeInput.value] || 7;
        const days = Math.round(baseDays + extraPages * 1.2 + features.length * 1.5);
        const adjDays = Math.round(urgencyInput.value === 'fast' ? days * 0.6
                              : urgencyInput.value === 'express' ? days * 0.35
                              : days);

        // Обновление UI
        totalEl.textContent = fmt(total);
        ctaEl.textContent   = fmt(total);
        totalSubEl.textContent = `~ ${adjDays} рабочих дней`;
        sumBase.textContent  = fmt(base);
        sumPages.textContent = `${pages}${extraPages > 0 ? ` (+${fmt(extraPagesCost)})` : ''}`;
        sumDesign.textContent  = `×${designMult}`;
        sumOptions.textContent = features.length === 0 ? '—' : `${features.length} (${fmt(featuresCost)})`;
        sumUrgency.textContent = `×${urgencyMult}`;

        // Анимация "пульса" цены
        totalEl.classList.add('bump');
        setTimeout(() => totalEl.classList.remove('bump'), 250);

        // Сохраняем структуру в hidden-поле для отправки
        const calcInput = $('calcResult');
        if (calcInput) {
            calcInput.value = JSON.stringify({
                type: typeInput.value,
                pages,
                design: designInput.value,
                urgency: urgencyInput.value,
                features: featuresList,
                total: Math.round(total),
                estimatedDays: adjDays,
            });
        }

        // Если выбран тип, у которого базово больше страниц — двигаем слайдер
        if (pages < basePages) {
            pagesSlider.value = basePages;
            pagesValue.textContent = basePages;
        }
    }

    // События
    document.querySelectorAll('input[name="type"]').forEach(el => {
        el.addEventListener('change', () => {
            const basePages = parseInt(el.dataset.pages, 10);
            if (parseInt(pagesSlider.value, 10) < basePages) {
                pagesSlider.value = basePages;
                pagesValue.textContent = basePages;
            }
            calculate();
        });
    });

    pagesSlider.addEventListener('input', () => {
        pagesValue.textContent = pagesSlider.value;
        calculate();
    });

    document.querySelectorAll('input[name="design"], input[name="urgency"], .calc-feature input')
        .forEach(el => el.addEventListener('change', calculate));

    // Якорь "Заказать" — плавный скролл
    document.querySelectorAll('.calc-summary__cta').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const target = document.getElementById('orderForm');
            if (target) {
                e.preventDefault();
                window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
            }
        });
    });

    // Стартовый расчёт
    calculate();
})();
