const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  el = (id) => document.getElementById(id),
  ic = (n) =>
    lucide.createElement(lucide.icons[n], { width: 20, height: 20, 'stroke-width': 1.75 }).outerHTML;
lucide.createIcons();
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  );
let previous = false,
  converted = false;
try {
  let data = JSON.parse(localStorage.getItem('qiwu.home.v3') || localStorage.getItem('qiwu.home.v2'));
  if (data) {
    previous = true;
    home = data.home;
    items = data.items;
    serial = data.serial;
    converted = data.version === 3;
  }
} catch {}
if (!converted) {
  items = expandRecords(items, () => ++serial);
  if (previous) save();
}
function save() {
  try {
    localStorage.setItem('qiwu.home.v3', JSON.stringify({ version: 3, items, serial, home }));
    return true;
  } catch {
    return false;
  }
}
$('#home span').textContent = home;
const main = $('main'),
  canvas = $('#view'),
  grid = $('#grid'),
  drawer = $('#drawer'),
  dialog = $('#dialog'),
  search = $('#search'),
  results = $('#results');
let W,
  H,
  ratio,
  model,
  draw,
  room = 0,
  selected = 0,
  mode = '',
  tags = true,
  topView = false,
  moving = false,
  anim = 0,
  pending = false;
const base = { a: 0.392, e: 0.668, s: 1, x: 0, y: 1.02, z: 0, px: 0, py: 0 },
  cam = { ...base };
const phone = () => W < 760,
  compact = () => W < 1000;
