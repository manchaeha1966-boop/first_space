// 태양계 3D (Three.js). 크기와 거리는 보기 좋게 조정한 값이며 실제 비율이 아닙니다.
(async () => {
  const stage = document.getElementById("stage");
  const status = document.getElementById("status");
  let THREE, OrbitControls, renderer;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (error) {
    status.textContent = "3D 화면을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 F5를 눌러 주세요.";
    console.error(error);
    return;
  }

  // 이름, 크기, 궤도 반지름, 공전(일), 자전축(도), 색, 무늬, 설명
  const PLANETS = [
    { name: "수성", size: 0.8, dist: 12, days: 88, tilt: 0, colors: ["#8d8680", "#b5ada5", "#6e6862"], kind: "rock", info: "가장 작고 태양에 가장 가까운 행성입니다." },
    { name: "금성", size: 1.4, dist: 17, days: 225, tilt: 177, colors: ["#d9a85c", "#f1d8a0", "#b9813d"], kind: "cloud", info: "두꺼운 이산화탄소 대기 때문에 가장 뜨겁습니다." },
    { name: "지구", size: 1.5, dist: 23, days: 365, tilt: 23.4, colors: ["#1f5fb0", "#3f8f4f", "#ffffff"], kind: "earth", info: "액체 상태의 물이 있고 생명체가 사는 행성입니다." },
    { name: "화성", size: 1.1, dist: 29, days: 687, tilt: 25, colors: ["#b5502c", "#d4794c", "#7d3019"], kind: "rock", info: "표면의 산화철 때문에 붉게 보입니다." },
    { name: "목성", size: 3.8, dist: 42, days: 4333, tilt: 3, colors: ["#c9a27a", "#efe1c6", "#9c6b47"], kind: "band", info: "가장 큰 행성으로, 대적점이라는 거대한 폭풍이 있습니다." },
    { name: "토성", size: 3.2, dist: 55, days: 10759, tilt: 26.7, colors: ["#d8c08a", "#f0e2b8", "#b59a62"], kind: "band", info: "얼음과 암석 조각으로 된 뚜렷한 고리가 있습니다." },
    { name: "천왕성", size: 2.3, dist: 68, days: 30687, tilt: 98, colors: ["#8fd6dc", "#a9e3e6", "#77c2cb"], kind: "band", info: "자전축이 약 98도 기울어 누운 채 돕니다." },
    { name: "해왕성", size: 2.2, dist: 80, days: 60190, tilt: 28, colors: ["#3a5fd0", "#5f86e8", "#2a459c"], kind: "band", info: "태양에서 가장 먼 행성으로 바람이 매우 강합니다." }
  ];

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 4000);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 4;
  controls.maxDistance = 400;

  const rand = (a, b) => a + Math.random() * (b - a);

  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  // 부드러운 빛 번짐 (태양 광채, 성운)
  const glowTexture = canvasTexture(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  });

  function glow(color, size, opacity) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color, opacity, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.setScalar(size);
    return sprite;
  }

  // 행성 표면 무늬를 코드로 그립니다.
  function surface(kind, [base, light, dark]) {
    return canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      function blob(x, y, rx, ry, color, alpha) {
        g.globalAlpha = alpha;
        g.fillStyle = color;
        [x - w, x, x + w].forEach(px => { // 이음새가 보이지 않게 좌우를 이어 그립니다.
          g.beginPath();
          g.ellipse(px, y, rx, ry, 0, 0, Math.PI * 2);
          g.fill();
        });
      }
      if (kind === "band") {
        for (let y = 0; y < h; y += rand(4, 14)) {
          g.globalAlpha = rand(0.2, 0.8);
          g.fillStyle = Math.random() < 0.5 ? light : dark;
          g.fillRect(0, y, w, rand(3, 12));
        }
        if (base === "#c9a27a") blob(340, 165, 34, 18, "#a8452a", 0.95); // 대적점
      } else if (kind === "earth") {
        for (let i = 0; i < 14; i++) {
          const x = rand(0, w), y = rand(45, h - 45);
          for (let j = 0; j < 18; j++) blob(x + rand(-40, 40), y + rand(-22, 22), rand(6, 20), rand(5, 14), light, 0.95);
        }
        for (let i = 0; i < 130; i++) blob(rand(0, w), rand(0, h), rand(8, 36), rand(2, 7), dark, rand(0.1, 0.4));
        g.globalAlpha = 0.9;
        g.fillStyle = dark;
        g.fillRect(0, 0, w, 12);
        g.fillRect(0, h - 14, w, 14);
      } else {
        const cloud = kind === "cloud";
        for (let i = 0; i < 700; i++) {
          const r = rand(2, cloud ? 30 : 10);
          blob(rand(0, w), rand(0, h), cloud ? r * 2.5 : r, cloud ? r / 3 : r, Math.random() < 0.5 ? light : dark, rand(0.1, 0.45));
        }
      }
      g.globalAlpha = 1;
    });
  }

  // 별: 먼 별 + 은하수 띠
  function starField(count, place, size, opacity) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = ["#ffffff", "#bcd2ff", "#fff0d0", "#ffd6c0"].map(c => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      place().toArray(positions, i * 3);
      const c = palette[Math.floor(Math.random() * palette.length)].clone().multiplyScalar(rand(0.4, 1));
      c.toArray(colors, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
      size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity, depthWrite: false
    }));
    scene.add(points);
    return points;
  }
  const onShell = () => new THREE.Vector3().randomDirection().multiplyScalar(rand(700, 1500));
  const sky = starField(6000, onShell, 1.4, 1);
  starField(250, onShell, 2.8, 1);
  const bandTilt = new THREE.Euler(-0.5, 0, 0.28);
  const onBand = () => {
    const a = rand(0, Math.PI * 2);
    return new THREE.Vector3(Math.cos(a) * 900, (Math.random() + Math.random() + Math.random() - 1.5) * 110, Math.sin(a) * 900).applyEuler(bandTilt);
  };
  starField(14000, onBand, 1.2, 0.8);
  ["#3b2f8f", "#14527a", "#6b2466"].forEach(color => {
    for (let i = 0; i < 14; i++) {
      const cloud = glow(color, rand(180, 420), rand(0.16, 0.3));
      cloud.position.copy(onBand());
      scene.add(cloud);
    }
  });

  // 태양
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(6, 64, 64),
    new THREE.MeshBasicMaterial({ map: surface("rock", ["#ffb327", "#fff2a8", "#f06a00"]) })
  );
  scene.add(sun, glow("#ffb347", 28, 0.95), glow("#ff7a1a", 55, 0.4));
  scene.add(new THREE.PointLight("#fff4e0", 2.6, 0, 0), new THREE.AmbientLight("#8090c0", 1.1));

  const labels = [];
  const orbits = new THREE.Group();
  scene.add(orbits);

  function addLabel(text, target, offset) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "label3d";
    el.textContent = text;
    stage.appendChild(el);
    labels.push({ el, target, offset });
    return el;
  }

  const bodies = PLANETS.map((data) => {
    const pivot = new THREE.Group();            // 행성 위치
    const tilt = new THREE.Group();             // 자전축
    tilt.rotation.z = THREE.MathUtils.degToRad(data.tilt);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(data.size, 48, 48),
      new THREE.MeshStandardMaterial({ map: surface(data.kind, data.colors), roughness: 0.95 })
    );
    mesh.userData.name = data.name;
    tilt.add(mesh);
    pivot.add(tilt);
    scene.add(pivot);

    if (data.name === "지구" || data.name === "금성") {
      pivot.add(glow(data.name === "지구" ? "#4da3ff" : "#ffd58a", data.size * 3.4, 0.35));
    }
    if (data.name === "토성") {
      const inner = data.size * 1.35, outer = data.size * 2.4;
      const ring = new THREE.RingGeometry(inner, outer, 128);
      const pos = ring.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getY(i));
        ring.attributes.uv.setXY(i, (r - inner) / (outer - inner), 0.5);
      }
      const stripes = canvasTexture(256, 4, (g) => {
        for (let x = 0; x < 256; x += 2) {
          const gap = x > 150 && x < 166; // 카시니 간극
          g.fillStyle = `rgba(225, 205, 160, ${gap ? 0.08 : rand(0.3, 0.95)})`;
          g.fillRect(x, 0, 2, 4);
        }
      });
      const ringMesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ map: stripes, side: THREE.DoubleSide, transparent: true }));
      ringMesh.rotation.x = Math.PI / 2;
      tilt.add(ringMesh);
    }

    let moon = null;
    if (data.name === "지구") {
      moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 24, 24),
        new THREE.MeshStandardMaterial({ map: surface("rock", ["#9a9a9a", "#c8c8c8", "#666666"]) })
      );
      pivot.add(moon);
    }

    const points = Array.from({ length: 256 }, (_, i) => {
      const a = i / 256 * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * data.dist, 0, Math.sin(a) * data.dist);
    });
    orbits.add(new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: "#6f86c9", transparent: true, opacity: 0.3 })
    ));

    const body = { data, pivot, mesh, moon, angle: rand(0, Math.PI * 2) };
    addLabel(data.name, pivot, data.size + 1).addEventListener("click", () => focus(body));
    return body;
  });

  // 소행성대 (화성과 목성 사이)
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.16),
    new THREE.MeshStandardMaterial({ color: "#8b8178", roughness: 1 }),
    1400
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rocks.count; i++) {
    const a = rand(0, Math.PI * 2), r = rand(33, 37.5);
    dummy.position.set(Math.cos(a) * r, rand(-0.7, 0.7), Math.sin(a) * r);
    dummy.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    dummy.scale.setScalar(rand(0.3, 1.4));
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  scene.add(rocks);

  // 화면 조작
  const info = document.getElementById("info");
  const speed = document.getElementById("speed");
  const pauseButton = document.getElementById("pause");
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let followed = null;
  let flying = 0;
  const lastTarget = new THREE.Vector3();

  function homePosition() {
    // 좁은 화면에서는 더 멀리서 봅니다.
    const far = Math.max(1, 1.5 / camera.aspect);
    return new THREE.Vector3(0, 95, 170).multiplyScalar(far);
  }

  function focus(body) {
    followed = body;
    flying = 1.2;
    lastTarget.copy(body.pivot.position);
    document.getElementById("info-name").textContent = body.data.name;
    document.getElementById("info-text").textContent = body.data.info;
    document.getElementById("info-days").textContent =
      body.data.days < 1000 ? `태양을 한 바퀴: 약 ${body.data.days}일` : `태양을 한 바퀴: 약 ${Math.round(body.data.days / 365.25)}년`;
    info.hidden = false;
  }

  function overview() {
    followed = null;
    flying = 1.2;
    info.hidden = true;
  }

  function showPause() {
    pauseButton.textContent = paused ? "▶ 재생" : "⏸ 멈춤";
  }

  pauseButton.addEventListener("click", () => { paused = !paused; showPause(); });
  document.getElementById("home").addEventListener("click", overview);
  document.getElementById("info-close").addEventListener("click", overview);
  document.getElementById("orbits").addEventListener("change", e => orbits.visible = e.target.checked);
  let showLabels = true;
  document.getElementById("names").addEventListener("change", e => showLabels = e.target.checked);
  showPause();

  // 행성을 직접 눌러도 선택됩니다. (끌어서 돌리는 동작은 제외)
  const ray = new THREE.Raycaster();
  let down = null;
  renderer.domElement.addEventListener("pointerdown", e => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = ray.intersectObjects(bodies.map(b => b.mesh))[0];
    if (hit) focus(bodies.find(b => b.mesh === hit.object));
  });
  controls.addEventListener("start", () => flying = 0);

  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();
  camera.position.copy(homePosition());

  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  let moonAngle = 0;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const days = paused ? 0 : dt * Number(speed.value); // 1초에 지나가는 날 수
    bodies.forEach(body => {
      body.angle += days / body.data.days * Math.PI * 2;
      body.pivot.position.set(Math.cos(body.angle) * body.data.dist, 0, -Math.sin(body.angle) * body.data.dist);
      if (!paused) body.mesh.rotation.y += dt * 0.4;
      if (body.moon) {
        moonAngle += days / 27.3 * Math.PI * 2 * 0.3;
        body.moon.position.set(Math.cos(moonAngle) * 2.8, 0.3, -Math.sin(moonAngle) * 2.8);
      }
    });
    if (!paused) {
      sun.rotation.y += dt * 0.08;
      rocks.rotation.y += days / 1600 * Math.PI * 2;
      sky.rotation.y += dt * 0.002;
    }

    // 선택한 행성을 따라가거나 전체 보기로 돌아갑니다.
    const target = followed ? followed.pivot.position : v.set(0, 0, 0);
    if (followed) {
      camera.position.add(target.clone().sub(lastTarget));
      controls.target.add(target.clone().sub(lastTarget));
      lastTarget.copy(target);
    }
    if (flying > 0) {
      flying -= dt;
      const k = 1 - Math.pow(0.02, dt);
      const goal = followed
        ? target.clone().add(new THREE.Vector3(0.5, 0.35, 1).multiplyScalar(followed.data.size * 5))
        : homePosition();
      camera.position.lerp(goal, k);
      controls.target.lerp(target, k);
      if (flying <= 0) controls.target.copy(target);
    }
    controls.update();
    renderer.render(scene, camera);

    labels.forEach(({ el, target: object, offset }) => {
      const p = object.position.clone();
      p.y += offset;
      p.project(camera);
      el.hidden = !showLabels || p.z > 1;
      el.style.left = `${(p.x + 1) / 2 * stage.clientWidth}px`;
      el.style.top = `${(1 - p.y) / 2 * stage.clientHeight}px`;
    });
  });

  status.hidden = true;
})();
