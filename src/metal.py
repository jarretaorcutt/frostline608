"""Makes the real metal of the menu: copper pipe, brass sight glasses, gauges and rings, drawn once by the site's own 3D materials and saved as small pictures in assets/menu.

Serve the site folder, then run:  python src/metal.py http://127.0.0.1:8111/ [name ...]
Needs Playwright for Python, Chrome and Pillow. The page only needs the pictures, never this file.

Everything is built in inches at its true size and seen straight on. One inch is 24 pixels on the page. The light comes from the upper left in all of them, so the pieces fit together:
main.webp    1 1/8 inch copper, lying down. The left edge meets the right edge, so it repeats
riser.webp   1/2 inch copper, standing up. It repeats too
tee.webp     the main with a branch going down, brazed
suction.webp the insulated suction line
glass.webp   a brass sight glass in five states side by side: empty, next, here, done, weak
dial.webp    a gauge without its needle. The green arc starts at 72 percent, which is 18 right out of 25
needle.webp  the needle on its own, pointing straight up
ring.webp    a brass ring to look through
union.webp   a brass union on the half inch line, for the pipe that stands up on a phone
"""
import base64
import io
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'menu'

JS = r'''
({name,scale})=>{
 const T=THREE,k=Rig.skin,PI=Math.PI,IN=1/12;
 // the site's own metals, polished: seen from this close their grain would look like rust
 const CU=['copper',{color:'#f0a276',rough:.19,grain:[5,.0035,.08,.10],dirt:[0,.03,0,0]}],BR=['brass',{color:'#e6bd64',rough:.2,grain:[8,.006,.06,.06],dirt:[0,.03,0,0]}];
 const M=window.__metal||(window.__metal=(()=>{
  const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.06;r.setClearColor(0,0);
  // the room the metal mirrors: a long soft light above and to the left, a cool edge on the right, a dark floor
  const s=new T.Scene;s.background=new T.Color('#33291f');
  for(const [c,i,x,y,z,w,h] of [['#fff4e6',14,-3,8,5,16,2.4],['#fff4e6',12,-9,2,5,2.2,12],['#bfe2f5',1.7,9,1,1.5,1.3,12],['#fff0e0',.55,0,1,10,3,3],['#a87a5c',2,0,-7,3,20,5],['#ffd9b0',1.2,2,-4,8,10,.8]]){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  const pm=new T.PMREMGenerator(r),env=pm.fromScene(s,.02).texture;return{r,env}})());
 const scene=new T.Scene;scene.environment=M.env;scene.environmentIntensity=.95;
 const sun=new T.DirectionalLight('#fff1dd',2.1);sun.position.set(-3,5,6);scene.add(sun);const cool=new T.DirectionalLight('#8fdcff',.7);cool.position.set(6,-1,3);scene.add(cool);
 const paint=(c,o={})=>new T.MeshBasicMaterial({color:c,transparent:true,toneMapped:false,...o});
 /** A flat picture drawn on a round face. */
 const face=(size,draw)=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.translate(size/2,size/2);draw(g,size/2);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const put=g=>{scene.add(g);return g},donut=(r,t)=>new T.TorusGeometry(r,t,14,72).rotateX(PI/2),braze=()=>k(BR,{color:'#e9d6a2'});
 let w=0,h=0;   // in page pixels
 const gear=f=>put(Rig.gear(f,{fuse:false}));
 const glare=(R,z,x=0,y=0)=>{const t=face(256,(g,R0)=>{g.beginPath();g.arc(0,0,R0*.94,0,7);g.clip();let a=g.createLinearGradient(-R0*.6,-R0,R0*.2,R0*.3);a.addColorStop(0,'rgba(255,255,255,.62)');a.addColorStop(.5,'rgba(255,255,255,.10)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.beginPath();g.ellipse(-R0*.18,-R0*.42,R0*.74,R0*.42,-.42,0,7);g.fill();
   a=g.createRadialGradient(R0*.42,R0*.5,0,R0*.42,R0*.5,R0*.42);a.addColorStop(0,'rgba(190,235,255,.30)');a.addColorStop(1,'rgba(190,235,255,0)');g.fillStyle=a;g.fillRect(-R0,-R0,2*R0,2*R0)});
  const m=new T.Mesh(new T.CircleGeometry(R*IN,48),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false}));m.position.set(x*IN,y*IN,z*IN);put(m)};
 if(name==='main'){w=384;h=40;gear(g=>g.add(Rig.form.cyl(.5625,20,{bevel:0,seg:64}),CU,0,0,0,[0,0,PI/2]))}
 if(name==='riser'){w=24;h=192;gear(g=>g.add(Rig.form.cyl(.25,12,{bevel:0,seg:40}),CU,0,0,0))}
 if(name==='suction'){w=384;h=40;gear(g=>g.add(Rig.form.cyl(.62,20,{bevel:0,seg:64}),'foam',0,0,0,[0,0,PI/2]))}
 if(name==='tee'){w=72;h=60;gear(g=>{const F=Rig.form,out=(L,r)=>F.lathe([[0,L/2],[r-.03,L/2,.02],[r,L/2-.06,.02],[r,-L/2+.06,.02],[r-.03,-L/2,.02],[0,-L/2]],{seg:64});
   g.add(F.cyl(.5625,5,{bevel:0,seg:64}),CU,0,.35,0,[0,0,PI/2]);g.add(out(2.05,.635),CU,0,.35,0,[0,0,PI/2]);
   g.add(F.cyl(.25,3,{bevel:0,seg:40}),CU,0,-1.2,0);g.add(F.lathe([[0,.5],[.62,.42,.2],[.34,.02,.12],[.325,-.5,.03],[0,-.5]],{seg:48}),CU,0,-.42,0);
   const ring=(x,y,r,rot)=>g.add(donut(r,.045),braze(),x,y,0,rot);ring(-1.03,.35,.585,[0,0,PI/2]);ring(1.03,.35,.585,[0,0,PI/2]);ring(0,-.93,.275,[0,0,0])})}
 if(name==='union'){w=40;h=36;gear(g=>{const F=Rig.form,nut=(y,r,l)=>g.add(F.lathe([[0,l/2],[r-.09,l/2,.03],[r,l/2-.09,.02],[r,-l/2+.09,.02],[r-.09,-l/2,.03],[0,-l/2]],{seg:6}),BR,0,y,0,[0,PI/6,0]);
  g.add(F.cyl(.25,3,{bevel:0,seg:40}),CU,0,0,0);nut(.2,.66,.5);nut(-.27,.58,.34);g.add(F.cyl(.42,1.24,{seg:40,bevel:.05}),BR,0,0,0)})}
 if(name==='glass'||name==='ring'){
  const n=name==='glass'?5:1,cell=name==='glass'?44:108,R=name==='glass'?.72:1.98;w=cell*n;h=cell;
  const liquids=[['#0c1a24','#16303f','#0a141c'],['#12303f','#2b6379','#0d2230'],['#bff7ff','#54e6fa','#1899b8'],['#0f5a56','#23a08d','#07302f'],['#7a4a14','#d99a38','#3a2107']];
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*cell/24;
   gear(g=>{const F=Rig.form,wall=name==='glass'?.2:.2;
    g.add(F.lathe([[R-wall,0,.02],[R-wall,.42,.05],[R-wall*.55,.5,.07],[R,.38,.08],[R,-.2,.05],[R-wall,-.2,.02],[R-wall,0,.02]],{seg:96}),BR,x,0,0,[PI/2,0,0]);
});
   if(name!=='glass')continue;
   const r=R-.2,[a,b,c]=liquids[i],t=face(256,(g,r0)=>{let q=g.createRadialGradient(-r0*.25,-r0*.35,r0*.05,0,0,r0);q.addColorStop(0,b);q.addColorStop(.55,a);q.addColorStop(1,c);g.fillStyle=q;g.beginPath();g.arc(0,0,r0,0,7);g.fill();
     g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=r0*.16;g.beginPath();g.arc(0,0,r0*.96,0,7);g.stroke();
     if(i===2){q=g.createRadialGradient(0,0,0,0,0,r0*.9);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.5,'rgba(210,250,255,.55)');q.addColorStop(1,'rgba(90,230,250,0)');g.fillStyle=q;g.fillRect(-r0,-r0,2*r0,2*r0)}
     if(i===3){// the dry spot of a moisture indicator: green
      q=g.createRadialGradient(-r0*.12,-r0*.16,0,0,0,r0*.52);q.addColorStop(0,'#b9ffd9');q.addColorStop(.45,'#4fe39c');q.addColorStop(1,'#1c9f68');g.fillStyle=q;g.beginPath();g.arc(0,0,r0*.52,0,7);g.fill();g.strokeStyle='rgba(3,40,28,.75)';g.lineWidth=r0*.06;g.stroke()}
     if(i===4){// bubbles in the liquid, and the spot gone yellow
      q=g.createRadialGradient(-r0*.1,-r0*.14,0,0,0,r0*.44);q.addColorStop(0,'#fff6c4');q.addColorStop(.5,'#ffd454');q.addColorStop(1,'#d9971f');g.fillStyle=q;g.beginPath();g.arc(0,0,r0*.44,0,7);g.fill();
      for(const [bx,by,br] of [[-.58,.3,.17],[-.34,.62,.13],[.02,.72,.11],[.4,.55,.18],[.66,.18,.13],[.55,-.32,.10],[-.66,-.14,.10],[.2,-.68,.09],[-.3,-.62,.08]]){q=g.createRadialGradient((bx-br*.35)*r0,(by-br*.4)*r0,0,bx*r0,by*r0,br*r0);q.addColorStop(0,'rgba(255,255,255,.98)');q.addColorStop(.35,'rgba(255,240,205,.45)');q.addColorStop(.82,'rgba(255,228,170,.30)');q.addColorStop(1,'rgba(255,250,235,.95)');g.fillStyle=q;g.beginPath();g.arc(bx*r0,by*r0,br*r0,0,7);g.fill()}}});
   const m=new T.Mesh(new T.CircleGeometry(r*IN,64),new T.MeshBasicMaterial({map:t,toneMapped:false}));m.position.set(x*IN,0,.05*IN);put(m);glare(r,.3,x,0)}}
 if(name==='dial'){w=h=188;const R=3.72;
  gear(g=>{const F=Rig.form;g.add(F.lathe([[R-.42,.1,.02],[R-.42,.62,.06],[R-.26,.8,.1],[R,.55,.16],[R,-.3,.1],[R-.42,-.3,.02],[R-.42,.1,.02]],{seg:128}),BR,0,0,0,[PI/2,0,0])});
  const r=R-.4,t=face(1024,(g,r0)=>{let q=g.createRadialGradient(-r0*.2,-r0*.3,r0*.1,0,0,r0);q.addColorStop(0,'#ffffff');q.addColorStop(.7,'#eef2f3');q.addColorStop(1,'#b9c4ca');g.fillStyle=q;g.beginPath();g.arc(0,0,r0,0,7);g.fill();
    const at=f=>(-225+270*f)*PI/180,arc=(a,b,c,lw,rr)=>{g.strokeStyle=c;g.lineWidth=r0*lw;g.beginPath();g.arc(0,0,r0*rr,at(a),at(b));g.stroke()};
    arc(0,.72,'#d5dde1',.085,.80);arc(.72,1,'#23a86c',.085,.80);
    g.strokeStyle='#16232c';for(let i=0;i<=50;i++){const f=i/50,a=at(f),big=i%10===0,mid=i%5===0;g.lineWidth=r0*(big?.020:mid?.013:.007);g.beginPath();g.moveTo(Math.cos(a)*r0*.90,Math.sin(a)*r0*.90);g.lineTo(Math.cos(a)*r0*(big?.73:mid?.78:.83),Math.sin(a)*r0*(big?.73:mid?.78:.83));g.stroke()}
    g.fillStyle='#16232c';g.font=`700 ${r0*.155}px "Schibsted Grotesk",Arial`;g.textAlign='center';g.textBaseline='middle';for(let i=0;i<=5;i++){const a=at(i/5);g.fillText(String(i*20),Math.cos(a)*r0*.575,Math.sin(a)*r0*.575)}
    g.font=`600 ${r0*.13}px Arial`;g.fillStyle='#4a5b66';g.fillText('%',0,r0*.60);
    q=g.createRadialGradient(0,0,r0*.86,0,0,r0);q.addColorStop(0,'rgba(0,10,18,0)');q.addColorStop(1,'rgba(0,10,18,.55)');g.fillStyle=q;g.beginPath();g.arc(0,0,r0,0,7);g.fill()});
  const m=new T.Mesh(new T.CircleGeometry(r*IN,96),new T.MeshBasicMaterial({map:t,toneMapped:false}));m.position.set(0,0,.12*IN);put(m)}
 if(name==='shine'){w=h=188;glare(3.3,.3)}
 if(name==='needle'){w=h=188;const s=new T.Shape;s.moveTo(-.075,-.95);s.lineTo(.075,-.95);s.lineTo(.055,1.1);s.lineTo(0,2.55);s.lineTo(-.055,1.1);s.closePath();
  const dark=new T.MeshStandardMaterial({color:'#c8221b',roughness:.35,metalness:.1}),g=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2}),m=new T.Mesh(g,dark);m.scale.setScalar(IN);m.position.z=.3*IN;put(m);gear(g=>g.lathe(BR,[[0,.5],[.3,.44,.08],[.36,.2,.06],[.36,0]],0,0,.2,{rot:[PI/2,0,0]}))}
 const cam=new T.OrthographicCamera(-w/48*IN,w/48*IN,h/48*IN,-h/48*IN,.01,10);cam.position.z=3;
 M.r.setPixelRatio(1);M.r.setSize(w*scale,h*scale,false);M.r.render(scene,cam);const url=M.r.domElement.toDataURL('image/png');
 return{url,w,h}}
'''

