import { drawSprite, drawText, playSound, SPR, FNT } from './assets.js';
import { tr } from './i18n.js';
import { rnd, choose, gmMove, dirOf, setSpeedDir, setDir, ldx, ldy, pdir, rotBBox, R, hit, lineHits } from './gm.js';

// ============================================================================
//  Balas de Mettaton EX (hijas de obj_metttestbulletparent) y el generador obj_mettattackgen.
//  El alma es amarilla (mira hacia arriba) y con Z dispara (obj_heartshot).
// ============================================================================

export class Shot {                                // obj_heartshot
  constructor(x, y) { this.x = x; this.y = y; this.vs = -16; this.ys = 1; }
  update() { if (this.y < 0) { this.dead = true; return; } this.ys += 0.2; this.vs -= 0.2; this.y += this.vs; }
  box() { return R(this.x + 1, this.y, this.x + 8, this.y + 15 * this.ys); }
  draw(ctx) { drawSprite(ctx, 'spr_heartbullet', 0, this.x, this.y, { ys: this.ys }); }
}

class BrokenPiece {                                // obj_brokenpiece: el sprite se parte en 4 trozos
  constructor(spr, frame, x, y) { this.spr = spr; this.frame = frame; this.x = x; this.y = y; this.siner = 0; this.alpha = 0.8; this.keep = true; }
  update() { this.siner++; this.alpha -= 0.05; if (this.alpha < 0.1) this.dead = true; }
  draw(ctx) {
    const s = SPR[this.spr]; if (!s) return;
    const im = s.frames[Math.floor(this.frame) % s.frames.length], w = s.w / 2, h = s.h / 2, k = this.siner;
    ctx.save(); ctx.globalAlpha = Math.max(0, this.alpha);
    const X = Math.round(this.x), Y = Math.round(this.y);
    ctx.drawImage(im, 0, 0, w, h, X - k, Y - k, w, h); ctx.drawImage(im, w, 0, w, h, X + k + w, Y - k, w, h);
    ctx.drawImage(im, 0, h, w, h, X - k, Y + k + h, w, h); ctx.drawImage(im, w, h, w, h, X + k + w, Y + k + h, w, h);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- piernas que barren (obj_mettleg_l / _r)
class MettLeg {
  constructor(side, x, y, o = {}) {
    Object.assign(this, { side, x, y, xinit: x, on: 1, s: 0, sf: 30, sp: 6, vs: 3, hs: 0, c: 0, visible: 0, alarm0: 1 }, o);
    if (side === 'r') this.x += 216;
  }
  setx() { this.x = this.xinit + (this.side === 'r' ? 216 : 0) + (this.c === 1 ? Math.cos(this.s / this.sp) : Math.sin(this.s / this.sp)) * this.sf; }
  update(a) {
    if (this.alarm0 && --this.alarm0 === 0) {       // Alarm_0: fase inicial del vaivén
      const l = this.side === 'l', sf = this.sf, sp = this.sp;
      this.s = (l ? 1 : -1) * sp * Math.PI / 2;
      if (this.c === 0) { this.xinit -= Math.sin(this.s / sp) * sf; this.setx(); }
      else if (this.c === 1) { this.xinit -= Math.cos(this.s / sp) * sf; this.setx(); }
      else if (this.c === 2) { this.s = -this.s; this.xinit += Math.sin(this.s / sp) * sf; this.c = 0; this.setx(); }
      this.visible = 1;
    }
    this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
    if (!this.visible) return;
    const sr = this.side === 'l' ? R(this.x, this.y + 1, this.x + 211, this.y + 20) : R(this.x, this.y + 1, this.x - 211, this.y + 20);
    const s = a.shotIn(sr);
    if (s) { a.killShot(s); playSound('swallow'); a.b.rat.ratings += 5; this.on = this.on ? 0 : 1; }
    if (this.on === 1) { this.s += this.side === 'l' ? -1 : 1; this.setx(); }
  }
  box() { return this.side === 'l' ? R(this.x, this.y + 2, this.x + 207, this.y + 16) : R(this.x - 207, this.y + 2, this.x, this.y + 16); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettlegbullet_l', 0, this.x, this.y, { xs: this.side === 'l' ? 1 : -1, color: this.on ? '#ffff00' : null }); }
}

// ---------------------------------------------------------------- brazos con botón amarillo (obj_metthand_l / _r)
class MettHand {
  constructor(side, x, y, o = {}) {
    Object.assign(this, { side, x, y, xinit: x, on: 1, s: 0, sf: 20, sp: 8, vs: 4, hs: 0, c: 0, visible: 0, alarm0: 1, alarm1: 0 }, o);
    if (side === 'r') this.x += 120;
  }
  setx() { this.x = this.xinit + (this.side === 'r' ? 120 : 0) + (this.c === 1 ? Math.cos(this.s / this.sp) : Math.sin(this.s / this.sp)) * this.sf; }
  update(a) {
    if (this.alarm0 && --this.alarm0 === 0) {       // Alarm_0: fase inicial
      const l = this.side === 'l', sf = this.sf, sp = this.sp;
      this.s = (l ? 1 : -1) * sp * Math.PI / 2;
      if (this.c === 0) { this.xinit -= Math.sin(this.s / sp) * sf; this.setx(); }
      else if (this.c === 1) { this.xinit -= Math.cos(this.s / sp) * sf; this.setx(); }
      else if (this.c === 2) { this.s = -this.s; this.xinit += Math.sin(this.s / sp) * sf; this.c = 0; this.setx(); }
      this.visible = 1;
    }
    this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
    if (!this.visible) return;
    if (this.alarm1 > 0 && --this.alarm1 === 0) this.on = this.on ? 0 : 1;
    if (this.on === 1) { this.s += this.side === 'l' ? -1 : 1; this.setx(); }
    const sr = this.side === 'l' ? R(this.x, this.y + 1, this.x + 80, this.y + 30) : R(this.x - 80, this.y + 1, this.x, this.y + 30);
    const s = a.shotIn(sr);
    if (s) { a.killShot(s); playSound('swallow'); a.b.rat.ratings += 10; this.alarm1 = 30; }
  }
  box() { return this.side === 'l' ? R(this.x, this.y + 2, this.x + 76, this.y + 26) : R(this.x - 76, this.y + 2, this.x, this.y + 26); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_metthandbullet_l', 0, this.x, this.y, { xs: this.side === 'l' ? 1 : -1, color: this.on ? '#ffff00' : null }); }
}

// ---------------------------------------------------------------- bombita amarilla (obj_mettbomb)
class MettBomb {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, alarm0: 0, alarm1: 0, frame: 0 }, o); }
  update(a) {
    if (this.alarm0 > 0 && --this.alarm0 === 0) { this.frame = 1; this.alarm1 = 15; }
    if (this.alarm1 > 0 && --this.alarm1 === 0) { this.dead = true; return; }
    this.x += this.hs; this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
  }
  box() { return R(this.x + 2, this.y + 2, this.x + 10, this.y + 10); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettbomb', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- caja negra que se mueve (obj_mettblackbox)
class BlackBox {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, frame: 0 }, o); }
  update(a) { this.x += this.hs; this.y += this.vs; if (hit(this.box(), a.heartBox())) a.hurt(); }
  box() { return R(this.x, this.y, this.x + 32, this.y + 32); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettblackbox', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- mini corazones (obj_mettminiheart)
class MiniHeart {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, frame: 0, alarm0: 0 }, o); }
  update(a) {
    if (this.alarm0 > 0 && --this.alarm0 === 0) this.dead = true;
    this.x += this.hs; this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
  }
  box() { return R(this.x, this.y, this.x + 16, this.y + 16); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettminiheart', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- lightning que va y vuelve (obj_mettlightning)
class Lightning {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, frame: 0, alarm0: 0, alarm1: 0 }, o); }
  update(a) {
    if (this.alarm0 > 0 && --this.alarm0 === 0) { this.hs = -this.hs; this.vs = -this.vs; this.alarm1 = 60; }
    if (this.alarm1 > 0 && --this.alarm1 === 0) this.dead = true;
    this.x += this.hs; this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
  }
  box() { return R(this.x, this.y, this.x + 20, this.y + 80); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettlightning', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- kissy (obj_mettkissy)
class Kissy {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, frame: 0, alarm0: 0 }, o); }
  update(a) {
    if (this.alarm0 > 0 && --this.alarm0 === 0) this.dead = true;
    this.x += this.hs; this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
  }
  box() { return R(this.x, this.y, this.x + 24, this.y + 24); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettkissy', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- fodder (obj_mettfodder)
class Fodder {
  constructor(x, y, hs, vs, o = {}) { Object.assign(this, { x, y, hs, vs, visible: 1, frame: 0, leave: false }, o); }
  update(a) {
    if (this.leave) { this.y -= 5; if (this.y < -32) this.dead = true; return; }
    this.x += this.hs; this.y += this.vs;
    if (hit(this.box(), a.heartBox())) a.hurt();
    const s = a.shotIn(this.box());
    if (s) { a.killShot(s); this.leave = true; playSound('swallow'); a.b.rat.ratings += 5; }
  }
  box() { return R(this.x, this.y, this.x + 32, this.y + 32); }
  draw(ctx) { if (this.visible) drawSprite(ctx, 'spr_mettfodder', this.frame, this.x, this.y); }
}

// ---------------------------------------------------------------- HeartBurst (obj_heartburst)
class HeartBurst {
  constructor(a, x, y, xs, ys) { this.x = x; this.y = y; this.xs = xs; this.ys = ys; this.life = 60; this.frame = 0; }
  update(a) { this.life--; if (this.life < 0) this.dead = true; }
  draw(ctx) {
    const s = SPR.spr_heartbullet.frames[0]; ctx.drawImage(s, 0, 0, s.width, s.height, this.xs - 4, this.ys - 8, 8, 16);
    for (let i = 0; i < 4; i++) drawSprite(ctx, 'spr_heartbullet', 0, this.xs + Math.cos(i * Math.PI / 2) * 40, this.ys + Math.sin(i * Math.PI / 2) * 40);
  }
}

// ---------------------------------------------------------------- el ensayo (obj_essaystuff)
const ESSAY_BEAUT = ['beaut', 'hot', 'sexy', 'pretty', 'handsome', 'gorgeous', 'sparkl', 'charm', 'attract', 'cute', 'smokin', 'elegant', 'good look',
  'goodlook', 'good-look', 'grace', 'comely', 'fine', 'foxy', 'looker', 'dreamboat', 'stun', 'shapely', 'ravishing', 'allur', 'entic', 'seduct',
  'enchant', 'appeal', 'tantaliz', 'adorable', 'radiant', 'capitvat'];
const ESSAY_MEAN = ['ugly', 'hideous', 'repulsive', 'unattractive', 'look bad', 'stupid', 'idiot', 'jerk', 'asshole', 'loser', 'dumbass', 'douche', 'creep'];
const ESSAY_SWEAR = ['fuck', 'shit', 'cock', 'pussy', 'penis', 'vagina', 'anus', 'poop', 'tity', 'titty', 'bepis'];
const ESSAY_EN = {
  speechless: ["Speechless...?&Who can blame you?/%%"], concise: ["Well... that's concise./%%"],
  fewest: ['Beautiful. Sometimes&the fewest words&speak the loudest./%%'], star: ['Nice. You get a&gold star./%%'],
  great: ['Oh my... what a&great answer./%%'],
  passion: ['Oooooh, you said so&much about me.../', 'I love how&passionate you are./', "... even though I&don't understand&what you said.../%%"],
  book: ["Beautiful.&Why don't you&write a book?/%%"],
  beaut1: ["Nice detail...&You're right, I do&look quite nice./%%"], beaut3: ['Wonderful! Amazing! A+...&I AM completely stunning./%%'],
  beaut5: ["Oh, I'm blushing...&You're completely right,&I am beautiful in&every way./%%"],
  beaut7: ["Oh my... I'm speechless...&You've completely&captured how&beautiful I am./%%"],
  legs: ["That's right.&Legs was the&correct answer!/%%"], arms: ['How creative. Arms...&most people just&think about my legs./%%'],
  hair: ['My hair... yes,&I use metal hair&gel./%%'],
  personality: ["Yes^1, my personality&is quite charming^1,&isn't it?/%%"], voice: ['They say I have&the voice of a&Siren..^1./', '... awooga!/%%'],
  dance: ["Dancing...^1?&Thank you^1, I'm&self-taught./%%"], mean: ['Huh? This essay is&supposed to be about&me, not about you.../%%'],
  love: ["What a touching&confession! I'll add&it to the pile./%%"], toby: ['Toby? What the hell&is that?&Sounds... sexy./%%'],
  swear: ['Oh my! This is a family&friendly TV show./', 'Now stand still while&I murder you./%%'],
  W: { beaut: ESSAY_BEAUT, legs: ['leg'], arms: ['arm'], hair: ['hair'], personality: ['personality'], voice: ['voice'], dance: ['dancing', 'dance'],
       mean: ESSAY_MEAN, love: ['i love you'], notLove: ['i love your'], toby: ['toby'], swear: ESSAY_SWEAR },
};
export class Essay {
  constructor(b) { this.b = b; this.str = ' '; this.alarm0 = 450; this.con = 0; this.cantype = 1; this.dotimer = 0; this.drawOn = 1; this.endbuffer = 180; b.typing = true; }
  update(inp) {
    const b = this.b;
    if (this.cantype === 1) {
      for (const c of inp.typed || []) {
        if (c === '\b') { if (this.str.length > 1) this.str = this.str.slice(0, -1); }
        else { if (this.endbuffer < 30) this.endbuffer = 30; this.str += c; }
      }
      this.endbuffer--;
      if (this.endbuffer < 0 && this.alarm0 > 10) this.alarm0 = 10;
    }
    if (this.alarm0 > 0 && --this.alarm0 === 0) { this.cantype = 0; this.con = 1; b.typing = false; }
    if (this.con === 1) { this.con = 4; b.essayDone(this.judge()); }
  }
  judge() {                                        // lo que opina Mettaton y cuántos puntos da
    const s = this.str, l = s.toLowerCase(), has = w => l.includes(w), n = s.length;
    const E = ESSAY_EN, W = E.W, any = list => list.some(has);
    let msg = E.speechless;
    if (n === 2) msg = E.concise;
    if (n > 2) msg = E.fewest;
    if (n > 13) msg = E.star;
    if (n > 50) msg = E.great;
    if (n > 90) msg = E.passion;
    if (n > 140) msg = E.book;
    let spec = 0, swear = 0, beaut = 0;
    for (const w of W.beaut) if (has(w)) beaut += 2;
    if (any(W.legs)) { beaut += 2; spec = 1; }
    if (any(W.arms)) { beaut += 2; spec = 2; }
    if (any(W.hair)) { beaut += 2; spec = 3; }
    if (beaut > 1) msg = E.beaut1;
    if (beaut > 3) msg = E.beaut3;
    if (beaut > 5) msg = E.beaut5;
    if (beaut > 7) msg = E.beaut7;
    if (spec === 1) msg = E.legs;
    if (spec === 2) msg = E.arms;
    if (spec === 3) msg = E.hair;
    if (any(W.personality)) spec = 3.1;
    if (any(W.voice)) spec = 3.2;
    if (any(W.dance)) spec = 3.3;
    if (spec === 3.1) msg = E.personality;
    if (spec === 3.2) msg = E.voice;
    if (spec === 3.3) msg = E.dance;
    if (any(W.mean)) spec = 4;
    if (spec === 4) msg = E.mean;
    if (any(W.love)) spec = 5;
    if (any(W.notLove)) spec = 0;
    if (spec === 5) msg = E.love;
    if (any(W.toby)) spec = 6;
    if (spec === 6) msg = E.toby;
    if (any(W.swear)) swear = 1;
    if (swear) msg = E.swear;
    let pts;
    if (swear) pts = -150; else if (spec === 6) pts = 300; else if (spec === 5) pts = 250; else if (spec === 4) pts = -200;
    else if (spec === 1) pts = 350; else if (spec === 2 || spec === 3) pts = 250; else if (spec > 3 && spec < 4) pts = 250;
    else if (beaut >= 7) pts = 360; else if (beaut >= 5) pts = 280; else if (beaut >= 3) pts = 250; else if (beaut >= 1) pts = 200;
    else pts = n >= 140 ? 180 : n >= 90 ? 150 : n >= 50 ? 120 : n >= 13 ? 100 : 80;
    return { msg, pts };
  }
  draw(ctx) { if (this.cantype === 1) ['ESSAY PROMPT:', 'What do you', 'love most about', 'Mettaton?', '(No X or Z)'].forEach((s, i) => drawText(ctx, 'fnt_main', tr(s), 430, 50 + i * 26)); }
}

// ---------------------------------------------------------------- generador de ataques (obj_mettattackgen)
export class MettGen {
  constructor(b) { this.b = b; this.turn = 0; }
  update() {
    if (this.b.turntimer < 0) return;
    const t = ++this.turn, bt = this.b.bullets, a = this.b;
    if (t % 200 === 0) {                          // "Booty Shakin'" piernas cada 200 frames
      if (t % 400 < 200) { bt.push(new MettLeg('l', -200, -200, { c: (t / 200) % 3 })); bt.push(new MettLeg('r', -200, -200, { c: (t / 200) % 3 })); }
      else { bt.push(new MettLeg('l', 50, -200, { c: (t / 200) % 3 })); bt.push(new MettLeg('r', 50, -200, { c: (t / 200) % 3 })); }
    }
    if (t % 180 === 0) bt.push(new MettHand('l', -200, -200));   // brazos
    if (t % 180 === 90) bt.push(new MettHand('r', -200, -200));
    if (t % 120 === 0) {                            // bombitas
      const d = rnd(1) ? -1 : 1, hs = d * (2 + Math.random() * 2), vs = 1 + Math.random() * 2;
      bt.push(new MettBomb(d === 1 ? 0 : 640, 300, hs, vs));
    }
    if (t % 400 === 0) {                            // cajas negras
      const hs = (rnd(1) ? -1 : 1) * (1 + Math.random() * 2), vs = (rnd(1) ? -1 : 1) * (1 + Math.random() * 2);
      bt.push(new BlackBox(rnd(1) ? 0 : 640, rnd(1) ? 0 : 480, hs, vs));
    }
    if (t % 300 === 0) {                            // lightning
      const hs = (rnd(1) ? -1 : 1) * 4, vs = (rnd(1) ? -1 : 1) * 4;
      bt.push(new Lightning(rnd(1) ? 0 : 640, rnd(1) ? 0 : 480, hs, vs));
    }
    if (t % 250 === 0) bt.push(new Kissy(rnd(1) ? 0 : 640, rnd(1) ? 0 : 480, (rnd(1) ? -1 : 1) * 3, (rnd(1) ? -1 : 1) * 3));
    if (t % 150 === 0) bt.push(new Fodder(rnd(1) ? 0 : 640, rnd(1) ? 0 : 480, (rnd(1) ? -1 : 1) * 2, (rnd(1) ? -1 : 1) * 2));
  }
}
