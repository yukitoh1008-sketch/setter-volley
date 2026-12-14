// 地域リーグの会場「市民体育館」v1  2026-12-10
// 林さん 2026-12-10「地域リーグの市民体育館で同様に部品に分けて作り方をリサーチしてから作って」
// 調査メモ：20261210_市民体育館の部品と作り方_調査_v1.md
//
// 作り方（なぜこうしているか）:
//   - 建物と備品（壁・窓・暗幕・2階の通路・天井の鉄骨・照明・審判台・長机・ベンチ・ボールかご…）は Blender で作り、
//     照明の光と影を絵に焼きこんである（tools/blender_gym_v1.py → tools/make_gym_v1.py）。
//     ゲームは「材質の色 × 焼きこんだ明るさ」を貼るだけなので、光の計算をしない＝軽い。
//   - 床（木目・ライン）、床のつや、ネット、得点板の数字、横断幕、観客はゲームの中で作る（試合や見る場所で変わる物）。
//   - 床のつや：床を少しだけすかして、床の下に「天井の照明の映りこみ」だけを置く。会場をもう一度描く方法（鏡）より、ずっと軽い。
//   - 選手の影は、影だけを描く透明な板を床に重ねて出す。
// 2026-12-10 国内3部の「県の総合体育館」もこのファイルで作る（opts.kind = 'pref'）。林さん「次のコート作って」
//   違い：ひと回り大きい・片側に段々の固定席（座席と数百人の観客はここでまとめて描く）・コートに緑のシート・置き看板の広告
//   建物は tools/blender_pref_v1.py → tools/make_gym_v1.py pref
// 2026-12-10 国内2部の「地方アリーナ」も（opts.kind = 'reg'）。林さん「2部に進んで」
//   違い：両側に12段の観客席・黒い天井・オレンジ×青のシート・光って切りかわる広告板・電光の得点板
//   建物は tools/blender_reg_v1.py → tools/make_gym_v1.py reg
// 2026-12-10 国内トップリーグの「トップアリーナ」も（opts.kind = 'top'）。林さん「1部を作り直す」（前のアリーナ 20261209_arena_court_v2.js の代わり）
//   違い：4方向に観客席（ほぼ満員・エンドは応援団の色）・コートの真上に4面の画面・観客席の前を1周する光る広告
//   建物は tools/blender_top_v1.py → tools/make_gym_v1.py top
// 2026-12-10 世界クラブ選手権の「ワールドアリーナ」も（opts.kind = 'world'）。林さん「次つくろう」
//   トップ v2 をひと回り大きく（約1万6千席）＋まん中に4面の大画面・屋根の縁に各国の旗（架空の国）・動くスポットライト（点が入ると強くなる）
//   建物は tools/blender_world_v1.py → tools/make_gym_v1.py world
// 2026-12-10 林さん「世界選手権はこんな感じ」（写真）→ 世界は、観客席を暗く・コートだけ一段高い舞台（青緑×オレンジ）にして明るく浮かび上がらせる
// 使い方は アリーナ（20261209_arena_court_v2.js）と同じ：group / apply(scene) / restore(scene) / update(秒, dt) / cheer(強さ)
// 座標はゲーム本体と同じ：コートは x が ±4.5m、z が ±9m、ネットは z=0。味方は +z 側。

