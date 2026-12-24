// Each source sheet uses a common background. The photo viewport isolates one cell.
const series = {
  coats: [
    '驼色双排扣风衣',
    '水洗牛仔夹克',
    '米白绞花毛衣',
    '浅蓝条纹衬衫',
    '藏青西装外套',
    '砖红针织开衫',
    '军绿工装外套',
    '白色亚麻衬衫',
    '炭灰圆领毛衣',
  ],
  clothes: [
    '黑白条纹长袖衫',
    '浅蓝直筒牛仔裤',
    '藕粉荷叶领衬衫',
    '酒红格纹衬衫',
    '绿边翻领短袖',
    '深蓝牛仔裤',
    '卡其休闲长裤',
    '黑色牛仔裤',
    '浅灰棉质短袖',
  ],
  soft: [
    '米白冬被',
    '浅绿冬被',
    '白色备用枕头',
    '灰色备用枕头',
    '红格纹围巾',
    '浅灰围巾',
    '白色罗纹袜',
    '炭灰棉袜',
    '藏蓝棉袜',
    '橙色条纹袜',
    '玫粉棉袜',
    '奶油色棉袜',
    '薄荷绿棉袜',
    '雾蓝棉袜',
    '黑色短袜',
    '太阳镜',
  ],
  kitchen: [
    '青花藤纹瓷碗',
    '青釉花瓣碗',
    '粗陶米饭碗',
    '蓝边白瓷餐盘',
    '碎花餐盘',
    '浅褐陶餐盘',
    '玻璃杯',
    '茶壶',
    '咖啡杯',
  ],
  dining: [
    '筷子',
    '茶叶罐',
    '煎锅',
    '汤锅',
    '刀具',
    '砧板',
    '保鲜盒',
    '保鲜膜',
    '洗洁精',
    '海绵',
    '调味罐',
    '米桶',
    '面粉',
    '运动鞋',
    '皮鞋',
    '拖鞋',
  ],
  tech: [
    '游戏手柄',
    '游戏卡带',
    '电视遥控器',
    '电池',
    '充电器',
    'HDMI线',
    '充电宝',
    '数据线',
    '眼罩',
    '耳塞',
    '耳机',
    '手表',
    '备用眼镜',
    '纸巾',
    '湿巾',
    '卷尺',
  ],
  books: [
    '摄影集',
    '设计书籍',
    '小说',
    '笔记本',
    '钢笔',
    '相机',
    '镜头',
    '文件夹',
    '档案盒',
    '鞋刷',
    '鞋油',
    '雨伞',
    '工具箱',
    '蓝白小瓷碗',
    '抹茶绿瓷碗',
    '小花瓷碗',
  ],
};
const byName = new Map(),
  images = new Map();
for (let [sheet, labels] of Object.entries(series))
  labels.forEach((name, i) => {
    let key = sheet + i;
    images.set(key, { sheet, i, n: Math.sqrt(labels.length), name });
    byName.set(name, key);
  });
const assignments = {
  外套: ['coats0', 'coats1', 'coats4', 'coats6'],
  衬衫: ['coats3', 'coats7', 'clothes2', 'clothes3', 'clothes0', 'clothes4'],
  毛衣: ['coats2', 'coats5', 'coats8'],
  牛仔裤: ['clothes1', 'clothes5', 'clothes6', 'clothes7'],
  冬被: ['soft0', 'soft1'],
  备用枕头: ['soft2', 'soft3'],
  围巾: ['soft4', 'soft5'],
  袜子: Array.from({ length: 9 }, (_, j) => 'soft' + (j + 6)),
  瓷碗: ['kitchen0', 'kitchen1', 'kitchen2', 'books13', 'books14', 'books15'],
  餐盘: ['kitchen3', 'kitchen4', 'kitchen5'],
};
const featured = [
  'coats0',
  'coats1',
  'coats2',
  'coats3',
  'coats4',
  'coats5',
  'coats6',
  'coats7',
  'coats8',
  'clothes0',
  'clothes1',
  'clothes2',
  'clothes3',
  'clothes4',
  'clothes5',
  'clothes6',
  'clothes7',
  'soft4',
  'soft5',
  ...Array.from({ length: 13 }, (_, i) => 'soft' + (i < 4 ? i : i + 2)),
  'kitchen0',
  'kitchen1',
  'kitchen2',
  'books13',
  'books14',
  'books15',
  'kitchen3',
  'kitchen4',
  'kitchen5',
  'kitchen6',
  'kitchen7',
  'kitchen8',
];
function expandRecords(source, generateId) {
  return source.flatMap((i) => {
    const plan = Object.hasOwn(assignments, i.name) ? assignments[i.name] : null;
    if (!plan || i.photo || i.pic) return [i];
    let count = i.c === 4 ? i.q : Math.min(plan.length, i.q);
    return Array.from({ length: count }, (_, j) => {
      let pic = plan[j % plan.length],
        q = Math.floor(i.q / count) + (j < i.q % count ? 1 : 0);
      return { ...i, pic, q, name: images.get(pic).name, uid: j === 0 ? i.uid : generateId() };
    });
  });
}
function photoKey(i) {
  if (images.has(i.pic)) return i.pic;
  if (byName.has(i.name)) return byName.get(i.name);
  if (Object.hasOwn(assignments, i.name)) return assignments[i.name][0];
  for (let [re, key] of [
    [/风衣/, 'coats0'],
    [/夹克|牛仔外套/, 'coats1'],
    [/针织|毛衣/, 'coats2'],
    [/西装/, 'coats4'],
    [/衬衫/, 'coats7'],
    [/短袖|T恤/i, 'clothes8'],
    [/牛仔裤/, 'clothes1'],
    [/碗/, 'kitchen0'],
    [/杯/, 'kitchen8'],
    [/盘/, 'kitchen3'],
    [/袜/, 'soft6'],
    [/书籍/, 'books1'],
  ])
    if (re.test(i.name)) return key;
  return '';
}
function matchTags(i) {
  let k = photoKey(i);
  return [
    k.startsWith('coats') || k.startsWith('clothes') ? '衣服 服装' : '',
    ...Object.keys(assignments).filter((t) => assignments[t].includes(k)),
  ].join(' ');
}
function photo(i) {
  if (i.photo && /^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/=]+$/.test(i.photo))
    return '<span class="shot personal"><img src="' + i.photo + '" alt=""></span>';
  let tile = images.get(photoKey(i));
  if (!tile) return '<span class="shot placeholder">' + art(i.name) + '</span>';
  let { sheet, n, i: j } = tile;
  return (
    '<span class="shot" style="background-image:url(img/' +
    sheet +
    '.webp);background-size:' +
    n * 100 +
    '%;background-position:' +
    ((j % n) * 100) / (n - 1) +
    '% ' +
    (Math.floor(j / n) * 100) / (n - 1) +
    '%"></span>'
  );
}
