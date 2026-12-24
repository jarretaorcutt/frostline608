/* city/light.js: last light for the town. A plain script, one global: CityLight. It builds no buildings. It gives a town one evening.
   Feet everywhere. x is east, y is up, z is south. The wind comes from the south-west, the sun goes down in the west.

   THE CALLS, in the order a town needs them

   1  gl=CityLight.dress(gl)                puts this evening into shader text you already have ({COMMON,THINGS,LAND,...} in, the same out).
                                            It finds functions by name (shade, sky, lit, air, room) and swaps them. gl.missed lists what it could not find.
   2  CityLight.film(renderer)              the film curve and the exposure. Once, before the first material is compiled.
   3  Object.assign(U,CityLight.uniforms({noise,cut}))     the numbers all of it shares. Every material gets the same object U. cut is the one from 4.
                                            To tune: sun [x,y,z] direction, sunColor, line (feet, the sun reaches only what is higher), haze (1 is normal),
                                            back [from,to,how much,half width] for the extra haze that keeps the hills behind the town
   4  shape=CityLight.hills({cut,left,right})     ground around a hill that is cut open:
          shape.shoulder(h,x,z)             your natural height in, the height with broad shoulders and a level yard out. Last line of your height function.
          shape.ground(h,x,z)               the same land with the opening taken out: slopes at both sides, a floor in front of the cut. For the land's
                                            mesh only. Under the flat town it lies .4 ft lower, or lots and land fight for the same pixels on plain screens
          shape.open(x,z)                   0 to 1, how much is taken out here (keep trees away where it is over .03)
   5  scene.add(CityLight.sky(U))           the dome: evening sky, thin clouds, first stars, two far ridges                              1 draw
   6  scene.add(CityLight.lamps(list,U))    lamps as you see them: [x,y,z,size,r,g,b,blink]. blink 1: a slow red lamp, 10 and up: a welding arc (the arc surface in kit.js has the same clock). Far ones stay a small point of light         1 draw
      CityLight.street(line,{every,side,back})     where lamps stand along a street: [[x,z,rot],...], left and right by turns
      CityLight.spots({doors,docks,streets})       light over doors, at truck docks, on street corners: gives {pools,lamps} to add to your lists
      CityLight.pools(renderer,list,area,size)     the light they throw on the ground, painted once: {x,z,soft,c,k,w,d,r,dark}            0 draws a frame
   7  scene.add(CityLight.traffic(points,U,{n,lanes,speed}))         headlights and tail lights along a road, moved by the graphics card  1 draw
      b=CityLight.beams(n,U)  scene.add(b.mesh)  b.set(i,x,y,z,heading)     the fan of light in front of a real car                       1 draw
   8  scene.add(CityLight.plume(list,U))    steam that leans north-east: [x,y,z,size,strength]                                            1 draw
   9  CityLight.finish(post)                bloom, contact shade and vignette for Rig.finish. Before post.render.
  10  CityLight.eye(U,cam,dist,rise)        after cam.updateProjectionMatrix, every time the camera moves. dist is the feet from the eye to what it looks
                                            at, so the haze starts behind that. rise slides the picture up without tilting the camera: sky comes in at
                                            the top and walls stay upright. rise is a slope: 0 none, .08 a little, .2 a lot
  11  CityLight.frame(U,seconds)            moves the clock. With reduced motion, call it once and stop.

   For shaders of your own, paste CityLight.glsl.air after the uniforms:
      vec3 skyAt(vec3 dir)      the sky in a direction. Glass and wet streets mirror it too, so everything belongs to one evening
      float lastSun(vec3 w)     1 where the sun still reaches, 0 in the blue shade below. Multiply your sun by it
      vec3 amb(vec3 n)          light of the sky on a surface: blue from above, a warm side toward the west
      vec3 air(vec3 c,vec3 w)   haze by distance and by height. The last thing that happens to a color
   CityLight.glsl.evening is the same without air(), for a town that has its own (call airOn(c,w) at its end). CityLight.glsl.room, .lit and .shade are the
   other parts dress() puts in: a room behind a pane with people in it, a surface with its roof lift and warm rim, the shadow of the last sun. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=vn(x,y)*a;n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/n},ridge=(x,y,o=4)=>{let s=0,a=.55,n=0;for(let i=0;i<o;i++){const q=1-Math.abs(vn(x,y)*2-1);s+=q*q*a;n+=a;x=x*2.07+9.2;y=y*2.07+3.3;a*=.48}return s/n};
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

/* ================================================================ the evening, in GLSL ================================================================ */
const NEED='uniform vec3 uSun;uniform vec4 uAir,uBack;uniform float uLine;';
const AIR=`
/* One sky for the dome, the haze, the glass and the wet streets: deep blue above, gold where the sun went down, blue again on the far side. */
vec3 skyAt(vec3 d){float y=max(d.y,0.),s=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,s3=s*s*s;
 vec3 o=mix(vec3(.030,.062,.150),vec3(.088,.150,.290),exp(-y*2.4));
 o=mix(o,mix(vec3(.110,.175,.330),vec3(.520,.370,.350),s3),exp(-y*6.2)*.92);
 o=mix(o,mix(mix(vec3(.200,.250,.390),vec3(.760,.500,.360),smoothstep(.22,.66,s)),vec3(1.900,.900,.330),s3*s),exp(-y*13.)*(.60+.40*s3));
 return o+vec3(1.5,.62,.2)*pow(s,14.)*exp(-y*26.)*.45;}
/* The hills in the west already shade the town. Only what stands above this sloping line still sees the sun. */
float lastSun(vec3 w){return smoothstep(uLine-24.,uLine+70.,w.y-dot(w.xz,normalize(uSun.xz))*.055);}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec2 q=n.xz;float s=max(dot(q,normalize(uSun.xz)),0.),w=max(dot(q,vec2(-.62,.78)),0.);
 return mix(vec3(.020,.024,.036),vec3(.118,.172,.300),u*u)+vec3(.330,.150,.078)*s*s+vec3(.052,.060,.098)*w;}
/* Air. uAir: mist on the ground, clear air, how fast the mist thins with height, where it starts. uBack: extra haze behind the town: from, to, how much, half width. */
vec3 hazeAt(vec3 v){float g=pow(dot(normalize(v.xz+1e-5),normalize(uSun.xz))*.5+.5,9.);return mix(mix(vec3(.060,.096,.186),vec3(.330,.235,.215),g*.80),skyAt(vec3(v.x,.06+max(v.y,0.),v.z)),.16);}
vec3 airOn(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d),e=abs(d.y)<1.?1.:(1.-exp(-d.y*uAir.z))/(d.y*uAir.z),far=max(L-uAir.w,0.),f=uAir.x*exp(-cameraPosition.y*uAir.z)*clamp(e,0.,60.)*far+uAir.y*far;
 // The land behind the town and at its sides steps back, from wherever you look, so the eye lands on the town first.
 f+=uBack.z*smoothstep(uBack.x,uBack.y,max(-w.z,abs(w.x)-uBack.w));return mix(c,hazeAt(d/L),(1.-exp(-f))*.96);}
`;
const PLAIN='vec3 air(vec3 c,vec3 w){return airOn(c,w);}\n';
/* The same names and arguments a town already uses, so dress() can put them in place. */
const PARTS={
 shade:`float shade(vec3 w,vec3 n){float up=lastSun(w);if(up<.004)return 0.;vec4 s=uShM*vec4(w+n*1.6,1.);vec3 q=s.xyz/s.w*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.498))))return up;float a=6.2832*bayer(),r=0.;for(int i=0;i<7;i++){float f=float(i)*2.39996+a;r+=texture(tShade,vec3(q.xy+vec2(cos(f),sin(f))*sqrt((float(i)+.5)/7.)*uShR,q.z-.0005));}return r/7.*up;}`,
 /* Roofs sit a step lighter than the ground, so what stands on them can be read. Whatever sticks up out of the streets keeps a warm side toward the west and a thin warm edge.
    thin: 1 for a pole or a rail that is less than two pixels wide. It is lit as one round bar, or its bright side and its dark side break up into dots that crawl when the camera moves. */
 lit:`float thin=0.;
vec3 lit(vec3 c,vec3 N,vec3 V,float ao,float rough,float spec,vec3 w,float g){
 float nl=dot(N,uSun),ny=N.y,nv=max(dot(N,V),0.);
 if(thin>0.){float q=clamp(dot(V,uSun),-1.,1.);nl=mix(nl,((3.1416-acos(q))*q+sqrt(1.-q*q))*.25,thin);nv=mix(nv,1.,thin);N=normalize(mix(N,V,thin));}
 vec4 pl=pool(w.xz+N.xz*7.);float up=max(w.y-g,0.),sh=shade(w,N),occ=pl.a*exp(-up/10.),tall=smoothstep(5.,15.,up),top=max(N.y,0.),west=max(dot(N.xz,normalize(uSun.xz)),0.);
 vec3 L=uSunC*max(nl,0.)*sh+amb(N)*(1.-occ*.8)*ao+(vec3(.090,.105,.140)*top+vec3(.46,.255,.105)*west)*tall*mix(1.,ao,.5);
 L+=pl.rgb*mix(1.9,5.6,afar(w))*(ny>.5?exp(-up/5.):.85*exp(-up/15.))*mix(1.,ao,.6);
 vec3 o=c*L,H=normalize(uSun+V);float e=mix(220.,6.,rough);o+=uSunC*sh*step(0.,nl)*spec*pow(max(dot(N,H),0.),e)*(e+2.)*.1;
 o+=vec3(1.,.47,.22)*tall*pow(1.-nv,3.)*(.02+.10*top+.42*west);
 float f=spec+(1.-spec)*pow(1.-nv,5.)*(1.-rough);return o+sky(reflect(-V,N))*f*(1.-rough*.75);}`,
 sky:`vec3 sky(vec3 r){return skyAt(vec3(r.x,abs(r.y),r.z))*.8;}`,
 /* Lamps light the mist a little, so the town glows from above. */
 air:`vec3 air(vec3 c,vec3 w){c+=pool(w.xz).rgb*afar(w)*.085*exp(-max(w.y,0.)/26.);return airOn(c,w);}`,
 /* A lit room behind a pane. p: feet from the middle of the pane and from the floor. d: the line of sight, z into the room. box: how wide and high the room is. r: four random numbers.
    There is a far wall with shelves, a board or pictures, a ceiling with light panels, two rows of furniture, and somebody home now and then. */
 room:`vec3 room(vec2 p,vec3 d,vec2 box,float dep,vec4 r,vec3 tone){
 vec3 iv=1./(abs(d)+1e-4);float tx=(box.x*.5-p.x*sign(d.x))*iv.x,ty=(d.y>0.?box.y-p.y:p.y)*iv.y,tz=dep*iv.z,t=min(tx,min(ty,tz));vec3 h=vec3(p,0.)+d*t,wall=mix(vec3(.76,.64,.48),vec3(.56,.64,.66),step(.6,r.z)),c;
 if(t==tz){c=wall;vec2 g=vec2(h.x/box.x+.5,h.y/box.y);
  if(r.y<.38){c*=.45+.55*step(.2,fract(h.y*.62));c*=mix(vec3(.55,.48,.46),vec3(1.2,.95,.75),h4(floor(h.xy*vec2(.8,.62))+r.xy*9.).x);}
  else if(r.y<.72){if(abs(g.x-.5)<.27&&abs(g.y-.58)<.15)c=vec3(.13,.23,.21);}
  else{if(abs(g.x-.28)<.08&&abs(g.y-.60)<.10)c*=vec3(.35,.46,.55);if(abs(g.x-.73)<.10&&h.y<6.9)c*=.40;}}
 else if(t==ty){if(d.y>0.){vec2 g=abs(fract(vec2(h.x/box.x+.5,h.z/dep*2.))-.5);float l=1./(1.+dot(h,h)*.004);return tone*(vec3(.7)*l+step(g.x,.32)*step(g.y,.16)*3.2);}c=vec3(.36,.29,.23);}
 else c=wall*.74;
 for(int i=0;i<2;i++){float tt=dep*(i==0?.30:.60)*iv.z;if(tt<t){vec3 f=vec3(p,0.)+d*tt;float u=f.x/4.6+r.x*7.,m=(fract(u)-.5)*4.6;vec4 k=h4(vec2(floor(u),r.y*31.+float(i)*9.1));
   if(k.x>.34){if(f.y<2.3+k.y*1.9&&abs(m)<1.85){c=wall*mix(vec3(.17,.11,.08),vec3(.22,.27,.33),k.z);h=f;t=tt;}}
   else if(k.x<.15){vec2 q=vec2(abs(m),f.y);float leg=max(abs(q.x-.30)-.22,q.y-2.7),e=length((q-vec2(0.,5.52))*vec2(1.,.80))-.40,b=min(max(q.x-mix(.50,.68,smoothstep(2.7,4.4,q.y)),max(2.6-q.y,q.y-4.9)),min(max(abs(q.x-.86+.06*(q.y-2.6))-.15,max(2.5-q.y,q.y-4.75)),max(q.x-.17,max(4.8-q.y,q.y-5.3))));
   if(min(min(b,leg),e)<0.){c=e<0.?(q.y>5.66?vec3(.055,.040,.034):vec3(.27,.15,.10)):b<0.?mix(vec3(.05,.12,.19),vec3(.27,.075,.045),k.w):vec3(.035,.042,.065);h=f;t=tt;}}}}
 vec3 lp=vec3(0.,box.y-.8,dep*.42)-h;float cor=min(min(box.x*.5-abs(h.x),h.y),min(box.y-h.y,dep-h.z));return tone*(c/(1.+dot(lp,lp)*.030)*2.7*mix(.55,1.,smoothstep(0.,2.2,cor))+.05);}`};

