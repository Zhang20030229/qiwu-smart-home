// Orthographic mesh renderer, with a software path for browsers without WebGL.
function readModel(buf) {
  let [nv, nt] = new Uint32Array(buf, 0, 2),
    data = new DataView(buf),
    v = new Float32Array(nv * 7);
  for (let j = 0, i = 8; j < nv * 7; j += 7, i += 10) {
    for (let k = 0; k < 3; k++) {
      v[j + k] = data.getInt16(i + k * 2, true) / 5000;
      v[j + k + 3] = data.getUint8(i + 6 + k);
    }
    v[j + 6] = data.getUint8(i + 9);
  }
  return { v, idx: new Uint32Array(buf.slice(8 + nv * 10)), nv };
}
function software({ v, idx, nv }, W, H, x0, y0, a, e, S, sel = 0) {
  const depth = new Float32Array(W * H).fill(-1e5),
    rgba = new Uint8ClampedArray(W * H * 4),
    p = new Float32Array(nv * 3);
  const c = Math.cos(a),
    s = Math.sin(a),
    t = Math.sin(e),
    u = Math.cos(e);
  for (let j = 0, l = 0; j < v.length; j += 7, l += 3) {
    let X = v[j],
      Y = v[j + 1],
      Z = v[j + 2],
      b = s * X + c * Z;
    p[l] = x0 + S * (c * X - s * Z);
    p[l + 1] = y0 + S * (t * b - u * Y);
    p[l + 2] = u * b + t * Y;
  }
  for (let j = 0; j < idx.length; j += 3) {
    let i0 = idx[j],
      i1 = idx[j + 1],
      i2 = idx[j + 2],
      x = p[i0 * 3],
      y = p[i0 * 3 + 1],
      z = p[i0 * 3 + 2],
      x1 = p[i1 * 3],
      y1 = p[i1 * 3 + 1],
      x2 = p[i2 * 3],
      y2 = p[i2 * 3 + 1],
      dx = x1 - x,
      dy = y1 - y,
      hx = x2 - x,
      hy = y2 - y,
      det = dx * hy - hx * dy;
    if (Math.abs(det) < 0.00001) continue;
    let left = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      right = Math.min(W - 1, Math.max(x, x1, x2)),
      top = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      bottom = Math.min(H - 1, Math.max(y, y1, y2));
    if (left > right || top > bottom) continue;
    let dz = p[i1 * 3 + 2] - z,
      hz = p[i2 * 3 + 2] - z;
    i0 = i0 * 7 + 3;
    i1 = i1 * 7 + 3;
    i2 = i2 * 7 + 3;
    let highlight = sel && sel === v[i0 + 3];
    for (let iy = top; iy <= bottom; iy++)
      for (let ix = left; ix <= right; ix++) {
        let a = ((ix - x) * hy - (iy - y) * hx) / det,
          b = ((iy - y) * dx - (ix - x) * dy) / det;
        if (a < -0.00004 || b < -0.00004 || a + b > 1.00004) continue;
        let k = iy * W + ix,
          d = z + a * dz + b * hz;
        if (d < depth[k]) continue;
        depth[k] = d;
        for (let l = 0; l < 3; l++) {
          let col = v[i0 + l] * (1 - a - b) + v[i1 + l] * a + v[i2 + l] * b;
          rgba[k * 4 + l] = highlight ? col * 0.69 + (l === 0 ? 13 : 84) : col;
        }
        rgba[k * 4 + 3] = 255;
      }
  }
  return rgba;
}
function renderer(canvas, model) {
  let gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) {
    const ctx = canvas.getContext('2d');
    return (x, y, a, e, s, sel) =>
      ctx.putImageData(
        new ImageData(software(model, canvas.width, canvas.height, x, y, a, e, s, sel), canvas.width),
        0,
        0,
      );
  }
  const prog = gl.createProgram();
  function shader(t, src) {
    let sh = gl.createShader(t);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 color;
 layout(location=2) in float id;
 uniform vec4 camera, transform;
 uniform float selected;
 out vec3 c;
 void main(){
 float b=p.x*camera.y+p.z*camera.x;
 vec2 pos=vec2(p.x*camera.x-p.z*camera.y,p.y*camera.w-b*camera.z);
 gl_Position=vec4(pos*transform.xy+transform.zw,-(b*camera.w+p.y*camera.z)*.08,1.);
 c=color/255.;
 if(selected>0.&&id==selected)c=mix(c,vec3(.15,1.,.93),.33);
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
 precision highp float;
 in vec3 c;out vec4 pixel;
 void main(){pixel=vec4(c,1.);}`,
  );
  gl.linkProgram(prog);
  gl.useProgram(prog);
  for (let [kind, data] of [
    [gl.ARRAY_BUFFER, model.v],
    [gl.ELEMENT_ARRAY_BUFFER, model.idx],
  ]) {
    gl.bindBuffer(kind, gl.createBuffer());
    gl.bufferData(kind, data, gl.STATIC_DRAW);
  }
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i == 2 ? 1 : 3, gl.FLOAT, false, 28, i * 12);
  }
  gl.enable(gl.DEPTH_TEST);
  const [cam, trans, selected] = ['camera', 'transform', 'selected'].map((k) =>
    gl.getUniformLocation(prog, k),
  );
  return (x, y, a, e, s, sel) => {
    let w = canvas.width,
      h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(cam, Math.cos(a), Math.sin(a), Math.sin(e), Math.cos(e));
    gl.uniform4f(trans, (2 * s) / w, (2 * s) / h, (2 * x) / w - 1, 1 - (2 * y) / h);
    gl.uniform1f(selected, sel);
    gl.drawElements(gl.TRIANGLES, model.idx.length, gl.UNSIGNED_INT, 0);
  };
}
