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

// WebGL: ray-traced glass spheres (GLSL)
const canvas = $('#gl'), gl = canvas.getContext('webgl');
const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fs = `precision mediump float;
uniform vec2 res, mouse; uniform float time, light;
vec3 backdrop(vec2 uv){
  vec3 c = mix(vec3(.043,.043,.078), vec3(.953,.941,.988), light);
  c = mix(c, vec3(.49,.30,.87), .28*exp(-2.5*length(uv-vec2(.5,.2))));
  vec2 g = abs(fract(uv*9.)-.5);
  return mix(c, vec3(.6,.45,1.), .10*step(.48,max(g.x,g.y)));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5*res) / min(res.x,res.y);
  vec3 col = backdrop(uv), ro = vec3(0.,0.,3.), rd = normalize(vec3(uv,-1.5));
  float near = 100.;
  for(int i=0;i<3;i++){
    float f = float(i);
    vec3 c = vec3(sin(time*.2+f*2.1)*.9, cos(time*.27+f*1.7)*.6, -f*.5);
    c.xy += mouse*(.3+f*.15);
    float r = .42 - f*.07;
    vec3 oc = ro-c; float b = dot(oc,rd), h = b*b - dot(oc,oc) + r*r;
    if(h>0.){
      float t = -b - sqrt(h);
      if(t<near){
        near = t;
        vec3 n = normalize(ro+rd*t-c);
        vec3 bend = refract(rd,n,.75);
        vec3 glass = backdrop(uv + bend.xy*.25 - rd.xy*.25);
        float fres = pow(1.-max(dot(n,-rd),0.),3.);
        float spec = pow(max(dot(reflect(rd,n), normalize(vec3(-.5,.7,.6))),0.),40.);
        col = mix(glass, vec3(.72,.6,1.), fres*.7) + spec*.7;
      }
    }
  }
  gl_FragColor = vec4(col,1.);
}`;
let U, clock = 0;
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
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(prog, n);
  }
}
function draw() {
  if (!U) return;
  const w = innerWidth, h = innerHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(U('res'), w, h);
  gl.uniform2f(U('mouse'), mouse[0], mouse[1]);
  gl.uniform1f(U('time'), clock);
  gl.uniform1f(U('light'), root.dataset.theme === 'light' ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
addEventListener('resize', draw);
route();
if (still) draw();
else requestAnimationFrame(function loop(ms) { clock = ms / 1000; draw(); requestAnimationFrame(loop); });
