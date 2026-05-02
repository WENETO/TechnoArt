/**
 * 3D-фон ТехноАрт.
 * Wireframe-фигуры медленно вращаются и плавают, частицы летят как звёздное поле.
 * Реагирует на движение мыши и скролл.
 */
(function () {
    if (!window.THREE) return;
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.z = 14;

    const palette = [0x8b5cf6, 0xec4899, 0x06b6d4, 0x22d3ee, 0xc084fc, 0xf472b6];

    // ====== Wireframe-фигуры =====
    const group = new THREE.Group();
    scene.add(group);

    const geos = [
        new THREE.IcosahedronGeometry(1.4, 0),
        new THREE.OctahedronGeometry(1.3, 0),
        new THREE.TorusKnotGeometry(0.85, 0.28, 80, 12),
        new THREE.TorusGeometry(1.1, 0.35, 12, 36),
        new THREE.DodecahedronGeometry(1.3, 0),
        new THREE.TetrahedronGeometry(1.5, 0),
    ];

    const shapes = [];
    const COUNT = 9;
    for (let i = 0; i < COUNT; i++) {
        const geo = geos[i % geos.length];
        const color = palette[i % palette.length];
        const mat = new THREE.MeshBasicMaterial({
            color, wireframe: true, transparent: true, opacity: 0.45,
        });
        const mesh = new THREE.Mesh(geo, mat);
        // Распределяем равномерно по экрану
        mesh.position.set(
            (Math.random() - 0.5) * 26,
            (Math.random() - 0.5) * 16,
            (Math.random() - 0.5) * 8 - 2
        );
        const s = 0.6 + Math.random() * 0.7;
        mesh.scale.setScalar(s);
        mesh.userData = {
            rx: (Math.random() - 0.5) * 0.005,
            ry: (Math.random() - 0.5) * 0.005,
            rz: (Math.random() - 0.5) * 0.003,
            phase: Math.random() * Math.PI * 2,
            baseY: mesh.position.y,
            floatRange: 0.3 + Math.random() * 0.5,
        };
        group.add(mesh);
        shapes.push(mesh);
    }

    // ====== Частицы (звёздное поле) ======
    const PCOUNT = 600;
    const positions = new Float32Array(PCOUNT * 3);
    const colors = new Float32Array(PCOUNT * 3);
    for (let i = 0; i < PCOUNT; i++) {
        positions[i * 3]     = (Math.random() - 0.5) * 50;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 5;
        const c = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
        colors[i * 3]     = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pMat = new THREE.PointsMaterial({
        size: 0.07,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    // ====== Большой светящийся орб (псевдо-bloom через градиентный спрайт) ======
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 256;
    const ctx = glowCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0,   'rgba(236, 72, 153, 0.8)');
    grad.addColorStop(0.4, 'rgba(139, 92, 246, 0.35)');
    grad.addColorStop(1,   'rgba(6, 182, 212, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(18, 18, 1);
    glow.position.set(0, 0, -3);
    scene.add(glow);

    // ====== Интерактив: мышь + скролл ======
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('mousemove', (e) => {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    let scrollT = 0;
    window.addEventListener('scroll', () => {
        scrollT = window.scrollY;
    }, { passive: true });

    const clock = new THREE.Clock();

    function animate() {
        const t = clock.getElapsedTime();

        shapes.forEach((s) => {
            s.rotation.x += s.userData.rx;
            s.rotation.y += s.userData.ry;
            s.rotation.z += s.userData.rz;
            s.position.y = s.userData.baseY + Math.sin(t * 0.6 + s.userData.phase) * s.userData.floatRange;
        });

        points.rotation.y += 0.0006;
        group.rotation.y += 0.0004;

        // Камера: плавно следует за мышью + лёгкий drift от скролла
        mouse.tx += (mouse.x * 1.5 - mouse.tx) * 0.045;
        mouse.ty += (-mouse.y * 0.9 - mouse.ty) * 0.045;
        camera.position.x = mouse.tx;
        camera.position.y = mouse.ty - scrollT * 0.0035;
        camera.lookAt(0, -scrollT * 0.0015, 0);

        // Орб пульсирует
        const pulse = 1 + Math.sin(t * 1.4) * 0.05;
        glow.scale.set(18 * pulse, 18 * pulse, 1);

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // На очень слабых устройствах — отключаем, если FPS просядет (простая защита)
    let lastTime = performance.now();
    let frames = 0;
    let lowFpsCount = 0;
    setInterval(() => {
        const now = performance.now();
        const fps = (frames * 1000) / (now - lastTime);
        frames = 0;
        lastTime = now;
        if (fps < 25) {
            lowFpsCount++;
            if (lowFpsCount > 3) {
                pMat.size = 0.04;
                renderer.setPixelRatio(1);
            }
        } else {
            lowFpsCount = 0;
        }
    }, 2000);
    (function count() { frames++; requestAnimationFrame(count); })();
})();