let cx, cy, S, mid;
function project([x, y, z]) {
  const { a, e } = cam;
  return [
    cx + S * (Math.cos(a) * x - Math.sin(a) * z),
    cy + S * (Math.sin(e) * (Math.sin(a) * x + Math.cos(a) * z) - Math.cos(e) * y),
  ];
}
function layout() {
  let w = W,
    h = H,
    dx = 0,
    dy = 0;
  if (!phone() && mode) {
    w -= Math.min(394, W * 0.351) + 24;
    dx = compact() ? 12 : 62;
  }
  if (phone() && mode) {
    h = H * 0.475;
    dy = 5;
  }
  if (!mode && !phone()) dx = compact() ? 27 : 45;
  if (phone() && !mode) {
    h = H - 140;
    dy = 119;
  }
  mid = [w / 2 + dx, h / 2 + dy - (phone() ? 0 : 3)];
  let scale = Math.min(
    (w - (phone() ? 12 : mode ? 95 : compact() ? 103 : 166)) / 12.96,
    (h - (phone() ? 36 : mode ? 110 : 122)) / 9.07,
  );
  S = Math.max(10, scale) * cam.s;
  cx = cy = 0;
  let [x, y] = project([cam.x, cam.y, cam.z]);
  cx = mid[0] - x + cam.px;
  cy = mid[1] - y + cam.py;
}
function backdrop() {
  let ctx = grid.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  let [x, y] = project([0, -0.41, 0]),
    a = cam.a,
    g = Math.sin(cam.e);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, g);
  ctx.rotate(a);
  let line = Math.max(24, S * 0.565),
    off = (W + H + Math.abs(x) + Math.abs(y)) / g;
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(156,209,238,.083)';
  ctx.beginPath();
  for (let i = -Math.ceil(off / line); i <= off / line; i++) {
    ctx.moveTo(i * line, -off);
    ctx.lineTo(i * line, off);
    ctx.moveTo(-off, i * line);
    ctx.lineTo(off, i * line);
  }
  ctx.stroke();
  ctx.shadowBlur = 34 * ratio;
  ctx.shadowColor = '#020913ee';
  ctx.fillStyle = '#030b13bb';
  ctx.fillRect(-5.365 * S, -3.77 * S, 10.73 * S, 7.54 * S);
  ctx.restore();
}
function render() {
  pending = false;
  layout();
  backdrop();
  main.classList.toggle(
    'focused',
    !!mode || !!room || cam.s > 1.1 || Math.abs(cam.px) + Math.abs(cam.py) > 14,
  );
  if (draw) draw(cx * ratio, cy * ratio, cam.a, cam.e, S * ratio, selected);
  placePins();
  $('.tips').lastChild.textContent = '点击柜子查看';
  $('.tips').childNodes[1].textContent = topView ? '拖动平移' : '拖动旋转';
  $('#zoom').textContent = Math.round(cam.s * 100) + '%';
  $('#compass').style.transform =
    'rotate(' + Math.atan2(Math.sin(cam.a), Math.cos(cam.a) * Math.sin(cam.e)) + 'rad)';
}
function request() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(render);
  }
}
function resize() {
  W = main.clientWidth;
  H = main.clientHeight;
  ratio = Math.min(2.25, Math.max(1.5, devicePixelRatio));
  for (let c of [canvas, grid]) {
    c.width = Math.round(W * ratio);
    c.height = Math.round(H * ratio);
  }
  request();
}
window.addEventListener('resize', resize);
resize();
function glide(dest) {
  const start = performance.now(),
    initial = { ...cam },
    token = ++anim;
  if (dest.a !== undefined)
    dest.a = cam.a + Math.atan2(Math.sin(dest.a - cam.a), Math.cos(dest.a - cam.a));
  function step(now) {
    if (token !== anim) return;
    let k = Math.min(1, (now - start) / 420),
      v = 1 - Math.pow(1 - k, 3);
    for (let key in dest) cam[key] = initial[key] + (dest[key] - initial[key]) * v;
    render();
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function frame() {
  let [x, y, z] = centers[room];
  let s = room ? [1, 1.69, 1.94, 1.83, 2.29, 1.93][room] : 1;
  if (selected) {
    let c = cab(selected),
      p = centers[c.r];
    [x, y, z] = p.map((v, k) => v * 0.48 + c.pos[k] * 0.52);
    s = phone() ? 1.86 : 1.94;
  }
  let a = topView ? 0 : base.a,
    e = topView ? Math.PI / 2 : base.e;
  if (topView && room === 0 && !selected) {
    s = 1.045;
    y = 0;
  }
  glide({ x, y, z, s, a, e, px: 0, py: 0 });
}
function setTop(val) {
  topView = val;
  $('#plan').classList.toggle('on', val);
  $('#three').classList.toggle('on', !val);
}
$('#three').onclick = () => {
  setTop(false);
  frame();
};
$('#plan').onclick = () => {
  setTop(true);
  frame();
};
$('#reset').onclick = () => {
  setTop(false);
  selectRoom(0);
};
$('#rotate').onclick = () => glide({ a: cam.a + Math.PI / 4 });
$('#compass').onclick = () => glide({ a: 0 });
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice('当前窗口不支持全屏，请在浏览器中打开');
  }
};
document.onfullscreenchange = () => {
  $('#full').innerHTML = ic(document.fullscreenElement ? 'Minimize' : 'Maximize');
};
$('#tags').onclick = () => {
  tags = !tags;
  $('#tags').classList.toggle('off', !tags);
  $('#tags').title = tags ? '隐藏柜子标签' : '显示柜子标签';
  request();
};
function zoom(f, point, fast) {
  let s = Math.max(0.56, Math.min(4.8, cam.s * f)),
    [x, y] = point || mid,
    k = s / cam.s;
  let d = {
    s,
    px: limit((cam.px + mid[0] - x) * k + x - mid[0], W * 0.86),
    py: limit((cam.py + mid[1] - y) * k + y - mid[1], H * 0.85),
  };
  if (fast) {
    ++anim;
    Object.assign(cam, d);
    request();
  } else glide(d);
}
const limit = (a, b) => Math.max(-b, Math.min(b, a));
$('#in').onclick = () => zoom(1.22);
$('#out').onclick = () => zoom(0.82);
$('#zoom').onclick = () => glide({ s: 1, px: 0, py: 0 });
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-limit(e.deltaY, 130) * 0.0016), [e.offsetX, e.offsetY], true);
};
let fingers = new Map(),
  dist = () => {
    let [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  ++anim;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moving = fingers.size > 1;
};
canvas.onpointermove = (e) => {
  let f = fingers.get(e.pointerId);
  if (!f) return;
  let dx = e.clientX - f.x,
    dy = e.clientY - f.y;
  if (!moving && Math.hypot(dx, dy) < 3) return;
  moving = true;
  let prev = fingers.size === 2 ? dist() : 0;
  f.x = e.clientX;
  f.y = e.clientY;
  if (prev) zoom(dist() / prev, null, true);
  else if (e.buttons === 2 || e.shiftKey || topView) {
    cam.px = limit(cam.px + dx, W * 0.86);
    cam.py = limit(cam.py + dy, H * 0.85);
  } else {
    cam.a -= dx * 0.007;
    cam.e = Math.max(0.19, Math.min(1.535, cam.e + dy * 0.006));
  }
  request();
};
canvas.onpointercancel = (e) => fingers.delete(e.pointerId);
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId);
  if (!moving && e.button === 0 && model) {
    let id = pickCab(e.offsetX, e.offsetY);
    if (id) openCab(id);
    else if (mode) closeDrawer();
  }
};
function pickCab(x, y) {
  // Test the projected triangles at the pointer, preserving depth order.
  let { v, idx, nv } = model,
    points = new Float32Array(nv * 3),
    c = Math.cos(cam.a),
    s = Math.sin(cam.a),
    t = Math.sin(cam.e),
    u = Math.cos(cam.e);
  for (let i = 0, j = 0; i < v.length; i += 7, j += 3) {
    let b = s * v[i] + c * v[i + 2];
    points[j] = cx + S * (c * v[i] - s * v[i + 2]) - x;
    points[j + 1] = cy + S * (t * b - u * v[i + 1]) - y;
    points[j + 2] = u * b + t * v[i + 1];
  }
  let max = -100,
    id = 0;
  for (let j = 0; j < idx.length; j += 3) {
    let a = idx[j] * 3,
      b = idx[j + 1] * 3,
      d = idx[j + 2] * 3;
    let x0 = points[a],
      y0 = points[a + 1],
      x1 = points[b],
      y1 = points[b + 1],
      x2 = points[d],
      y2 = points[d + 1];
    if (
      Math.min(x0, x1, x2) > 0 ||
      Math.max(x0, x1, x2) < 0 ||
      Math.min(y0, y1, y2) > 0 ||
      Math.max(y0, y1, y2) < 0
    )
      continue;
    let p = x1 * y2 - x2 * y1,
      q = x2 * y0 - x0 * y2,
      r = x0 * y1 - x1 * y0;
    if (Math.min(p, q, r) < 0 && Math.max(p, q, r) > 0) continue;
    let depth = (p * points[a + 2] + q * points[b + 2] + r * points[d + 2]) / (p + q + r);
    if (depth > max) {
      max = depth;
      id = v[idx[j] * 7 + 6];
    }
  }
  return id;
}
for (let c of cabinets) {
  let pin = document.createElement('div');
  pin.className = 'pin';
  pin.hidden = true;
  pin.innerHTML = '<i></i><b></b><button>' + ic('Box') + c.name + '</button>';
  pin.onclick = () => openCab(c.id);
  $('#markers').appendChild(pin);
  c.pin = pin;
}
function placePins() {
  let rects = [],
    right = mode && !phone() ? drawer.offsetLeft - 8 : W - 7;
  let bar = main.offsetTop;
  for (let node of all('#rooms,#switch,.tools,.overview,#compass')) {
    let r = node.getBoundingClientRect();
    if (r.width)
      rects.push([r.left + r.width / 2, r.top + r.height / 2 - bar, r.width / 2 + 3, r.height / 2 + 3]);
  }
  for (let c of cabinets) {
    let pin = c.pin,
      [x, y] = project(c.pos);
    pin.hidden =
      !model ||
      (!tags && selected !== c.id) ||
      (selected ? selected !== c.id : room && c.r !== room) ||
      x < 0 ||
      x > right ||
      y < 0 ||
      y > H;
    if (pin.hidden) continue;
    pin.classList.toggle('active', c.id === selected);
    let btn = pin.lastChild,
      w = btn.offsetWidth / 2 + 3,
      h = btn.offsetHeight / 2 + 3,
      [ox, oy] = c.offset.map((k) => k * (phone() ? 0.49 : compact() ? 0.78 : 1));
    if (topView && c.id === 8) oy = -Math.abs(oy);
    if (topView && c.id === 9) oy = 42;
    let xx,
      yy,
      best = Infinity;
    const options = [
      [ox, oy],
      [-ox, oy],
      [ox, -oy],
      [-ox, -oy],
      [0, -54],
      [0, 54],
      [-74, 0],
      [74, 0],
      [-80, -50],
      [80, -50],
      [-80, 50],
      [80, 50],
      [0, -93],
      [0, 93],
    ];
    for (let j = 0; j < options.length; j++) {
      let [u, v] = options[j],
        a = Math.min(right - w, Math.max(w + 7, x + u)),
        b = Math.max(h + 6, Math.min(H - h - 5, y + v)),
        score = j;
      for (let [rx, ry, rw, rh] of rects)
        score += Math.max(0, rw + w - Math.abs(rx - a)) * Math.max(0, rh + h - Math.abs(ry - b));
      if (Math.abs(a - x) < w + 2 && Math.abs(b - y) < h + 3) score += 100;
      if (score < best) {
        xx = a;
        yy = b;
        best = score;
      }
      if (score === j) break;
    }
    rects.push([xx, yy, w, h]);
    let dx = xx - x,
      dy = yy - y;
    pin.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    btn.style.left = dx + 'px';
    btn.style.top = dy + 'px';
    pin.firstChild.style.cssText =
      'height:' + Math.hypot(dx, dy) + 'px;transform:rotate(' + Math.atan2(dx, -dy) + 'rad)';
  }
}
$('#rooms').innerHTML = rooms
  .map((name, i) => '<button data-room="' + i + '">' + ic(roomIcons[i]) + name + '</button>')
  .join('');
