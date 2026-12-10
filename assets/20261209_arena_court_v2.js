// アリーナコート（観客席と観客のいる会場）v2  2026-12-09
// v2：林さん「床は木目調じゃなくて無地、ネットは網目状にしてその周りを白帯で囲む、アンテナをつける」
//     → 床を無地に。本物のルールどおりのネット（10cm角の網目・上の白帯7cm・下の白帯5cm・左右の白帯5cm・赤白のアンテナ）を足した
// 林さん「観客席と観客のいるアリーナ風の新しいコートを足したい。重くならないように」
//
// 使い方（ゲーム本体・試作ページ共通）:
//   import { buildArena } from './assets/20261209_arena_court_v1.js';
//   const arena = buildArena(THREE, { mobile: IS_TOUCH });
//   scene.add(arena.group); arena.apply(scene);   // 背景色と霧をアリーナ用に（arena.restore(scene) で元にもどす）
//   毎コマ arena.update(秒)、点が入ったら arena.cheer(1)
//
// 軽くするための工夫（なぜこうしているか）:
//   - 観客は「体」と「頭」の2種類の形を、それぞれ何千人ぶん1回でまとめて描く（InstancedMesh）。
//     人数を増やしても、描く回数は2回のまま。1人ずつ描くと2,000回になり、スマホでは確実にカクつく。
//   - 観客のゆれは、パソコンの CPU ではなく画面の描画の中（シェーダー）で計算する。毎コマ2,000人の位置を書きかえない。
//   - 観客と観客席は影を落とさない・受けない。影の計算はいちばん重い処理のひとつなので。
//   - 観客席の段も1回でまとめて描く。光の計算が軽い材質（Lambert）を使う。
//   - スマホは観客を約半分にする。
// 座標はゲーム本体と同じ：コートは x が ±4.5m、z が ±9m、ネットは z=0。味方は +z 側。

