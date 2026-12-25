const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Theme, saved in Local Storage
try { const t = localStorage.getItem('theme'); if (t) root.dataset.theme = t; } catch {}
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  draw();
};

// Pages
function route() {
  const id = location.hash.slice(1);
  const page = $$('.page').find(p => p.id === id) || $('#home');
  $$('.page').forEach(p => p.classList.toggle('active', p === page));
  $$('nav a').forEach(a => a.hash === '#' + page.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo({ top: 0, behavior: 'instant' });
}
addEventListener('hashchange', route);

// Project filter
$$('[data-f]').forEach(b => b.onclick = () => {
  $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-tool]').forEach(c => c.hidden = b.dataset.f !== 'all' && c.dataset.tool !== b.dataset.f);
});

// Contact
$('#form').onsubmit = e => {
  e.preventDefault();
  const d = new FormData(e.target);
  location.href = 'mailto:bhoomikakadiya87@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + d.get('name')) + '&body=' + encodeURIComponent(d.get('message'));
};
$('#copy').onclick = async e => {
  try { await navigator.clipboard.writeText('bhoomikakadiya87@gmail.com'); e.target.textContent = 'Email copied'; }
  catch { e.target.textContent = 'Select the email above to copy'; }
};

// Photo tilt
const mouse = [0, 0], tilt = $('#tilt');
addEventListener('pointermove', e => {
  mouse[0] = e.clientX / innerWidth - .5;
  mouse[1] = .5 - e.clientY / innerHeight;
  if (!still) tilt.style.transform = `perspective(700px) rotateY(${mouse[0] * 12}deg) rotateX(${mouse[1] * 12}deg)`;
});

// WebGL: 3D wave of gold data points (GLSL)
const canvas = $('#gl'), gl = canvas.getContext('webgl');
const vs = `attribute vec2 p; uniform float time, aspect; uniform vec2 mouse; varying float h, depth, shine;
void main(){
  float y = sin(p.x*3.+time*.8)*.14 + cos(p.y*4.+time*.6)*.12 + sin((p.x+p.y)*2.-time*.5)*.08;
  vec3 v = vec3(p.x*3. + mouse.x*.3, y - .75 + mouse.y*.2, p.y*2. - 3.);
  depth = -v.z;
  h = y*1.6 + .5;
  shine = pow(max(0., sin(p.x*2.+p.y-time*.7)), 12.);
  gl_Position = vec4(v.x*1.5/max(aspect,1.), v.y*1.5*min(aspect,1.), 0., depth);
  gl_PointSize = (7. + shine*5.)/depth;
}`;
const fs = `precision mediump float; uniform float light; varying float h, depth, shine;
void main(){
  float d = length(gl_PointCoord-.5);
  if(d>.5) discard;
  vec3 gold = mix(vec3(.55,.38,.08), vec3(1.,.82,.38), clamp(h,0.,1.));
  gold = mix(gold, vec3(1.,.97,.82), shine);
  gold = mix(gold, gold*.7, light);
  gl_FragColor = vec4(gold, smoothstep(.5,.15,d) * clamp(1.6-depth*.25,0.,.9));
}`;
let U, count = 0, clock = 0;
if (gl) {
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  });
  gl.linkProgram(prog);
  if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.useProgram(prog);
    const pts = [];
    for (let x = 0; x <= 110; x++) for (let z = 0; z <= 70; z++) pts.push(x / 55 - 1, z / 35 - 1);
    count = pts.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    U = n => gl.getUniformLocation(prog, n);
  }
}
function draw() {
  if (!U) return;
  const w = innerWidth, h = innerHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform1f(U('aspect'), w / h);
  gl.uniform2f(U('mouse'), mouse[0], mouse[1]);
  gl.uniform1f(U('time'), clock);
  gl.uniform1f(U('light'), root.dataset.theme === 'light' ? 1 : 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.POINTS, 0, count);
}
addEventListener('resize', draw);
route();
if (still) draw();
else requestAnimationFrame(function loop(ms) { clock = ms / 1000; draw(); requestAnimationFrame(loop); });
