// Small vector illustrations shared between the cabinet cutaway and inventory.
function art(name) {
  let paths = '',
    x = 0;
  function r(a, b, w, h, c, rx = 2) {
    paths +=
      '<rect x="' +
      a +
      '" y="' +
      b +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="' +
      rx +
      '" fill="' +
      c +
      '"/>';
  }
  function o(a, b, w, h, c) {
    paths += '<ellipse cx="' + a + '" cy="' + b + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>';
  }
  function p(d, c, stroke = 'none', width = 1) {
    paths +=
      '<path d="' +
      d +
      '" fill="' +
      c +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      width +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  const white = '#fff4dc',
    tan = '#e1ac70',
    dark = '#26394a',
    green = '#62afa1',
    blue = '#5794b5',
    red = '#de764d',
    light = '#cde1ed',
    grey = '#7593a5';
  o(25, 42, 21, 2.5, '#05131f40');
  if (/线|卷尺/.test(name)) {
    for (let j = 0; j < 3; j++)
      p('M40 24a16 16 0 1 0 -16 16Q42 39 40 24', 'none', [light, white, grey][j], 8 - j * 3);
    r(21, 17, 5, 17, white);
    r(19, 14, 9, 9, dark);
    r(20, 10, 7, 5, light);
  } else if (/电池/.test(name)) {
    for (let i = 0; i < 2; i++) {
      x = i * 15 + 11;
      r(x + 3, 7, 6, 5, light);
      r(x, 10, 12, 32, dark);
      r(x, 10, 12, 11, tan);
      r(x + 4, 12, 3, 7, white);
      r(x + 2, 14, 7, 3, white);
    }
  } else if (/充电|插头/.test(name)) {
    r(15, 6, 4, 11, light);
    r(29, 6, 4, 11, light);
    r(9, 15, 31, 27, '#a3bacc', 5);
    r(9, 15, 27, 25, white, 5);
    p('M25 18 17 29H23L20 36 29 25H23Z', tan);
  } else if (/手柄/.test(name)) {
    p('M15 12Q8 12 5 26T11 41L19 33H31L39 41Q48 42 45 26T35 12L28 15H22Z', white, dark, 1.4);
    r(13, 17, 3, 11, dark);
    r(9, 21, 11, 3, dark);
    o(35, 19, 2.6, 2.6, green);
    o(39, 24, 2.6, 2.6, red);
    o(20, 28, 3, 3, dark);
    o(30, 28, 3, 3, dark);
  } else if (/遥控|卡带/.test(name)) {
    r(14, 5, 22, 37, dark, 5);
    o(25, 21, 7, 7, grey);
    o(25, 21, 4, 4, dark);
    r(18, 9, 5, 3, red);
    for (let j = 0; j < 6; j++) r(18 + (j % 3) * 5, 31 + Math.floor(j / 3) * 5, 4, 2, light);
  } else if (/相机|镜头/.test(name)) {
    r(15, 9, 19, 16, dark);
    r(5, 15, 40, 26, dark, 4);
    r(5, 15, 40, 7, light);
    o(26, 27, 11, 11, grey);
    o(26, 27, 9, 9, dark);
    o(26, 27, 6, 6, blue);
    o(23, 24, 2, 2, white);
  } else if (/书|集|小说|本|文件|档案/.test(name)) {
    for (let i = 0; i < 4; i++) {
      let h = [29, 35, 32, 26][i];
      x = i * 9 + 7;
      r(x, 42 - h, 8.8, h, [red, white, green, blue][i], 1);
      r(x + 1, 46 - h, 6.8, 2, tan);
      r(x + 1, 36, 6.8, 2, tan);
    }
  } else if (/外套|衬衫|毛衣|衣服/.test(name)) {
    p(
      'M19 12 10 15 2 28 11 33 15 26 14 42H36L35 26 39 33 48 28 40 15 31 12Q25 22 19 12',
      name.includes('外') ? blue : white,
    );
    p('M19 12Q25 23 31 12M25 18V41', 'none', grey, 1.4);
    p('M12 15 25 9 38 15M25 9Q30 2 23 5', 'none', tan, 1.8);
  } else if (/被|枕|围巾|裤|袜/.test(name)) {
    for (let i = 0; i < 3; i++) {
      r(6 + i * 1.8, 32 - i * 10, 38 - i * 3, 10, [blue, white, green][i], 4);
      r(10 + i * 1.8, 36 - i * 10, 30 - i * 3, 1.5, '#26394a55');
    }
  } else if (/鞋$/.test(name)) {
    p('M6 19Q13 26 22 16L29 24Q33 29 44 31Q49 34 46 40H3Z', /皮/.test(name) ? '#a76a48' : blue);
    r(3, 36, 44, 6, white);
    p('M26 22 20 27M31 26 25 31', 'none', white, 2.4);
  } else if (/伞/.test(name)) {
    p('M25 18V36Q24 46 17 38', 'none', tan, 3);
    p('M3 24Q6 6 25 6T47 24Q40 20 33 24Q25 20 17 24Q9 20 3 24', blue);
    p('M17 24Q17 11 25 6Q33 11 33 24Q25 20 17 24', light);
  } else if (/碗|盘|锅/.test(name)) {
    for (let j = 0; j < 2; j++) {
      let y = j * 10 + 14;
      p('M5 ' + y + 'q1 17 20 17t20 -17Z', j ? light : blue);
      o(25, y, 20, 5, white);
      o(25, y, 17, 3, grey);
    }
    if (name.includes('锅')) {
      o(25, 14, 20, 6, dark);
      r(20, 5, 10, 8, dark);
    }
  } else if (/杯|壶/.test(name)) {
    p('M34 19Q48 17 44 28Q42 33 34 32', 'none', white, 4);
    p('M7 13H37L35 37Q23 46 11 37Z', name.includes('玻璃') ? light : green);
    o(22, 13, 15, 4, white);
    o(22, 13, 12, 2.7, '#794934');
    p('M12 20 14 33', 'none', '#ffffff88', 2.6);
  } else if (/筷|刀|笔/.test(name)) {
    for (let j = 0; j < 4; j++) {
      r(12 + 7 * j, 6, 5, 34, [red, tan, green, white][j]);
      r(12 + 7 * j, 8, 5, 4, dark);
    }
  } else if (/罐|油|膜|瓶/.test(name)) {
    r(13, 10, 24, 32, green, 5);
    r(15, 6, 20, 7, tan);
    r(13, 19, 24, 14, white);
    o(25, 26, 4, 4, red);
  } else if (/眼罩/.test(name)) {
    p('M6 21Q25 10 44 21L47 28Q42 46 25 32Q8 46 3 28Z', blue);
    p('M9 26q5 6 10 0M31 26q5 6 10 0', 'none', white, 2);
  } else {
    r(6, 18, 38, 24, name.includes('工具') ? red : tan, 3);
    r(4, 13, 42, 8, name.includes('工具') ? dark : white);
    r(17, 25, 16, 6, white);
    r(20, 27, 10, 2, grey);
    if (name.includes('巾')) p('M14 14 20 3 26 8 36 5 32 14Z', light);
  }
  return '<svg class="art" aria-hidden="true" viewBox="0 0 50 48">' + paths + '</svg>';
}