export function buildArena(THREE, opts = {}) {
  const mobile = !!opts.mobile;
  const G = new THREE.Group(); G.name = 'arena';
  const U = { uTime: { value: 0 }, uCheer: { value: 0 } };
  const disposables = [];
  const keep = o => (disposables.push(o), o);

  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return keep(t);
  };
  const add = (geo, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(keep(geo), mat); m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry;
    m.receiveShadow = !!o.shadow; G.add(m); return m;
  };
  const flat = (w, d, mat, x, y, z, shadow = true) => add(new THREE.PlaneGeometry(w, d), mat, x, y, z, { rx: -Math.PI / 2, shadow });

  // ---------------- 床 ----------------
  // 会場の床（暗い）→ フリーゾーン（青）→ コート（オレンジ）の3段。どれも無地（v2：林さんの指定。模様の画像を使わないぶん少し軽い）
  const outerMat = keep(new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.85 }));
  flat(90, 90, outerMat, 0, 0, 0);
  flat(19.5, 33, keep(new THREE.MeshStandardMaterial({ color: 0x1f5d93, roughness: 0.42, metalness: 0.05 })), 0, 0.001, 0);
  const court = flat(9, 18, keep(new THREE.MeshStandardMaterial({ color: 0xd9743a, roughness: 0.38, metalness: 0.05 })), 0, 0.002, 0);
  court.name = 'arenaCourt';
  // 白いライン（幅5cm）
  const lineMat = keep(new THREE.MeshBasicMaterial({ color: 0xcfcfca })); // 真っ白にすると、光のにじみ（ブルーム）でラインがぼやけて光って見えるので少し落とす
  const LINES = [];
  const line = (cx, cz, sx, sz) => LINES.push([cx, cz, sx, sz]);
  line(-4.5, 0, 0.05, 18.05); line(4.5, 0, 0.05, 18.05);
  line(0, -9, 9.05, 0.05); line(0, 9, 9.05, 0.05);
  line(0, 0, 9, 0.05); line(0, 3, 9, 0.05); line(0, -3, 9, 0.05);
  // アタックラインの外の破線（ルールどおり、15cm の線を 20cm おきに 5本ずつ）
  for (const z of [-3, 3]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) line(s * (4.5 + 0.175 + i * 0.35), z, 0.15, 0.05);
  // 27本のラインを1回で描く（1本ずつだと描く回数が27回になる）
  const lineGeo = keep(new THREE.PlaneGeometry(1, 1)); lineGeo.rotateX(-Math.PI / 2);
  const lines = new THREE.InstancedMesh(lineGeo, lineMat, LINES.length), ldm = new THREE.Object3D();
  LINES.forEach(([cx, cz, sx, sz], i) => { ldm.position.set(cx, 0.004, cz); ldm.scale.set(sx, 1, sz); ldm.updateMatrix(); lines.setMatrixAt(i, ldm.matrix); });
  lines.name = 'arenaLines'; G.add(lines);

  // ---------------- 広告ボード（光る板） ----------------
  // ボールが外へ出ても当たり判定はない（見た目だけ）。文字は全部このゲームの中のもの（実在の会社名は使わない）
  const adTex = canvasTex(1024, 64, (x, w, h) => {
    const words = ['ドラマチックバレー', 'NICE TOSS!', 'SETTER', '一本集中', 'DRAMATIC VOLLEYBALL', '司令塔']; // アプリ名（2026-12-11 に「俺たちのバレー道」から変更）
    const cols = ['#0d2a52', '#3a0d1e', '#0f3a2a'];
    const bw = w / words.length;
    words.forEach((t, i) => {
      x.fillStyle = cols[i % cols.length]; x.fillRect(i * bw, 0, bw, h);
      x.fillStyle = i % 2 ? '#ffd35a' : '#e8f2ff'; x.font = 'bold 34px "Meiryo UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(t, i * bw + bw / 2, h / 2 + 1, bw - 14); // 長い文字は枠の幅に縮める（前は「俺たちのバレー道」の両端が切れていた）
    });
  });
  adTex.wrapS = THREE.RepeatWrapping;
  const adMat = keep(new THREE.MeshBasicMaterial({ map: adTex, color: 0xb8b8b8 })); // 少し暗くして、光のにじみを出しすぎない
  const boardMat = keep(new THREE.MeshLambertMaterial({ color: 0x15171d }));
  const AD_X = 9.4, AD_Z = 15.2, AD_H = 0.9;
  const board = (len, x, z, ry) => {
    const b = add(new THREE.BoxGeometry(len, AD_H, 0.12), boardMat, x, AD_H / 2, z, { ry });
    const fg = keep(new THREE.PlaneGeometry(len, AD_H * 0.86)), uv = fg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 8); // 8m で文字の並びが1周
    const face = new THREE.Mesh(fg, adMat); face.position.z = 0.065; b.add(face);
  };
  board(AD_Z * 2, AD_X, 0, -Math.PI / 2); board(AD_Z * 2, -AD_X, 0, Math.PI / 2);
  board(AD_X * 2, 0, -AD_Z, 0); board(AD_X * 2, 0, AD_Z, Math.PI);

  // ---------------- 観客席（段々） ----------------
  const ROW_D = 0.85, ROW_H = 0.42, BASE_H = 1.15; // 1段の奥行き・高さ、最前列の床からの高さ
  const SIDE_X = 11.2, END_Z = 17.2;               // 観客席が始まる所（横・奥）
  const SIDE_ROWS = mobile ? 11 : 15, END_ROWS = mobile ? 9 : 12;
  const SIDE_LEN = 2 * END_Z - 1, END_LEN = 2 * SIDE_X - 1;
  const steps = [];
  for (const s of [-1, 1]) for (let r = 0; r < SIDE_ROWS; r++) steps.push({ x: s * (SIDE_X + r * ROW_D + ROW_D / 2), z: 0, sx: ROW_D, sz: SIDE_LEN, top: BASE_H + r * ROW_H, r });
  for (const s of [-1, 1]) for (let r = 0; r < END_ROWS; r++) steps.push({ x: 0, z: s * (END_Z + r * ROW_D + ROW_D / 2), sx: END_LEN, sz: ROW_D, top: BASE_H + r * ROW_H, r });
  // 四すみも同じ段で埋める（すき間から会場の外が見えないように）
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let r = 0; r < END_ROWS; r++) {
    const w = SIDE_ROWS * ROW_D + 0.5;
    steps.push({ x: sx * (SIDE_X - 0.5 + w / 2), z: sz * (END_Z + r * ROW_D + ROW_D / 2), sx: w, sz: ROW_D, top: BASE_H + r * ROW_H, r });
  }
  const stepMat = keep(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const stepMesh = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), stepMat, steps.length);
  const dm = new THREE.Object3D(), col = new THREE.Color();
  steps.forEach((p, i) => {
    dm.position.set(p.x, p.top / 2, p.z); dm.scale.set(p.sx, p.top, p.sz); dm.rotation.set(0, 0, 0); dm.updateMatrix();
    stepMesh.setMatrixAt(i, dm.matrix);
    stepMesh.setColorAt(i, col.set(p.r % 2 ? 0x2a3550 : 0x323f5e)); // 青い座席が1段ごとに少し色ちがい
  });
  stepMesh.name = 'arenaStands'; G.add(stepMesh);
  // 最前列の前の壁（フェンス）と、観客席のいちばん後ろの高い壁
  const wallMat = keep(new THREE.MeshLambertMaterial({ color: 0x1b1e27 }));
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.15, BASE_H + 0.15, SIDE_LEN + 2), wallMat, s * (SIDE_X - 0.08), (BASE_H + 0.15) / 2, 0);
    add(new THREE.BoxGeometry(END_LEN + 2, BASE_H + 0.15, 0.15), wallMat, 0, (BASE_H + 0.15) / 2, s * (END_Z - 0.08));
    const bx = SIDE_X + SIDE_ROWS * ROW_D, bz = END_Z + END_ROWS * ROW_D;
    add(new THREE.BoxGeometry(0.5, 20, 2 * bz + 4), wallMat, s * (bx + 0.25), 10, 0);
    add(new THREE.BoxGeometry(2 * bx + 4, 20, 0.5), wallMat, 0, 10, s * (bz + 0.25));
  }
  // フェンスの上の細い光の帯（会場の輪郭がわかるように）
  const rimMat = keep(new THREE.MeshBasicMaterial({ color: 0x7fb6ff }));
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.04, 0.04, SIDE_LEN + 2), rimMat, s * (SIDE_X - 0.15), BASE_H + 0.17, 0);
    add(new THREE.BoxGeometry(END_LEN + 2, 0.04, 0.04), rimMat, 0, BASE_H + 0.17, s * (END_Z - 0.15));
  }

  // ---------------- 観客 ----------------
  // 座っている人の形：胴（箱）と頭（20面体）。どちらも数十個の三角形だけ
  const seats = [];
  let rs = 12345; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647; // 毎回同じ並び（遊ぶたびに観客が入れかわって見えないように）
  const FILL = mobile ? 0.48 : 0.9, GAP = 0.56;
  const pushSeat = (x, z, top, ry, side) => { if (rnd() < FILL) seats.push({ x: x + (rnd() - 0.5) * 0.12, z: z + (rnd() - 0.5) * 0.12, top, ry, side }); };
  for (const s of [-1, 1]) for (let r = 0; r < SIDE_ROWS; r++) for (let z = -SIDE_LEN / 2 + 0.4; z < SIDE_LEN / 2 - 0.3; z += GAP)
    pushSeat(s * (SIDE_X + r * ROW_D + ROW_D * 0.55), z, BASE_H + r * ROW_H, s > 0 ? -Math.PI / 2 : Math.PI / 2, z > 0 ? 1 : -1);
  for (const s of [-1, 1]) for (let r = 0; r < END_ROWS; r++) for (let x = -END_LEN / 2 + 0.4; x < END_LEN / 2 - 0.3; x += GAP)
    pushSeat(x, s * (END_Z + r * ROW_D + ROW_D * 0.55), BASE_H + r * ROW_H, s > 0 ? Math.PI : 0, s);
  // 服の色：味方側（+z）は青・白、相手側（-z）は赤・白が多め。ほかは普段着の色
  const HOME = [0x2f6fd8, 0x2f6fd8, 0xc8ccd4, 0x1d3f8a], AWAY = [0xd83a3a, 0xd83a3a, 0xc8ccd4, 0x8a1d2a]; // 白は少しくすませる（真っ白が多いと、ざらざらした模様に見える）
  const CASUAL = [0x2b2b2b, 0x555555, 0x24324a, 0x6a4a30, 0x3a5a3a, 0xb0a080, 0x7a3050, 0xc09030, 0x1a1a1a];
  const SKIN = [0xf1c9a5, 0xe0ac85, 0xc68e66, 0x8d5a3b], HAIR = [0x1a1410, 0x2b1e14, 0x4a3420, 0x111111, 0x6b5a4a];
  // 体と頭は別々の色にしたいので、形を2つに分ける（描く回数は2回）
  const bodyGeo = keep(new THREE.CylinderGeometry(0.15, 0.22, 0.6, 6)); bodyGeo.translate(0, 0.32, 0); // 肩がせまく腰が広い六角柱（箱より人らしく見える）
  const headGeo = keep(new THREE.IcosahedronGeometry(0.115, 0)); headGeo.translate(0, 0.76, 0);
  // ゆれ：観客ごとに少しずつ速さとタイミングをずらす。点が入ったとき（uCheer）は跳ねる
  const sway = mat => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = U.uTime; sh.uniforms.uCheer = U.uCheer;
      sh.vertexShader = 'uniform float uTime;\nuniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x * 1.73 + instanceMatrix[3].z * 2.31;
  float sp = 1.3 + fract(ph * 0.137) * 1.1;
  float lean = transformed.y * 0.09;
  transformed.x += sin(uTime * sp + ph) * lean;
  transformed.y += max(0.0, sin(uTime * (7.0 + fract(ph * 0.31) * 3.0) + ph)) * uCheer * (0.12 + fract(ph * 0.71) * 0.22);
