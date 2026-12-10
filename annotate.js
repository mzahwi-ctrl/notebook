/* DSK Notebook Portal · draws the teacher's feedback on the student's own photo in dark purple handwriting.
   NB_DRAW(canvas, image, feedback) → the photo with ticks, crosses, circles, margin notes and arrows,
   plus a feedback strip under the photo (praise, next step, "Correct in purple pen" list). */
(function () {
  var INK = '#3b0764', HALO = 'rgba(255,255,255,.85)', FONT = "'Caveat', 'Segoe Print', 'Comic Sans MS', cursive";
  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function jit(v, a) { return v + (rnd() - 0.5) * a; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function tick(g, x, y, s) {
    g.beginPath(); g.moveTo(x - s * 0.55, y - s * 0.05);
    g.quadraticCurveTo(jit(x - s * 0.3, s * .05), jit(y + s * 0.25, s * .05), x - s * 0.12, y + s * 0.42);
    g.quadraticCurveTo(jit(x + s * 0.2, s * .08), jit(y - s * 0.2, s * .08), x + s * 0.7, y - s * 0.75); g.stroke();
  }
  function cross(g, x, y, s) {
    g.beginPath(); g.moveTo(jit(x - s * .45, s * .06), jit(y - s * .45, s * .06)); g.quadraticCurveTo(jit(x, s * .1), jit(y, s * .1), jit(x + s * .45, s * .06), jit(y + s * .5, s * .06)); g.stroke();
    g.beginPath(); g.moveTo(jit(x + s * .45, s * .06), jit(y - s * .5, s * .06)); g.quadraticCurveTo(jit(x, s * .1), jit(y, s * .1), jit(x - s * .4, s * .06), jit(y + s * .45, s * .06)); g.stroke();
  }
  function ring(g, x0, y0, x1, y1) {
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2 + 6, ry = Math.abs(y1 - y0) / 2 + 6;
    g.beginPath();
    for (var i = 0; i <= 44; i++) { var a = -0.4 + i / 40 * Math.PI * 2, k = 1 + (rnd() - .5) * .05; var px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  }
  function dashBox(g, x0, y0, x1, y1, lw) { g.save(); g.setLineDash([lw * 3, lw * 2.2]); g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.restore(); }
  function arrow(g, x0, y0, x1, y1, lw) {
    var mx = (x0 + x1) / 2 + (rnd() - .5) * 30, my = (y0 + y1) / 2 - 18;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    var a = Math.atan2(y1 - my, x1 - mx), h = lw * 4.5;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - h * Math.cos(a - .45), y1 - h * Math.sin(a - .45)); g.moveTo(x1, y1); g.lineTo(x1 - h * Math.cos(a + .45), y1 - h * Math.sin(a + .45)); g.stroke();
  }
  function wrap(g, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function hand(g, text, x, y, size, maxW, align) {
    g.font = '700 ' + size + 'px ' + FONT; g.textAlign = align || 'left'; g.textBaseline = 'top';
    var lines = wrap(g, text, maxW), lh = size * 1.02;
    lines.forEach(function (l, i) {
      g.save(); g.translate(x, y + i * lh); g.rotate(jit(-0.025, 0.03));
      g.lineWidth = size * 0.22; g.strokeStyle = HALO; g.lineJoin = 'round'; g.strokeText(l, 0, 0);
      g.fillStyle = INK; g.fillText(l, 0, 0); g.restore();
    });
    return {w: Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; }).concat([0])), h: lines.length * lh};
  }

  window.NB_DRAW = function (cv, img, fb) {
    seed = 7;
    var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, u = W / 1000;
    var s = fb && fb.summary || {}, todo = (s.todo || []).slice(0, 5);
    var g0 = cv.getContext('2d');
    /* feedback strip height */
    g0.font = '700 ' + Math.round(34 * u) + 'px ' + FONT;
    var pre = (fb && fb.items || []).map(function (it) { var t = it.status === 'corrected' ? (it.note || 'Well corrected!') : it.status === 'missing' ? (it.note || 'Complete this') : it.note; if (it.fix && it.status !== 'correct' && it.status !== 'corrected') t = (t ? t + ' — ' : '') + it.fix; return t; }).filter(Boolean);
    var stripLines = 2 + (s.praise ? wrap(g0, s.praise, W * .9).length : 0) + (s.next ? wrap(g0, s.next, W * .9).length : 0) + todo.length + (todo.length ? 1 : 0)
      + pre.reduce(function (a, t) { return a + wrap(g0, '00 ' + t, W * .86).length; }, 0) + (pre.length ? 0.5 : 0);
    var strip = fb && !fb.error ? Math.round((stripLines * 36 + 40) * u) : 0;
    cv.width = W; cv.height = H + strip;
    var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, W, H);
    if (!fb || fb.error) return cv;
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
    var lw = Math.max(2.5, 4.2 * u), placed = [], notes = [];
    function free(r) { return placed.every(function (p) { return r.x > p.x + p.w || r.x + r.w < p.x || r.y > p.y + p.h || r.y + r.h < p.y; }); }
    /* MAP Target Setting Sheet: values written on the lines, the score bar and the target lines on the graph */
    (fb.bars || []).forEach(function (br) {
      var x0 = br.x0 * W, x1 = br.x1 * W, yt = br.y0 * H, yb = br.y1 * H; if (!(x1 > x0 && yb > yt)) return;
      g.save(); g.lineWidth = lw * .9; g.strokeStyle = INK; g.fillStyle = 'rgba(91,33,182,.13)'; g.fillRect(x0, yt, x1 - x0, yb - yt);
      g.beginPath(); for (var hx = x0 - (yb - yt); hx < x1; hx += 14 * u) { g.moveTo(Math.max(hx, x0), yb - Math.max(0, x0 - hx)); g.lineTo(Math.min(hx + (yb - yt), x1), yb - Math.min(yb - yt, x1 - hx)); }
      g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; g.lineWidth = lw; g.beginPath(); g.moveTo(jit(x0, 2), yb); g.lineTo(jit(x0, 2), yt); g.lineTo(jit(x1, 2), yt); g.lineTo(jit(x1, 2), yb); g.stroke(); g.restore();
      if (br.label) hand(g, br.label, (x0 + x1) / 2, yt - 44 * u, Math.round(36 * u), W, 'center');
    });
    (fb.lines || []).forEach(function (ln) {
      var x0 = ln.x0 * W, x1 = ln.x1 * W, y = ln.y * H; g.save(); g.lineWidth = lw; g.strokeStyle = INK; g.setLineDash([lw * 3, lw * 2]);
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore(); if (ln.label) hand(g, ln.label, (x0 + x1) / 2, y - 40 * u, Math.round(30 * u), W, 'center');
    });
    (fb.write || []).forEach(function (wr) { hand(g, wr.t, clamp(wr.x, 0, 1) * W, clamp(wr.y, 0, 1) * H - (wr.s || 38) * u * .8, Math.round((wr.s || 38) * u), wr.w ? wr.w * W : W * .5, wr.a || 'left'); });
    (fb.items || []).forEach(function (it) {
      var x = clamp(+it.x || 0, 0, 1) * W, y = clamp(+it.y || 0, 0, 1) * H, b = (it.box || []).map(Number), sz = 46 * u;
      g.lineWidth = lw;
      var bx = b.length === 4 ? [b[0] * W, b[1] * H, b[2] * W, b[3] * H] : null;
      if (it.status === 'correct') tick(g, x + sz * .6, y, sz);
      else if (it.status === 'corrected') { tick(g, x + sz * .6, y, sz); }
      else if (it.status === 'incorrect') { if (bx) ring(g, bx[0], bx[1], bx[2], bx[3]); cross(g, x + sz * .7, y, sz * .8); }
      else if (it.status === 'partly') { if (bx) { g.beginPath(); g.moveTo(bx[0], bx[3] + 4); g.bezierCurveTo(bx[0] + (bx[2] - bx[0]) * .3, bx[3] + 12, bx[0] + (bx[2] - bx[0]) * .6, bx[3] - 4, bx[2], bx[3] + 6); g.stroke(); } tick(g, x + sz * .6, y, sz * .7); }
      else if (it.status === 'missing') { if (bx) dashBox(g, bx[0], bx[1], bx[2], bx[3], lw); }
      var text = it.status === 'corrected' ? (it.note || 'Well corrected!') : it.status === 'missing' ? (it.note || 'Complete this') : it.note;
      if (it.fix && it.status !== 'correct' && it.status !== 'corrected') text = (text ? text + ' — ' : '') + it.fix;
      if (!text) return;
      /* a small circled number next to the mark; the note itself is written in the feedback strip, so no student work is covered */
      var n = notes.length + 1, rr = 21 * u, cx = clamp(x + sz * (it.status === 'missing' ? 0.2 : 1.6), rr + 4, W - rr - 4), cy = clamp(y - sz * 0.55, rr + 4, H - rr - 4), tries = 0;
      while (!free({x: cx - rr, y: cy - rr, w: rr * 2, h: rr * 2}) && tries++ < 8) cy = clamp(cy + rr * 2.2, rr + 4, H - rr - 4);
      placed.push({x: cx - rr, y: cy - rr, w: rr * 2, h: rr * 2});
      g.save(); g.fillStyle = HALO; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill(); g.lineWidth = lw * .8; g.strokeStyle = INK; ring(g, cx - rr + 6, cy - rr + 6, cx + rr - 6, cy + rr - 6);
      g.font = '700 ' + Math.round(30 * u) + 'px ' + FONT; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), cx, cy + 1); g.restore();
      notes.push({n: n, text: text, st: it.status});
    });
    /* feedback strip */
    var y0 = H + 16 * u, pad = 30 * u;
    g.fillStyle = '#fbf8ff'; g.fillRect(0, H, W, strip); g.strokeStyle = INK; g.lineWidth = lw * .6;
    g.beginPath(); g.moveTo(pad, H + 6 * u); g.lineTo(W - pad, H + 6 * u); g.stroke();
    var sz2 = Math.round(34 * u), yy = y0, sc = fb.score || {};
    yy += hand(g, 'Teacher feedback' + (sc.total ? '  ·  ' + sc.done + '/' + sc.total + ' tasks done' : ''), pad, yy, Math.round(40 * u), W - pad * 2).h + 4 * u;
    notes.forEach(function (nt) { var r0 = 17 * u, ny = yy + r0 + 2 * u; g.save(); g.lineWidth = lw * .7; g.strokeStyle = INK; ring(g, pad, ny - r0, pad + r0 * 2, ny + r0); g.font = '700 ' + Math.round(26 * u) + 'px ' + FONT; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(nt.n), pad + r0, ny + 1); g.restore();
      yy += hand(g, nt.text, pad + r0 * 2 + 14 * u, yy, sz2, W - pad * 2 - r0 * 2 - 14 * u).h + 2 * u; });
    if (notes.length) yy += 8 * u;
    if (s.praise) yy += hand(g, '★ ' + s.praise, pad, yy, sz2, W - pad * 2).h;
    if (s.next) yy += hand(g, '➜ ' + s.next, pad, yy, sz2, W - pad * 2).h;
    if (todo.length) {
      yy += hand(g, 'Correct in purple pen:', pad, yy + 6 * u, sz2, W - pad * 2).h + 6 * u;
      todo.forEach(function (t) { yy += hand(g, '☐ ' + t, pad + 24 * u, yy, sz2, W - pad * 2 - 24 * u).h; });
    }
    return cv;
  };
})();
