/* The rig, part 3: how the picture is finished.
   The scene is drawn in high range, then gets contact shade in its corners, a soft glow on anything brighter than white,
   and a clean outline around whatever is being pointed at. The outline is how a lesson says what to tap, so it is there on every chip:
   Rig.can says what this one can draw into, and the pictures in between get smaller or coarser with it. Without WebGL 2 Rig.finish gives back null. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,FULL='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
/** What this chip can draw into, tried once with real framebuffers, because a browser may offer a format and still refuse it.
    half: sixteen bits a color. Without it there is no light brighter than white, no mirror and no reflections, and a stage stays on flat paint. slim: the same in half the memory. dist: one exact number for each dot. samples: how many a big picture may have. */
const can=(()=>{const no={half:false,slim:false,dist:false,samples:0,webgl:false};let g;try{g=document.createElement('canvas').getContext('webgl2');if(!g)return no;
 const full=!!g.getExtension('EXT_color_buffer_float'),some=!!g.getExtension('EXT_color_buffer_half_float'),fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
 const fits=(inner,format,type)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,inner,4,4,0,format,type,null);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);const ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,null,0);g.deleteTexture(t);return ok};
 const many=inner=>Math.max(0,...(g.getInternalformatParameter(g.RENDERBUFFER,inner,g.SAMPLES)||[]));
 const half=(full||some)&&fits(g.RGBA16F,g.RGBA,g.HALF_FLOAT)&&fits(g.RG16F,g.RG,g.HALF_FLOAT),slim=half&&full&&fits(g.R11F_G11F_B10F,g.RGB,g.HALF_FLOAT)&&many(g.R11F_G11F_B10F)>=Math.min(4,many(g.RGBA16F));
 return{half,slim,dist:half&&full&&fits(g.R32F,g.RED,g.FLOAT),samples:many(slim?g.R11F_G11F_B10F:half?g.RGBA16F:g.SRGB8_ALPHA8),webgl:true}}catch{return no}finally{try{g.getExtension('WEBGL_lose_context').loseContext()}catch{}}})();
const HASH='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';