#endif`);
    };
    mat.customProgramCacheKey = () => 'arenaCrowd';
    return mat;
  };
  const bodyMat = keep(sway(new THREE.MeshLambertMaterial({ color: 0xffffff })));
  const headMat = keep(sway(new THREE.MeshLambertMaterial({ color: 0xffffff })));
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, seats.length), heads = new THREE.InstancedMesh(headGeo, headMat, seats.length);
  seats.forEach((p, i) => {
    dm.position.set(p.x, p.top, p.z); dm.rotation.set(0, p.ry, 0); const k = 0.92 + rnd() * 0.16; dm.scale.set(k, k, k); dm.updateMatrix();
    bodies.setMatrixAt(i, dm.matrix); heads.setMatrixAt(i, dm.matrix);
    const fan = rnd() < 0.55, pal = fan ? (p.side > 0 ? HOME : AWAY) : CASUAL;
    bodies.setColorAt(i, col.set(pal[Math.floor(rnd() * pal.length)]).multiplyScalar(1 - Math.min(0.35, (p.top - BASE_H) * 0.06))); // 後ろ（高い）列ほど少し暗く：照明が届きにくい感じと奥行きを出す
    heads.setColorAt(i, col.set(rnd() < 0.7 ? HAIR[Math.floor(rnd() * HAIR.length)] : SKIN[Math.floor(rnd() * SKIN.length)])); // 遠くから見ると頭は髪の色が目立つ
  });
  for (const m of [bodies, heads]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.name = 'arenaCrowd'; G.add(m); }

  // ---------------- 天井と照明 ----------------
  const ROOF_Y = 17;
  add(new THREE.PlaneGeometry(70, 80), keep(new THREE.MeshBasicMaterial({ color: 0x07080c })), 0, ROOF_Y, 0, { rx: Math.PI / 2 });
  // 天井の照明パネル（光って見えるだけ。実際の明るさはゲーム本体の光のまま。光を増やすと重くなるため）
  const lampMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff4dc }));
  const lampGeo = keep(new THREE.BoxGeometry(1.6, 0.12, 0.6));
  const lampPos = [];
  for (const x of [-6, -2, 2, 6]) for (const z of [-12, -6, 0, 6, 12]) lampPos.push([x, z]);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampPos.length);
  lampPos.forEach(([x, z], i) => { dm.position.set(x, ROOF_Y - 0.4, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); lamps.setMatrixAt(i, dm.matrix); });
  G.add(lamps);
  // 照明を吊るす骨組み（細い棒を数本）
  const trussMat = keep(new THREE.MeshLambertMaterial({ color: 0x30333c }));
  for (const x of [-6, -2, 2, 6]) add(new THREE.BoxGeometry(0.12, 0.12, 30), trussMat, x, ROOF_Y - 0.28, 0);

  // ---------------- 大型ビジョン（両エンドの上） ----------------
  const visionTex = canvasTex(512, 192, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1a33'); g.addColorStop(1, '#050a14');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#3b78c8'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#ffffff'; x.font = 'bold 54px "Meiryo UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('ドラマチックバレー', w / 2, h * 0.42);
    x.fillStyle = '#ffd35a'; x.font = 'bold 26px "Meiryo UI",sans-serif'; x.fillText('LET\'S GO!  一本集中', w / 2, h * 0.75);
  });
  const visionMat = keep(new THREE.MeshBasicMaterial({ map: visionTex, color: 0xaaaaaa }));
  const vz = END_Z + END_ROWS * ROW_D - 0.1, vy = BASE_H + END_ROWS * ROW_H + 3.2;
  for (const s of [-1, 1]) {
    const v = add(new THREE.PlaneGeometry(8, 3), visionMat, 0, vy, s * vz, { ry: s > 0 ? Math.PI : 0 });
    v.name = 'arenaVision';
  }

  // ---------------- ネット（v2） ----------------
  // ルールの寸法：網は高さ1m・長さ9.5m（外の支柱まで張る）、網目は10cm角の黒。
  // 上に白帯7cm、下に白帯5cm、左右はサイドラインの真上に白帯5cm（高さ1m）。アンテナは長さ1.8m・太さ1cm、10cmごとに赤と白、ネットの上へ80cm出る。
  // ゲーム本体の当たり判定（白帯の高さ NET_H など）は変えない。見た目だけ。本体につなぐときは、本体の水色のネット・白帯・アンテナを隠してこちらを見せる
  const NET_H = opts.netH ?? 2.43, NET_W = 9.5;
  const NG = new THREE.Group(); NG.name = 'arenaNet'; G.add(NG);
  const meshTex = canvasTex(32, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(15,15,18,0.95)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); }); // 1マス＝10cm。上と左の線だけ描いて並べると格子になる
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping; meshTex.repeat.set(NET_W / 0.1, 1 / 0.1);
  const netMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(NET_W, 1)), keep(new THREE.MeshBasicMaterial({ map: meshTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })));
  netMesh.position.set(0, NET_H - 0.5, 0); NG.add(netMesh);
  const bandMat = keep(new THREE.MeshLambertMaterial({ color: 0xf2f2ee })); // 光る素材にしない（光のにじみでぼやけないように）
  const band = (w, h, x, y) => { const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, 0.012)), bandMat); m.position.set(x, y, 0); m.castShadow = true; NG.add(m); };
  band(NET_W, 0.07, 0, NET_H - 0.035);            // 上の白帯
  band(NET_W, 0.05, 0, NET_H - 1 + 0.025);        // 下の白帯
  for (const s of [-1, 1]) band(0.05, 1, s * 4.475, NET_H - 0.5); // 左右の白帯（サイドラインの真上）
  // 支柱と、網を引っぱるワイヤー
  const postMat = keep(new THREE.MeshStandardMaterial({ color: 0xd8dce4, metalness: 0.6, roughness: 0.35 }));
  const wireMat = keep(new THREE.MeshBasicMaterial({ color: 0x2a2a2a }));
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.05, 0.05, NET_H + 0.15, 12)), postMat); post.position.set(s * 5.1, (NET_H + 0.15) / 2, 0); post.castShadow = true; NG.add(post);
    for (const y of [NET_H - 0.035, NET_H - 0.975]) { const w = new THREE.Mesh(keep(new THREE.BoxGeometry(5.1 - NET_W / 2, 0.006, 0.006)), wireMat); w.position.set(s * (NET_W / 2 + (5.1 - NET_W / 2) / 2), y, 0); NG.add(w); }
  }
  // アンテナ（赤と白、10cmごと）。左右の白帯の外側に、ネットをはさんで付ける
  const antTex = canvasTex(4, 64, (x, w, h) => { for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#f4f4f4' : '#d42a2a'; x.fillRect(0, i * h / 18, w, h / 18 + 1); } });
  const antMat = keep(new THREE.MeshLambertMaterial({ map: antTex }));
  for (const s of [-1, 1]) { const ant = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.005, 0.005, 1.8, 8)), antMat); ant.position.set(s * 4.505, NET_H - 1 + 0.9, 0.012); NG.add(ant); }

  // ---------------- 背景色と霧 ----------------
  const BG = 0x0b0d13, FOG = [0x0b0d13, 34, 80];
  let saved = null;
  function apply(scene) {
    saved = { bg: scene.background, fog: scene.fog };
    scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(...FOG);
    G.visible = true;
  }
  function restore(scene) {
    if (saved) { scene.background = saved.bg; scene.fog = saved.fog; saved = null; }
    G.visible = false;
  }

  // ---------------- 毎コマの処理（とても軽い：数字を2つ書きかえるだけ） ----------------
  let cheer = 0;
  function update(tSec, dt = 1 / 60) {
    U.uTime.value = tSec;
    cheer = Math.max(0, cheer - dt * 0.45); U.uCheer.value = cheer;
    adTex.offset.x = (tSec * 0.02) % 1; // 広告がゆっくり流れる
  }
  function cheerUp(power = 1) { cheer = Math.min(1.2, Math.max(cheer, power)); }

  function dispose() { for (const o of disposables) o.dispose && o.dispose(); for (const m of [stepMesh, bodies, heads, lamps]) m.dispose(); }

  return { group: G, net: NG, apply, restore, update, cheer: cheerUp, dispose, stats: { spectators: seats.length, stands: steps.length } };
}