/* Find a GLSL function by its first line and give back where it starts and ends. */
function find(s,name){const m=new RegExp('(?:^|\\n|;|\\})\\s*((?:float|vec3|vec4)\\s+'+name+'\\s*\\()').exec(s);if(!m)return null;const a=m.index+m[0].length-m[1].length;let i=s.indexOf('{',a),n=0;for(;i<s.length;i++){if(s[i]==='{')n++;else if(s[i]==='}'&&!--n)return[a,i+1]}return null}
function dress(gl){
 const out={...gl},missed=[];
 for(const key of ['COMMON','THINGS','LAND']){let s=gl[key];if(!s)continue;const miss=x=>missed.push(key+': '+x),swap=(a,b,must=1)=>{if(s.includes(a))s=s.split(a).join(b);else if(must)miss(a.slice(0,50))};
  const u=s.indexOf('uniform vec3 uSun');if(u<0){miss('uniform vec3 uSun');continue}s=s.slice(0,u)+'uniform vec4 uAir,uBack;uniform float uLine;uniform vec3 uCutX;'+s.slice(u);
  // The evening goes in front of the first function that needs it.
  const f=find(s,'shade');if(f)s=s.slice(0,f[0])+AIR+PARTS.shade+s.slice(f[1]);else miss('shade()');
  for(const n of ['sky','lit','air']){const q=find(s,n);if(q)s=s.slice(0,q[0])+PARTS[n]+s.slice(q[1]);else miss(n+'()')}
    if(key==='THINGS'){const q=find(s,'room');if(q)s=s.slice(0,q[0])+PARTS.room+s.slice(q[1]);else miss('room()');
   // Windows: brighter the farther you are, more of them lit. A pane smaller than a pixel or two gets one calm color, the room is for when you are near.
   swap('on*dim*mix(2.2,4.6,afar(vW))','on*dim*mix(.92,7.6,smoothstep(130.,1900.,length(cameraPosition-vW)))');swap('step(r.x,B.w*uLit[pid])','step(r.x,min(B.w*1.22,.96)*uLit[pid])');
   swap('room(vec2(q2.x,q2.y+B.x),normalize(d),vec2(A.x*(r.z>.5?1.9:1.),A.y),13.+9.*r.y,r,tone)','(px>1.25?tone*(.42+.30*r.w):mix(room(vec2(q2.x,q2.y+B.x),normalize(d),vec2(A.x*(r.z>.5?1.9:1.),A.y),13.+9.*r.y,r,tone),tone*(.42+.30*r.w),smoothstep(.6,1.25,px)))');
   // The face of the cut: darker rock in beds, lit by the sky and by its own tunnels, darker where it goes back into the hill.
   swap('c*(mix(uGnd,uSky,clamp(N.y*.5+.55,0.,1.))*2.1+','c*(amb(normalize(N+vec3(0.,.25,0.)))*1.6+');swap('o+=vec3(.55,.50,.44)*(1.-smoothstep(1.,2.2+fw.y,dep))*.55;','');
   swap('// The gold: a rusty, broken band along the fault, with specks in it.','{float bd=texture2D(tN,vec2(s*.11,p.x*.0006)).b;vec3 rk=mix(vec3(.100,.078,.070),vec3(.170,.136,.112),smoothstep(.30,.62,bd));rk=mix(rk,vec3(.068,.070,.086),smoothstep(.60,.82,bd));c=mix(c,rk*(.8+fine*1.5),.72);if(sd<.5)c*=mix(.45,1.,smoothstep(0.,46.,min(p.x-uCutX.x,uCutX.y-p.x)))*mix(.55,1.,smoothstep(0.,40.,p.y-4.));}\n  // The gold: a rusty, broken band along the fault, with specks in it.');}
  if(key==='LAND'){// The tunnels throw their light out on the floor of the cut and on its two slopes, and the ground there is earth, not grass.
   swap('vec3 o=lit(c,N,V,1.,.95,.015,vW,vW.y);','float dz=vW.z-uCutX.z,dx=max(max(uCutX.x-vW.x,vW.x-uCutX.y),0.),spill=step(-.5,dz)*exp(-max(dz,0.)/110.)*exp(-dx/80.);c=mix(c,vec3(.120,.092,.072)*(1.+n*.7+fine*.5),min(1.,spill*1.6));vec3 o=lit(c,N,V,1.,.95,.015,vW,vW.y);o+=c*vec3(1.,.58,.27)*2.1*spill*(.30+.70*max(dot(N,normalize(vec3((uCutX.x+uCutX.y)*.5-vW.x,40.,uCutX.z-vW.z))),0.));');swap('vec3 lo=vec3(.030,.056,.070),hi=vec3(.078,.068,.062),top=vec3(.115,.092,.074);','vec3 lo=vec3(.084,.096,.080),hi=vec3(.098,.090,.078),top=vec3(.108,.092,.080);');
   // Contour lines stay near the town and fade on the far hills, so the hills are hills.
   swap('float down=mix(.30,1.,smoothstep(.10,.42,V.y));','float down=mix(.30,1.,smoothstep(.10,.42,V.y))*exp(-max(length(cameraPosition-vW)-1.36*uAir.w,0.)/(.72*uAir.w));');swap('o=mix(o,vec3(.20,.27,.31),cr*.35);','o=mix(o,vec3(.20,.27,.31),cr*.35*exp(-max(h-20.,0.)/90.));')}
  out[key]=s}
 out.missed=missed;if(missed.length)console.warn('CityLight.dress could not find: '+missed.join(' | '));return out}

