import { T, pi, sin, cos, abs, sq, mix, C, loft, group, paint } from './shape.js';

// Use the soft PCF depth map, widening the penumbra with distance to a blocker.
const shadowChunk = T.ShaderChunk.shadowmap_pars_fragment;
const soft = shadowChunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
const end = shadowChunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', soft);
if (soft !== -1 && end > soft)
  T.ShaderChunk.shadowmap_pars_fragment =
    shadowChunk.slice(0, soft) +
    `
#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 uv = shadowCoord.xy;
  float z0 = shadowCoord.z;
  float j = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283185;
  mat2 rot = mat2(-.73736887,-.67549029,.67549029,-.73736887);
  vec2 axis=vec2(cos(j),sin(j));
  float blockSum = 0.,hits=0.;
  for (int i=0;i<8;i++){
    vec2 delta=axis*(.00028+.00116*float(i));
    float dep=unpackRGBAToDepth(textureLod(shadowMap,uv+delta,0.));
    float test = step(dep,z0-.00014);
    blockSum += max(0.,z0-dep)*test;
    hits += test;
    axis=rot*axis;
  }
  float radius = clamp((blockSum/max(1.,hits))*.61,.0019,.049);
  float occluded=0.;
  for(int i=0;i<24;i++){
    vec2 delta=axis*(radius*sqrt((float(i)+.43)/24.));
    float dz=z0-unpackRGBAToDepth(textureLod(shadowMap,uv+delta,0.));
    occluded+=smoothstep(-.00005,.00058+length(delta)*.46,dz);
    axis=rot*axis;
  }
  shadow=1.-occluded*(1./24.);
` +
    shadowChunk.slice(end);

// Local contact shading in object space. Broad shadows remain stable at grazing views.

const litStart = T.ShaderChunk.lights_fragment_end;
T.ShaderChunk.lights_fragment_end =
  litStart +
  `
#if defined(STANDARD)
 vec3 worldPoint = cameraPosition - vViewPosition*mat3(viewMatrix);
 vec3 worldNormal = normal*mat3(viewMatrix);
 float yy = worldPoint.y;
 float rxy=length(worldPoint.xz);
 float body = (1.-smoothstep(2.64,2.80,yy))*smoothstep(.016,.45,yy);
 float neck=exp(-pow(abs(yy-2.57)*2.63,2.))*exp(-rxy*rxy*.7);
 float aoCloth = body*(.34*neck+.15*max(0.,worldNormal.y));
 float underCape=exp(-pow(abs(yy-1.86)*6.,2.))*(1.-smoothstep(.616,1.,rxy))*(1.-smoothstep(1.80,1.92,yy));
 float underShirt=exp(-pow(abs(yy-.985)*5.3,2.))*(1.-smoothstep(.45,.74,rxy))*(1.-smoothstep(.93,1.06,yy));
 float ankle=exp(-pow(abs(yy-.643)*5.45,2.))*(1.-smoothstep(.481,.654,yy));
 float k=clamp(1.-aoCloth-.22*underCape-.26*underShirt-.23*ankle,.37,1.);
 reflectedLight.indirectDiffuse*=k*k;
 reflectedLight.directDiffuse*=k;
 reflectedLight.directSpecular*=k;
#endif
`;
const quadVS = `varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const linearDepth = `
uniform sampler2D depth;
uniform vec2 px;
uniform float nearD,farD;
float dist(vec2 st){
 float z=textureLod(depth,st,0.).r;
 return (nearD*farD)/(farD+z*(nearD-farD));
}
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// Reconstruct normals using the shallower of two neighboring depth slopes.
const sao =
  `
varying vec2 st;
` +
  linearDepth +
  `
uniform vec2 span;
vec3 pos(vec2 uv){float d=dist(uv);return vec3((uv-.5)*d*span,-d);}
void main(){
 vec3 p=pos(st);
 if(-p.z>farD-.1){gl_FragColor=vec4(0.);return;}
 vec3 r=pos(st+vec2(px.x,0.))-p,l=p-pos(st-vec2(px.x,0.));
 vec3 t=pos(st+vec2(0.,px.y))-p,b=p-pos(st-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 vec2 ruv=vec2(1.)/(-p.z*span);
 float phi=noise(gl_FragCoord.xy)*6.283185;
 mat2 rot=mat2(-.73736887,-.67549029,.67549029,-.73736887);
 vec2 dir=vec2(cos(phi),sin(phi));
 float a=0.;
 for(int i=0;i<24;i++){
   float f=(float(i)+.7)/24.;
   vec2 delta=round(dir*(.009+.42*f*f)*ruv/px)*px;
   vec3 v=pos(st+delta)-p;
   float d=length(v)+.0001;
   a+=max(0.,(dot(n,v)-.0014)/d-.059)*(1.-smoothstep(.12,.49,d));
   dir=dir*rot;
 }
 gl_FragColor=vec4(vec3(a/24.),1.);
}`;
const compose =
  `
varying vec2 st;
uniform sampler2D beauty,aoMap;
` +
  linearDepth +
  `
void main(){
 vec4 tex=texture2D(beauty,st);
 float alpha=tex.a;
 vec3 col=alpha>.001?tex.rgb/alpha:vec3(0.);
 float d=dist(st),ao=0.;
 if(d<farD-.1){
  float w=0.;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
    vec2 q=st+px*vec2(float(i),float(j));
    float ww=1./(1.+abs(d-dist(q))*146.+float(i*i+j*j)*.16);
    ao+=ww*textureLod(aoMap,q,0.).x;w+=ww;
  }
  ao=ao/w;
  col*=exp(-vec3(2.15,2.46,2.68)*ao);
  vec3 hot=max(col-.735,vec3(0.));col=min(col,vec3(.735))+.264*(1.-exp(-hot/.287));
 }
 gl_FragColor=vec4(max(vec3(0.),col),alpha);
 #include <colorspace_fragment>
 gl_FragColor.rgb=(gl_FragColor.rgb+(noise(gl_FragCoord.xy)-.5)*.003)*alpha;
}`;

