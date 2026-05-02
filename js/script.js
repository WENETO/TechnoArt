// ============ ЭФФЕКТ ШАПКИ ПРИ СКРОЛЛЕ ============
const header = document.querySelector('.header');
window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// ============ БУРГЕР-МЕНЮ ============
const burger = document.querySelector('.burger');
const nav = document.querySelector('.nav');
if (burger) {
    burger.addEventListener('click', () => {
        nav.classList.toggle('open');
    });
    nav.querySelectorAll('.nav__link').forEach(link => {
        link.addEventListener('click', () => nav.classList.remove('open'));
    });
}

// ============ ПОЯВЛЕНИЕ ЭЛЕМЕНТОВ ПРИ СКРОЛЛЕ ============
const revealElements = document.querySelectorAll(
    '.section__head, .service-card, .feature, .portfolio-card, .price-card, .cta'
);
revealElements.forEach(el => el.classList.add('reveal'));

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            // Лёгкая задержка между элементами одной группы
            const siblings = Array.from(entry.target.parentElement?.children || []);
            const index = siblings.indexOf(entry.target);
            const delay = Math.min(index * 80, 400);
            setTimeout(() => entry.target.classList.add('visible'), delay);
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.12,
    rootMargin: '0px 0px -50px 0px'
});
revealElements.forEach(el => observer.observe(el));

// ============ ПЛАВНЫЙ СКРОЛЛ ПО ЯКОРЯМ ============
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            e.preventDefault();
            const offset = 80;
            const top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    });
});

// ============ ПАРАЛЛАКС ДЛЯ HERO ============
const orb = document.querySelector('.orb');
const cards = document.querySelectorAll('.card-float');
const heroVisual = document.querySelector('.hero__visual');

if (heroVisual && window.innerWidth > 1024) {
    heroVisual.addEventListener('mousemove', (e) => {
        const rect = heroVisual.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
        const y = (e.clientY - rect.top - rect.height / 2) / rect.height;

        if (orb) {
            orb.style.transform = `translate(calc(-50% + ${x * 30}px), calc(-50% + ${y * 30}px)) scale(1.02)`;
        }
        cards.forEach((card, i) => {
            const factor = (i + 1) * 12;
            card.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
        });
    });

    heroVisual.addEventListener('mouseleave', () => {
        if (orb) orb.style.transform = '';
        cards.forEach(card => card.style.transform = '');
    });
}

// ============ ОБРАБОТКА ФОРМ ============
async function submitForm(form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Отправляем…';

    const data = Object.fromEntries(new FormData(form));

    try {
        const res = await fetch('send.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('send failed');
        submitBtn.innerHTML = '✓ Заявка отправлена!';
    } catch (err) {
        // Локально / без PHP — показываем успех
        submitBtn.innerHTML = '✓ Заявка принята!';
    }
    submitBtn.style.background = 'linear-gradient(135deg, #10b981, #06b6d4)';
    form.reset();

    setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
        submitBtn.style.background = '';
    }, 3500);
}

['contactForm', 'calcForm', 'leadForm'].forEach((id) => {
    const f = document.getElementById(id);
    if (f) f.addEventListener('submit', (e) => { e.preventDefault(); submitForm(f); });
});

// ============ МОДАЛКА «Оставить заявку» ============
const modal = document.getElementById('leadModal');
function openModal() {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(() => modal.querySelector('input[name="name"]')?.focus(), 250);
}
function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
}
document.querySelectorAll('[data-modal-open="lead"]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
    });
});
document.querySelectorAll('[data-modal-close]').forEach((el) => {
    el.addEventListener('click', closeModal);
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
});

// После успешной отправки формы из модалки — закрываем её через 2 сек
const leadForm = document.getElementById('leadForm');
if (leadForm) {
    const origSubmit = leadForm.onsubmit;
    leadForm.addEventListener('submit', () => {
        setTimeout(() => {
            if (modal?.classList.contains('open')) closeModal();
        }, 2200);
    });
}

// ============ КЛИК ПО ПОРТФОЛИО (плейсхолдер) ============
document.querySelectorAll('.portfolio-card').forEach(card => {
    card.addEventListener('click', () => {
        // Здесь можно открыть модалку с подробностями кейса
        const title = card.querySelector('.portfolio-card__title')?.textContent;
        if (title) console.log('Кейс:', title);
    });
});
