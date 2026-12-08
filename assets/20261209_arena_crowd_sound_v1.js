// アリーナの観客の声（歓声・拍手・ため息・ざわめき）v1  2026-12-09
// 林さん「観客の歓声と拍手がほしい」
//
// 録音ファイルは使わず、ゲームを始めたときに一度だけ音を作っておき（OfflineAudioContext）、あとはそれを流すだけにする。
//   なぜ：①ネットから音を落とさなくてよい（権利の心配もない）②作るのは最初の1回（1秒弱）で、鳴らすときの負担はほぼゼロ
// 作り方：
//   歓声＝何十人ぶんの「ワーッ」という声（のこぎり波の声に、口の形〔母音〕のフィルターをかけ、高さ・入りのタイミングを1人ずつずらす）＋息の音
//   拍手＝何十人ぶんの手拍子（1回1回は短い「パチ」。人ごとに速さと音色を変える）
//   ため息＝声の高さが下がっていく「あぁ…」
//   ざわめき＝小声のおしゃべり（声が出たり止んだりする）を切れ目なくくり返す
//
// 使い方（ゲーム本体）:
//   import { buildCrowdSounds } from './assets/20261209_arena_crowd_sound_v1.js';
//   const CS = buildCrowdSounds(AudioContext, 出力先ノード);   // 音はこの中で作りはじめる（できたものから鳴らせる）
//   CS.cheer(1) / CS.groan() / CS.applause(0.5) / CS.ambience(true|false)