function finish(renderer){
 if(!can.webgl)return null;const gl=renderer.getContext();let slim=can.slim,off=false,tried=false;
 const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const quad=new T.Mesh(tri),flat=new T.Scene(),eye=new T.Camera();quad.frustumCulled=false;flat.add(quad);
 const pass=(frag,uniforms,o={})=>new T.ShaderMaterial({vertexShader:FULL,fragmentShader:'varying vec2 v;\n'+frag,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false,toneMapped:false,...o});
 const down=pass(`uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;c=all(lessThan(abs(c),vec3(6e4)))?min(c,vec3(20.)):vec3(0.);if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.,2.4,l);c/=1.+l*.18;}return c;}
void main(){gl_FragColor=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625,1.);}`,{t:null,px:new T.Vector2(),first:0});
 const up=pass(`uniform sampler2D t;uniform vec2 px;uniform float k;
void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)if(i!=0||j!=0)c+=texture2D(t,v+vec2(i,j)*px).rgb*(i==0||j==0?2.:1.);gl_FragColor=vec4(c/16.*k,1.);}`,{t:null,px:new T.Vector2(),k:1},{blending:T.AdditiveBlending,transparent:true});
 // Contact shade. Red: how open each point is to the light. Green: distance, so the blur stops at edges.
 const ao=pass(`uniform sampler2D d;
#ifdef FAR
uniform sampler2D far;
#endif
uniform mat4 inv;uniform vec2 px;uniform float rad,scale;uniform vec4 lens;
// Read from the middle of a depth pixel, or flat walls get stripes where the read flips from one pixel to the next.
vec3 P(vec2 u){vec2 z=vec2(textureSize(d,0));u=(floor(u*z+.001)+.5)/z;vec4 q=inv*vec4(vec3(u,textureLod(d,u,0.).x)*2.-1.,1.);return q.xyz/q.w;}
// The same from the small copy, for the fourteen looks around: far kinder to a chip that shares its memory. A chip that cannot make the copy reads the big one.
#ifndef FAR
#define Q P
#else
// Each dot of the small copy is one exact dot of the big one, and is put back at that very place. Half a dot off, and flat walls seen at a slant shade themselves in bands.
vec3 Q(vec2 u){vec2 z=vec2(textureSize(far,0));ivec2 i=ivec2(clamp(floor(u*z),vec2(0.),z-1.));float k=texelFetch(far,i,0).x;u=(vec2(i*2)+.5)/vec2(textureSize(d,0));return vec3((u*2.-1.+lens.zw)*lens.xy*k,-k);}
#endif
void main(){
 if(texture2D(d,v).x>.99999){gl_FragColor=vec4(1.,1e4,0.,1.);return;}
 vec3 p=P(v),a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));
 // Distances come in small steps. Between two dots that touch, a step tips a flat wall enough to shade it in bands, so where the face runs on straight, measure over four dots.
 float g=abs(a.z)<abs(b.z)?1.:-1.,h=abs(c.z)<abs(e.z)?1.:-1.;vec3 x=g>0.?a:b,y=h>0.?c:e,X=(P(v+vec2(px.x*4.*g,0.))-p)*g,Y=(P(v+vec2(0.,px.y*4.*h))-p)*h;
 if(abs(X.z-x.z*4.)<-p.z*.006)x=X;if(abs(Y.z-y.z*4.)<-p.z*.006)y=Y;vec3 n=normalize(cross(x,y));
 float turn=6.2832*${HASH},sum=0.;
 for(int i=0;i<14;i++){float r=(float(i)+.5)/14.;r=mix(r,sqrt(r),.4);float th=turn+float(i)*2.39996;vec2 o=vec2(cos(th),sin(th))*r*rad*scale/-p.z;o.x*=px.x/px.y;
  vec3 w=Q(v+o)-p;float l=dot(w,w);sum+=max(0.,dot(w,n)-.0016*-p.z)*step(l,rad*rad*3.)/(l+rad*rad*.015);}
 gl_FragColor=vec4(clamp(1.-sum*rad*.145,0.,1.),-p.z,0.,1.);}`,{d:null,far:null,lens:new T.Vector4(),inv:new T.Matrix4(),px:new T.Vector2(),rad:1,scale:1},{defines:can.dist?{FAR:1}:{}});
 const small=pass(`uniform highp sampler2D d;uniform vec2 deep;void main(){gl_FragColor=vec4(deep.y/(texelFetch(d,ivec2(gl_FragCoord.xy)*2,0).x*2.-1.+deep.x),0.,0.,1.);}`,{d:null,deep:new T.Vector2()});
 const soft=pass(`uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,v).rg;float s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=texture2D(t,v+vec2(i,j)*px).rg;float k=exp(-abs(q.g-c.g)/(c.g*.012+.002));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{t:null,px:new T.Vector2()});
 const last=pass(`uniform sampler2D t,g,a,k;uniform highp sampler2D d;uniform vec2 px;uniform float glow,shade,ring,beat,fade,vig,side,edge,crisp;
/* Colors squeezed below one, so a bright spark beside a dark pipe does not win every average. */
vec3 S(vec2 u){vec3 c=textureLod(t,u,0.).rgb;if(!all(lessThan(abs(c),vec3(6e4))))c=vec3(0.);return c/(1.+dot(c,vec3(.3,.59,.11)));}
/* The picture itself. edge: two samples a dot leave small steps on slanted lines, so look along each line and blend them away. Only where one thing ends and another begins: print, gravel and grass lie flat in the distances, are smooth already, and would only turn soft. crisp: brings back what a picture drawn a little smaller loses. */
float bend(){float m=textureLod(d,v,0.).x,a=textureLod(d,v-px,0.).x+textureLod(d,v+px,0.).x-2.*m,b=textureLod(d,v+vec2(px.x,-px.y),0.).x+textureLod(d,v+vec2(-px.x,px.y),0.).x-2.*m;return smoothstep(2e-5,1e-4,(abs(a)+abs(b))/max(1.-m,1e-6));}
vec3 pick(){
 vec3 m=S(v);if(edge+crisp<=0.)return m/(1.-dot(m,vec3(.3,.59,.11)));
 vec3 a=S(v+vec2(-.5,-.5)*px),b=S(v+vec2(.5,-.5)*px),c=S(v+vec2(-.5,.5)*px),d=S(v+vec2(.5,.5)*px),mean=(a+b+c+d)*.25,o=m;const vec3 L=vec3(.3,.59,.11);
 float la=sqrt(dot(a,L)),lb=sqrt(dot(b,L)),lc=sqrt(dot(c,L)),ld=sqrt(dot(d,L)),lm=sqrt(dot(m,L)),lo=min(lm,min(min(la,lb),min(lc,ld))),hi=max(lm,max(max(la,lb),max(lc,ld)));
 float soft=hi-lo>max(.03,hi*.09)?edge*bend():0.;
 if(soft>.01){vec2 q=vec2((lc+ld)-(la+lb),(la+lc)-(lb+ld));q=clamp(q/(min(abs(q.x),abs(q.y))+max((la+lb+lc+ld)*.03,.008)),-6.,6.)*px;
  vec3 n=(S(v-q*.1667)+S(v+q*.1667))*.5,w=n*.5+(S(v-q*.5)+S(v+q*.5))*.25;float lw=sqrt(dot(w,L));o=mix(m,lw<lo||lw>hi?n:w,soft);}
 vec3 z=o+(o-mean)*crisp;o=clamp(z,min(o,min(min(a,b),min(c,d))),max(o,max(max(a,b),max(c,d))));
 return o/max(1.-dot(o,L),1e-3);}
void main(){vec3 c=pick();float l=max(c.r,max(c.g,c.b)),o=mix(1.,texture2D(a,v).r,shade);c*=mix(vec3(o)*vec3(.98,1.,1.02),vec3(1.),smoothstep(1.2,3.,l));
 c+=texture2D(g,v).rgb*glow;vec2 q=v-.5;c*=1.-vig*smoothstep(.16,.62,dot(q,q)*1.4);
 // Behind the question card the picture goes quiet, so the words beside it stay easy to read.
 if(side>0.)c*=1.-.62*smoothstep(side+.13,side-.06,v.x);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(ring>.5){vec4 m=texture2D(k,v),h=vec4(0.);float w=0.;for(int i=0;i<16;i++){float f=float(i)*.3927;vec4 s=texture2D(k,v+vec2(cos(f),sin(f))*px*(i%2==0?2.6:1.5));if(s.a>h.a||dot(s.rgb,s.rgb)>dot(h.rgb,h.rgb))h=s;w+=s.a;}
  float e=clamp(w/7.,0.,1.)*(1.-m.a);vec3 ink=h.rgb/max(h.a,.001);gl_FragColor.rgb=mix(gl_FragColor.rgb,ink,e*.96);gl_FragColor.rgb+=m.rgb*(.045+.045*beat);}
 gl_FragColor.rgb*=fade;
 gl_FragColor.rgb+=(${HASH}-.5)/255.;}`,{t:null,g:null,a:null,k:null,d:null,px:new T.Vector2(),glow:.13,shade:.92,ring:0,beat:0,fade:1,vig:.34,side:0,edge:0,crisp:0},{toneMapped:true});
 /* Eleven bits for red and green and ten for blue, in half the memory of the usual sixteen each. A built-in chip shares its memory with the whole computer, so this alone gives back a fifth of a frame. */
 const make=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:can.half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false,...o}),light=(w,h,o)=>{const t=make(w,h,o);if(slim){t.texture.format=T.RGBFormat;t.texture.internalFormat='R11F_G11F_B10F'}else if(!can.half)t.texture.internalFormat='SRGB8_ALPHA8';return t},white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
 let full=null,mips=[],A=null,A2=null,D=null,K=null,W=0,H=0,samples=0;const size=new T.Vector2();
 const drop=()=>{full?.depthTexture?.dispose();for(const r of [full,A,A2,D,K,...mips])r?.dispose()};
 function fit(){
  renderer.getDrawingBufferSize(size);const w0=Math.max(1,size.x),h0=Math.max(1,size.y),many=Math.min(P.samples,can.samples);if(full&&w0===W&&h0===H&&samples===many)return;W=w0;H=h0;samples=many;drop();
  full=light(W,H,{samples,depthBuffer:true,depthTexture:new T.DepthTexture(W,H)});mips=[];let w=W,h=H;for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);mips.push(light(w,h))}
  A=make(Math.max(2,W>>1),Math.max(2,H>>1),{format:T.RGFormat});A2=A.clone();D=!can.dist?null:make(A.width,A.height,{type:T.FloatType,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});K=make(W,H,{type:T.UnsignedByteType,samples})}
 const draw=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(flat,eye)};
 /** Turn to the big picture. The first time it is asked whether that really works: first with the slim colors, then with the old ones. If neither does, the scene is drawn straight to the page. */
 function start(){fit();renderer.setRenderTarget(full);if(tried||gl.isContextLost())return;tried=true;if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)return;renderer.setRenderTarget(null);drop();full=null;if(slim){slim=false;tried=false;return start()}off=true}
 const P={level:2,samples:4,crisp:0,uniforms:last.uniforms,
  /** Draw into the big picture from now on, so shaders built ahead of time are built for it. */
  aim(){start()},
  /** The context came back empty. */
  again(){drop();full=null;tried=false},get off(){return off},
  /** marks: a list of {color, layer} to outline. Each marked mesh has that layer turned on. */
  render(scene,cam,reach,marks=[]){
   if(!off)start();if(off){renderer.setRenderTarget(null);renderer.render(scene,cam);renderer.shadowMap.needsUpdate=false;return}const auto=renderer.autoClear;renderer.render(scene,cam);renderer.shadowMap.needsUpdate=false;
   const u=last.uniforms;u.ring.value=marks.length?1:0;
   if(marks.length){const bg=scene.background,mask=cam.layers.mask,was=new T.Color(),wa=renderer.getClearAlpha();renderer.getClearColor(was);scene.background=null;renderer.setClearColor(0,0);renderer.setRenderTarget(K);renderer.clear();renderer.autoClear=false;
    for(const m of marks){cam.layers.set(m.layer);scene.overrideMaterial=m.ink;renderer.render(scene,cam)}
    scene.overrideMaterial=null;scene.background=bg;cam.layers.mask=mask;renderer.setClearColor(was,wa);renderer.autoClear=auto;u.k.value=K.texture}
   u.px.value.set(1/W,1/H);u.edge.value=samples<4?.7:0;u.crisp.value=P.crisp+(samples<4?.22:0);
   const deep=P.level>1&&can.half;if(deep){const q=ao.uniforms;q.d.value=full.depthTexture;q.inv.value.copy(cam.projectionMatrixInverse);q.px.value.set(1/W,1/H);q.rad.value=reach;q.scale.value=cam.projectionMatrix.elements[5]*.5;const e=cam.projectionMatrix.elements;q.lens.value.set(1/e[0],1/e[5],e[8],e[9]);if(D){small.uniforms.d.value=full.depthTexture;small.uniforms.deep.value.set(e[10],e[14]);draw(small,D);q.far.value=D.texture}draw(ao,A);soft.uniforms.t.value=A.texture;soft.uniforms.px.value.set(1/A.width,1/A.height);draw(soft,A2)}
   if(P.level>0){let from=full;mips.forEach((m,i)=>{down.uniforms.t.value=from.texture;down.uniforms.px.value.set(1/from.width,1/from.height);down.uniforms.first.value=i?0:1;draw(down,m);from=m});
    renderer.autoClear=false;for(let i=mips.length-1;i>0;i--){up.uniforms.t.value=mips[i].texture;up.uniforms.px.value.set(1/mips[i].width,1/mips[i].height);up.uniforms.k.value=.92;draw(up,mips[i-1])}renderer.autoClear=auto}
   u.t.value=full.texture;u.d.value=full.depthTexture;u.g.value=P.level>0?mips[0].texture:white;u.glow.value=P.level>0?.13:0;u.a.value=deep?A2.texture:white;draw(last,null)},
  dispose(){drop();for(const m of [down,up,ao,small,soft,last])m.dispose()}};
 return P}
Object.assign(Rig,{finish,can,able:can.half});   // able: light brighter than white can be drawn into a picture, so there may be a mirror and reflections
})();
