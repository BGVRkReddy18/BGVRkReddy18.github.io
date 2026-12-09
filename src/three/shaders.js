// Ashima Arts 3D simplex noise (MIT)
export const simplexNoise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

/* ---------- Neural core: noise-displaced sphere with fresnel rim + contour bands ---------- */
export const coreVertex = /* glsl */ `
uniform float uTime;
uniform float uDistort;
uniform float uFreq;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
${simplexNoise}

float field(vec3 p){
  return snoise(p * uFreq + vec3(uTime * 0.18)) * 0.72
       + snoise(p * uFreq * 2.4 - vec3(uTime * 0.12)) * 0.28;
}
vec3 displace(vec3 p){
  vec3 n = normalize(p);
  return p + n * field(n) * uDistort;
}

void main(){
  vec3 p = displace(position);
  // Recompute the normal from two displaced neighbours
  vec3 n = normalize(position);
  vec3 t = normalize(cross(n, abs(n.y) > 0.99 ? vec3(1.0,0.0,0.0) : vec3(0.0,1.0,0.0)));
  vec3 b = normalize(cross(n, t));
  float e = 0.01;
  vec3 pT = displace(position + t * e);
  vec3 pB = displace(position + b * e);
  vec3 dn = normalize(cross(pT - p, pB - p));
  if (dot(dn, n) < 0.0) dn = -dn;

  vNoise = field(n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * dn);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const coreFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uBase;
uniform float uGlow;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);
  vec3 rim = mix(uColorA, uColorB, smoothstep(-0.35, 0.6, vNoise));
  float bands = smoothstep(0.9, 1.0, sin(vNoise * 28.0 - uTime * 0.9) * 0.5 + 0.5);
  float key = clamp(dot(N, normalize(vec3(0.5, 0.8, 0.6))), 0.0, 1.0);

  vec3 col = uBase * (0.6 + key * 1.6);
  col += rim * fres * 1.5 * uGlow;
  col += rim * bands * (0.12 + fres * 0.5) * uGlow;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ---------- Twinkling points (shell, network nodes, stars) ---------- */
export const pointsVertex = /* glsl */ `
attribute float aRand;
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAlpha = 0.45 + 0.55 * sin(uTime * (0.6 + aRand * 1.8) + aRand * 50.0);
  gl_PointSize = uSize * uPixelRatio * (0.5 + aRand) * (8.0 / -mv.z);
}
`;

export const pointsFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor, a * a * vAlpha * uOpacity);
}
`;

/* ---------- Network edges with travelling light pulses ---------- */
export const linesVertex = /* glsl */ `
attribute float aT;
attribute float aSeed;
varying float vT;
varying float vSeed;
void main(){
  vT = aT;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const linesFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying float vT;
varying float vSeed;
void main(){
  float speed = 0.18 + vSeed * 0.25;
  float head = fract(uTime * speed + vSeed * 7.0);
  float pulse = smoothstep(0.14, 0.0, abs(vT - head)) * step(0.45, vSeed);
  vec3 col = mix(uColorA, uColorB, vT);
  gl_FragColor = vec4(col, (0.03 + pulse * 0.85) * uOpacity);
}
`;
