// アリーナの観客の声 v4（日本の体育館の録音）2026-12-09
// 林さん「他のサイトにして」→「無料効果音で遊ぼう！」（小森平さん）の録音に差しかえ。
//   素材は assets/20261209_crowd_clips_v2.js（tools/make_crowd_clips_v2.py が作る）。
//   鳴らす場面・盛り上がりの段階・ダイジェスト中に消すしくみは v3 と同じ（ゲーム本体の呼び方も同じ）
//
//   ふつうの得点          ＝ イベント歓声２ ＋ 少し拍手
//   大盛り上がり（段階2）  ＝ イベント歓声１ ＋ 拍手
//   最大（段階3：ドシャット・スーパーレシーブ・とても長いラリー）
//                         ＝ イベント歓声１ に イベント歓声２ を重ねる ＋ 長めの拍手
//   （高校男子バレー応援・高校男子バレー２は 林さん「この音声が微妙だからなしで」で外した）
//   ラリー中の「おおっ」    ＝ 効果音ラボ「スタジアムの歓声2」の頭
//   相手の得点の「あぁ…」  ＝ 同じ音を少し低く
//   ざわめき              ＝ 効果音ラボ「スタジアムのざわめき」をくり返す。ラリーが続くと大きく
// 録音が1つも読めないときは、v2 の合成の声にもどる

import CLIPS from './20261209_crowd_clips_v2.js?v=2';
import { buildCrowdSounds as buildSynth } from './20261209_arena_crowd_sound_v2.js?v=20261209b';

export function buildCrowdSounds(ac, dest, opts = {}) {
  const rr = (a, b) => a + Math.random() * (b - a);
  const buf = {};
  const VOL = opts.vol ?? 1.6;
  const master = ac.createGain(); master.gain.value = VOL;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.25;
  master.connect(lim).connect(dest);

  const dec = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const ready = (async () => {
    for (const k of Object.keys(CLIPS)) { try { buf[k] = await ac.decodeAudioData(dec(CLIPS[k])); } catch (e) { buf[k] = null; } }
  })();

  // 鳴らす。切り出した録音の頭はぶつ切りなので、in 秒かけて立ち上げる。len 秒で切る（終わりは fade 秒で消す）
  function play(k, { vol = 1, rate = 1, at = 0, len = 0, fade = 0.4, offset = 0, fin = 0.04 } = {}) {
    const b = buf[k]; if (!b) return null;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at;
    s.buffer = b; s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + fin);
    s.connect(g).connect(master); s.start(t, offset);
    if (len > 0) { g.gain.setValueAtTime(vol, t + Math.max(fin, len - fade)); g.gain.linearRampToValueAtTime(0, t + len); s.stop(t + len + 0.05); }
    return { s, g };
  }

  let amb = null, ambWant = false, tens = 0;
  const ambLevel = () => (opts.ambVol ?? 0.22) * (1 + tens * 1.4);
  function ambience(on) {
    ambWant = on;
    if (on && !amb) {
      if (!buf.buzz) { ready.then(() => ambWant && buf.buzz && ambience(true)); return; }
      const b = buf.buzz, s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = b; s.loop = true; s.loopStart = Math.min(0.5, b.duration * 0.1); s.loopEnd = Math.max(s.loopStart + 1, b.duration - 0.5);
      g.gain.value = 0; s.connect(g).connect(master); s.start(0, s.loopStart); g.gain.linearRampToValueAtTime(ambLevel(), ac.currentTime + 1.2); amb = { s, g };
    } else if (!on && amb) {
      const p = amb; amb = null; const t = ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + 0.8); p.s.stop(t + 0.9);
    }
  }
  function tension(v) { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - tens) < 0.02) return; tens = v; if (amb) { const t = ac.currentTime; amb.g.gain.cancelScheduledValues(t); amb.g.gain.setValueAtTime(amb.g.gain.value, t); amb.g.gain.linearRampToValueAtTime(ambLevel(), t + 0.6); } }

  const api = {
    ready, master,
    buffers: { get cheer() { return buf.cheer || buf.big || null; }, get ooh() { return buf.oh || null; }, raw: buf }, // ゲーム本体は v2 の名前で「音ができたか」を見る
    cheer(level = 1) {
      if (level >= 3 && buf.big) {
        const p = play('big', { vol: 1.1, rate: rr(0.98, 1.02), len: 8, fade: 2.5 });
        play('cheer', { vol: 0.7, rate: rr(1.02, 1.06), at: 0.3, len: 5, fade: 2 });
        play('applause', { vol: 0.65, at: 2.0, len: 5, fade: 2 });
        return p;
      }
      if (level >= 2 && buf.big) {
        const p = play('big', { vol: 1.0, rate: rr(0.98, 1.02), len: 6.5, fade: 2.2 });
        play('applause', { vol: 0.55, at: 1.8, len: 3.5, fade: 1.5 });
        return p;
      }
      if (buf.cheer) {
        const p = play('cheer', { vol: 0.85, rate: rr(0.97, 1.03), len: 5, fade: 1.8 });
        play('applause', { vol: 0.4, at: 1.2, len: 2.8, fade: 1.2 });
        return p;
      }
      return play('applause', { vol: 0.8, len: 3.5, fade: 1.2 });
    },
    ooh: () => play('oh', { vol: 0.75, rate: rr(1.0, 1.05), len: 1.6, fade: 0.6 }),
    groan: () => play('oh', { vol: 0.6, rate: rr(0.9, 0.95), len: 2.2, fade: 0.8 }),
    applause: (vol = 0.7) => play('applause', { vol, rate: rr(0.97, 1.03), len: 3.5, fade: 1.2 }),
    ambience, tension,
    duck(on) { const t = ac.currentTime, g = master.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(on ? 0.0001 : VOL, t + (on ? 0.5 : 1.2)); },
  };
  const synth = { v: null };
  ready.then(() => { if (!Object.values(buf).some(Boolean)) synth.v = buildSynth(ac, dest, opts); });
  return new Proxy(api, { get: (o, k) => (synth.v && k in synth.v ? synth.v[k] : o[k]) });
}
