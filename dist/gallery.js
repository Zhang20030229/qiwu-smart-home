const gallery = $('#gallery');
let shown = [];
function urlForCabinet(id, method = 'replaceState') {
  const url = new URL(location.href);
  if (id) url.searchParams.set('cabinet', id);
  else url.searchParams.delete('cabinet');
  try {
    history[method]({}, '', url);
  } catch {}
}
function exitPhotos() {
  gallery.hidden = true;
  main.inert = false;
  if (mode === 'gallery') {
    mode = '';
    selected = 0;
  }
  urlForCabinet(null);
}
function openCab(id, uid = 0, historyMode) {
  const c = cab(id);
  if (!c) return;
  if (room && room !== c.r) room = 0;
  layer = items.find((i) => i.uid === uid && i.c === id)?.l ?? -1;
  found = uid;
  selected = id;
  if (historyMode !== 'ignore') urlForCabinet(id, mode === 'gallery' ? 'replaceState' : 'pushState');
  mode = 'gallery';
  stats();
  drawer.hidden = true;
  main.inert = true;
  main.classList.remove('open');
  gallery.hidden = false;
  const options = cabinets
    .map(
      (c) =>
        '<option value="' +
        c.id +
        '" ' +
        (id === c.id ? 'selected' : '') +
        '>' +
        rooms[c.r] +
        ' · ' +
        c.name +
        '</option>',
    )
    .join('');
  gallery.innerHTML =
    '<div class="galHead"><div class="galFrame">' +
    '<div class="galRow"><button id="backHome">' +
    ic('Box') +
    '返回地图</button><b class="sep"></b>' +
    '<div class="cabName"><span>' +
    rooms[c.r] +
    '</span><span class="slash">/</span><h2>' +
    c.name +
    '</h2>' +
    ic('ChevronDown') +
    '<select aria-label="切换柜子" id="switchCab">' +
    options +
    '</select></div>' +
    '<span class="count">' +
    sum(items.filter((i) => i.c === id)) +
    ' 件</span>' +
    '<button id="locate">' +
    ic('LocateFixed') +
    '<span>3D 定位</span></button></div>' +
    '<div class="tabs"></div></div></div><div id="galleryScroll"><div class="galFrame"><div id="photoGrid"></div></div></div>';
  $('#backHome').onclick = () => selectRoom(room);
  $('#locate').onclick = () => {
    exitPhotos();
    selected = id;
    room = c.r;
    stats();
    setTop(false);
    frame();
  };
  $('#switchCab').onchange = (e) => openCab(+e.target.value);
  drawGallery();
}
function drawGallery() {
  const c = cab(selected),
    list = items.filter((i) => i.c === selected);
  const sections = c.id === 4 ? [1, 2, 3, 0] : c.layers.map((_, i) => i);
  $('.tabs').innerHTML = [-1, ...sections]
    .map(
      (j) =>
        '<button aria-pressed="' +
        (layer === j) +
        '" class="' +
        (layer === j ? 'on' : '') +
        '" data-l="' +
        j +
        '">' +
        (j < 0 ? '全部' : c.layers[j]) +
        '<small>' +
        sum(list.filter((i) => j === -1 || i.l === j)) +
        '</small></button>',
    )
    .join('');
  all('.tabs button').forEach(
    (b) =>
      (b.onclick = () => {
        found = 0;
        layer = +b.dataset.l;
        drawGallery();
      }),
  );
  const rank = (i) => {
    let k = featured.indexOf(photoKey(i));
    return i.photo ? -2 : k < 0 ? -1 : k;
  };
  shown = list.filter((i) => layer === -1 || i.l === layer);
  if (selected === 4 || selected === 1) shown.sort((a, b) => rank(a) - rank(b));
  $('#photoGrid').innerHTML = shown.length
    ? shown
        .map(
          (i, j) =>
            '<button class="photoCard ' +
            (i.uid === found ? 'found' : '') +
            '" data-card="' +
            j +
            '" title="查看' +
            esc(i.name) +
            '">' +
            '<span class="picFrame">' +
            photo(i) +
            (i.q > 1 ? '<em>× ' + i.q + '</em>' : '') +
            '<span class="bigIcon">' +
            ic('Maximize2') +
            '</span></span>' +
            '<span class="caption"><strong>' +
            esc(i.name) +
            '</strong><small>' +
            c.layers[i.l] +
            '</small></span></button>',
        )
        .join('')
    : '<div class="noRecords">' +
      ic('PackageOpen') +
      '<p>这里还没有物品</p><button class="primary" id="addOne">' +
      ic('Plus') +
      '添加物品</button></div>';
  if ($('#addOne')) $('#addOne').onclick = () => edit();
  all('.photoCard').forEach((b) => (b.onclick = () => viewPhoto(+b.dataset.card)));
  $('#galleryScroll').scrollTop = 0;
  if ($('.photoCard.found')) $('.photoCard.found').scrollIntoView({ block: 'nearest' });
  $('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function viewPhoto(index) {
  let i = shown[index],
    c = cab(i.c);
  dialog.className = 'viewer';
  dialog.innerHTML =
    '<div class="lightbox">' +
    '<div class="preview">' +
    photo(i) +
    '</div><button class="close" title="关闭">' +
    ic('X') +
    '</button>' +
    (shown.length > 1
      ? '<button id="previous" aria-label="上一件">' +
        ic('ChevronLeft') +
        '</button><button id="next" aria-label="下一件">' +
        ic('ChevronRight') +
        '</button>'
      : '') +
    '<div class="info"><div><h2>' +
    esc(i.name) +
    (i.q > 1 ? ' × ' + i.q : '') +
    '</h2><div>' +
    rooms[c.r] +
    ' · ' +
    c.name +
    ' · ' +
    c.layers[i.l] +
    '</div></div>' +
    '<button id="editItem">' +
    ic('Pencil') +
    '编辑</button></div></div>';
  $('#dialog .close').onclick = () => dialog.close();
  $('#editItem').onclick = () => edit(i.uid);
  function step(dir) {
    viewPhoto((index + dir + shown.length) % shown.length);
  }
  if (shown.length > 1) {
    $('#previous').onclick = () => step(-1);
    $('#next').onclick = () => step(1);
  }
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  };
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  }
});
dialog.onclose = () => {
  dialog.className = '';
  dialog.onkeydown = null;
};
function route() {
  if (dialog.open) dialog.close();
  const id = Number(new URL(location.href).searchParams.get('cabinet'));
  if (cab(id)) openCab(id, 0, 'ignore');
  else if (!gallery.hidden) selectRoom(room);
}
window.addEventListener('popstate', route);
route();