# name: how many picture pixels to one page pixel, and the WebP quality
PIECES = {'main': (2, 82), 'riser': (3, 82), 'suction': (2, 74), 'tee': (3, 84), 'glass': (3, 86), 'dial': (2, 84), 'needle': (2, 86), 'shine': (1, 80), 'ring': (3, 84), 'union': (3, 84)}


def seamless(im, across):
    """Blend the last fifth of a pipe into its start, so it repeats without a line."""
    im = im if across else im.transpose(Image.ROTATE_90)
    n = im.width // 6
    keep = im.crop((0, 0, im.width - n, im.height))
    tail = im.crop((im.width - n, 0, im.width, im.height))
    ramp = Image.linear_gradient('L').rotate(90).resize((n, im.height))   # dark on the left
    keep.paste(Image.composite(keep.crop((0, 0, n, im.height)), tail, ramp), (0, 0))
    return keep if across else keep.transpose(Image.ROTATE_270)


def main():
    words = [a for a in sys.argv[1:] if not a.startswith('--')]
    base = next((w for w in words if '://' in w), 'http://127.0.0.1:8111/')
    names = [w for w in words if '://' not in w] or list(PIECES)
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        page = browser.new_page()
        page.on('pageerror', lambda e: print('page error:', str(e)[:300]))
        page.goto(base + 'map.html')   # any light page will do
        for script in ('vendor/three.js', 'rig/skin.js', 'rig/form.js'):
            page.add_script_tag(url=base + script)
        page.evaluate("document.fonts.load('700 20px \"Schibsted Grotesk\"')")
        for name in names:
            scale, quality = PIECES[name]
            got = page.evaluate(JS, {'name': name, 'scale': 4})
            im = Image.open(io.BytesIO(base64.b64decode(got['url'].split(',')[1]))).convert('RGBA')
            im = im.resize((got['w'] * scale, got['h'] * scale), Image.LANCZOS)
            if name in ('main', 'suction', 'riser'):
                im = seamless(im, name != 'riser')
            im.save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6, alpha_quality=90)
            print(name, im.size, f'{(OUT / (name + ".webp")).stat().st_size / 1024:.1f} KB', flush=True)
        browser.close()


if __name__ == '__main__':
    main()