function post(renderer, scene, camera) {
  const gl = renderer.getContext();
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  const sampleCounts = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES
  );
  const msaa = Array.from(sampleCounts || []).find((n) => n <= 4) || 0;
  const target = new T.WebGLRenderTarget(2, 2, {
    samples: msaa,
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType)
  });
  const ao = new T.WebGLRenderTarget(2, 2, { depthBuffer: false });
  const uniforms = {
    depth: { value: target.depthTexture },
    beauty: { value: target.texture },
    aoMap: { value: ao.texture },
    px: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
    nearD: { value: camera.near },
    farD: { value: camera.far }
  };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const pass = (fs) =>
    new T.ShaderMaterial({
      vertexShader: quadVS,
      fragmentShader: fs,
      uniforms,
      depthWrite: false,
      depthTest: false
    });
  const ssao = pass(sao),
    final = pass(compose);
  return (w, h) => {
    target.setSize(w, h);
    ao.setSize(w, h);
    uniforms.px.value.set(1 / w, 1 / h);
    const span = (2 * Math.tan((camera.fov * pi) / 360)) / camera.zoom;
    uniforms.span.value.set(span * camera.aspect, span);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    quad.material = ssao;
    renderer.setRenderTarget(ao);
    renderer.render(quad, camera);
    quad.material = final;
    renderer.setRenderTarget(null);
    renderer.render(quad, camera);
  };
}