all('#rooms button').forEach((b, i) => (b.onclick = () => selectRoom(i)));
function stats() {
  $('h1').textContent = room ? rooms[room] : rooms[0] + '概览';
  let list = cabinets.filter((c) => !room || c.r === room),
    sum = items.filter((i) => !room || cab(i.c).r === room).reduce((n, i) => n + i.q, 0);
  $('#stats').innerHTML =
    (!room ? '<span><b>5</b>个空间</span><i></i>' : '') +
    '<span><b>' +
    list.length +
    '</b>个柜子</span><i></i><span><b>' +
    sum +
    '</b>件物品</span>';
  all('#rooms button').forEach((b, i) => b.classList.toggle('on', i === room));
}
function selectRoom(r) {
  if (mode === 'gallery') exitPhotos();
  room = r;
  mode = '';
  selected = 0;
  stats();
  drawer.hidden = true;
  main.classList.remove('open');
  frame();
}
function closeDrawer() {
  selectRoom(room);
}
stats();
async function load() {
  try {
    let res = await fetch('home.gz');
    if (!res.ok) throw Error();
    let buf = await res.arrayBuffer();
    if (new Uint8Array(buf)[0] === 31)
      buf = await new Response(
        new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer();
    model = readModel(buf);
    draw = renderer(canvas, model);
    render();
    $('#loading').hidden = true;
  } catch (e) {
    console.error(e);
    $('#loading').innerHTML = '模型载入失败　<button onclick="location.reload()">重新加载</button>';
  }
}
load();
let layer = -1,
  found = 0,
  filterRoom = 0;
const sum = (list) => list.reduce((n, i) => n + i.q, 0);
const closeButton = '<button class="close" title="关闭">' + ic('X') + '</button>';
function showDrawer(type) {
  mode = type;
  drawer.hidden = false;
  main.classList.add('open');
  frame();
}
function entry(i) {
  let c = cab(i.c);
  return (
    '<button class="result" data-id="' +
    i.c +
    '" data-item="' +
    i.uid +
    '"><div class="thumb">' +
    photo(i) +
    '</div><span>' +
    esc(i.name) +
    '<small>' +
    rooms[c.r] +
    ' · ' +
    c.name +
    ' · ' +
    c.layers[i.l] +
    '</small></span><small>× ' +
    i.q +
    '</small></button>'
  );
}
function filterItems(q, r) {
  q = q.toLowerCase().trim();
  return items.filter((i) => {
    let c = cab(i.c);
    return (
      (!r || r === c.r) &&
      [i.name, matchTags(i), c.name, rooms[c.r], c.layers[i.l]].some((k) => k.toLowerCase().includes(q))
    );
  });
}
function linkResults(container) {
  container.querySelectorAll('.result').forEach(
    (b) =>
      (b.onclick = () => {
        results.hidden = true;
        search.value = '';
        search.blur();
        openCab(+b.dataset.id, +b.dataset.item || 0);
      }),
  );
}
$('#inventory').onclick = () => {
  if (mode === 'gallery') exitPhotos();
  if (mode === 'list') {
    closeDrawer();
    return;
  }
  selected = 0;
  filterRoom = room;
  showDrawer('list');
  drawer.innerHTML =
    '<div class="drawerTitle"><h2>物品清单</h2>' +
    closeButton +
    '</div><div class="filter">' +
    ic('Search') +
    '<input id="filter" placeholder="搜索清单" aria-label="搜索清单"></div><div class="filters">' +
    rooms.map((name, j) => '<button data-r="' + j + '">' + name + '</button>').join('') +
    '</div><div class="scroll" id="entries"></div>';
  $('#drawer .close').onclick = closeDrawer;
  function update() {
    all('.filters button').forEach((b) => b.classList.toggle('on', +b.dataset.r === filterRoom));
    let list = filterItems($('#filter').value, filterRoom);
    $('#entries').innerHTML =
      '<div class="layerName">共 ' +
      sum(list) +
      ' 件物品</div>' +
      (list.length ? list.map(entry).join('') : '<div class="empty">没有匹配的物品</div>');
    $('#entries').scrollTop = 0;
    linkResults($('#entries'));
  }
  all('.filters button').forEach(
    (b) =>
      (b.onclick = () => {
        filterRoom = +b.dataset.r;
        update();
      }),
  );
  $('#filter').oninput = update;
  update();
};
let hot = -1;
function find() {
  let q = search.value.toLowerCase().trim();
  let matches = cabinets.filter((c) => [c.name, rooms[c.r]].some((v) => v.includes(q)));
  let html = matches
    .map(
      (c) =>
        '<button class="result" data-id="' +
        c.id +
        '"><div class="thumb">' +
        ic('Box') +
        '</div><span>' +
        c.name +
        '<small>' +
        rooms[c.r] +
        '</small></span><small>' +
        sum(items.filter((i) => i.c === c.id)) +
        ' 件</small></button>',
    )
    .join('');
  if (q) html += filterItems(q, 0).map(entry).join('');
  results.innerHTML = html || '<div class="empty">没有找到相关物品或柜子</div>';
  results.hidden = false;
  hot = -1;
  results.scrollTop = 0;
  linkResults(results);
}
search.onfocus = find;
search.oninput = find;
search.onclick = find;
search.onkeydown = (e) => {
  let rows = all('#results .result');
  if (e.isComposing || results.hidden || !rows.length) return;
  if (e.key === 'Enter') rows[Math.max(0, hot)].click();
  if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault();
    hot = e.key === 'ArrowDown' ? (hot + 1) % rows.length : hot <= 0 ? rows.length - 1 : hot - 1;
    rows.forEach((b, i) => b.classList.toggle('hot', i === hot));
    rows[hot].scrollIntoView({ block: 'nearest' });
  }
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.searchBox')) results.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (dialog.open) return;
  if (e.key === 'Escape') {
    if (!results.hidden) {
      results.hidden = true;
      search.blur();
    } else if (mode) closeDrawer();
    else if (room) selectRoom(0);
  }
  if (e.key === '/' && e.target.tagName !== 'INPUT') {
    e.preventDefault();
    search.focus();
  }
});
let timer;
function notice(msg) {
  clearTimeout(timer);
  $('#toast').textContent = msg;
  $('#toast').classList.add('show');
  timer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}
