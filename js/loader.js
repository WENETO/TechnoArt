/**
 * 3D-загрузчик ТехноАрт.
 * 64 разлетевшихся куба собираются в идеальную решётку 4×4×4 — символ "конструктора".
 * После 100% — вся структура взрывается и страница раскрывается.
 */
(function () {
    const loader = document.getElementById('loader');
    if (!loader) return;

    // Лоадер — только при первом заходе на сайт в этой сессии.
    // При переходах между страницами (главная ↔ калькулятор) — сразу сайт.
    if (sessionStorage.getItem('technoart_loaded') === '1') {
        loader.remove();
        return;
    }
    sessionStorage.setItem('technoart_loaded', '1');

    if (!window.THREE) { loader.remove(); return; }
    const lCanvas = document.getElementById('loader-canvas');
    const fill = document.getElementById('progress-fill');
    const num = document.getElementById('progress-num');
    if (!lCanvas) { loader.remove(); return; }

    const renderer = new THREE.WebGLRenderer({ canvas: lCanvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
    cam.position.set(0, 0, 9);

    const palette = [0x8b5cf6, 0xec4899, 0x06b6d4];

    // ====== Решётка из кубов ======
    const SIZE = 4;
    const SPACING = 0.55;
    const half = (SIZE - 1) / 2;
    const cubes = [];
    const cubeGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const edgeGeo = new THREE.EdgesGeometry(cubeGeo);

    for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
            for (let z = 0; z < SIZE; z++) {
                const color = palette[(x + y + z) % palette.length];
                const mat = new THREE.MeshBasicMaterial({
                    color, transparent: true, opacity: 0.92,
                });
                const cube = new THREE.Mesh(cubeGeo, mat);

                const tx = (x - half) * SPACING;
                const ty = (y - half) * SPACING;
                const tz = (z - half) * SPACING;

                // Стартовая позиция — далеко и хаотично
                const angle = Math.random() * Math.PI * 2;
                const radius = 12 + Math.random() * 8;
                const sx = Math.cos(angle) * radius;
                const sy = (Math.random() - 0.5) * 14;
                const sz = Math.sin(angle) * radius;

                cube.position.set(sx, sy, sz);
                cube.userData = {
                    tx, ty, tz, sx, sy, sz,
                    delay: Math.random() * 0.35,   // когда начинает лететь
                    rxStart: Math.random() * Math.PI * 4,
                    ryStart: Math.random() * Math.PI * 4,
                };

                // Контурная подсветка
                const lines = new THREE.LineSegments(
                    edgeGeo,
                    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
                );
                cube.add(lines);

                scene.add(cube);
                cubes.push(cube);
            }
        }
    }

    // ====== Прогресс ======
    let progress = 0;       // визуальное значение (плавное)
    let target = 0;         // куда стремимся
    let exploding = false;
    let explodeStart = 0;

    function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
    function smooth(p) { return p * p * (3 - 2 * p); }

    const startTime = performance.now();
    let lastFrame = startTime;

    function animate(now) {
        const dt = Math.min((now - lastFrame) / 1000, 0.05);
        lastFrame = now;
        const t = (now - startTime) / 1000;

        // Плавный прогресс — бар догоняет target
        progress += (target - progress) * 0.06;
        const p01 = Math.min(progress / 100, 1);
        if (fill) fill.style.width = progress + '%';
        if (num)  num.textContent  = Math.floor(progress) + '%';

        // Сборка кубов
        if (!exploding) {
            cubes.forEach((c) => {
                const d = c.userData;
                const local = Math.max(0, Math.min(1, (p01 - d.delay) / Math.max(0.001, 1 - d.delay)));
                const e = smooth(local);
                c.position.x = d.sx + (d.tx - d.sx) * e;
                c.position.y = d.sy + (d.ty - d.sy) * e;
                c.position.z = d.sz + (d.tz - d.sz) * e;
                c.rotation.x = d.rxStart * (1 - e);
                c.rotation.y = d.ryStart * (1 - e);
            });
        } else {
            // Финальный взрыв
            const k = Math.min((now - explodeStart) / 700, 1);
            const ek = easeOutCubic(k);
            cubes.forEach((c) => {
                const d = c.userData;
                if (!d.ex) {
                    d.ex = (d.tx) * 6 + (Math.random() - 0.5) * 4;
                    d.ey = (d.ty) * 6 + (Math.random() - 0.5) * 4;
                    d.ez = (d.tz) * 6 + (Math.random() - 0.5) * 4;
                }
                c.position.x = d.tx + (d.ex - d.tx) * ek;
                c.position.y = d.ty + (d.ey - d.ty) * ek;
                c.position.z = d.tz + (d.ez - d.tz) * ek;
                c.material.opacity = 0.92 * (1 - ek);
                c.rotation.x += dt * 4;
                c.rotation.y += dt * 4;
            });
        }

        // Поворот всей сцены
        scene.rotation.y = t * 0.45;
        scene.rotation.x = Math.sin(t * 0.35) * 0.18;

        renderer.render(scene, cam);
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    // ====== Логика прогресса ======
    // Имитация "загрузки" — двигаемся до 90%, дальше ждём window.load
    let fakeP = 0;
    const fakeInterval = setInterval(() => {
        fakeP = Math.min(fakeP + 8 + Math.random() * 12, 90);
        target = fakeP;
    }, 180);

    function finish() {
        clearInterval(fakeInterval);
        target = 100;
        // Дожидаемся, пока progress визуально достигнет ~99%
        const checkDone = setInterval(() => {
            if (progress >= 99) {
                clearInterval(checkDone);
                exploding = true;
                explodeStart = performance.now();
                setTimeout(() => {
                    loader.classList.add('hidden');
                    setTimeout(() => loader.remove(), 900);
                }, 700);
            }
        }, 80);
    }

    if (document.readyState === 'complete') {
        setTimeout(finish, 500);
    } else {
        window.addEventListener('load', () => setTimeout(finish, 500));
    }

    // Подстраховка — если что-то пошло не так и страница висит дольше 8 сек
    setTimeout(() => {
        if (!exploding) finish();
    }, 8000);

    window.addEventListener('resize', () => {
        cam.aspect = window.innerWidth / window.innerHeight;
        cam.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
})();