function environment(scene, camera) {
  const uniforms = {
    view: { value: camera.matrixWorld },
    invP: { value: camera.projectionMatrixInverse }
  };
  const m = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: quadVS,
    fragmentShader: `
 varying vec2 st;
 uniform mat4 view,invP;
 void main(){
  vec3 dir=mat3(view)*(invP*vec4(st*2.-1.,1.,1.)).xyz;
  float sy=clamp(st.y,0.,1.);
  float center=1.-smoothstep(.0,.91,length((st-vec2(.5,.41))*vec2(1.26,.985)));
  vec3 col=mix(vec3(.912,.853,.747),vec3(.647,.592,.517),smoothstep(.27,1.24,sy));
  col+=vec3(.068,.066,.073)*center;
  float d=(-.193-cameraPosition.y)/dir.y;
  if(d>0.&&cameraPosition.y>0.){
   vec2 p=(cameraPosition+dir*d).xz;
   float r=length(p);
   vec2 q=p/.797;
   vec2 edge=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.0001));
   float line=1.-smoothstep(.0,1.17,min(edge.x,edge.y));
   col*=1.-.096*line*(1.-smoothstep(2.3,9.,r));
   float outer=length(p+vec2(.165,.09));
   float shadow=.175*exp(-pow(max(0.,outer-1.56)*2.33,1.75))+.085*exp(-outer*outer*.242);
   shadow+=.39*(1.-smoothstep(1.594,1.77,r));
   col*=1.-shadow*vec3(.982,1.,1.);
  }
  gl_FragColor=vec4(col,1.);
 }`
  });
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  bg.renderOrder = -100;
  bg.frustumCulled = false;
  scene.add(bg);
  return bg;
}
export function pedestal(root) {
  const p = group(root, 'Base');
  const feet = [new T.Vector4(-0.3, 0, -0.03, 0), new T.Vector4(0.3, 0, -0.03, 0)];
  const mat = paint(0.79);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.feet = { value: feet };
    shader.vertexShader =
      'varying vec3 localP;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localP=position;'
      );
    shader.fragmentShader =
      'varying vec3 localP; uniform vec4 feet[2];\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  float r=length(localP.xz);
  diffuseColor.rgb*=1.-.17*exp(-r*r*1.25);
  for(int i=0;i<2;i++){
   vec2 dp=localP.xz-feet[i].xz;
   float rot=.117*(2.*float(i)-1.);
   dp=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*dp;
   float roll=feet[i].w;
   float y=max(0.,feet[i].y-clamp(dp.y,-.221,.303)*sin(roll));
   vec2 d=(dp-vec2(0.,.054))/vec2(.211,.324);
   float base=pow(pow(abs(d.x),2.42)+pow(abs(d.y),2.42),1./2.42);
   float occlusion=exp(-base*base*.71)*exp(-y*3.95);
   diffuseColor.rgb*=1.-.46*occlusion;
   diffuseColor.rgb*=1.-.77*(1.-smoothstep(.59,.99+y*1.6,base))*exp(-y*21.);
   diffuseColor.rgb*=1.-.26*exp(-dot(d-.13,d-.13)*.25-y*3.01);
  }
  `
      );
  };
  const plinth = loft(
    p,
    '同心环槽',
    mat,
    [
      [-0.19, 0],
      [-0.19, 1.22],
      [-0.19, 1.51],
      [-0.19, 1.59],
      [-0.187, 1.619],
      [-0.173, 1.638],
      [-0.15, 1.645],
      [-0.056, 1.645],
      [-0.031, 1.641],
      [-0.009, 1.62],
      [0, 1.59],
      [0, 1.52],
      [0, 1.465],
      [-0.001, 1.449],
      [-0.009, 1.437],
      [-0.018, 1.43],
      [-0.019, 1.42],
      [-0.012, 1.41],
      [-0.003, 1.401],
      [0, 1.39],
      [0, 1.35],
      [0, 1.28],
      [0, 1.1],
      [0, 0.72],
      [0, 0.25],
      [0, 0]
    ],
    {
      sides: 176,
      steps: 92,
      shape: ([x, y, z]) => [
        x,
        Math.min(y, 0),
        z,
        C('#c6c4c0').multiplyScalar(1 - 0.14 * Math.exp(-sq((Math.hypot(x, z) - 1.424) / 0.021)))
      ]
    }
  );
  plinth.receiveShadow = false;
  return feet;
}
export function studio(canvas) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(21, 1, 0.4, 68),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const bg = environment(scene, camera);
  scene.add(new T.HemisphereLight(0xfff9f6, 0xffdec4, 1.19));
  function softbox(c, k, x, y, z) {
    const light = new T.DirectionalLight(c, k);
    light.position.set(x, y + 2.44, z);
    light.target.position.set(0, 2.44, 0);
    scene.add(light, light.target);
    return light;
  }
  const key = softbox(0xfff5ef, 2.34, 4.1, 6.5, 6.2);
  key.castShadow = true;
  const sh = key.shadow;
  sh.mapSize.set(1536, 1536);
  Object.assign(sh.camera, { left: -3.9, right: 3.9, top: 3.9, bottom: -3.9, near: 3, far: 17 });
  sh.camera.updateProjectionMatrix();
  sh.bias = -0.00022;
  sh.normalBias = 0.005;
  sh.intensity = 0.72;
  softbox(0xeef4ff, 0.84, -5, 3.9, 5);
  softbox(0xfff8ea, 1.673, -4.5, 5.5, -5);
  const draw = post(renderer, scene, camera);
  let W = 2,
    H = 2;
  function size(w, h) {
    W = Math.round(w);
    H = Math.round(h);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  return { scene, renderer, camera, bg, size, draw: () => draw(W, H) };
}
