// アリーナの観客の声 v3（録音版）2026-12-09
// 林さん「歓声が不自然すぎる。無料でつかっていいものダウンロードしよう」
//   → v2 の合成の声をやめ、効果音ラボの録音（assets/20261209_crowd_clips_v1.js。無料・商用可・クレジット不要）を鳴らす。
//   鳴らす場面・盛り上がりの段階・音量・ダイジェスト中に消すしくみは v2 と同じ（ゲーム本体の呼び方も同じ）
//
//   ふつうの得点      ＝ スタジアムの歓声1（得点が入った時）
//   大盛り上がり      ＝ 歓声と拍手2（中盛り上がり）
//   最大（ドシャット等）＝ 歓声と拍手1（大盛り上がり）＋あとから拍手
//   ラリー中の「おおっ」＝ スタジアムの歓声2（惜しい場面）の頭だけ
//   相手の得点        ＝ スタジアムの歓声2（惜しい場面）を少し低く・小さく
//   ざわめき          ＝ スタジアムのざわめき を小さくくり返す（ラリーが続くと大きく）
// 録音が読めないとき（ファイルが無いなど）は、v2 の合成の声にもどる

import CLIPS from './20261209_crowd_clips_v1.js?v=3files';
import { buildCrowdSounds as buildSynth } from './20261209_arena_crowd_sound_v2.js?v=20261209b';

export function buildCrowdSounds(ac, dest, opts = {}) {
  const rr = (a, b) => a + Math.random() * (b - a);
  const buf = {};
  const VOL = opts.vol ?? 1.6; // 録音は合成より中身が詰まっているので、v2（2.4）より少し下げる。上限はリミッターでおさえる
  const master = ac.createGain(); master.gain.value = VOL;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.25;
  master.connect(lim).connect(dest);

  const dec = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const ready = (async () => {
    for (const k of Object.keys(CLIPS)) { try { buf[k] = await ac.decodeAudioData(dec(CLIPS[k])); } catch (e) { buf[k] = null; } }
  })();

  // 鳴らす。len 秒で切る（終わりは fade 秒でなめらかに消す）。at 秒あとに鳴らす
  function play(k, { vol = 1, rate = 1, at = 0, len = 0, fade = 0.4, offset = 0 } = {}) {
    const b = buf[k]; if (!b) return null;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at;
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(master); s.start(t, offset);
    if (len > 0) { g.gain.setValueAtTime(vol, t + Math.max(0, len - fade)); g.gain.linearRampToValueAtTime(0, t + len); s.stop(t + len + 0.05); }
    return { s, g };
  }

  let amb = null, ambWant = false, tens = 0;
  const ambLevel = () => (opts.ambVol ?? 0.22) * (1 + tens * 1.4);
  function ambience(on) {
    ambWant = on;
    if (on && !amb) {
      if (!buf.buzz) { ready.then(() => ambWant && buf.buzz && ambience(true)); return; }
      const b = buf.buzz, s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = b; s.loop = true; s.loopStart = Math.min(0.5, b.duration * 0.1); s.loopEnd = Math.max(s.loopStart + 1, b.duration - 0.5); // 録音の頭と終わり（音の入り・切れ目）はくり返しに使わない
      g.gain.value = 0; s.connect(g).connect(master); s.start(0, s.loopStart); g.gain.linearRampToValueAtTime(ambLevel(), ac.currentTime + 1.2); amb = { s, g };
    } else if (!on && amb) {
      const p = amb; amb = null; const t = ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + 0.8); p.s.stop(t + 0.9);
    }
  }
  function tension(v) { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - tens) < 0.02) return; tens = v; if (amb) { const t = ac.currentTime; amb.g.gain.cancelScheduledValues(t); amb.g.gain.setValueAtTime(amb.g.gain.value, t); amb.g.gain.linearRampToValueAtTime(ambLevel(), t + 0.6); } }

  const api = {
    ready, master,
    buffers: { get cheer() { return buf.cheer1 || buf.perf2 || null; }, get ooh() { return buf.cheer2 || null; }, raw: buf }, // ゲーム本体は v2 の名前（cheer・ooh）で「音ができたか」を見る
    cheer(level = 1) {
      if (level >= 3 && buf.perf1) { const p = play('perf1', { vol: 1.1, rate: rr(0.98, 1.02) }); play('applause', { vol: 0.7, at: 1.2, len: 4, fade: 1.5 }); return p; }
      if (level >= 2 && buf.perf2) return play('perf2', { vol: 1, rate: rr(0.98, 1.02) });
      if (buf.cheer1) return play('cheer1', { vol: 0.95, rate: rr(0.97, 1.03) });
      // 「得点」「盛り上がり」の録音がまだ無いとき：歓声2を少し高めに＋拍手（盛り上がるほど大きく・長く）
      play('cheer2', { vol: 0.6 + 0.2 * level, rate: rr(1.05, 1.1) });
      return play('applause', { vol: 0.6 + 0.2 * level, at: 0.15, len: 2.5 + level, fade: 1.2 });
    },
    ooh: () => play('cheer2', { vol: 0.75, rate: rr(1.0, 1.05), len: 1.6, fade: 0.6 }),
    groan: () => play('cheer2', { vol: 0.6, rate: rr(0.9, 0.95), len: 2.2, fade: 0.8 }),
    applause: (vol = 0.7) => play('applause', { vol, rate: rr(0.97, 1.03), len: 3.5, fade: 1.2 }),
    ambience, tension,
    duck(on) { const t = ac.currentTime, g = master.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(on ? 0.0001 : VOL, t + (on ? 0.5 : 1.2)); },
  };
  // 録音が1つも読めなかったら、合成の声（v2）に切りかえる（一部だけあるときは録音のほうで代わりを鳴らす）
  const synth = { v: null };
  ready.then(() => { if (!Object.values(buf).some(Boolean)) synth.v = buildSynth(ac, dest, opts); });
  return new Proxy(api, { get: (o, k) => (synth.v && k in synth.v ? synth.v[k] : o[k]) });
}