/* ================================================================ film, numbers, lens ================================================================ */
const STOCK=`vec3 CustomToneMapping( vec3 color ) {color=max(color*toneMappingExposure,0.);float m=max(color.r,max(color.g,color.b));color=mix(color,vec3(m),smoothstep(2.,9.,m)*.45);
 vec3 y=(color*(2.51*color+.03))/(color*(2.43*color+.59)+.14);float l=dot(y,vec3(.2126,.7152,.0722));y=mix(vec3(l),y,1.05);y+=(1.-smoothstep(0.,.34,l))*vec3(-.0012,.0022,.0085);y*=mix(vec3(1.),vec3(1.035,1.,.945),smoothstep(.25,.95,l));return clamp(y,0.,1.);}`;
/** A soft shoulder, blue in the shadows, warm in the lights. It uses three.js's own slot for a custom curve. */
function film(renderer,exposure=1.5){const c=T.ShaderChunk,k='vec3 CustomToneMapping( vec3 color ) { return color; }';if(c.tonemapping_pars_fragment.includes(k))c.tonemapping_pars_fragment=c.tonemapping_pars_fragment.replace(k,STOCK);renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=exposure}
function uniforms(o={}){const s=new T.Vector3(...(o.sun||[-.86,.24,-.42])).normalize(),h=o.haze??1,U={uSun:{value:s},uSunC:{value:new T.Color(...(o.sunColor||[1.15,.50,.23]))},uLine:{value:o.line??150},uAir:{value:new T.Vector4(.00040*h,.000070*h,.0050,1250)},uBack:{value:new T.Vector4(...(o.back||[980,3300,.95,600]))},uCutX:{value:new T.Vector3(...(o.cut?[o.cut.x0,o.cut.x1,o.cut.z]:[-1e5,1e5,1e6]))},uT:{value:o.time??3.2}};if(o.noise)U.tN={value:o.noise};return U}
function finish(post){if(!post)return;const u=post.uniforms;u.glow.value=.15;u.shade.value=.86;u.vig.value=.30}
/** Call it whenever the camera moves. dist: how far the eye is from what it looks at. Haze always starts behind that, near or far, desk or phone. */
function eye(U,cam,dist,rise=0){U.uAir.value.w=Math.max(1250,dist*.62);lens(cam,rise)}
function lens(cam,rise=0){if(!rise)return;cam.projectionMatrix.elements[9]=rise/Math.tan(cam.fov*PI/360);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}