function modal(title, body, action, submit) {
  dialog.className = '';
  dialog.onkeydown = null;
  dialog.innerHTML =
    '<form><div class="drawerTitle"><h2>' +
    title +
    '</h2>' +
    closeButton +
    '</div>' +
    body +
    '<div class="confirm"><button type="button" class="cancel">取消</button><button type="submit" class="primary">' +
    action +
    '</button></div></form>';
  $('#dialog .close').type = 'button';
  $('#dialog .close').onclick = $('#dialog .cancel').onclick = () => dialog.close();
  $('#dialog form').onsubmit = (e) => {
    e.preventDefault();
    submit();
  };
  if (!dialog.open) dialog.showModal();
}
$('#home').onclick = () =>
  modal(
    '修改家的名称',
    '<label>名称<input id="name" maxlength="14" required pattern=".*\\S.*" value="' +
      esc(home) +
      '"></label>',
    '保存',
    () => {
      home = $('#name').value.trim();
      $('#home span').textContent = home;
      dialog.close();
      notice(save() ? '名称已更新' : '本次修改仅在当前页面有效');
    },
  );
$('#add').onclick = () => edit();
function edit(uid) {
  let old = items.find((i) => i.uid === uid),
    id = old?.c || selected || cabinets.find((c) => c.r === room)?.id || 7;
  let chosen = old?.photo || '',
    busy = false;
  const options = cabinets
    .map(
      (c) =>
        '<option value="' +
        c.id +
        '" ' +
        (c.id === id ? 'selected' : '') +
        '>' +
        rooms[c.r] +
        ' · ' +
        c.name +
        '</option>',
    )
    .join('');
  modal(
    old ? '编辑物品' : '添加物品',
    '<div id="photoEditor"><div id="previewHere"></div><button type="button" id="choosePhoto">' +
      ic('ImagePlus') +
      '选择照片</button><input type="file" id="imageFile" accept="image/*"></div><div id="photoError" role="status"></div><label>物品名称<input id="name" autofocus maxlength="32" required pattern=".*\\S.*" placeholder="例如，充电器" value="' +
      esc(old?.name || '') +
      '"></label><label>数量<input id="quantity" type="number" min="1" max="9999" required value="' +
      (old?.q || 1) +
      '"></label><label>柜子<div class="select"><select id="cab">' +
      options +
      '</select>' +
      ic('ChevronDown') +
      '</div></label><label>分区<div class="select"><select id="part"></select>' +
      ic('ChevronDown') +
      '</div></label>' +
      (old ? '<button type="button" id="remove">' + ic('Trash2') + '删除物品</button>' : '') +
      '<p>记录保存在当前浏览器中</p>',
    '保存',
    () => {
      if (busy) return;
      let i = {
        photo: chosen,
        uid: uid || ++serial,
        name: $('#name').value.trim(),
        q: +$('#quantity').value,
        c: +$('#cab').value,
        l: +$('#part').value,
      };
      if (!i.name) return;
      if (old?.pic) i.pic = old.pic;
      if (old) Object.assign(old, i);
      else items.unshift(i);
      if (i.c === 4 && i.q > 1) {
        const qty = i.q;
        i.q = 1;
        for (let j = 1; j < qty; j++) items.push({ ...i, uid: ++serial });
      }
      dialog.close();
      openCab(i.c, i.uid);
      notice(
        save() ? (old ? '物品已更新' : '已添加到' + cab(i.c).name) : '无法本地保存，仅在当前页面有效',
      );
    },
  );
  function preview() {
    const name = $('#name').value.trim();
    $('#previewHere').innerHTML = photo({ name, photo: chosen, pic: old?.pic });
    $('#choosePhoto').innerHTML = ic('ImagePlus') + (chosen || old ? '更换照片' : '选择照片');
  }
  $('#name').oninput = preview;
  preview();
  const file = $('#imageFile'),
    error = $('#photoError');
  $('#choosePhoto').onclick = () => file.click();
  file.onchange = async () => {
    if (!file.files.length) return;
    busy = true;
    error.textContent = '';
    const submit = $('#dialog button[type=submit]');
    submit.disabled = true;
    try {
      const bitmap = await createImageBitmap(file.files[0]);
      const cv = document.createElement('canvas'),
        s = Math.min(1, 820 / Math.max(bitmap.width, bitmap.height));
      cv.width = Math.max(1, Math.round(bitmap.width * s));
      cv.height = Math.max(1, Math.round(bitmap.height * s));
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#f1efed';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(bitmap, 0, 0, cv.width, cv.height);
      bitmap.close();
      chosen = cv.toDataURL('image/webp', 0.86);
      if (file.isConnected) preview();
    } catch {
      error.textContent = '无法读取此图片，请选择 JPG、PNG 或 WebP 照片';
    } finally {
      busy = false;
      submit.disabled = false;
      file.value = '';
    }
  };
  function parts(n) {
    const single = +$('#cab').value === 4;
    $('#quantity').disabled = single && (!old || old.c === 4);
    if ($('#quantity').disabled) $('#quantity').value = 1;
    $('#part').innerHTML = cab(+$('#cab').value)
      .layers.map(
        (p, j) => '<option value="' + j + '" ' + (j === n ? 'selected' : '') + '>' + p + '</option>',
      )
      .join('');
  }
  parts(old?.l ?? (selected ? Math.max(0, layer) : 0));
  $('#cab').onchange = () => parts(0);
  if (old)
    $('#remove').onclick = () =>
      modal(
        '删除物品',
        '<div class="question">确定删除「' + esc(old.name) + '」的收纳记录吗？</div>',
        '删除',
        () => {
          items = items.filter((i) => i.uid !== uid);
          dialog.close();
          openCab(old.c);
          notice(save() ? '已删除收纳记录' : '当前页面已删除，但无法保存');
        },
      );
}