export function buildCrowdSounds(ac, dest, opts = {}) {
  const SR = 22050; // 観客の声は高い音がいらないので、半分の細かさで作って軽くする
  const R = Math.random, rr = (a, b) => a + R() * (b - a);
  const buf = {};
  const noise = (ctx, sec) => { const b = ctx.createBuffer(1, Math.ceil(sec * SR), SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; return b; };

  // 1人ぶんの声。v0→v1 の高さへ動く（ため息は下がる）。母音 f1,f2
  function voice(ctx, out, { t0, dur, f0, f1v, glide = 1.06, vol, vowel = [800, 1250], atk = 0.15, rel = 0.6, talk = 0 }) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0 * glide, t0 + atk + 0.1); o.frequency.linearRampToValueAtTime(f1v ?? f0 * glide * 0.97, t0 + dur);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = rr(4.5, 7); vg.gain.value = f0 * rr(0.012, 0.03); vib.connect(vg).connect(o.frequency);
    const k = rr(0.85, 1.2); // 口の大きさのちがい（女性・子どもは高め）
    const a = ctx.createBiquadFilter(); a.type = 'bandpass'; a.frequency.value = vowel[0] * k; a.Q.value = 3;
    const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = vowel[1] * k; b.Q.value = 4;
    const ga = ctx.createGain(), gb = ctx.createGain(); ga.gain.value = 1; gb.gain.value = 0.55;
    const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = rr(-0.9, 0.9);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.setValueAtTime(vol, Math.max(t0 + atk, t0 + dur - rel)); g.gain.linearRampToValueAtTime(0, t0 + dur);
    if (talk) { // おしゃべり：声が出たり止んだりする（音節）
      const am = ctx.createGain(); am.gain.value = 0; const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = rr(2.5, 5); const lg = ctx.createGain(); lg.gain.value = 0.5; l.connect(lg).connect(am.gain);
      const off = ctx.createConstantSource(); off.offset.value = 0.5; off.connect(am.gain);
      o.connect(a); o.connect(b); a.connect(ga).connect(am); b.connect(gb).connect(am); am.connect(g); l.start(t0); off.start(t0); l.stop(t0 + dur); off.stop(t0 + dur);
    } else { o.connect(a); o.connect(b); a.connect(ga).connect(g); b.connect(gb).connect(g); }
    g.connect(p).connect(out);
    o.start(t0); vib.start(t0); o.stop(t0 + dur + 0.05); vib.stop(t0 + dur + 0.05);
  }
  // 息・ざわざわした空気の音
  function breath(ctx, out, { t0, dur, vol, freq = 1100, atk = 0.25 }) {
    const s = ctx.createBufferSource(); s.buffer = noise(ctx, dur + 0.1);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.linearRampToValueAtTime(vol * 0.6, t0 + dur * 0.6); g.gain.linearRampToValueAtTime(0, t0 + dur);
    s.connect(f).connect(g).connect(out); s.start(t0);
  }
  // 拍手。n 人が、dur 秒たたく。手拍子は鳴りはじめが一番そろい、だんだんまばらになって終わる
  function claps(ctx, out, { t0, dur, n, vol }) {
    const nb = noise(ctx, 0.05);
    for (let c = 0; c < n; c++) {
      const rate = rr(3.6, 5.8), cf = rr(900, 2600), q = rr(0.8, 1.6), pan = rr(-0.95, 0.95), far = rr(0.35, 1), stop = dur * rr(0.55, 1);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = cf; f.Q.value = q;
      const p = ctx.createStereoPanner(); p.pan.value = pan; f.connect(p).connect(out);
      for (let t = rr(0, 0.25); t < stop; t += (1 / rate) * rr(0.9, 1.1)) {
        const s = ctx.createBufferSource(); s.buffer = nb; s.playbackRate.value = rr(0.8, 1.25);
        const g = ctx.createGain(), at = t0 + t, fade = 1 - (t / stop) * 0.7;
        g.gain.setValueAtTime(vol * far * fade * rr(0.6, 1), at); g.gain.exponentialRampToValueAtTime(0.0005, at + rr(0.025, 0.05));
        s.connect(g).connect(f); s.start(at); s.stop(at + 0.06);
      }
    }
  }
  async function render(sec, draw) {
    const ctx = new OfflineAudioContext(2, Math.ceil(sec * SR), SR);
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; // 大勢の声を重ねても割れないように
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
    out.connect(lp).connect(ctx.destination);
    draw(ctx, out);
    return ctx.startRendering();
  }

  const mobile = !!opts.mobile, N = mobile ? 0.6 : 1; // スマホは人数を減らして、作る時間を短く
  const jobs = {
    // 味方の得点：「ワーッ」＋拍手（約3.5秒）
    cheer: () => render(3.8, (c, o) => {
      for (let i = 0; i < 46 * N; i++) { const hi = R() < 0.45; voice(c, o, { t0: rr(0, 0.35), dur: rr(1.6, 3.2), f0: hi ? rr(300, 480) : rr(140, 250), glide: rr(1.03, 1.15), vol: rr(0.1, 0.2), vowel: R() < 0.7 ? [800, 1250] : [600, 1000], atk: rr(0.08, 0.3), rel: rr(0.5, 1.2) }); }
      breath(c, o, { t0: 0.05, dur: 3.3, vol: 0.05, freq: 1200 });
      breath(c, o, { t0: 0.1, dur: 2.8, vol: 0.025, freq: 2600, atk: 0.15 });
      claps(c, o, { t0: 0.3, dur: 3.4, n: Math.round(42 * N), vol: 0.32 });
    }),
    // 相手の得点：「あぁ…」とため息、少しの拍手（相手の応援）
    groan: () => render(2.4, (c, o) => {
      for (let i = 0; i < 30 * N; i++) { const hi = R() < 0.4, f0 = hi ? rr(260, 380) : rr(120, 200); voice(c, o, { t0: rr(0, 0.2), dur: rr(1.1, 1.9), f0, glide: 1.02, f1v: f0 * rr(0.62, 0.78), vol: rr(0.08, 0.16), vowel: [550, 900], atk: rr(0.06, 0.15), rel: rr(0.6, 1.0) }); }
      breath(c, o, { t0: 0, dur: 1.6, vol: 0.03, freq: 700, atk: 0.1 });
      claps(c, o, { t0: 0.4, dur: 1.8, n: Math.round(12 * N), vol: 0.16 });
    }),
    // 拍手だけ（いいプレー・タイムアウト明けなど）
    applause: () => render(3.2, (c, o) => { claps(c, o, { t0: 0, dur: 3, n: Math.round(40 * N), vol: 0.3 }); breath(c, o, { t0: 0, dur: 2.5, vol: 0.015, freq: 1500 }); }),
    // ざわめき（8秒をくり返す。頭とおしりを重ねて、つなぎ目で途切れないようにする）
    ambience: () => render(9, (c, o) => {
      for (let i = 0; i < 40 * N; i++) { const t0 = rr(0, 8); voice(c, o, { t0, dur: rr(1.5, 4), f0: R() < 0.4 ? rr(220, 330) : rr(110, 180), glide: 1, vol: rr(0.03, 0.06), vowel: [[700, 1200], [400, 2000], [500, 900], [350, 800]][Math.floor(R() * 4)], atk: 0.2, rel: 0.4, talk: 1 }); }
      breath(c, o, { t0: 0, dur: 9, vol: 0.012, freq: 800, atk: 0.5 });
    }).then(b => { // 最後の1秒を最初の1秒に重ねて、8秒のくり返しにする
      const L = 8 * SR, X = SR, out = new AudioBuffer({ numberOfChannels: 2, length: L, sampleRate: SR });
      for (let ch = 0; ch < 2; ch++) { const s = b.getChannelData(ch), d = out.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = s[i]; for (let i = 0; i < X; i++) { const u = i / X; d[i] = s[i] * u + s[L + i] * (1 - u); } }
      return out;
    }),
  };
  // 作った音の大きさをそろえる（いちばん大きい所を決めた大きさに）。声の数や重なり方で毎回大きさが変わるため
  const PEAK = { cheer: 0.9, groan: 0.55, applause: 0.65, ambience: 0.22 };
  function norm(b, pk) { let m = 0; for (let ch = 0; ch < b.numberOfChannels; ch++) for (const v of b.getChannelData(ch)) m = Math.max(m, Math.abs(v)); if (m > 0) for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= pk / m; } return b; }
  // 作るのは1つずつ順番に（いっぺんに作ると、その間ゲームが一瞬重くなるため）。必要になりそうな順
  const ready = (async () => { for (const k of ['cheer', 'ambience', 'groan', 'applause']) { try { buf[k] = norm(await jobs[k](), PEAK[k]); } catch (e) { buf[k] = null; } } })();

  const master = ac.createGain(); master.gain.value = opts.vol ?? 0.9; master.connect(dest);
  function play(k, vol = 1, rate = 1) {
    const b = buf[k]; if (!b) return null;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(master); s.start(); return { s, g };
  }
  let amb = null, ambWant = false;
  function ambience(on) {
    ambWant = on;
    if (on && !amb) {
      if (!buf.ambience) { ready.then(() => ambWant && ambience(true)); return; }
      const p = play('ambience', 0, 1); if (!p) return; p.s.loop = true; p.g.gain.linearRampToValueAtTime(opts.ambVol ?? 0.55, ac.currentTime + 1.2); amb = p;
    } else if (!on && amb) {
      const p = amb; amb = null; const t = ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + 0.8); p.s.stop(t + 0.9);
    }
  }
  return {
    ready, master, buffers: buf, // buffers：試聴用に書き出すとき使う
    cheer: (power = 1) => play('cheer', 0.6 + 0.4 * Math.min(1, power), rr(0.97, 1.03)), // 毎回少し高さを変えて、同じ音のくり返しに聞こえないように
    groan: () => play('groan', 0.8, rr(0.97, 1.03)),
    applause: (vol = 0.7) => play('applause', vol, rr(0.97, 1.03)),
    ambience,
  };
}