/* ================================================================ shaped hills ================================================================ */
/** cut: {x0,x1 the face, z its plane, floor, pad the yard on top}. The camera looks at the cut from +z. */
function hills({cut,left=.55,right=.26,toe=-428,yard=300}){
 const mid=(cut.x0+cut.x1)/2,half=(cut.x1-cut.x0)/2,back=cut.z-yard;
 const open=(x,z)=>{if(z<cut.z||z>toe+60)return 0;const o=z-cut.z,d=x-mid,w=half+(fbm(x*.021+4,2.2+z*.012,3)-.5)*90+o*(d<0?left:right);return 1-sm(w-26,w+44+o*.55,Math.abs(d))};
 return{open,
  shoulder(h,x,z){const d=x-mid,a=Math.abs(d),w=half,n=fbm(x/230,z/230)-.5;
   // Broad shoulders that run out into the hills, a few gullies down their front, then the level yard.
   const s=(1-sm(w,d<0?w*3.1:w*2.4,a+n*260))*sm(toe,cut.z-20,z)*(1-.75*sm(back-70,back-770,z));h=mix(h,cut.pad-14+(ridge(x/300+2,z/300)-.4)*90*sm(w-30,w+130,a)-Math.max(0,a-w-90)*.16,s);
   h-=sm(w,w+190,a)*(1-sm(cut.z-70,cut.z-270,z))*sm(toe-12,toe-132,z)*38*ridge(x/130+5,z/240);
   return mix(h,cut.pad,(1-sm(0,110,Math.max(a-w+115,0)))*(1-sm(0,190,Math.max(back-z,0)))*sm(cut.z+60,cut.z+15,z))},
  ground(h,x,z){if(h<6)h-=.4*(1-sm(0,6,h));const k=z>cut.z+.5?open(x,z):0;return k>0?mix(h,Math.min(h,cut.floor+.4+fbm(x*.03,z*.03)*5*sm(0,30,z-cut.z)),k):h}}}

