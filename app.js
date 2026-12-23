// ---------- الأسعار: بتتعدّل من admin.html ----------
fetch('prices.json', { cache: 'no-cache' }).then((r) => r.json()).then((prices) => {
  document.querySelectorAll('[data-price]').forEach((li) => {
    const price = prices[li.dataset.price];
    if (!price) return;
    const p = document.createElement('p');
    p.className = 'price';
    p.textContent = price;
    // رقم لحاله بياخد اسم العملة؛ وإذا الأدمن كتب كلام متل «حسب الوزن» بيضل متل ما هو
    if (/^[\d٠-٩.,٬٫\s]+$/.test(price)) {
      const unit = document.createElement('small');
      unit.textContent = 'ليرة سورية جديدة';
      p.append(' ', unit);
    }
    li.append(p);
  });
}).catch(() => {}); // بلا أسعار المنيو بيضل شغّال

// ---------- وجبات اللقن: ربع دورة أول ما تطلع، للمتصفحات اللي ما بتدعم حركة السكرول بالـCSS ----------
const turn = new IntersectionObserver((seen) => seen.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.remove('wait');
  turn.unobserve(e.target);
}), { threshold: 0.35 });
document.querySelectorAll('.rim').forEach((rim) => { rim.classList.add('wait'); turn.observe(rim); });

// ---------- النار حوالين الصينية ----------
const hero = document.querySelector('.hero');
const canvas = hero.querySelector('canvas');
const tray = hero.querySelector('.tray');
const trayImg = tray.querySelector('img');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const FRAG = `precision highp float;
uniform vec2 c; uniform float r, t, heat;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
void main(){
  vec2 p=(gl_FragCoord.xy-c)/r;
  float up=max(p.y,0.);
  float d=length(vec2(p.x,p.y>0.?p.y*.86:p.y))-.97;
  vec2 q=vec2(p.x*3.2,p.y*1.9-t*1.5);
  float w=fbm(q+fbm(q*1.3+t*.3)*1.4);
  float reach=(.16+.34*up)*(1.+heat);
  float f=clamp(1.-(d-(w-.5)*.75*(.45+up))/reach,0.,1.5)*step(-.2,d);
  f*=.35+w*1.25;
  vec3 col=vec3(1.,.27,.06)*smoothstep(.12,.75,f)+vec3(.1,.42,.05)*smoothstep(.45,1.05,f)+vec3(0.,.22,.3)*smoothstep(.95,1.5,f);
  // شرار طاير
  for(int i=0;i<3;i++){ float k=float(i)+1.; vec2 g=vec2(p.x*(4.+k)+sin(p.y*3.+t+k)*.3,p.y*(3.+k)-t*(1.1+k*.45));
    vec2 id=floor(g); float a=h(id+k*17.); vec2 o=fract(g)-.5-(vec2(a,fract(a*37.))-.5)*.6;
    col+=vec3(1.,.55,.15)*step(.86,a)*smoothstep(.07,.0,length(o))*smoothstep(2.1,.3,length(p)); }
  col+=vec3(.42,.09,.02)*exp(-max(d,0.)*2.6)*.75;
  gl_FragColor=vec4(vec3(.066,.045,.038)+col,1.);
}`;

const gl = canvas.getContext('webgl', { antialias: false });
let uni;
if (gl) {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(prog, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    uni = Object.fromEntries(['c', 'r', 't', 'heat'].map((k) => [k, gl.getUniformLocation(prog, k)]));
  }
}

let time = 4, last = 0, heat = 0, spin = 0, drop = 0, lastY = scrollY, visible = true, raf = 0;

function resize() {
  // نص الدقة بيكفي للنار وبيخفف عالموبايل
  canvas.width = Math.round(hero.clientWidth / 2);
  canvas.height = Math.round(hero.clientHeight / 2);
  draw();
}
function draw() {
  trayImg.style.transform = `rotate(${spin}deg)`;
  tray.style.setProperty('--drop', `${drop}px`);
  if (!uni) return;
  const H = hero.getBoundingClientRect(), T = tray.getBoundingClientRect(), s = canvas.width / H.width;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(uni.c, (T.left + T.width / 2 - H.left) * s, (H.bottom - T.top - T.height / 2) * s);
  gl.uniform1f(uni.r, (T.width / 2) * s);
  gl.uniform1f(uni.t, time);
  gl.uniform1f(uni.heat, heat);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05), dy = scrollY - lastY;
  last = now; lastY = scrollY; time += dt;
  heat += (Math.min(Math.abs(dy) / 40, 1) - heat) * 0.08;
  // الصينية بتلحق السكرول بنعومة: بتنزل وبتلف سوا. عالموبايل النزلة أقصر حتى ما تغطي الكلام
  const step = (scrollY * (innerWidth > 760 ? 0.45 : 0.16) - drop) * (1 - Math.exp(-dt * 9));
  drop += step;
  spin += dt * 12 + step * (innerWidth > 760 ? 0.35 : 0.9);
  draw();
  raf = requestAnimationFrame(frame);
}
function sync() {
  cancelAnimationFrame(raf);
  if (visible && !still.matches) { last = performance.now(); lastY = scrollY; raf = requestAnimationFrame(frame); }
}
still.addEventListener('change', sync);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);
new ResizeObserver(resize).observe(hero);