export function buildGym(THREE, opts = {}) {
  const mobile = !!opts.mobile, kind = opts.kind || 'gym';
  // 会場ごとの決まり（大きさ・照明の並び・得点板の位置など。Blender の方と同じ数字）
  const CFG = {
    gym: { dir: 'gym_v1', FX: 17, FZ: 21, LAMP_Y: 10.6, LX: [-12, -6, 0, 6, 12], LZ: [-15, -9, -3, 3, 9, 15], CEIL: 12.5, sb: [7.36, -1.7], slogan: 'スポーツで 笑顔あふれる まち', sloganY: 9.2, crowdVol: 0.35, cheerK: 0.7 },
    pref: { dir: 'pref_v1', FX: 20, FZ: 24, LAMP_Y: 12.4, LX: [-14, -7, 0, 7, 14], LZ: [-18, -12, -6, 0, 6, 12, 18], CEIL: 15, sb: [8.06, -2.6], slogan: 'ようこそ 県立総合体育館へ', sloganY: 10.6, crowdVol: 0.6, cheerK: 0.85,
      ST_X0: -13, ST_Y0: 3.2, ROWS: 8, ROW_D: 0.85, ROW_H: 0.42, GAL_Y: 5.0, GAL_W: 1.5 },
    reg: { dir: 'reg_v1', FX: 24, FZ: 26, LAMP_Y: 15.6, CEIL: 18, LAMPS: [-9, -3, 3, 9].flatMap(x => [-15, -9, -3, 3, 9, 15].map(z => [x, z])), led: true, crowdVol: 0.8, cheerK: 1.0, bg: 0x050608,
      ST_X0: 13, ST_Y0: 1.6, ROWS: 12, ROW_D: 0.85, ROW_H: 0.45, ST_Z: 21, GAL_Y: 1.6, GAL_W: 0, league: '国内2部リーグ', sheet: [0x1f4a94, 0xd8652a, 25.9, 38], fill: 0.46,
      stands: [-1, 1].map(sd => ({ ax: 'x', sd, f: 13, rows: 12, half: 21, aisles: [-14, -7, 0, 7, 14] })),
      boards: [[0, -16, 18, 0], [0, 16, 18, Math.PI], [-12.2, 0, 20, Math.PI / 2], [12.2, 0, 20, -Math.PI / 2]], ribbons: [] },
    // トップ v2（林さん「トップチームにしてはアリーナが小さすぎ」）：丸く囲む2層の観客席（約1万2千席）・丸屋根・光の輪。数字は tools/blender_top_v2.py と同じ
    top: { dir: 'top_v2', FX: 42.5, FZ: 49.5, LAMP_Y: 20.3, CEIL: 21, LAMPS: [...[-6, 0, 6].flatMap(x => [-11, -5.5, 0, 5.5, 11].map(z => [x, z])), ...[...Array(12)].map((_, i) => [10 * Math.cos(i / 12 * Math.PI * 2), 13 * Math.sin(i / 12 * Math.PI * 2)])],
      led: 'wall2', crowdVol: 1.0, cheerK: 1.2, bg: 0x05060a, fog: [110, 230], chairColor: 0x9a1b26,
      ST_X0: 13, ST_Y0: 1.6, ROW_D: 0.85, ROW_H: 0.45, GAL_Y: 1.6, GAL_W: 0, league: '国内トップリーグ', sheet: [0x2fb3b6, 0xe6844a, 25.9, 39.9], fill: 0.82,
      bowl: { X0: 13, Z0: 20, R: 6, tiers: [{ d0: 0, rows: 14, D: 0.85, H: 0.45, y0: 1.6, chairs: true }, { d0: 14, rows: 18, D: 0.8, H: 0.55, y0: 9.6, chairs: false }] },
      boards: [[0, -15, 20, 0], [0, 15, 20, Math.PI]], ribbons: [], bowlRibbons: [[-0.03, 0.35, 0.9], [13.97, 8.15, 1.25]],
      beams: 12, rig: { x: 6, y: 20.4, z0: -11, dz: 4.4 }, beamK: 0.8 }, // 林さん「トップのアリーナにもスポットライトつけて」：照明やぐらの左右の棒（x=±6）に6台ずつ。会場が明るいので少し控えめ
    world: { dir: 'world_v1', FX: 48.7, FZ: 56.7, LAMP_Y: 22.3, CEIL: 23, LAMPS: [...[-7, 7].flatMap(x => [-13, -6.5, 0, 6.5, 13].map(z => [x, z])), ...[...Array(14)].map((_, i) => [12 * Math.cos(i / 14 * Math.PI * 2), 15.6 * Math.sin(i / 14 * Math.PI * 2)])],
      led: 'hang', hang: { w: 8.8, h: 4.0, half: 4.61, y: 18 }, crowdVol: 1.0, cheerK: 1.3, bg: 0x04040a, fog: [130, 280], chairColor: 0x0a0812, crowdK: 0.06, floorTint: 0x16161a, platform: { x: 11, z: 16, h: 0.4 },
      ST_X0: 14, ST_Y0: 1.6, ROW_D: 0.85, ROW_H: 0.45, GAL_Y: 1.6, GAL_W: 0, league: 'WORLD CLUB CHAMPIONSHIP', en: true, sheet: [0x2ec2c8, 0xe9884a, 22, 32], fill: 0.85,
      bowl: { X0: 14, Z0: 22, R: 7, tiers: [{ d0: 0, rows: 16, D: 0.85, H: 0.45, y0: 1.6, chairs: true }, { d0: 16, rows: 22, D: 0.8, H: 0.55, y0: 10.5, chairs: false }] },
      flags: { d: 34.4, y: 23.2, n: 56 }, beams: 12,
      boards: [[0, -15.4, 20, 0], [0, 15.4, 20, Math.PI]], ribbons: [], bowlRibbons: [[-0.03, 0.35, 0.9], [15.97, 9.05, 1.3]] },
  }[kind];
  const base = opts.base || `./assets/${CFG.dir}/`;
  const G = new THREE.Group(); G.name = 'gym';
  const disposables = []; const keep = o => (disposables.push(o), o);
  const U = { uTime: { value: 0 }, uCheer: { value: 0 } };
  const { FX, FZ, LAMP_Y } = CFG, GAL_Y = CFG.GAL_Y ?? 4.5, GAL_W = CFG.GAL_W ?? 1.8;
  const LM_K = opts.lmK ?? Math.PI * 1.25; // 焼きこんだ明るさの倍率（three.js の基本の材質は、光の絵を 1/π して使うので π を掛けて戻す）
  const tl = new THREE.TextureLoader();
  const tex = (f, srgb = true, flipY = true) => { const t = tl.load(base + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flipY; t.anisotropy = 8; return keep(t); };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; keep(t); t.canvas = c; return t; };

  // ---------------- 床 ----------------
  const SFX = mobile ? '_1k' : ''; // スマホは 1024 ドットの絵（2048 の4分の1の大きさ）
  const lmFloor = tex(`lm_floor${SFX}.png`);
  const wood = tex('wood_floor.jpg'); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2 * FX / 1.2, 2 * FZ / 1.2);
  const FLOOR_OP = 0.88; // つや：床の下の映りこみが 12% すける
  const floorMat = keep(new THREE.MeshBasicMaterial({ map: wood, lightMap: lmFloor, lightMapIntensity: LM_K / FLOOR_OP * 0.92, transparent: true, opacity: FLOOR_OP, depthWrite: true }));
  const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(2 * FX, 2 * FZ)), floorMat); floor.rotation.x = -Math.PI / 2; floor.renderOrder = -3; floor.name = 'gymFloor'; G.add(floor);

  // ほかの競技のライン（バスケ＝赤、バドミントン＝緑）。1枚の絵に描いて床に重ねる。色は体育館ごとに違う（決まりはない）
  const LW = mobile ? 1024 : 2048, LH = LW, px = x => (x + FX) / (2 * FX) * LW, py = z => (z + FZ) / (2 * FZ) * LH, sx = LW / (2 * FX), sz = LH / (2 * FZ);
  const lineTex = canvasTex(LW, LH, (c) => {
    c.clearRect(0, 0, LW, LH); c.lineCap = 'butt';
    const rect = (x0, z0, x1, z1) => c.strokeRect(px(x0), py(z0), px(x1) - px(x0), py(z1) - py(z0));
    const seg = (x0, z0, x1, z1) => { c.beginPath(); c.moveTo(px(x0), py(z0)); c.lineTo(px(x1), py(z1)); c.stroke(); };
    const arc = (x, z, r, a0, a1) => { c.beginPath(); c.ellipse(px(x), py(z), r * sx, r * sz, 0, a0, a1); c.stroke(); };
    // バスケ（28m×15m。コートの長い方向は z）
    c.strokeStyle = 'rgba(178,52,40,0.95)'; c.lineWidth = 0.05 * sx;
    rect(-7.5, -14, 7.5, 14); seg(-7.5, 0, 7.5, 0); arc(0, 0, 1.8, 0, Math.PI * 2);
    for (const s of [-1, 1]) {
      const zb = s * (14 - 1.575);                       // ゴールの真下
      rect(-2.45, s > 0 ? 14 - 5.8 : -14, 2.45, s > 0 ? 14 : -14 + 5.8);   // 制限区域
      arc(0, s * (14 - 5.8), 1.8, 0, Math.PI * 2);       // フリースローの円
      const a = Math.acos(6.6 / 6.75);                    // 3ポイント：横の直線（サイドから0.9m）と、半径6.75mの弧
      if (s > 0) arc(0, zb, 6.75, Math.PI + a, Math.PI * 2 - a); else arc(0, zb, 6.75, a, Math.PI - a);
      const zj = zb - s * 6.75 * Math.sin(a);
      seg(-6.6, s * 14, -6.6, zj); seg(6.6, s * 14, 6.6, zj);
    }
    // バドミントン（13.4m×6.1m）× 4面。エンド側のフリーゾーンに横向き
    c.strokeStyle = 'rgba(40,140,80,0.95)'; c.lineWidth = 0.04 * sx;
    for (const zc of [-15.2, 15.2]) for (const xc of [-7.3, 7.3]) {
      const x0 = xc - 6.7, x1 = xc + 6.7, z0 = zc - 3.05, z1 = zc + 3.05;
      rect(x0, z0, x1, z1); seg(xc, z0, xc, z1);                         // 外わく・ネットの下
      seg(x0, z0 + 0.46, x1, z0 + 0.46); seg(x0, z1 - 0.46, x1, z1 - 0.46);    // シングルスのサイド
      for (const d of [-1, 1]) { seg(xc + d * 1.98, z0, xc + d * 1.98, z1); seg(xc + d * (6.7 - 0.76), z0, xc + d * (6.7 - 0.76), z1); // ショートサービス・ダブルスのロングサービス
        seg(xc + d * 1.98, zc, xc + d * 6.7, zc); }                        // センター
    }
  });
  const lineMat = keep(new THREE.MeshBasicMaterial({ map: lineTex, lightMap: lmFloor, lightMapIntensity: LM_K * 0.92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const lines2 = new THREE.Mesh(floor.geometry, lineMat); lines2.rotation.x = -Math.PI / 2; lines2.position.y = 0.001; lines2.renderOrder = -2; if (!CFG.sheet) G.add(lines2); // 2部・トップはシートの下にかくれるので描かない

  // バレーのライン（白・幅5cm）。いちばん近くに見えるので、絵ではなく細い板でくっきり描く（アリーナと同じ）
  const VL = [];
  const vl = (cx, cz, w, d) => VL.push([cx, cz, w, d]);
  vl(-4.5, 0, 0.05, 18.05); vl(4.5, 0, 0.05, 18.05); vl(0, -9, 9.05, 0.05); vl(0, 9, 9.05, 0.05);
  vl(0, 0, 9, 0.05); vl(0, 3, 9, 0.05); vl(0, -3, 9, 0.05);
  for (const z of [-3, 3]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) vl(s * (4.5 + 0.175 + i * 0.35), z, 0.15, 0.05);
  const vlGeo = keep(new THREE.PlaneGeometry(1, 1)); vlGeo.rotateX(-Math.PI / 2);
  const vlMesh = new THREE.InstancedMesh(vlGeo, keep(new THREE.MeshBasicMaterial({ color: 0xd8d4c8, transparent: true, depthWrite: false })), VL.length);
  const dm = new THREE.Object3D();
  VL.forEach(([cx, cz, w, d], i) => { dm.position.set(cx, 0.003, cz); dm.scale.set(w, 1, d); dm.rotation.set(0, 0, 0); dm.updateMatrix(); vlMesh.setMatrixAt(i, dm.matrix); });
  vlMesh.renderOrder = -1; G.add(vlMesh);

  // 緑のシート（3部）：コートの部分だけ。下のバスケの線はシートにかくれる。床の光の絵をそのまま使えるよう、UV を床と同じ決まりで付ける
  const floorUV = geo => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + FX) / (2 * FX), (FZ - p.getZ(i)) / (2 * FZ)); uv.needsUpdate = true; return geo; };
  if (kind === 'pref') {
    const sg = keep(new THREE.PlaneGeometry(9.3, 18.3)); sg.rotateX(-Math.PI / 2); floorUV(sg);
    const sheet = new THREE.Mesh(sg, keep(new THREE.MeshBasicMaterial({ color: 0x2c7a4b, lightMap: lmFloor, lightMapIntensity: LM_K * 0.92, transparent: true, opacity: 0.94, depthWrite: false })));
    sheet.position.y = 0.0015; sheet.renderOrder = -1.5; G.add(sheet);
  }
  if (CFG.sheet) { // 2部：外は青・コートの中はオレンジ。トップ：外はえんじ・コートの中は砂色（観客席の前まで敷く）
    const sheetMat = c => keep(new THREE.MeshBasicMaterial({ color: c, lightMap: lmFloor, lightMapIntensity: LM_K * 0.92, transparent: true, opacity: 0.95, depthWrite: false }));
    const g1 = keep(new THREE.PlaneGeometry(CFG.sheet[2], CFG.sheet[3])); g1.rotateX(-Math.PI / 2); floorUV(g1);
    const g2 = keep(new THREE.PlaneGeometry(9, 18)); g2.rotateX(-Math.PI / 2); floorUV(g2);
    const s1 = new THREE.Mesh(g1, sheetMat(CFG.sheet[0])); s1.position.y = 0.0012; s1.renderOrder = -1.6; G.add(s1);
    const s2 = new THREE.Mesh(g2, sheetMat(CFG.sheet[1])); s2.position.y = 0.0018; s2.renderOrder = -1.5; G.add(s2);
    if (CFG.platform) { // 世界：シートの部分だけ一段高い舞台。まわりの床は低く暗く。舞台のふちに細い光の線
      const { x: PX, z: PZ, h: PH } = CFG.platform; floor.position.y = -PH; floorMat.color.set(CFG.floorTint);
      const skirt = []; const sk = (w, cx, cz, ry) => { const g = new THREE.PlaneGeometry(w, PH); g.translate(0, -PH / 2, 0); g.rotateY(ry); g.translate(cx, 0, cz); skirt.push(g); };
      sk(2 * PX, 0, PZ, 0); sk(2 * PX, 0, -PZ, Math.PI); sk(2 * PZ, PX, 0, Math.PI / 2); sk(2 * PZ, -PX, 0, -Math.PI / 2);
      if (opts.mergeGeometries) { G.add(new THREE.Mesh(keep(opts.mergeGeometries(skirt)), keep(new THREE.MeshBasicMaterial({ color: 0x0b0c10 }))));
        const line = skirt.map(g => { const l = g.clone(); l.scale(1, 0.1, 1); l.translate(0, -0.03, 0); return l; }); // ふちの光の線
        const lm = new THREE.Mesh(keep(opts.mergeGeometries(line)), keep(new THREE.MeshBasicMaterial({ color: 0x6fe8ff, fog: false }))); lm.position.y = 0.0; lm.scale.set(1.001, 1, 1.001); G.add(lm); line.forEach(g => g.dispose()); }
      skirt.forEach(g => g.dispose());
    }
  }

  // 選手の影（影だけを描く透明な板）
  const shadowCatcher = new THREE.Mesh(keep(CFG.platform ? new THREE.PlaneGeometry(2 * CFG.platform.x, 2 * CFG.platform.z) : new THREE.PlaneGeometry(30, 38)), keep(new THREE.ShadowMaterial({ opacity: 0.34, depthWrite: false })));
  shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.004; shadowCatcher.receiveShadow = true; shadowCatcher.renderOrder = 0; G.add(shadowCatcher);

  // 床のつや：床の下（鏡に映った位置）に、照明の光のぼんやりした玉を置く。見る場所に合わせて映りこみが動く
  const glowTex = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,246,225,1)'); g.addColorStop(0.25, 'rgba(255,240,210,0.55)'); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  // 30個の玉を、上を向いた板としてまとめて1回で描く（1個ずつだと描く回数が30回になる。2026-12-10 林さん「これ重くない？」で直した）
  const glowMat = keep(new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  const LAMPS = CFG.LAMPS ? CFG.LAMPS.slice() : []; if (!CFG.LAMPS) for (const x of CFG.LX) for (const z of CFG.LZ) LAMPS.push([x, z]);
  const glowGeo = keep(new THREE.PlaneGeometry(3.2, 3.2)); glowGeo.rotateX(-Math.PI / 2);
  const glows = new THREE.InstancedMesh(glowGeo, glowMat, LAMPS.length); const gd = new THREE.Object3D();
  LAMPS.forEach(([x, z], i) => { gd.position.set(x, -LAMP_Y, z); gd.updateMatrix(); glows.setMatrixAt(i, gd.matrix); });
  glows.renderOrder = -10; glows.frustumCulled = false; G.add(glows);
  const under = new THREE.Mesh(keep(new THREE.PlaneGeometry(2 * FX, 2 * FZ)), keep(new THREE.MeshBasicMaterial({ color: 0x3a3029, fog: false }))); // 床の下の「映った天井」
  under.rotation.x = -Math.PI / 2; under.position.y = -CFG.CEIL; under.renderOrder = -11; G.add(under);

  // ---------------- 建物と備品（Blender で作って焼きこんだもの）----------------
  const lmRoom = tex(`lm_room${SFX}.png`, true, false); // glTF の UV は上下が逆なので flipY しない
  const ready = new Promise(res => {
    if (!opts.GLTFLoader || !opts.mergeGeometries) { res(false); return; }
    new opts.GLTFLoader().load(base + `${CFG.dir}.glb`, g => {
      // Blender の材質ごとに部品が分かれて届く（22個＝描く回数22回）。材質の色を頂点の色に移して、
      // 「焼きこんだ明るさを掛ける物」と「光る物（照明・窓・非常口）」の2つにまとめる → 描く回数2回
      const lit = [], glow = []; g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        const m0 = o.material, name = (m0.name || ''), emit = name.startsWith('E_');
        const c = emit ? (name === 'E_lamp' ? new THREE.Color(1, 0.96, 0.88) : name === 'E_window' ? new THREE.Color(0.035, 0.05, 0.1) : new THREE.Color(0.25, 1, 0.45)) : m0.color.clone();
        const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'uv') geo.deleteAttribute(k);
        const n = geo.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        (emit ? glow : lit).push(geo); m0.dispose(); o.geometry.dispose();
      });
      const mk = (list, mat, nm) => { if (!list.length) return; const geo = keep(opts.mergeGeometries(list)); list.forEach(x => x.dispose());
        const me = new THREE.Mesh(geo, keep(mat)); me.name = nm; me.matrixAutoUpdate = false; me.frustumCulled = false; G.add(me); };
      mk(lit, new THREE.MeshBasicMaterial({ vertexColors: true, lightMap: lmRoom, lightMapIntensity: LM_K }), 'gymBuilding');
      mk(glow, new THREE.MeshBasicMaterial({ vertexColors: true }), 'gymLights');
      res(true);
    }, undefined, () => res(false));
  });

  // ---------------- ネット（アリーナと同じ作り。支柱は Blender の方にある）----------------
  const NET_H = opts.netH ?? 2.43, NET_W = 9.5;
  const NG = new THREE.Group(); NG.name = 'gymNet'; G.add(NG);
  const meshTex = canvasTex(32, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(15,15,18,0.95)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.repeat.set(NET_W / 0.1, 1 / 0.1);
  const netMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(NET_W, 1)), keep(new THREE.MeshBasicMaterial({ map: meshTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })));
  netMesh.position.set(0, NET_H - 0.5, 0); NG.add(netMesh);
  const bandMat = keep(new THREE.MeshLambertMaterial({ color: 0xf2f2ee }));
  const band = (w, h, x, y) => { const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, 0.012)), bandMat); m.position.set(x, y, 0); m.castShadow = true; NG.add(m); };
  band(NET_W, 0.07, 0, NET_H - 0.035); band(NET_W, 0.05, 0, NET_H - 1 + 0.025);
  for (const s of [-1, 1]) band(0.05, 1, s * 4.475, NET_H - 0.5);
  const wireMat = keep(new THREE.MeshBasicMaterial({ color: 0x2a2a2a }));
  for (const s of [-1, 1]) for (const y of [NET_H - 0.035, NET_H - 0.975]) { const w = new THREE.Mesh(keep(new THREE.BoxGeometry(5.1 - NET_W / 2, 0.006, 0.006)), wireMat); w.position.set(s * (NET_W / 2 + (5.1 - NET_W / 2) / 2), y, 0); NG.add(w); }
  const antTex = canvasTex(4, 64, (x, w, h) => { for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#f4f4f4' : '#d42a2a'; x.fillRect(0, i * h / 18, w, h / 18 + 1); } });
  const antMat = keep(new THREE.MeshLambertMaterial({ map: antTex }));
  for (const s of [-1, 1]) { const ant = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.005, 0.005, 1.8, 8)), antMat); ant.position.set(s * 4.505, NET_H - 1 + 0.9, 0.012); NG.add(ant); }

  // ---------------- 防球ネット（エンドの壁の前に下がる緑の網）----------------
  const bnTex = canvasTex(32, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(40,90,55,0.85)'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h); });
  bnTex.wrapS = bnTex.wrapT = THREE.RepeatWrapping; bnTex.repeat.set(2 * FX / 0.12, 6 / 0.12);
  const bnMat = keep(new THREE.MeshBasicMaterial({ map: bnTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xb0b0b0 }));
  if (kind === 'gym') for (const s of [-1, 1]) { const n = new THREE.Mesh(keep(new THREE.PlaneGeometry(2 * FX - 0.4, 6)), bnMat); n.position.set(0, 3.0, s * (FZ - 0.6)); G.add(n);
    const pipe = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.03, 0.03, 2 * FX - 0.4, 8)), keep(new THREE.MeshBasicMaterial({ color: 0x3a3c40 }))); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 6.02, s * (FZ - 0.6)); G.add(pipe); }

  // ---------------- 横断幕と、町のスローガン ----------------
  const banner = (w, h, draw) => { const t = canvasTex(Math.round(w * 160), Math.round(h * 160), draw); const m = keep(new THREE.MeshBasicMaterial({ map: t, color: 0xd8d4cc, side: THREE.DoubleSide })); const me = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m); me.userData.tex = t; return me; };
  const brush = (c, text, w, h, color, size) => { // 手書き風：1文字ずつ少し傾けて、大きさをゆらす
    c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = 'center';
    const chars = [...text], step = Math.min(size * 1.05, (w * 0.92) / chars.length); let r = 9;
    chars.forEach((ch, i) => { r = (r * 16807) % 2147483647; const k = (r / 2147483647 - 0.5);
      c.save(); c.translate(w / 2 + (i - (chars.length - 1) / 2) * step, h / 2 + k * size * 0.08); c.rotate(k * 0.12);
      c.font = `bold ${Math.round(size * (0.94 + k * 0.1))}px "HG行書体","HGP行書体","Yu Mincho","YuMincho","Hiragino Mincho ProN",serif`; c.fillText(ch, 0, 0); c.restore(); });
  };
  const banners = [];
  const makeBanner = (x, z, side, w) => { const b = banner(w, 0.9, () => {}); b.position.set(x, GAL_Y + 0.5, z); b.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; G.add(b); banners.push(b); return b; };
  if (kind === 'gym') {
    makeBanner(FX - GAL_W - 0.06, 6, 1, 6.5); makeBanner(FX - GAL_W - 0.06, -6, 1, 6.5);   // 右の2階（味方側・相手側）
    makeBanner(-(FX - GAL_W - 0.06), 6, -1, 6.5); makeBanner(-(FX - GAL_W - 0.06), -6, -1, 6.5);
  } else if (kind === 'pref') { // 3部：右の2階の通路と、左の固定席の最前列の手すり
    makeBanner(FX - GAL_W - 0.06, 6, 1, 6.5); makeBanner(FX - GAL_W - 0.06, -6, 1, 6.5);
    for (const [b, z] of [[makeBanner(CFG.ST_X0 + 0.12, 6, -1, 7), 6], [makeBanner(CFG.ST_X0 + 0.12, -6, -1, 7), -6]]) b.position.y = CFG.ST_Y0 + 0.4;
  } else { // 2部：両側の観客席の最前列の手すり
    for (const sd of [1, -1]) for (const z of [6, -6]) { const b = makeBanner(sd * (CFG.ST_X0 - 0.12), z, sd, 7); b.position.y = CFG.ST_Y0 + 0.5; }
  }
  let nameBanner = null;
  if (kind === 'top') { // 味方のチーム名の大きな幕（コートの上・相手側につるす）
    nameBanner = banner(10, 1.9, () => {}); nameBanner.material.color.set(0xa8a8a8); /* 明るすぎると光のにじみで極太の字がつぶれる */ nameBanner.position.set(0, 17.2, -13); G.add(nameBanner);
  }
  if (kind === 'world') { // 大会の名前の幕（相手側のエンドの上）
    const wb = banner(16, 2.2, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#2a1060'); g.addColorStop(0.5, '#5a2aa8'); g.addColorStop(1, '#2a1060'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#e8b040'; c.fillRect(0, 0, W, H * 0.06); c.fillRect(0, H * 0.94, W, H * 0.06);
      c.fillStyle = '#ffffff'; let fs = Math.round(H * 0.52); const F = px => `900 ${px}px "Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI","Yu Gothic","Meiryo UI",sans-serif`; c.font = F(fs); c.letterSpacing = '4px'; while (fs > 10 && c.measureText('WORLD CLUB CHAMPIONSHIP').width > W * 0.92) c.font = F(--fs); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WORLD CLUB CHAMPIONSHIP', W / 2, H / 2 + 4); });
    wb.material.color.set(0xffffff); wb.position.set(0, 20.5, -30); G.add(wb);
  }
  function setNameBanner(us) {
    if (!nameBanner) return; const t = nameBanner.userData.tex, c = t.canvas.getContext('2d'), W = t.canvas.width, H = t.canvas.height;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d4fd8'); g.addColorStop(1, '#0f2f9a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.font = `900 ${Math.round(H * 0.6)}px "Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI","Yu Gothic","Meiryo UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(us, W / 2, H / 2 + 4); t.needsUpdate = true;
  }
  function setBanners(us, opp) { setNameBanner(us);
    const txt = CFG.en ? [`GO ${us}!`, `${opp} FIGHT!`, `${us} FOR THE TITLE`, `LET'S GO ${opp}!`] // 世界大会は英語の応援幕
      : [`${us}　一本集中！`, `${opp}　ファイト！`, `目指せ優勝　${us}`, `${opp}　いつも通り！`];
    banners.forEach((b, i) => { const t = b.userData.tex, c = t.canvas.getContext('2d'), W = t.canvas.width, H = t.canvas.height;
      c.fillStyle = i % 2 ? '#f3efe4' : '#fbfaf5'; c.fillRect(0, 0, W, H);
      c.fillStyle = i % 2 ? '#9a1d22' : '#1f3d8a'; c.fillRect(0, 0, W, H * 0.07); c.fillRect(0, H * 0.93, W, H * 0.07);
      if (CFG.en) { let fs = Math.round(H * 0.6); const F = px => `italic 900 ${px}px "Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI",sans-serif`; c.font = F(fs); while (fs > 10 && c.measureText(txt[i]).width > W * 0.9) c.font = F(--fs);
        c.fillStyle = i % 2 ? '#b11f24' : '#14306f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt[i], W / 2, H / 2 + 2); }
      else brush(c, txt[i], W, H, i % 2 ? '#b11f24' : '#14306f', H * 0.62); t.needsUpdate = true; });
  }
  const slogan = banner(10, 1.0, (c, W, H) => { c.fillStyle = '#f4f1e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#245a2e'; c.font = `bold ${H * 0.55}px "Meiryo UI","Yu Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CFG.slogan, W / 2, H / 2 + 2); });
  slogan.position.set(0, CFG.sloganY || 9, -FZ + 0.1); if (CFG.slogan) G.add(slogan);

  // ---------------- 得点板（めくり式。台は Blender、数字はここで描く）----------------
  // 2部は、相手側の壁の大きな電光の得点板（枠は Blender）
  const SB = CFG.led ? canvasTex(1024, 472, () => {}) : canvasTex(512, 300, () => {}); let sbKey = '';
  const sbMat = keep(new THREE.MeshBasicMaterial({ map: SB, color: CFG.led ? 0xd4d4d4 : 0xd0ccc4, fog: !CFG.led }));
  const sbFace = new THREE.Mesh(keep(CFG.led ? new THREE.PlaneGeometry(10, 4.6) : new THREE.PlaneGeometry(1.16, 0.66)), sbMat);
  if (CFG.led === 'wall2') { // トップ v2：相手側の上につるした2面の画面（同じ絵）＋味方のチーム名の大きな幕
    const parts = [-1, 1].map(sd => { const g = new THREE.PlaneGeometry(8, 3.7); g.translate(sd * 15, 0, 0); return g; });
    sbFace.geometry = keep(opts.mergeGeometries ? opts.mergeGeometries(parts) : parts[0]); sbFace.position.set(0, 24, -36);
    const back = new THREE.Mesh(keep(opts.mergeGeometries([-1, 1].map(sd => { const g = new THREE.BoxGeometry(8.4, 4.1, 0.3); g.translate(sd * 15, 0, -0.17); return g; }))), keep(new THREE.MeshBasicMaterial({ color: 0x0a0b0e })));
    back.position.copy(sbFace.position); G.add(back);
  } else if (CFG.led === 'hang') { // トップ：コートの真上の4面の画面（同じ絵を4面に貼る。1回で描く）
    const hg = CFG.hang || { w: 6.4, h: 2.95, half: 3.31, y: 16 };
    const parts = [0, 1, 2, 3].map(i => { const g = new THREE.PlaneGeometry(hg.w, hg.h); g.translate(0, 0, hg.half); g.rotateY(i * Math.PI / 2); return g; });
    sbFace.geometry = keep(opts.mergeGeometries ? opts.mergeGeometries(parts) : parts[0]); sbFace.position.set(0, hg.y, 0);
  } else if (CFG.led) sbFace.position.set(0, 10.5, -FZ + 0.31); else { sbFace.position.set(CFG.sb[0], 1.05, CFG.sb[1]); sbFace.rotation.y = -Math.PI / 2; }
  G.add(sbFace);
  // 電光掲示板 v2（林さん「電光掲示板がださすぎ　デザインをリサーチして」→ 20261210_電光掲示板のデザイン_調査_v1.md）
  //   暗い背景・色はチームの色と金だけ・白の細長い太い数字・サーブ権の印・セットの丸・タイムアウトの棒・セットポイントの帯・点が入ると光る線
  // 林さん「フォントがださい」→ 見本（tools/work/font_sample_v1.html）から A「角ばった太い数字」を選択。
  //   数字はフォントを使わず、字の形のデータ（4×7のます目の線）から自分で描く → スマホでもPCでも同じ見た目
  //   日本語は極太のゴシック（PC：Noto Sans JP、iPhone：ヒラギノ、Android：Noto Sans CJK）
  const TXTF = '"Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI","Yu Gothic","Meiryo UI",sans-serif';
  const DIG = {
    0: [[[0, 0], [4, 0], [4, 7], [0, 7], [0, 0]]], 1: [[[0, 1], [1.3, 0], [1.3, 7]]],
    2: [[[0, 0], [4, 0], [4, 3.5], [0, 3.5], [0, 7], [4, 7]]], 3: [[[0, 0], [4, 0], [4, 7], [0, 7]], [[1, 3.5], [4, 3.5]]],
    4: [[[0, 0], [0, 3.8], [4, 3.8]], [[3.2, 0], [3.2, 7]]], 5: [[[4, 0], [0, 0], [0, 3.3], [4, 3.3], [4, 7], [0, 7]]],
    6: [[[4, 0], [0, 0], [0, 7], [4, 7], [4, 3.5], [0, 3.5]]], 7: [[[0, 0], [4, 0], [4, 1.5], [1.6, 7]]],
    8: [[[0, 0], [4, 0], [4, 7], [0, 7], [0, 0]], [[0, 3.5], [4, 3.5]]], 9: [[[4, 3.5], [0, 3.5], [0, 0], [4, 0], [4, 7], [0, 7]]],
  };
  // 数字を描く。cx,cy＝まん中、h＝高さ、align＝'center'|'left'|'right'（cx をどこに合わせるか）
  function drawDigits(c, str, cx, cy, h, col, align = 'center') {
    const u = h / 7, gap = u * 1.4, ws = [...str].map(ch => (ch === '1' ? 1.6 : 4) * u), tw = ws.reduce((a, b) => a + b, 0) + (ws.length - 1) * gap; // 「1」は細い
    const x0 = align === 'left' ? cx + u * 0.7 : align === 'right' ? cx - tw - u * 0.7 : cx - tw / 2;
    c.save(); c.translate(x0, cy); c.transform(1, 0, -0.12, 1, 0, 0); // 少し右に傾ける
    c.strokeStyle = col; c.lineWidth = u * 1.25; c.lineJoin = 'miter'; c.lineCap = 'square';
    let ox = 0; [...str].forEach((ch, i) => { const oy = -h / 2; if (i) ox += ws[i - 1] + gap; for (const pl of DIG[ch] || []) { c.beginPath(); pl.forEach(([x, y], k) => { const px = ox + x * u, py = oy + y * u; k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); } });
    c.restore();
  }
  let ledFlash = { side: null, t: 9 }, ledLast = null;
  function drawLed(s, dt = 0) {
    const c = SB.canvas.getContext('2d'), W = 1024, H = 472, EN = !!CFG.en, nm0 = opts.names ? opts.names() : { us: 'われらのクラブ', opp: '相手' };
    const nm = EN ? { us: nm0.usEn || 'HOME', opp: nm0.oppEn || 'GUEST' } : nm0; // 世界大会はアルファベット
    const GOLD = '#e8b040', DIM = '#7d8aa3';
    // チームの色が暗い（紺・黒など）と暗い背景に沈むので、明るくして使う
    const lift = (hex, def) => { let C = new THREE.Color(hex || def); const hsl = {}; C.getHSL(hsl); if (hsl.s < 0.25) { C = new THREE.Color(def); C.getHSL(hsl); } // 白・黒・灰色は色にならないので決まった色（味方は青・相手は赤）
      C.setHSL(hsl.h, Math.max(hsl.s, 0.6), Math.min(0.62, Math.max(hsl.l, 0.46))); return '#' + C.getHexString(); }; // 色味を残して、暗い背景で見える明るさにそろえる
    const cu = lift(s.cu, '#2a62d8'), co = lift(s.co, '#d43a3a');
    const tgt = s.tgt || 25, toWin = s.toWin || 3;
    // 点が入ったら、その側を光らせる
    if (ledLast && (s.us !== ledLast.us || s.opp !== ledLast.opp) && s.us + s.opp > 0) ledFlash = { side: s.us !== ledLast.us ? 'us' : 'opp', t: 0, t0: performance.now() };
    ledLast = { us: s.us, opp: s.opp }; if (ledFlash.t0) ledFlash.t = (performance.now() - ledFlash.t0) / 1000; // 止めている間も時間で消えるように
    c.fillStyle = '#05070b'; c.fillRect(0, 0, W, H);
    // 上の帯：リーグ名・第何セット・何点先取
    c.fillStyle = '#0b111c'; c.fillRect(0, 0, W, 60); c.fillStyle = GOLD; c.fillRect(0, 58, W, 3);
    c.textBaseline = 'middle'; c.font = `800 26px ${TXTF}`; c.fillStyle = '#c9d3e6';
    c.textAlign = 'left'; c.fillText(CFG.league, 24, 31); c.textAlign = 'right'; c.fillText(EN ? `RACE TO ${tgt}` : `${tgt}点先取`, W - 24, 31);
    c.textAlign = 'center'; c.font = `900 30px ${TXTF}`; c.fillStyle = '#ffffff'; c.fillText(EN ? `SET ${s.setNo || 1}` : `第${s.setNo || 1}セット`, W / 2, 31);
    // まん中の仕切り
    c.fillStyle = '#18202e'; c.fillRect(W / 2 - 1, 76, 2, 316);
    const panel = (k) => {
      const L = k === 'us', x0 = L ? 0 : W / 2, cx = x0 + W / 4, col = L ? cu : co, name = L ? nm.us : nm.opp, pts = L ? s.us : s.opp, sets = L ? s.su : s.so, to = L ? s.toUs : s.toOpp;
      c.fillStyle = col; c.fillRect(L ? 0 : W - 18, 61, 18, 336);                              // 外側のチームの色の帯
      // チーム名とサーブ権
      c.font = `900 ${[...name].length > 8 ? 32 : 40}px ${TXTF}`; c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.fillText(name, cx, 106);
      if (s.srv === k) { const nw = c.measureText(name).width, bx = L ? cx + nw / 2 + 30 : cx - nw / 2 - 30, by = 106;
        c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(bx, by, 13, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#05070b'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(bx - 7, by - 4, 12, -0.3, 1.2); c.stroke(); c.beginPath(); c.arc(bx + 6, by + 7, 11, 3.3, 4.6); c.stroke(); }
      // 点数
      const fl = ledFlash.side === k ? Math.max(0, 1 - ledFlash.t / 1.1) : 0;
      drawDigits(c, String(pts), cx, 246, 156, '#ffffff');
      if (fl > 0) { const wbar = 300 * Math.min(1, ledFlash.t / 0.25); c.globalAlpha = 0.35 + fl * 0.65; c.fillStyle = col; c.fillRect(cx - wbar / 2, 340, wbar, 8); c.globalAlpha = 1; }
      // セットの取り数（丸）とタイムアウトの残り（棒）
      for (let i = 0; i < toWin; i++) { const px = cx + (i - (toWin - 1) / 2) * 34; c.beginPath(); c.arc(px, 372, 11, 0, Math.PI * 2);
        if (i < sets) { c.fillStyle = col; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.stroke(); } else { c.strokeStyle = '#3a4456'; c.lineWidth = 3; c.stroke(); } }
      for (let i = 0; i < 2; i++) { c.fillStyle = (to ?? 2) > i ? '#e8e8e8' : '#262d3a'; c.fillRect(L ? 36 + i * 34 : W - 36 - 28 - i * 34, 368, 28, 8); }
      c.font = `900 18px ${TXTF}`; c.fillStyle = DIM; c.textAlign = L ? 'left' : 'right'; c.fillText('TO', L ? 36 : W - 36, 350); c.textAlign = 'center';
    };
    panel('us'); panel('opp');
    // 下の帯：セットポイントなどの状況、ふだんは各セットの結果
    const sp = (a, b) => a >= tgt - 1 && a - b >= 1, won = (a, b) => a >= tgt && a - b >= 2;
    let st = null;
    if (!won(s.us, s.opp) && !won(s.opp, s.us)) {
      const MP = EN ? 'MATCH POINT' : 'マッチポイント', SP = EN ? 'SET POINT' : 'セットポイント';
      if (s.us >= tgt - 1 && s.us === s.opp) st = [EN ? 'DEUCE' : 'デュース', GOLD, '#1a1200'];
      else if (sp(s.us, s.opp)) st = [s.su === toWin - 1 ? MP : SP, cu];
      else if (sp(s.opp, s.us)) st = [(s.so === toWin - 1 ? MP : SP), co];
      if (st && !st[2]) { const C = new THREE.Color(st[1]); st[2] = (0.2126 * C.r + 0.7152 * C.g + 0.0722 * C.b) > 0.45 ? '#10141c' : '#ffffff'; } // 帯の色が明るいときは黒い字
    }
    if (st) { c.fillStyle = st[1]; c.fillRect(0, 404, W, 68); c.fillStyle = st[2]; c.font = `900 44px ${TXTF}`; c.fillText(st[0], W / 2, 438); }
    else {
      c.fillStyle = '#0b111c'; c.fillRect(0, 404, W, 68);
      const hist = s.hist || [];
      if (!hist.length) { c.fillStyle = DIM; c.font = `800 24px ${TXTF}`; c.fillText(EN ? '●  SERVE        TO  TIMEOUTS LEFT' : 'サーブ権の印：●　　タイムアウトの残り：TO', W / 2, 439); }
      hist.forEach(([a, b], i) => { const w = 150, x = W / 2 + (i - (hist.length - 1) / 2) * (w + 14);
        c.fillStyle = '#141c2b'; c.fillRect(x - w / 2, 414, w, 48); c.font = `800 16px ${TXTF}`; c.fillStyle = DIM; c.fillText(EN ? `SET ${i + 1}` : `第${i + 1}セット`, x, 425);
        drawDigits(c, String(a), x - 10, 448, 18, a > b ? '#ffffff' : '#7d879b', 'right'); c.fillStyle = '#5b6578'; c.fillRect(x - 5, 447, 10, 3);
        drawDigits(c, String(b), x + 10, 448, 18, b > a ? '#ffffff' : '#7d879b', 'left'); });
    }
    SB.needsUpdate = true;
  }
  function drawScore(s) {
    const c = SB.canvas.getContext('2d'), W = 512, H = 300;
    c.fillStyle = '#20242b'; c.fillRect(0, 0, W, H);
    const card = (x, y, w, h, n, col) => { c.fillStyle = '#f6f6f2'; c.fillRect(x, y, w, h); c.fillStyle = '#9a9a96'; c.fillRect(x, y + h / 2 - 1, w, 2);
      c.fillStyle = col; c.font = `bold ${h * 0.86}px "Arial Narrow","Meiryo UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x + w / 2, y + h / 2 + 4); };
    // コートから見て左＝相手（-z）、右＝味方（+z）
    const two = n => [Math.floor(n / 10), n % 10];
    const [o1, o2] = two(s.opp), [u1, u2] = two(s.us);
    card(14, 20, 100, 170, o1, '#b01818'); card(120, 20, 100, 170, o2, '#b01818');
    card(292, 20, 100, 170, u1, '#16348a'); card(398, 20, 100, 170, u2, '#16348a');
    card(150, 205, 70, 80, s.so, '#b01818'); card(292, 205, 70, 80, s.su, '#16348a');
    c.fillStyle = '#e8e8e8'; c.font = 'bold 26px "Meiryo UI",sans-serif'; c.textAlign = 'center'; c.fillText('セット', 256, 245);
    SB.needsUpdate = true;
  }
  const drawBoard = CFG.led ? drawLed : drawScore;
  drawBoard({ us: 0, opp: 0, su: 0, so: 0 });

  // ---------------- 観客（2階の家族・仲間と、パイプいすの人）----------------
  // 角を丸めた長方形の線（外へ d メートル）の上に、間かく step で点を打つ。[x, z, 内向きの x, 内向きの z]
  function bowlPts(d, step) {
    const { X0, Z0, R } = CFG.bowl, cx = X0 - R, cz = Z0 - R, r = R + d, P = [];
    for (const [q, sx, sz] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]]) for (let j = 0; j <= 16; j++) { const a = (q + j / 16) * Math.PI / 2; P.push([sx * cx + r * Math.cos(a), sz * cz + r * Math.sin(a)]); }
    P.push(P[0]); const out = []; let carry = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 1e-6) continue;
      const tx = (x1 - x0) / L, tz = (z1 - z0) / L; let t = carry;
      for (; t < L; t += step) out.push([x0 + tx * t, z0 + tz * t, -tz, tx]);
      carry = t - L;
    }
    return out;
  }
  const seats = []; let rs = 2026; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const chairs = []; // 3部の固定席の座席
  if (kind === 'gym') {
    for (const s of [-1, 1]) for (let z = -18; z <= 18; z += 1.1) if (rnd() < (mobile ? 0.35 : 0.5)) seats.push({ x: s * (FX - GAL_W + 0.45 + rnd() * 0.3), y: GAL_Y, z: z + (rnd() - 0.5) * 0.4, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, stand: true, side: z > 0 ? 1 : -1 });
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) if (rnd() < 0.45) seats.push({ x: -11.0 - row * 0.9, y: 0.42, z: -4.5 + i * 1.0, ry: Math.PI / 2, stand: false, side: 0 });
  } else if (CFG.bowl) {
    // トップ v2：丸く囲む観客席。下の層は座席＋人、上の層は遠いので人だけ（座席の色は建物の方に塗ってある）
    // 相手の応援席は、相手側の右の角（下と上の層）。ほかは味方の応援（紺・青のTシャツが多い）
    for (const t of CFG.bowl.tiers) for (let r = 0; r < t.rows; r++) {
      const d = t.d0 + r * t.D + t.D * 0.55, y = t.y0 + r * t.H;
      for (const [x, z, nx, nz] of bowlPts(d, 0.52)) {
        if (rnd() < 0.035) continue; // ところどころの通路
        if (t.chairs) chairs.push([x, y, z, Math.atan2(-nz, nx)]);
        const away = x > 4 && z < -10;
        const p = (mobile ? CFG.fill * 0.5 : CFG.fill) * (t.chairs ? 1 : 0.95);
        if (rnd() < p) seats.push({ x: x - nx * 0.05, y: y + (t.chairs ? 0.42 : 0.3), z: z - nz * 0.05, ry: Math.atan2(nx, nz), stand: false, side: z > 0 ? 1 : -1, cheer: away ? 'opp' : 'us', far: !t.chairs });
      }
    }
    // アリーナ席（エンドの床に並べたいす）
    for (const sd of [-1, 1]) for (let r = 0; r < 5; r++) for (let x = -9; x <= 9; x += 0.55) {
      if (Math.abs(x) < 0.7) continue; const z = sd * ((CFG.platform ? CFG.platform.z + 0.8 : 16.3) + r * 0.8), fy = CFG.platform ? -CFG.platform.h : 0;
      chairs.push([x, fy, z, sd > 0 ? Math.PI / 2 : -Math.PI / 2]);
      if (rnd() < (mobile ? 0.5 : 0.92)) seats.push({ x, y: fy + 0.42, z: z + sd * 0.05, ry: sd > 0 ? Math.PI : 0, stand: false, side: sd, cheer: sd < 0 && x > 0 ? 'opp' : 'us' });
    }
  } else if (CFG.stands) {
    // 2部：両側に12段・半分くらい埋まる。トップ：4方向・ほぼ満員（エンドは応援団）。通路はあける。スマホは人を減らす
    for (const st of CFG.stands) for (let r = 0; r < st.rows; r++) for (let a = -st.half + 0.8; a <= st.half - 0.8; a += 0.52) {
      if (st.aisles.some(q => Math.abs(a - q) < 0.6)) continue;
      const d = st.sd * (st.f + r * CFG.ROW_D + CFG.ROW_D * 0.55), y = CFG.ST_Y0 + r * CFG.ROW_H, sd = st.sd;
      const [x, z] = st.ax === 'x' ? [d, a] : [a, d];
      // 座席はもともと +x を向く。人はもともと +z を向く
      const chairRy = st.ax === 'x' ? (sd > 0 ? Math.PI : 0) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2), manRy = st.ax === 'x' ? (sd > 0 ? -Math.PI / 2 : Math.PI / 2) : (sd > 0 ? Math.PI : 0);
      chairs.push([x, y, z, chairRy]);
      const p = (mobile ? CFG.fill * 0.55 : CFG.fill) * (1.15 - r * 0.02) * (1.1 - Math.abs(a) / 60);
      const ox = st.ax === 'x' ? -sd * 0.05 : 0, oz = st.ax === 'z' ? -sd * 0.05 : 0;
      if (rnd() < p) seats.push({ x: x + ox, y: y + 0.42, z: z + oz, ry: manRy, stand: false, side: z > 0 ? 1 : -1, cheer: st.cheer });
    }
  } else {
    // 固定席：8段 × 約86席。半分くらい埋まる（数百人）。通路（z = -12, 0, 12）はあける。前の方・真ん中ほど人が多い
    for (let r = 0; r < CFG.ROWS; r++) for (let z = -CFG.FZ + 1.0; z <= CFG.FZ - 1.0; z += 0.52) {
      if ([-12, 0, 12].some(a => Math.abs(z - a) < 0.6)) continue;
      const x = CFG.ST_X0 - r * CFG.ROW_D - CFG.ROW_D * 0.55, y = CFG.ST_Y0 + r * CFG.ROW_H;
      chairs.push([x, y, z]);
      const p = (mobile ? 0.32 : 0.5) * (1.15 - r * 0.05) * (1.1 - Math.abs(z) / 60);
      if (rnd() < p) seats.push({ x: x + 0.05, y: y + 0.42, z: z + (rnd() - 0.5) * 0.06, ry: Math.PI / 2, stand: false, side: z > 0 ? 1 : -1 });
    }
    for (let z = -20; z <= 20; z += 1.3) if (rnd() < (mobile ? 0.2 : 0.3)) seats.push({ x: FX - GAL_W + 0.45 + rnd() * 0.3, y: GAL_Y, z, ry: -Math.PI / 2, stand: true, side: z > 0 ? 1 : -1 });
  }
  const bodyGeo = keep(new THREE.CylinderGeometry(0.15, 0.2, 0.62, 6)); bodyGeo.translate(0, 0.32, 0);
  const legGeo = keep(new THREE.CylinderGeometry(0.15, 0.13, 0.8, 6)); legGeo.translate(0, -0.4, 0); // 立っている人の足（すわっている人は使わない）
  const headGeo = keep(new THREE.IcosahedronGeometry(0.115, 0)); headGeo.translate(0, 0.76, 0);
  const sway = mat => { mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.uniforms.uCheer = U.uCheer;
    sh.vertexShader = 'uniform float uTime;\nuniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x * 1.73 + instanceMatrix[3].z * 2.31;
  transformed.x += sin(uTime * (1.2 + fract(ph * 0.137)) + ph) * transformed.y * 0.06;
  transformed.y += max(0.0, sin(uTime * (7.0 + fract(ph * 0.31) * 3.0) + ph)) * uCheer * (0.08 + fract(ph * 0.71) * 0.14);
#endif`); }; mat.customProgramCacheKey = () => 'gymCrowd'; return mat; };
  const crowdMat = keep(sway(new THREE.MeshLambertMaterial({ color: 0xffffff })));
  // 遠い観客（上の層）は、もっと簡単な形（三角形 16 個）で、別にまとめて描く。近い人の形（約 44 個）の 3 分の 1 くらい
  const farSeats = seats.filter(p => p.far); for (let i = seats.length - 1; i >= 0; i--) if (seats[i].far) seats.splice(i, 1);
  const n = seats.length, nStand = seats.filter(p => p.stand).length;
  const bodies = new THREE.InstancedMesh(bodyGeo, crowdMat, n), heads = new THREE.InstancedMesh(headGeo, crowdMat, n), legs = new THREE.InstancedMesh(legGeo, crowdMat, Math.max(1, nStand));
  const CAS = [0x2b2b2b, 0x555555, 0x24324a, 0x6a4a30, 0x3a5a3a, 0xb0a080, 0x7a3050, 0xc09030, 0x8a8f98, 0x2f6fd8], PANTS = [0x1c1f26, 0x2a3346, 0x4a4036, 0x222222];
  const SKIN = [0xf1c9a5, 0xe0ac85, 0xc68e66], HAIR = [0x1a1410, 0x2b1e14, 0x4a3420, 0x111111, 0x8a8a8a];
  const col = new THREE.Color(); let li = 0; const CK = CFG.crowdK ?? 0.8; // 観客の明るさ（世界は暗い客席）
  seats.forEach((p, i) => {
    const yb = p.stand ? p.y + 0.8 : p.y; dm.position.set(p.x, yb, p.z); dm.rotation.set(0, p.ry, 0); const k = 0.92 + rnd() * 0.14; dm.scale.set(k, k, k); dm.updateMatrix();
    bodies.setMatrixAt(i, dm.matrix); heads.setMatrixAt(i, dm.matrix); bodies.setColorAt(i, col.set(p.cheer && rnd() < 0.75 ? (p.cheer === 'us' ? [0x1a3a9a, 0x2a62d8, 0xf2f2f2] : [0xc0222c, 0xe0b020, 0xf2f2f2])[Math.floor(rnd() * 3)] : CAS[Math.floor(rnd() * CAS.length)]).multiplyScalar(CK)); // エンドは応援団（味方＝紺、相手＝赤のTシャツ）
    heads.setColorAt(i, col.set(rnd() < 0.7 ? HAIR[Math.floor(rnd() * HAIR.length)] : SKIN[Math.floor(rnd() * SKIN.length)]).multiplyScalar(CK * 1.06));
    if (p.stand) { legs.setMatrixAt(li, dm.matrix); legs.setColorAt(li, col.set(PANTS[Math.floor(rnd() * PANTS.length)])); li++; }
  });
  for (const m of [bodies, heads, legs]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; G.add(m); }
  if (farSeats.length && opts.mergeGeometries) {
    const fb = new THREE.CylinderGeometry(0.17, 0.21, 0.62, 4, 1, true).toNonIndexed(); fb.translate(0, 0.32, 0);
    const fh = new THREE.OctahedronGeometry(0.12, 0); fh.translate(0, 0.76, 0);
    const paint = (g, r, gg, b) => { const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set([r, gg, b], i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
    paint(fb, 1, 1, 1); paint(fh, 0.28, 0.24, 0.21); // 頭は暗い色（髪）
    const fg = keep(opts.mergeGeometries([fb, fh])); fb.dispose(); fh.dispose();
    const far = new THREE.InstancedMesh(fg, keep(sway(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }))), farSeats.length);
    farSeats.forEach((p, i) => { dm.position.set(p.x, p.y, p.z); dm.rotation.set(0, p.ry, 0); const k = 0.95 + rnd() * 0.1; dm.scale.set(k, k, k); dm.updateMatrix(); far.setMatrixAt(i, dm.matrix);
      far.setColorAt(i, col.set(p.cheer && rnd() < 0.75 ? (p.cheer === 'us' ? [0x1a3a9a, 0x2a62d8, 0xf2f2f2] : [0xc0222c, 0xe0b020, 0xf2f2f2])[Math.floor(rnd() * 3)] : CAS[Math.floor(rnd() * CAS.length)]).multiplyScalar(CK)); });
    far.frustumCulled = false; far.castShadow = far.receiveShadow = false; G.add(far);
  }
  if (chairs.length && opts.mergeGeometries) { // 座席（青いプラスチック）：座面と背もたれを1つの形にして、まとめて描く
    const a = new THREE.BoxGeometry(0.42, 0.06, 0.44); a.translate(0, 0.42, 0); const b = new THREE.BoxGeometry(0.05, 0.36, 0.44); b.translate(-0.2, 0.62, 0);
    const cg = keep(opts.mergeGeometries([a, b])); a.dispose(); b.dispose();
    const cm = new THREE.InstancedMesh(cg, keep(new THREE.MeshLambertMaterial({ color: CFG.chairColor ?? 0x1d4f9a })), chairs.length);
    chairs.forEach(([x, y, z, ry = 0], i) => { dm.position.set(x, y, z); dm.rotation.set(0, ry, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); cm.setMatrixAt(i, dm.matrix); });
    cm.castShadow = cm.receiveShadow = false; G.add(cm);
  }

  // ---------------- 置き看板の広告（3部）----------------
  // 30枚を1つの形にまとめて1回で描く。広告は全部このゲームの中の架空の店（実在の会社名は使わない）
  if (kind === 'pref' && opts.mergeGeometries) {
    const ADS = [['みなと信用金庫', '#0d3b7a', '#ffffff'], ['ひかり整骨院', '#ffffff', '#1d6b3a'], ['まるやま運送', '#c8281e', '#ffffff'], ['県バレーボール協会', '#ffffff', '#16348a'],
      ['さくら歯科クリニック', '#f4d9e4', '#7a1d45'], ['あおば不動産', '#1d6b3a', '#ffffff'], ['スポーツのタナカ', '#f2b21b', '#1a1a1a'], ['はやて電器', '#16348a', '#ffd34d'],
      ['やまびこ製麺', '#ffffff', '#8a2b0e'], ['ほしの保険', '#2a2a2a', '#ffffff'], ['つばさ自動車学校', '#e85a1b', '#ffffff'], ['県民スポーツ振興', '#ffffff', '#245a2e']];
    const AW = 512, AH = 160, atlas = canvasTex(AW * 2, AH * 6, c => ADS.forEach(([t, bg, fg], i) => { const x = (i % 2) * AW, y = Math.floor(i / 2) * AH;
      c.fillStyle = bg; c.fillRect(x, y, AW, AH); c.fillStyle = fg; c.font = `900 ${t.length > 8 ? 52 : 64}px "Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI","Yu Gothic","Meiryo UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + AW / 2, y + AH / 2 + 3);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 6; c.strokeRect(x + 3, y + 3, AW - 6, AH - 6); }));
    const parts = []; let ai = 0;
    const board = (x, z, ry) => { // 山形の看板：前の面（広告）を少し後ろへ傾ける
      const g = new THREE.PlaneGeometry(1.8, 0.62); const cell = ai++ % ADS.length, u0 = (cell % 2) / 2, v1 = 1 - Math.floor(cell / 2) / 6, v0 = v1 - 1 / 6;
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.5, v0 + uv.getY(i) / 6);
      g.rotateX(-0.22); g.translate(0, 0.34, 0); g.rotateY(ry); g.translate(x, 0, z); parts.push(g); };
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) board(-8 + i * 2, s * 14, s > 0 ? Math.PI : 0); // エンドの後ろ（コートの方を向く）
    for (let i = 0; i < 9; i++) board(-10, -8 + i * 2, Math.PI / 2);                                // 固定席の前
    const ag = keep(opts.mergeGeometries(parts)); parts.forEach(g => g.dispose());
    const ads = new THREE.Mesh(ag, keep(new THREE.MeshBasicMaterial({ map: atlas, color: 0xc4c2bc }))); ads.name = 'gymAds'; G.add(ads);
  }
  // 観客を照らす光は本体の光をそのまま使う（Lambert）。2階は少し暗めに見える

  // ---------------- 光る広告板（2部）----------------
  // 8つの広告を横に並べた1枚の絵を、板の上で少しずつずらして切りかえる。広告は全部架空（実在の会社名は使わない）
  let ledTex = null, ledT = 0;
  if (CFG.boards && opts.mergeGeometries) {
    const LADS = CFG.en ? [['SORANO ELECTRIC', '#0a2a6e', '#ffffff'], ['AMATERASU AIR', '#ffffff', '#b0121b'], ['MIKAZUKI MOTORS', '#101010', '#e8e8e8'], ['KOGANE FOODS', '#ffcc1a', '#3a1a00'],
      ['HOSHIZORA TELECOM', '#4a1a8a', '#ffffff'], ['MIDORI LIFE', '#1a8a3a', '#ffffff'], ['HAYABUSA SECURITIES', '#0a4a8a', '#ffd34d'], ['WORLD CLUB CHAMPIONSHIP', '#d2a048', '#2a0a14']] // 世界大会はアルファベット
      : kind === 'top' ? [['ソラノ電機', '#0a2a6e', '#ffffff'], ['アマテラス航空', '#ffffff', '#b0121b'], ['ミカヅキ自動車', '#101010', '#e8e8e8'], ['こがね食品', '#ffcc1a', '#3a1a00'],
      ['ほしぞら通信', '#4a1a8a', '#ffffff'], ['みどり生命', '#1a8a3a', '#ffffff'], ['ハヤブサ証券', '#0a4a8a', '#ffd34d'], [CFG.league, '#d2a048', '#2a0a14']] : [['ソラノ電機', '#0a2a6e', '#ffffff'], ['はやて運輸', '#d81e2a', '#ffffff'], ['つばめモバイル', '#ffffff', '#0a7a4a'], ['こがね食品', '#ffcc1a', '#3a1a00'],
      ['ひかりスポーツ', '#101010', '#ff8a1a'], ['みどり生命', '#1a8a3a', '#ffffff'], ['ナミキ建設', '#2a2a2a', '#ffd34d'], ['国内2部リーグ', '#163a9a', '#ffffff']];
    ledTex = canvasTex(2048, 128, c => LADS.forEach(([t, bg, fg], i) => { const x = i * 256; c.fillStyle = bg; c.fillRect(x, 0, 256, 128);
      c.fillStyle = fg; let fs = t.length > 6 ? 34 : 42; const F = px => `900 ${px}px "Noto Sans JP","Hiragino Sans","Noto Sans CJK JP","Yu Gothic UI","Yu Gothic","Meiryo UI",sans-serif`; c.font = F(fs); while (fs > 14 && c.measureText(t).width > 236) c.font = F(--fs); // 長い英語は板に収まるまで小さく
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + 128, 66); }));
    ledTex.wrapS = THREE.RepeatWrapping;
    const AD_M = 1.8, parts = [], backs = [];
    const led = (x, z, len, ry, back = true) => { const g = new THREE.PlaneGeometry(len, 0.9); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / (AD_M * 8));
      g.translate(0, 0.5, 0); g.rotateY(ry); g.translate(x, 0, z); parts.push(g);
      if (!back) return; const b = new THREE.BoxGeometry(len + 0.1, 1.0, 0.12); b.translate(0, 0.5, -0.07); b.rotateY(ry); b.translate(x, 0, z); backs.push(b); };
    for (const [x, z, len, ry] of CFG.boards) led(x, z, len, ry);       // コートのまわりの置き板
    for (const [x, z, len, ry] of CFG.ribbons) led(x, z, len, ry, false);
    for (const [d, y0, h] of CFG.bowlRibbons || []) { // 丸く囲む観客席の前の壁を1周する帯
      const pts = bowlPts(d, 0.6); pts.push(pts[0]); const pos = [], uv = [], idx = []; let u = 0;
      pts.forEach(([x, z], i) => { if (i) u += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); const uu = u / (16 * h); // 広告1つ＝高さの2倍の幅、8つで絵が1周
        pos.push(x, y0, z, x, y0 + h, z); uv.push(uu, 0, uu, 1); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      g.computeVertexNormals(); parts.push(g);
    } // 観客席の前の壁を1周する帯（壁に貼るので裏の箱は要らない）
    const lg = keep(opts.mergeGeometries(parts)), bg = keep(opts.mergeGeometries(backs)); parts.concat(backs).forEach(g => g.dispose());
    const ledMesh = new THREE.Mesh(lg, keep(new THREE.MeshBasicMaterial({ map: ledTex, color: 0xb4b4b4, fog: false, side: THREE.DoubleSide }) /* 真っ白だと光がにじみすぎるので少し落とす */)); ledMesh.name = 'gymLed'; ledMesh.position.y = 0.001; G.add(ledMesh);
    G.add(new THREE.Mesh(bg, keep(new THREE.MeshBasicMaterial({ color: 0x0c0d10 }))));
  }

  // ---------------- 各国の旗（世界）：屋根の縁につるす。国は全部架空。1つの形にまとめて1回で描く ----------------
  if (CFG.flags && CFG.bowl && opts.mergeGeometries) {
    const FL = [['#d62828', '#ffffff', '#1d3d9a', 'h'], ['#1a8a4a', '#ffffff', '#e8a020', 'v'], ['#101010', '#e0b020', '#c02020', 'h'], ['#1d6fd8', '#ffffff', '#1d6fd8', 'cross'],
      ['#ffffff', '#c02030', '#ffffff', 'v'], ['#2a1a7a', '#e8c040', '#2a1a7a', 'star'], ['#e87a20', '#ffffff', '#1a8a4a', 'v'], ['#0a5a3a', '#ffffff', '#0a5a3a', 'star'],
      ['#c01a1a', '#ffd400', '#c01a1a', 'cross'], ['#1a4a9a', '#ffd400', '#d62828', 'h'], ['#5ab0e8', '#ffffff', '#5ab0e8', 'h'], ['#7a1a2a', '#ffffff', '#7a1a2a', 'star']];
    const FW = 192, FH = 128, ft = canvasTex(FW * 4, FH * 3, c => FL.forEach(([a, b, d, kd], i) => { const x = (i % 4) * FW, y = Math.floor(i / 4) * FH;
      if (kd === 'h') [a, b, d].forEach((cc, k) => { c.fillStyle = cc; c.fillRect(x, y + k * FH / 3, FW, FH / 3 + 1); });
      else if (kd === 'v') [a, b, d].forEach((cc, k) => { c.fillStyle = cc; c.fillRect(x + k * FW / 3, y, FW / 3 + 1, FH); });
      else if (kd === 'cross') { c.fillStyle = a; c.fillRect(x, y, FW, FH); c.fillStyle = b; c.fillRect(x + FW * 0.3, y, FW * 0.14, FH); c.fillRect(x, y + FH * 0.43, FW, FH * 0.14); }
      else { c.fillStyle = a; c.fillRect(x, y, FW, FH); c.fillStyle = b; c.beginPath(); const cx = x + FW / 2, cy = y + FH / 2; for (let k = 0; k < 10; k++) { const rr = k % 2 ? 14 : 34, an = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(cx + rr * Math.cos(an), cy + rr * Math.sin(an)); } c.fill(); }
    }));
    const fparts = []; const pts = bowlPts(CFG.flags.d, 1); const stepN = Math.floor(pts.length / CFG.flags.n);
    for (let i = 0; i < CFG.flags.n; i++) { const [x, z, nx, nz] = pts[i * stepN], cell = i % FL.length, u0 = (cell % 4) / 4, v1 = 1 - Math.floor(cell / 4) / 3;
      const g = new THREE.PlaneGeometry(2.4, 1.6); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v1 - 1 / 3 + uv.getY(k) / 3);
      g.rotateY(Math.atan2(nx, nz)); g.translate(x, CFG.flags.y - 0.9, z); fparts.push(g); }
    const fm = new THREE.Mesh(keep(opts.mergeGeometries(fparts)), keep(new THREE.MeshBasicMaterial({ map: ft, color: 0xbdbdbd, side: THREE.DoubleSide }))); fparts.forEach(g => g.dispose()); fm.name = 'gymFlags'; G.add(fm);
  }

  // ---------------- スポットライトの演出（世界・トップ）v2 ----------------
  // 林さん「スポットライトの演出がチープすぎる　blenderでの光の演出をリサーチして作り直して」→ 調査メモ 20261210_光の演出の作り方_調査_v1.md
  //   光の帯：Blender で「ムラのあるもや」に光を当てて焼いた絵（assets/fx_v1/beam.png）を板に貼り、帯の軸のまわりでカメラの方へ回す
  //   床の光の輪：帯が床に当たる所に、焼いた光の輪（pool.png）を置く。ななめに当たると細長くのびる
  //   照明の口：まぶしい光の玉
  //   動き：左右2列（各6台）がそろって動く。「波のように流れる」「交差」「順番に回る」「観客席を照らす」を8秒ごとに切りかえ
  //         点が入ると、全部がコートのまん中に集まって白く光り、観客席へ開く
  let fx = null;
  if (CFG.beams) {
    const N = 12, fxBase = './assets/fx_v1/';
    const beamTex = keep(tl.load(fxBase + 'beam.png')); beamTex.colorSpace = THREE.NoColorSpace; // 明るさの絵なので色の変換をしない（中ほどの薄い光が消えないように）
    const poolTex = keep(tl.load(fxBase + 'pool.png')); poolTex.colorSpace = THREE.NoColorSpace;
    const add = (map, ro) => keep(new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    const bg = keep(new THREE.PlaneGeometry(1, 1)); bg.translate(0, -0.5, 0);           // 上のふち（y=0）が照明の口、下（y=-1）が床
    const pg = keep(new THREE.PlaneGeometry(1, 1)); pg.rotateX(-Math.PI / 2);
    const gg = keep(new THREE.PlaneGeometry(1, 1));
    const mk = (g, m, ro) => { const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; im.renderOrder = ro; for (let i = 0; i < N; i++) im.setColorAt(i, new THREE.Color(0)); G.add(im); return im; };
    const beamsM = mk(bg, add(beamTex), 6), poolsM = mk(pg, add(poolTex), -0.5), headsM = mk(gg, add(glowTex), 7);
    const RIG = CFG.rig || { x: 7, y: 22.3, z0: -12.5, dz: 5 };
    const FIX = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) FIX.push({ s, k, p: new THREE.Vector3(s * RIG.x, RIG.y, RIG.z0 + k * RIG.dz), cur: new THREE.Vector3(0, 0, 0), col: new THREE.Color() });
    const PAL = [[0x2f8cff, 0x8af4ff], [0xa04dff, 0xff5cc8], [0xffc24a, 0xfff4dc], [0x38ffa8, 0x2f8cff]];
    // 場面ごとの「ねらう所」。s＝列（-1 左・+1 右）、k＝列の中の順番、t＝秒
    const MODES = [
      (s, k, t) => [s * (2.5 + 6.5 * Math.sin(0.75 * t - k * 0.45)), 0, -12.5 + k * 5],                                           // 波のように流れる
      (s, k, t) => [-s * (2 + 6 * Math.sin(0.55 * t + 0.6)), 0, (-12.5 + k * 5) * 0.8 + 5 * Math.cos(0.55 * t) * s],              // 左右の列が交差
      (s, k, t) => { const a = 0.55 * t + (k + (s > 0 ? 6 : 0)) / 12 * Math.PI * 2; return [8 * Math.cos(a), 0, 12 * Math.sin(a)]; }, // 順番に回る
      (s, k, t) => [s * 21, 5.5 + 2.5 * Math.sin(0.9 * t + k * 0.8), (-12.5 + k * 5) * 2.0 + 5 * Math.sin(0.5 * t)],                // 観客席を照らす
    ];
    const tgt = new THREE.Vector3(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), nrm = new THREE.Vector3(), toC = new THREE.Vector3(), mid = new THREE.Vector3();
    const mtx = new THREE.Matrix4(), qd = new THREE.Quaternion(), sc3 = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
    let burstT = 99, lastCheer = 0, rk = 0; // rk：ラリー中の度合い（0＝点の間の演出、1＝ラリー中：観客席だけを照らす。林さん 2026-12-14）
    const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    fx = (t, dt, cheerNow) => {
      const cam = opts.camera; if (!cam) return;
      rk += ((opts.rally && opts.rally() ? 1 : 0) - rk) * (1 - Math.exp(-dt * 8));
      if (cheerNow - lastCheer > 0.25 && rk < 0.5) burstT = 0; lastCheer = cheerNow; burstT += dt; // ラリー中に沸いても、まん中に集まらない
      const SEG = 8, mi = Math.floor(t / SEG), f = ss((t - mi * SEG) / 1.5), m0 = MODES[(mi + 3) % 4], m1 = MODES[mi % 4];
      const p0 = PAL[(mi + 3) % 4], p1 = PAL[mi % 4];
      // 点が入ったとき：0〜0.7秒でまん中へ集まる → 白く光る → 2.4秒までに観客席へ開く
      const bIn = burstT < 2.4 ? 1 - ss((burstT - 1.6) / 0.8) : 0, gather = ss(burstT / 0.6) * (1 - ss((burstT - 0.75) / 0.5));
      const flash = burstT < 1.6 ? Math.max(0, 1 - Math.abs(burstT - 0.8) / 0.5) : 0;
      FIX.forEach((F, i) => {
        a.fromArray(m0(F.s, F.k, t)); b2.fromArray(m1(F.s, F.k, t)); tgt.lerpVectors(a, b2, f);
        if (rk > 0.001) { a.fromArray(MODES[3](F.s, F.k, t)); tgt.lerp(a, rk); } // ラリー中は観客席を照らす
        if (bIn > 0) { // 集まる → 開く
          const ang = (i / N) * Math.PI * 2, open = ss((burstT - 0.75) / 0.9);
          a.set(Math.cos(ang) * 0.8, 0, Math.sin(ang) * 0.8); b2.set(Math.cos(ang) * 22, 7, Math.sin(ang) * 28);
          const burstTgt = a.clone().lerp(b2, open); tgt.lerp(burstTgt, Math.max(gather, open) * bIn);
        }
        F.cur.lerp(tgt, 1 - Math.exp(-dt * 6)); // 照明の首は少し遅れてついてくる
        dir.subVectors(F.cur, F.p); const L = dir.length(); dir.multiplyScalar(1 / L);
        cA.set(p0[(F.k + (F.s > 0 ? 1 : 0)) % 2]); cB.set(p1[(F.k + (F.s > 0 ? 1 : 0)) % 2]); F.col.copy(cA).lerp(cB, f).lerp(WHITE, Math.min(1, flash + gather * 0.6 * bIn));
        const inten = (0.55 + cheerNow * 0.6 + flash * 1.0) * (CFG.beamK ?? 1) * (1 - 0.6 * rk); // ラリー中は暗く
        // 帯：軸のまわりでカメラの方へ回した板。正面から見る向きでは薄く
        mid.copy(F.p).addScaledVector(dir, L / 2); toC.subVectors(cam.position, mid).normalize();
        side.crossVectors(dir, toC); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); nrm.crossVectors(side, dir);
        const W = L * 0.25, head = Math.abs(dir.dot(toC));
        // カメラが帯の中・すぐそばにあると、帯の太い端が画面いっぱいの白いかたまりになる → 近いほど消す
        const along = Math.max(0, Math.min(L, b2.subVectors(cam.position, F.p).dot(dir))), near = b2.addScaledVector(dir, -along).length(), wHere = W * along / L;
        const fade = (1 - head * head * head) * ss((near - wHere * 0.6) / (wHere * 1.2 + 1.5));
        mtx.makeBasis(side.clone().multiplyScalar(W), dir.clone().multiplyScalar(-L), nrm); mtx.setPosition(F.p); beamsM.setMatrixAt(i, mtx);
        beamsM.setColorAt(i, cA.copy(F.col).multiplyScalar(inten * fade * 0.9));
        // 床の光の輪：床に当たるときだけ。ななめに当たるほど細長く
        if (F.cur.y < 0.6) {
          const cosI = Math.max(0.25, -dir.y), size = L * 0.284, yaw = Math.atan2(dir.x, dir.z);
          qd.setFromAxisAngle(nrm.set(0, 1, 0), yaw); sc3.set(size, 1, size / cosI); mtx.compose(sc3.set(F.cur.x, 0.02, F.cur.z), qd, nrm.set(size, 1, size / cosI)); poolsM.setMatrixAt(i, mtx);
          poolsM.setColorAt(i, cA.copy(F.col).multiplyScalar(inten * 0.32 * cosI)); // 明るすぎるとコートが見にくいので控えめ
        } else { mtx.makeScale(0, 0, 0); poolsM.setMatrixAt(i, mtx); }
        // 照明の口：カメラの方を向いたまぶしい玉（ねらう向きがカメラに近いほど明るい）
        const toward = Math.max(0, -dir.dot(toC.subVectors(cam.position, F.p).normalize()));
        mtx.compose(F.p, cam.quaternion, sc3.set(1.4 + toward * 3, 1.4 + toward * 3, 1)); headsM.setMatrixAt(i, mtx);
        headsM.setColorAt(i, cA.copy(F.col).multiplyScalar(0.5 + toward * 1.5 + flash));
      });
      for (const im of [beamsM, poolsM, headsM]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    };
  }
  function updateBeams(t, dt) { if (fx) fx(t, dt, cheer); }

  // ---------------- 背景・霧・毎コマ ----------------
  const BG = CFG.bg ?? 0x0b0c0f; let saved = null;
  function apply(scene) { saved = { bg: scene.background, fog: scene.fog }; scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, ...(CFG.fog || [60, 140])); G.visible = true;
    const nm = opts.names ? opts.names() : null; if (CFG.en) setBanners((nm && nm.usEn) || 'OUR CLUB', (nm && nm.oppEn) || 'GUEST'); else setBanners((nm && nm.us) || 'われらのクラブ', (nm && nm.opp) || '町のクラブ'); sbKey = ''; }
  function restore(scene) { if (saved) { scene.background = saved.bg; scene.fog = saved.fog; saved = null; } G.visible = false; }
  let cheer = 0;
  function update(tSec, dt = 1 / 60) {
    if (ledTex) { ledT += dt; const k = Math.floor(ledT / 7), f = Math.min(1, (ledT - k * 7) / 0.5); ledTex.offset.x = (k + f * f * (3 - 2 * f)) / 8; } // 7秒ごとに1つ分すべる
    U.uTime.value = tSec; cheer = Math.max(0, cheer - dt * 0.5); U.uCheer.value = cheer; updateBeams(tSec, dt);
    if (opts.score) { const s = opts.score(); const key = JSON.stringify(s); if (key !== sbKey || (CFG.led && ledFlash.t < 1.3)) { sbKey = key; CFG.led ? drawLed(s, dt) : drawBoard(s); } } // 光る線のあいだは毎コマ描き直す
  }
  function cheerUp(power = 1) { cheer = Math.min(0.9, Math.max(cheer, power * CFG.cheerK)); } // 人が少ないので、アリーナより控えめ
  function dispose() { for (const o of disposables) o.dispose && o.dispose(); }
  return { group: G, net: NG, apply, restore, update, cheer: cheerUp, dispose, ready, crowdVol: CFG.crowdVol, stats: { spectators: n + farSeats.length } };
}