/* ================================================================ sky ================================================================ */
function sky(U){
 const m=new T.Mesh(new T.SphereGeometry(7000,32,20),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform float uT;uniform sampler2D tN;${NEED}${AIR}
 float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float rn(float a,float r){return texture2D(tN,vec2(a*.11,r)).b*.55+texture2D(tN,vec2(a*.31+.2,r+.31)).b*.28+texture2D(tN,vec2(a*.9,r+.57)).b*.12+texture2D(tN,vec2(a*2.6,r+.73)).b*.05;}
 float rl(float a,float r){return textureLod(tN,vec2(a*.11,r),0.).b*.55+textureLod(tN,vec2(a*.31+.2,r+.31),0.).b*.28+textureLod(tN,vec2(a*.9,r+.57),0.).b*.12+textureLod(tN,vec2(a*2.6,r+.73),0.).b*.05;}
 void main(){vec3 r=normalize(d),c=skyAt(r);float y=max(r.y,0.),s=dot(normalize(r.xz),normalize(uSun.xz))*.5+.5;
  // Long thin clouds, lit from below where the sun went down.
  vec2 w=r.xz/(y+.09);w=vec2(dot(w,vec2(.92,.38)),dot(w,vec2(-.38,.92)));float n=texture2D(tN,w*vec2(.030,.105)+vec2(uT*.0003,.2)).b*.60+texture2D(tN,w*vec2(.085,.31)+.3).b*.28+texture2D(tN,w*vec2(.24,.9)).b*.12,k=smoothstep(.55,.80,n)*smoothstep(.012,.10,y)*(1.-smoothstep(.34,.7,y));
  c=mix(c,mix(c*.80,mix(vec3(.17,.19,.29),vec3(1.60,.70,.36),pow(s,5.)*exp(-y*4.2)),.62),k*.80);
  vec2 f=vec2(atan(r.x,-r.z)*46.,y*74.),i=floor(f);float h=hh(i);c+=vec3(.80,.88,1.)*smoothstep(.055,.0,length((fract(f)-vec2(hh(i+3.1),hh(i+7.7))*.7-.15)*vec2(1.,.9)))*step(.90,h)*smoothstep(.12,.40,y)*(1.-k)*.55*hh(i+1.7);
  // Two far ridges, each paler than the one in front of it.
  float az=atan(r.x,-r.z),e=r.y/length(r.xz),px=fwidth(e)*.7+1e-5;vec3 hz=mix(hazeAt(vec3(r.x,0.,r.z)),skyAt(vec3(r.x,.05,r.z)),.30);float g1=rn(az*2.1+3.,.13),g2=rn(az*2.9+8.,.61);
  // Due south the two ends of the ridges meet. The last 30 degrees on both sides run into each other, so there is no step.
  if(abs(az)>2.6){float o=az-sign(az)*6.2831853,m=smoothstep(2.6,3.1415927,abs(az))*.5;g1=mix(g1,rl(o*2.1+3.,.13),m);g2=mix(g2,rl(o*2.9+8.,.61),m);}float r1=-.010+.150*(g1-.30),r2=-.030+.135*(g2-.30);
  c=mix(c,mix(hz,c,.30),smoothstep(px,-px,e-r1));c=mix(c,hz*.66,smoothstep(px,-px,e-r2));gl_FragColor=vec4(c,1.);${END}`}));m.frustumCulled=false;m.renderOrder=-5;m.name='sky';return m}

/* ================================================================ lamps ================================================================ */
const quad=[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0];
function cards(n,data,mat,order,name){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(quad,3));for(const k in data)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(data[k]),4));g.instanceCount=n;const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,...mat}));m.frustumCulled=false;m.renderOrder=order;m.name=name;return m}
/* A small hot core and a soft halo. A lamp far away never gets smaller than about two pixels, it only gets fainter. */
const GLOW=`varying vec2 q;varying vec4 c;void main(){float r=length(q);if(r>1.)discard;gl_FragColor=vec4(c.rgb*mix(exp(-r*r*3.)*.9,exp(-r*r*30.)*2.1+pow(1.-r,2.6)*.62,c.a),1.);${END}`,SIZE=`float d=max(-p.z,1.),mn=d*.00115,k1=1.;s*=mix(.42,1.,smoothstep(60.,800.,d));c.a=clamp((s/mn-1.)*.35,0.,1.);if(s<mn){k1=s*s/(mn*mn);s=mn;}p.xy+=position.xy*s;p.z+=min(s*.35,d*.5);c.rgb*=k1*exp(-max(d-uAir.w,0.)*.00016);`;
function lamps(list,U){return cards(list.length,{iA:list.flatMap(l=>l.slice(0,4)),iB:list.flatMap(l=>[l[4],l[5],l[6],l[7]||0])},{uniforms:U,blending:T.AdditiveBlending,vertexShader:`attribute vec4 iA,iB;uniform float uT;${NEED}varying vec2 q;varying vec4 c;void main(){q=position.xy;vec4 p=viewMatrix*vec4(iA.xyz,1.);float s=iA.w;c=vec4(iB.rgb,1.);if(iB.w>9.5)c.rgb*=smoothstep(-.72,-.68,sin(uT*.8+(iB.w-10.)*2.4));else if(iB.w>.5)c.rgb*=.1+.9*smoothstep(.1,.45,sin(uT*2.1+iA.x*.01));${SIZE}gl_Position=projectionMatrix*p;}`,fragmentShader:GLOW},5,'lamps')}
/** Lamps along a street, by turns left and right, turned to the street. skip(x,z) keeps corners and driveways free. */
function street(line,o={}){const every=o.every||104,off=o.side||20,out=[];let d=o.from??every*.5,s=0,i=0;for(let j=1;j<line.length;j++){const a=line[j-1],b=line[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(d<=s+L){const f=(d-s)/L,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,k=i++%2?-1:1,x=mix(a[0],b[0],f)-uz*off*k,z=mix(a[1],b[1],f)+ux*off*k;if(!o.skip?.(x,z))out.push([x,z,Math.atan2(uz*k,-ux*k)]);d+=every}s+=L}return out}
/** Light where people need it: over a door, at a truck dock, on a street corner. Each call gives {pools,lamps}: push pools into the list for pools(), lamps into the list for lamps(). */
const WARM=[1,.60,.27],LED=[1,.64,.32];
function spots(o){const P=[],L=[],y0=o.y||0;
 // doors: [x,z,heading,width]. heading 0 faces +z (toward you).
 for(const [x,z,a=0,w=4] of o.doors||[]){const s=Math.sin(a),c=Math.cos(a);P.push({x:x+s*7,z:z+c*7,w,d:2,r:a,soft:16,round:0,c:WARM,k:1.5});L.push([x+s*1.2,y0+9.5,z+c*1.2,2.6,...WARM.map(v=>v*.8)])}
 // docks: [x,z,heading,how many doors,feet from door to door]
 for(const [x,z,a=0,n=3,step=14] of o.docks||[]){const s=Math.sin(a),c=Math.cos(a);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*step,X=x+c*u,Z=z-s*u;P.push({x:X+s*12,z:Z+c*12,w:8,d:10,r:a,soft:16,round:0,c:LED,k:1.05});L.push([X+s*1.5,y0+15,Z+c*1.5,3,...LED.map(v=>v*.9)])}}
 // corners: street lines [[x,z],...]. A wide pool where two of them meet, and the lamp that makes it.
 const S=o.streets||[],seen=[];for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)for(let a=1;a<S[i].length;a++)for(let b=1;b<S[j].length;b++){const [p,q,r,t]=[S[i][a-1],S[i][a],S[j][b-1],S[j][b]],dx=q[0]-p[0],dz=q[1]-p[1],ex=t[0]-r[0],ez=t[1]-r[1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-6)continue;const u=((r[0]-p[0])*ez-(r[1]-p[1])*ex)/D,v=((r[0]-p[0])*dz-(r[1]-p[1])*dx)/D;if(u<-.02||u>1.02||v<-.02||v>1.02)continue;const x=p[0]+dx*u,z=p[1]+dz*u;if(seen.some(h=>Math.hypot(h[0]-x,h[1]-z)<60))continue;seen.push([x,z]);P.push({x,z,soft:o.r||84,round:1,c:WARM,k:1.15});L.push([x+22,y0+24,z+22,7,...WARM])}
 return{pools:P,lamps:L}}
/** One picture of all light on the ground, seen from above: rgb is light, a is how closed in a spot is. area: {x0,z0,w,d}. */
/* into: a target from an earlier call that is painted over. A new one each time would never be given back. */
function pools(renderer,list,area,size=2048,anisotropy=1,into){
 const rt=into||new T.WebGLRenderTarget(size,size,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy}),scene=new T.Scene(),A=[],B=[],D=[];for(const s of list){A.push(s.x,s.z,(s.w||0)/2,(s.d||0)/2);B.push(s.r||0,s.soft||20,s.w?0:1,s.k??1);D.push(...(s.c||[1,.64,.32]),s.dark?1:0)}
 const m=cards(list.length,{iA:A,iB:B,iC:D},{uniforms:{a:{value:new T.Vector4(area.x0,area.z0,1/area.w,1/area.d)}},depthTest:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquationAlpha:T.MaxEquation,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
  vertexShader:'attribute vec4 iA,iB,iC;uniform vec4 a;varying vec2 q;flat varying vec4 vA,vB,vC;void main(){vA=iA;vB=iB;vC=iC;q=position.xy*(iA.zw+iB.y);float c=cos(iB.x),s=sin(iB.x);vec2 p=iA.xy+vec2(q.x*c+q.y*s,-q.x*s+q.y*c);gl_Position=vec4((p-a.xy)*a.zw*2.-1.,0.,1.);}',
  fragmentShader:'varying vec2 q;flat varying vec4 vA,vB,vC;void main(){float d=min(length(max(abs(q)-vA.zw,0.))/vB.y,1.),f=(vB.z>.5?exp(-d*d*5.)*(1.-d):pow(1.-d,2.4))*vB.w;gl_FragColor=vC.w>.5?vec4(0.,0.,0.,f):vec4(vC.rgb*f,0.);}'},0,'pools');
 scene.add(m);const old=renderer.getRenderTarget(),c=new T.Color(),al=renderer.getClearAlpha();renderer.getClearColor(c);renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,new T.Camera());renderer.setRenderTarget(old);renderer.setClearColor(c,al);m.geometry.dispose();m.material.dispose();rt.texture.target=rt;return rt.texture}

/* ================================================================ cars ================================================================ */
/** The lights of everything that drives: two white ones in front, two red ones behind. set() puts them on a body that somebody else draws, so no light ever drives alone. White toward you, red away from you.
    set(i, x,y,z, heading, pitch, {f,b,w,h,r}): front and back of the body from its middle, half the distance between two lights, height of the front and of the rear ones. */
function traffic(n,U){
 const m=cards(n*4,{iA:Array(n*16).fill(0),iB:Array(n*16).fill(0)},{uniforms:U,blending:T.AdditiveBlending,vertexShader:`attribute vec4 iA,iB;${NEED}varying vec2 q;varying vec4 c;
 void main(){q=position.xy;vec3 w=iA.xyz,e=normalize(cameraPosition-w);float front=step(0.,iA.w),see=clamp(dot(iB.xyz*iA.w,e)*1.4+.10,0.,1.);
  c=vec4(mix(vec3(1.5,.10,.04)*see,vec3(1.7,1.42,1.05)*(.12+1.5*see*see),front),1.);float s=mix(2.2,2.6+3.4*see*see,front);vec4 p=viewMatrix*vec4(w,1.);${SIZE}gl_Position=projectionMatrix*p;}`,fragmentShader:GLOW},5,'traffic lights'),A=m.geometry.attributes.iA,B=m.geometry.attributes.iB;A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);
 return{mesh:m,set(i,x,y,z,a,g,o){const c=Math.cos(a),s=-Math.sin(a);let k=i*4;for(const e of [1,-1])for(const b of [-1,1]){const u=e>0?o.f:-o.b;A.setXYZW(k,x+c*u-s*b*o.w,y+(e>0?o.h:o.r)+u*g,z+s*u+c*b*o.w,e);B.setXYZW(k++,c,g,s,0)}A.needsUpdate=B.needsUpdate=true}}}
/** A fan of light on the road in front of a car you drew yourself. heading: the turn about y, nose along x. */
function beams(n,U){
 // The shader gets feet along and across, not shares of a fan: those bend in the middle of each half and the edge turns into a zigzag.
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([7,0,-3,7,0,3,69,0,20,69,0,-20],3));g.setAttribute('uv',new T.Float32BufferAttribute([7,-3,7,3,69,20,69,-20],2));g.setIndex([0,1,2,0,2,3]);
 const mesh=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec2 q;varying vec3 w;void main(){q=uv;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec2 q;varying vec3 w;void main(){float f=(q.x-7.)/62.;vec2 e=vec2(f,q.y/(3.+f*17.));float a=1.-e.x;a*=a*smoothstep(0.,.08,e.x);float b=(exp(-pow((abs(e.y)-.30)*2.9,2.))+.35*exp(-e.y*e.y*3.))*smoothstep(1.,.45,abs(e.y));gl_FragColor=vec4(vec3(1.,.86,.62)*a*b*.62*exp(-length(w-cameraPosition)*.0002),1.);${END}`}),n),o=new T.Object3D();mesh.frustumCulled=false;mesh.renderOrder=4;mesh.name='headlight beams';
 return{mesh,set(i,x,y,z,heading,k=1,pitch=0){o.position.set(x,y+.5,z);o.rotation.set(0,heading,pitch,'YZX');o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.instanceMatrix.needsUpdate=true}}}

/* ================================================================ steam ================================================================ */
/** Soft puffs that rise, lean with the wind and thin out. Warm on the side that faces the west. */
function plume(list,U,per=13){
 const A=[],B=[];list.forEach(([x,y,z,s,k=1],j)=>{for(let i=0;i<per;i++){A.push(x,y,z,s);B.push((i+hash(j,3)*.9)/per,hash(i,j),hash(j,i+7),k)}});
 return cards(A.length/4,{iA:A,iB:B},{uniforms:U,vertexShader:`attribute vec4 iA,iB;uniform float uT;varying vec2 q;varying float a,sd;varying vec3 w;void main(){float f=fract(iB.x+uT*.018),s=iA.w;q=position.xy;sd=iB.y;vec3 c=iA.xyz+vec3(.62,0.,-.62)*(f*f*78.+f*20.)*s+vec3(0.,(1.-exp(-f*2.6))*30.*s,0.)+vec3(sin(iB.y*30.),cos(iB.z*30.),sin(iB.z*20.))*(1.+f*6.)*s;float r=(5.+f*25.)*s;vec4 p=viewMatrix*vec4(c,1.);p.xy+=mat2(cos(sd*6.),sin(sd*6.),-sin(sd*6.),cos(sd*6.))*position.xy*r;w=c;a=smoothstep(0.,.07,f)*pow(1.-f,1.5)*.40*iB.w;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D tN;${NEED}${AIR}varying vec2 q;varying float a,sd;varying vec3 w;void main(){float r=length(q),n=texture2D(tN,q*.13+sd).b,d=smoothstep(1.,.15,r+(.5-n)*.9)*a;if(d<.004)discard;vec3 v=normalize(w-cameraPosition);float s=dot(normalize(v.xz),normalize(uSun.xz))*.5+.5;vec3 c=mix(vec3(.19,.235,.35),vec3(.70,.45,.35),s*s*s*.75)*(.72+.6*n);gl_FragColor=vec4(airOn(c,w),d);${END}`},4,'steam')}

window.CityLight={dress,film,uniforms,hills,sky,lamps,street,spots,pools,traffic,beams,plume,finish,lens,eye,frame(U,s){U.uT.value=s},glsl:{air:AIR+PLAIN,evening:AIR,uniforms:NEED,...Object.fromEntries(['room','lit','shade'].map(k=>[k,PARTS[k]])),film:STOCK},WARM,LED};
})();
