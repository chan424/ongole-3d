// GLSL for the town renderer. Local frame: x east, y south, z up, in metres.
const RELIEF = `
uniform highp sampler2D u_rel; uniform vec4 u_ro; // height of the land in metres; local frame -> its picture
float ground(vec2 p){ return textureLod(u_rel,u_ro.xy+p*u_ro.zw,0.).r; }
`;
const NOISE = `
float h1(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
const LIGHT = `
uniform vec3 u_sun; uniform float u_night, u_dull; uniform vec3 u_eye; uniform vec2 u_haze;
uniform highp sampler2DShadow u_sm; uniform mat4 u_sl; uniform vec2 u_son; // on, texel size in metres
uniform mediump sampler2DArray u_mat;
float shade(vec3 p, vec3 n){
  if(u_son.x<.5||dot(n,u_sun)<=0.) return 1.;
  vec3 q=(u_sl*vec4(p+n*(u_son.y*2.2+.05),1.)).xyz; vec2 e=abs(q.xy-.5);
  if(max(e.x,e.y)>.495||q.z>.999) return 1.;
  float s=0., t=1./2048.; float a=h2(gl_FragCoord.xy)*6.28; vec2 r=vec2(cos(a),sin(a))*t*1.3;
  s+=texture(u_sm,vec3(q.xy+r,q.z)); s+=texture(u_sm,vec3(q.xy-r,q.z));
  s+=texture(u_sm,vec3(q.xy+vec2(-r.y,r.x),q.z)); s+=texture(u_sm,vec3(q.xy+vec2(r.y,-r.x),q.z)); s+=texture(u_sm,q);
  return mix(s/5.,1.,smoothstep(.42,.495,max(e.x,e.y)));
}
vec3 lits(vec3 c, vec3 n, float ao, float sh){
  float d=max(dot(n,u_sun),0.)*sh*(1.-u_dull*.85);
  // sky above, warm bounce from the ground below, sun
  vec3 day=c*(mix(vec3(.42,.37,.31),vec3(.50,.58,.70),n.z*.5+.5)*(ao*(1.+u_dull*.22))+vec3(.84,.72,.54)*d);
  day+=c*vec3(.06,.07,.09)*smoothstep(.55,.9,min(c.r,c.b))*ao; vec3 eve=c*(mix(vec3(.16,.14,.15),vec3(.18,.20,.31),n.z*.5+.5)*ao+vec3(.40,.20,.09)*d);
  return mix(day,eve,u_night);
}
vec3 lit(vec3 c, vec3 n, float ao){ return lits(c,n,ao,1.); }
vec3 mat3d(vec3 p, vec3 n, float layer, float k){ vec3 a=abs(n);
  vec2 uv=a.z>.6?p.xy:a.x>a.y?p.yz:p.xz; return texture(u_mat,vec3(uv*k,layer)).rgb*2.; }
vec3 haze(vec3 c, float dist){
  float f=1.-exp(-pow(dist*u_haze.x,1.4)); return mix(c,mix(mix(vec3(.78,.85,.91),vec3(.68,.70,.72),u_dull),vec3(.36,.27,.30),u_night),f*u_haze.y);
}`;

export const BODY_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow;
in vec3 a_pos; in vec4 a_w; in vec2 a_c; in vec4 a_n;
out vec3 v_p; out float v_s; flat out float v_b; flat out vec3 v_i; flat out vec2 v_c; flat out vec4 v_n;${RELIEF}
void main(){
  vec3 p=a_pos; v_b=ground(a_c*.1); p.z+=v_b; v_p=p; v_s=a_w.x*.01; v_i=vec3(a_w.y*.01,a_w.z*.1,a_w.w); v_c=a_c*.1; v_n=vec4(a_n.xy/127.,a_n.zw);
  if(u_shadow.z>0.) p=v_b>.3?vec3(0.):vec3(p.xy+u_shadow.xy*max(p.z,0.),0.);
  gl_Position=u_m*vec4(p,1.);
}`;
export const SHADOW_FS = `#version 300 es
precision mediump float; uniform vec4 u_col; out vec4 o; void main(){ o=u_col; }`;

export const BODY_FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform float u_size, u_lod, u_photo;
in vec3 v_p; in float v_s; flat in float v_b; flat in vec3 v_i; flat in vec2 v_c; flat in vec4 v_n; out vec4 o;
${NOISE}${LIGHT}
vec3 grade(vec3 c){ c=pow(c,vec3(.86)); float gr=clamp((c.g-c.r)*6.,0.,1.); c=mix(c,vec3(c.r*1.16,c.g*1.02,c.b*.74),gr); float g=dot(c,vec3(.3,.59,.11)); return clamp(mix(vec3(g),c,1.08)*1.05,0.,1.); }
vec3 paint(float r){
  if(u_photo<.5) return mix(vec3(.95,.94,.92),vec3(.90,.89,.87),h1(r*7.));
  float k=floor(fract(r*7.13)*14.);
  return k<2.?vec3(.90,.84,.72):k<4.?vec3(.93,.90,.82):k<6.?vec3(.78,.70,.58):k<7.?vec3(.70,.62,.52):k<8.?vec3(.88,.76,.52):k<9.?vec3(.84,.64,.46):
         k<10.?vec3(.72,.78,.62):k<11.?vec3(.70,.78,.84):k<12.?vec3(.86,.70,.64):k<13.?vec3(.82,.62,.38):vec3(.80,.74,.64);
}
float box(vec2 d, float px){ return smoothstep(px,-px,max(d.x,d.y)); }
void main(){
  float kind=v_n.z, flags=v_n.w, L=v_i.x, H=v_i.y, seed=v_i.z/65535.;
  vec3 view=u_eye-v_p; float dist=length(view); view/=dist;
  vec3 roofMean=grade(textureLod(u_tex,v_c/u_size,u_lod).rgb);
  vec3 wall=paint(seed); if(mod(flags,8.)>=4.) wall=vec3(.62,.42,.33);
  bool stone=mod(flags,16.)>=8., shed=flags>15.5; if(shed) wall=mix(vec3(.62,.60,.56),wall,.25);
  if(u_photo>.5) wall=mix(pow(wall,vec3(1.2)),wall*.55+roofMean*.5,.30);
  vec3 c, n;
  if(kind<.5){
    n=vec3(v_n.xy,0.); vec2 tg=vec2(n.y,-n.x); bool back=!gl_FrontFacing; if(back) n=-n;
    float z=v_p.z-v_b, px=max(fwidth(v_s),fwidth(z))*.75+.004, near=smoothstep(260.,60.,dist);
    float ao=mix(.55,1.,smoothstep(0.,2.6,z));
    if(px>1.15&&u_night<.01&&!stone){ vec3 r=lits(wall*.86,n,ao,1.); if(u_photo<.5) r=mix(r,wall*.93*mix(.86,1.,abs(n.y)),.6); o=vec4(haze(r,dist),1.); return; }
    float sh=shade(v_p,n);
    vec3 pl=texture(u_mat,vec3(vec2(v_s,z)*.23+seed*7.,0.)).rgb*2., pl2=texture(u_mat,vec3(vec2(v_s,z)*.071+seed*3.,6.)).rgb*2.;
    float age=h1(seed*41.); c=wall*mix(vec3(1.),pl,(.20+.36*age)*u_photo)*mix(vec3(1.),pl2,.30*u_photo);
    if(stone){ // dark hewn stone with brick dressings, as on the Jewett church
      vec2 b=vec2(v_s*1.9,z*2.6); b.x+=.5*mod(floor(b.y),2.); vec2 e=abs(fract(b)-.5); float m=smoothstep(.47,.40,max(e.x,e.y)); c=mix(vec3(.62,.58,.52),vec3(.17,.16,.16)*(.6+.9*h2(floor(b)))*mix(vec3(1.),pl,.8),m); }
    float streak=vn(vec2(v_s*2.3+seed*50.,z*.12)); c*=1.-(.05+.20*age)*smoothstep(.5,.95,streak)*smoothstep(0.,H,z);
    c*=1.-(.06+.26*age)*u_photo*smoothstep(1.5,-.4,H-z)*smoothstep(.2,.8,vn(vec2(v_s*1.9+seed*9.,z*.5))); // black mould under the parapet
    c=mix(c,vec3(.47,.385,.30)*mix(vec3(1.),pl,.6),(.18+.28*age)*u_photo*smoothstep(.95,.0,z-.55*vn(vec2(v_s*1.3,seed*40.)))); // splashed mud
    if(back||z>H){ c*=back?.80:1.; o=vec4(haze(lits(c,n,1.,sh),dist),1.); return; }
    if(shed){ // godown: piers, vents under the eaves, sheet over block walls
      float q=abs(fract(v_s/4.6)-.5)*4.6, fd=smoothstep(1.,.2,px), sheet=step(.45,h1(seed*19.))*smoothstep(-px,px,z-2.7);
      vec3 cl=mix(vec3(.55,.57,.58),mix(vec3(.45,.33,.25),vec3(.36,.47,.56),step(.7,h1(seed*3.))),step(.4,h1(seed*7.)))*pl2*(1.+.16*sin(v_s*26.)*smoothstep(.12,.02,px));
      c=mix(c,cl,sheet); float vent=box(vec2(abs(q-1.1)-.55,abs(z-H*.72)-.35),px); c=mix(c,vec3(.10,.10,.10),vent*fd*(1.-sheet)); c*=1.+.12*smoothstep(.22+px,.22,2.3-q)*(1.-sheet);
      if(mod(flags,2.)>=1.){ float dr=box(vec2(abs(v_s-L*.5)-1.9,z-min(3.6,H*.8)),px); c=mix(c,mix(vec3(.30,.36,.40),vec3(.45,.24,.18),step(.5,h1(seed*11.)))*texture(u_mat,vec3(vec2(v_s*.5,z*.62),7.)).rgb*2.,dr*fd); }
      o=vec4(haze(lits(c,n,ao,sh),dist),1.); return; }
    float floors=max(1.,floor(H/3.1+.5)), fh=H/floors, f=clamp(floor(z/fh),0.,floors-1.), fz=z-f*fh;
    float bays=max(1.,floor((L-.6)/2.9)), st=L/bays, bay=clamp(floor(v_s/st),0.,bays-1.), fx=v_s-(bay+.5)*st;
    float rnd=h1(bay*17.3+f*5.7+seed*911.), fade=smoothstep(1.1,.35,px*(1.-.45*u_night));
    bool front=mod(flags,2.)>=1., shop=mod(flags,4.)>=2.;
    // trim: many houses paint slab bands, corners and plinth in a second colour
    float tk=h1(seed*67.); vec3 trim=tk<.12?vec3(.47,.24,.20):tk<.20?vec3(.30,.40,.52):tk<.26?vec3(.33,.45,.37):tk<.34?vec3(.70,.52,.32):wall*1.14; if(stone) trim=vec3(.62,.24,.17);
    trim*=mix(vec3(1.),pl,.35); float gl0=0.; vec3 glow=vec3(0.);
    float band=smoothstep(px+.13,.13,abs(fz-.04))*step(.5,f); if(tk<.7){ band=max(band,smoothstep(px,-px,min(v_s,L-v_s)-.26)*step(.3,h1(seed*5.))); }
    c=mix(c,trim,band*.9*u_photo); c=mix(c,tk<.34?trim*.8:c*.74,smoothstep(.55+px,.55,z)*step(.35,h1(seed*61.)));
    vec3 det=c; float spec=0.;
    vec2 vt=vec2(dot(view.xy,tg),view.z)/max(dot(view.xy,n.xy),.12); // slope of the sight line into the wall
    if(L>1.8&&fade>.01){
      bool ground=f<.5&&front;
      bool glassy=shop&&f>.5&&front&&h1(seed*23.)>.62;
      if(ground&&(shop||bay==floor(bays*.5))){
        float w=shop?min(1.45,st*.5-.14):.52, t=min(shop?2.6:2.1,fh-.35), dep=shop?.35:.14;
        vec2 q=vec2(fx,fz)-vt*dep; float m=box(vec2(abs(fx)-w,max(.05-fz,fz-t)),px), in_=box(vec2(abs(q.x)-w,q.y-t),px);
        vec3 s; float open=step(.42,rnd);
        if(shop&&open>.5){ // an open front: only the dark of the room, what is sold inside is not known
          s=vec3(.14,.12,.10)*(.6+.6*fz/t); glow+=m*in_*vec3(1.,.82,.55)*.35;
        } else if(shop){ vec3 pc=rnd<.12?vec3(.22,.42,.62):rnd<.24?vec3(.62,.63,.62):rnd<.34?vec3(.20,.45,.36):vec3(.55,.24,.19);
          s=pc*texture(u_mat,vec3(vec2(v_s*.5,fz*.62),7.)).rgb*2.; }
        else { s=vec3(.34,.20,.12)*(.8+.3*step(.06,abs(q.x))*step(.05,abs(fract(q.y*1.05)-.5))); if(h1(rnd*7.)>.5) s=vec3(.24,.33,.42)*(.7+.4*step(.07,abs(fract(q.x*7.)-.5))); }
        s=mix(c*.55,s,in_); det=mix(det,s*mix(.55,1.,smoothstep(t,t-.5,fz)),m);
        if(shop){ float b=box(vec2(abs(fx)-(st*.5-.05),max(t+.10-fz,fz-min(t+.42,fh-.04))),px); det=mix(det,trim*1.04,b); // plain lintel; real names hang on their own boards
        }
      } else if(fh>2.3&&st>1.7&&(glassy||rnd>(front?.06:.40))){
        float w=glassy?st*.5-.06:h1(rnd*3.)<.25?.42:min(.70,st*.5-.35), lo=glassy?.25:w<.5?1.25:.92, hi=glassy?fh-.18:min(2.2,fh-.42), dep=glassy?.05:.17;
        float m=box(vec2(abs(fx)-w,max(lo-fz,fz-hi)),px);
        vec2 q=vec2(fx,fz)-vt*dep; float in_=box(vec2(abs(q.x)-w,max(lo-q.y,q.y-hi)),px);
        vec3 jamb=wall*(q.y>hi?.42:q.y<lo?.95:.66);
        float fr=glassy?0.:1.-box(vec2(abs(abs(q.x)-w*.5)-w*.5+.055,max(lo+.06-q.y,q.y-hi+.06)),px);
        if(glassy) fr=1.-smoothstep(0.,px+.02,abs(fract(q.y/1.05)-.5)-.47+.0)*0.-box(vec2(abs(abs(q.x)-w*.5)-w*.5+.03,-1.),px);
        vec3 r=reflect(-view,n); vec3 sky=mix(mix(vec3(.36,.38,.36),vec3(.60,.74,.88),smoothstep(-.05,.35,r.z)),vec3(.62,.66,.69),u_dull);
        sky*=.85+.3*vn(r.xz*7.+r.y*5.); float fre=.10+.75*pow(1.-max(dot(n,view),0.),3.);
        vec3 room=vec3(.075,.085,.09)+.05*h1(rnd*31.); vec2 cq=q-vt*.12; float cur=h1(rnd*57.);
        if(cur>.45&&!glassy) room=mix(room,(cur>.8?vec3(.62,.55,.42):cur>.62?vec3(.50,.30,.26):vec3(.36,.45,.52))*(.72+.28*sin(cq.x*42.)),step(cur>.7?-w*.1:w*.35,abs(cq.x))*.8);
        if(glassy) room=mix(vec3(.10,.20,.27),vec3(.16,.26,.22),step(.8,h1(seed*3.)));
        vec3 gl=mix(room,sky,glassy?.35+.5*fre:fre); spec=in_*(1.-fr)*m;
        vec3 fc=rnd<.45?vec3(.30,.19,.12):rnd<.7?vec3(.80,.80,.78):vec3(.24,.30,.34);
        if(!glassy&&h1(seed*83.)>.45&&w>.5){ float bar=smoothstep(.012+px*.5,.0,abs(fract(fx/.13)-.5)*.13-.0)+smoothstep(.014+px*.5,0.,abs(fract((fz-lo)/.42)-.5)*.42); gl=mix(gl,vec3(.12),min(1.,bar)*near*.85); }
        vec3 wd=mix(gl,fc,fr); wd=mix(jamb,wd,in_); wd*=mix(1.,.5,smoothstep(hi-.4,hi-.02,fz)*step(.1,dep));
        det=mix(det,wd,m);
        if(h1(rnd*91.)>.48) glow+=m*in_*(1.-fr)*1.15*mix(vec3(1.,.76,.42),vec3(.86,.94,1.),step(.8,h1(rnd*13.)))*(.75+.25*fz);
        if(!glassy){ // sunshade over the window and its shadow
          float s1=box(vec2(abs(fx)-w-.2,max(hi+.03-fz,fz-hi-.14)),px); det=mix(det,trim*1.02,s1);
          det*=1.-.38*(1.-u_night)*(1.-u_dull)*sh*smoothstep(-.1,.4,dot(n,u_sun))*box(vec2(abs(fx-.12)-w-.2,max(hi-.40-fz,fz-hi-.03)),.05);
          det*=1.-.28*box(vec2(abs(fx)-w*.92,max(lo-.65-fz,fz-lo)),.25)*vn(vec2(fx*9.,2.))*age; }
        if(!glassy&&front&&h1(rnd*19.)>.80){ float ac=box(vec2(abs(fx-w-.55)-.38,abs(fz-lo-.15)-.26),px); det=mix(det,vec3(.80,.80,.77)*(length(vec2(fx-w-.45,fz-lo-.15))<.2?.5:1.),ac); }
      }
      // drain pipe at one corner
      float pipe=smoothstep(.055+px,.055,abs(v_s-.42))*step(.35,h1(seed*29.)); det=mix(det,vec3(.55,.54,.50)*(.7+.4*smoothstep(-.05,.05,v_s-.42)),pipe*near);
    }
    c=mix(c*.86,det,fade);
    vec3 r=lits(c,n,ao,sh); r=mix(r,r*.45+min(glow,vec3(1.))*vec3(.92,.86,.80),u_night*fade*min(1.,max(glow.r,glow.b))); r+=u_night*(1.-fade)*vec3(.34,.23,.10)*step(.62,rnd);
    if(u_photo<.5) r=mix(r,wall*mix(vec3(.93),vec3(.30,.33,.42),u_night)*mix(.86,1.,abs(n.y))*mix(.86,1.,sh),.6);
    o=vec4(haze(r,dist),1.); return;
  }
  if(kind<1.5){
    n=vec3(0,0,1);
    if(u_photo>.5){ c=grade(texture(u_tex,v_p.xy/u_size).rgb); float nr=smoothstep(420.,60.,dist); c*=mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.17,0.)).rgb*2.,.45*nr)*mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.043,6.)).rgb*2.,.25*nr); }
    else c=wall*(.99+.03*vn(v_p.xy*1.5));
    float sh=shade(v_p,n); vec3 r=mix(c*(.58+.46*mix(sh,.62,u_dull)),c*vec3(.33,.34,.41),u_night); o=vec4(haze(r,dist),1.); return;
  }
  if(kind>3.5){ // pitched roof: country tile, cement sheet or tin
    n=vec3(v_n.xy,sqrt(max(0.,1.-dot(v_n.xy,v_n.xy)))); float nr=smoothstep(170.,25.,dist), run=dot(v_p.xy,v_n.xy)*2.;
    vec3 ph=u_photo>.5?grade(texture(u_tex,v_p.xy/u_size).rgb):vec3(.8); float red=ph.r-ph.b, r2=h1(seed*37.); bool tile=red>.15||(L<9.&&r2<.35&&u_photo>.5);
    c=mix(ph,tile?vec3(.50,.29,.20):r2<.75?vec3(.55,.53,.50):vec3(.46,.55,.62),tile?.55:.35*u_photo);
    c*=mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.13,6.)).rgb*2.,.6); c=mix(c,vec3(.38,.23,.15),(tile?0.:.55)*smoothstep(.62,.85,vn(v_p.xy*.7+seed*30.))*u_photo);
    float wave=tile?sin(v_s*31.):sin(v_s*36.); c*=1.+(tile?.22:.13)*wave*nr; if(tile) c*=1.-.30*smoothstep(.75,1.,fract(run*1.6))*nr; else c*=1.-.25*smoothstep(.96,1.,fract(run*.3))*nr;
    o=vec4(haze(lits(c,normalize(n),1.,shade(v_p,n)),dist),1.); return; }
  n=vec3(v_n.xy,0.);
  float under=1.; if(abs(v_n.x)+abs(v_n.y)<.05){ n=vec3(0,0,u_eye.z>v_p.z?1.:-1.); under=n.z>0.?1.:.62; }
  if(kind<2.5) c=wall*mat3d(v_p,n,0.,.23)*1.02; else c=u_photo<.5?vec3(.80):seed<.62?vec3(.10,.10,.11):seed<.8?vec3(.16,.33,.58):vec3(.88,.88,.85);
  o=vec4(haze(lits(c,n,under,shade(v_p,n)),dist),1.);
}`;

export const TREE_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow; uniform sampler2D u_tex; uniform float u_size,u_lod,u_photo,u_fat;${RELIEF}
in vec3 a_v; in vec4 a_t;
out vec3 v_n; out vec3 v_p; out vec3 v_o; flat out vec3 v_c; flat out float v_trunk;
float h1(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float h=a_t.z, sd=a_t.w, a=sd*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  float r=(h<2.2?h*.62:min(.8+.30*h,4.9))*(.85+.35*h1(sd*31.)); vec3 q; v_trunk=step(5.,a_v.z);
  if(v_trunk>.5){ q=vec3(a_v.xy*(.05+.018*h),(a_v.z-6.)*h*.55); v_n=vec3(a_v.xy,0.); }
  else { float b=1.+.20*sin(a_v.x*3.1+sd*40.)*sin(a_v.y*3.7+sd*23.)+.12*sin(a_v.z*5.+sd*61.);
    vec3 u=a_v*b; u.xy=R*u.xy; u.z=max(u.z,-.72); q=vec3(u.xy*r*u_fat,h*.62+u.z*h*.40*u_fat); v_n=normalize(vec3(u.xy/r,u.z/(h*.40))); }
  v_o=a_v*1.7+sd*17.; float g0=ground(a_t.xy); vec3 p=vec3(a_t.xy,g0)+q; v_p=p;
  vec3 g=mix(vec3(.15,.23,.09),vec3(.28,.34,.14),h1(sd*77.)); if(h1(sd*13.)>.9) g=vec3(.35,.36,.17);
  if(u_photo>.5) g=mix(g,textureLod(u_tex,a_t.xy/u_size,max(u_lod-1.,0.)).rgb*vec3(.95,1.12,.80),.35); else g=mix(g,vec3(.52,.68,.42),.62);
  v_c=g;
  if(u_shadow.z>0.) p=g0>.3?vec3(0.):vec3(p.xy+u_shadow.xy*p.z,0.);
  gl_Position=u_m*vec4(p,1.);
}`;
export const TREE_FS = `#version 300 es
precision highp float; in vec3 v_n; in vec3 v_p; in vec3 v_o; flat in vec3 v_c; flat in float v_trunk; out vec4 o;
uniform float u_leaf;
${NOISE}${LIGHT}
void main(){
  vec3 n=normalize(v_n), view=u_eye-v_p; float d=length(view); view/=d;
  if(v_trunk>.5){ o=vec4(haze(lit(vec3(.36,.29,.22),n,.8),d),1.); return; }
  float k=vn3(v_o*3.4+40.), k2=mix(.5,vn3(v_o*9.+90.),smoothstep(260.,60.,d));
  if(u_leaf>.5&&dot(n,view)<.42*(k*.6+k2*.7)) discard;
  vec3 c=v_c*(.55+.50*k*.6+.36*k2*.8);
  o=vec4(haze(lit(c,normalize(n+vec3(k-.5,k2-.5,.25)*.9),mix(.55,1.,n.z*.5+.5)),d),1.);
}`;

// Overlays on the land are slid towards the eye so they win over it without
// moving on screen (u_lift); decks are solid and stay put.
export const ROAD_VS = `#version 300 es
uniform mat4 u_m; uniform float u_grow, u_lift; uniform highp vec3 u_eye; in vec4 a_r; in vec4 a_d; in vec2 a_z;${RELIEF}
out vec3 v_p; out float v_s; out vec2 v_q; flat out vec3 v_k;
void main(){ float hw=a_d.z+u_grow*(a_z.y>.5?.7:1.); vec2 p=a_r.xy+a_r.zw*hw; float g0=ground(u_lift>0.?p:a_r.xy); vec3 q=vec3(p,g0+a_z.x+(u_lift>0.?min(g0,.22):-a_d.w*.02)); v_p=q; v_q=a_d.w>.5?a_r.zw*hw:vec2(a_d.y*hw,0.); v_s=a_d.x; v_k=vec3(a_d.zw,a_z.y);
  q+=(u_eye-q)*u_lift; gl_Position=u_m*vec4(q,1.); }`;
export const ROAD_FS = `#version 300 es
precision highp float; in vec3 v_p; in float v_s; in vec2 v_q; flat in vec3 v_k; out vec4 o; uniform float u_grow, u_far, u_alpha, u_lift, u_size, u_lod, u_photo; uniform sampler2D u_tex;
${NOISE}${LIGHT}
void main(){
  vec2 g2=v_p.xy; float d=length(v_q), hw=v_k.x, lane=v_k.z, dist=length(u_eye-v_p), px=fwidth(d)+.01;
  float big=vn(g2*.09), mid=vn(g2*.8), near=smoothstep(140.,20.,dist), low=smoothstep(230.,45.,dist);
  // what the photo says this street is made of
  vec3 ph=pow(textureLod(u_tex,g2/u_size,u_lod*.45).rgb,vec3(.86)); float pl=dot(ph,vec3(.3,.59,.11)); vec3 warm=mix(clamp(ph/max(pl,.05),.75,1.3),vec3(1.02,1.,.95),smoothstep(-.03,.03,ph.g-ph.r)); // but never take on the green of trees above
  vec3 dirt=vec3(.56,.48,.385)*texture(u_mat,vec3(g2*.21,3.)).rgb*2.*(.82+.3*mid); if(u_photo>.5) dirt*=mix(vec3(1.),warm,.6);
  vec3 c; float a;
  if(lane>2.5){ if(u_grow>0.) discard; a=smoothstep(0.,.05+px,hw-d)*.85; c=vec3(.04,.36,.22)*(.85+.3*mid); }
  else if(lane>1.5){ // railway: ballast, sleepers, rails
    if(u_grow>0.) discard; a=smoothstep(0.,.8,hw-d+(mid-.5)*1.1)*low; float sl=smoothstep(.22+px,.22,abs(fract(v_s/.66)-.5)*.66*1.6)*step(d,1.32), fine=smoothstep(.5,.12,fwidth(v_s));
    c=vec3(.45,.40,.36)*texture(u_mat,vec3(g2*.55,3.)).rgb*2.*(.75+.5*h2(floor(g2*9.))*near); c=mix(c,vec3(.52,.50,.47),sl*fine*.85);
    float ra=smoothstep(.05+px,.05,abs(d-.84)); c=mix(c,mix(vec3(.30,.22,.17),vec3(.62,.60,.58),step(abs(d-.84),.03)),ra); a=max(a*.95,ra*low);
  } else if(u_grow>0.){ float e=(hw+u_grow-d)/u_grow; a=smoothstep(0.,1.,e+(mid-.5)*1.1+(big-.5)*.8)*.8*low; c=dirt; }
  else {
    float rag=lane>.5?.9:.35; a=smoothstep(0.,.25+px+lane*.5,hw-d+(mid-.5)*rag+(big-.5)*rag);
    vec3 a1=texture(u_mat,vec3(g2*.31,1.)).rgb*2., a2=texture(u_mat,vec3(mat2(.8,.6,-.6,.8)*g2*.13,2.)).rgb*2.;
    if(lane>.5){ // village lane: worn cement, sand over it, two wheel tracks
      vec3 cem=vec3(.60,.565,.50)*mix(vec3(1.),texture(u_mat,vec3(g2*.19,0.)).rgb*2.,.75); if(u_photo>.5) cem*=mix(vec3(1.),warm,.45)*clamp(.45+pl*1.05,.72,1.18);
      cem*=1.-.13*smoothstep(.02,.0,abs(fract(v_s/5.)-.5)*5.)*near;
      float sand=smoothstep(.25,.75,big*.55+mid*.45+smoothstep(hw*.35,hw,d)*.45); c=mix(cem,dirt,sand*.85);
      float tr=abs(abs(d)-hw*.42); c*=1.+.07*exp(-tr*tr*6.); c*=1.-.16*smoothstep(.66,.78,vn(g2*.31+5.));
    } else {
      float g=.40+.07*big+.04*mid; c=vec3(g,g*.985,g*.95); if(u_photo>.5) c*=mix(vec3(1.),warm,.35)*clamp(.62+pl*.95,.75,1.2);
      c*=mix(vec3(1.),a1,.55+.45*near)*mix(vec3(1.),a2,.55*smoothstep(.35,.75,vn(g2*.05+9.)));
      float pt=smoothstep(.70,.72,vn(floor(g2*.22)+.5)*.6+.45*vn(g2*.6)); c=mix(c,c*.72,pt*.7);
      float tr=abs(abs(d)-hw*.48); c*=1.-.12*exp(-tr*tr*2.2)*step(2.4,hw)*step(v_k.y,.5);
      c=mix(c,dirt,mix(.75,.42,step(4.,hw))*smoothstep(hw*.55,hw,d+(mid-.5)*.8)*(.3+.8*mid));
      c*=1.-.10*smoothstep(.62,.70,big);
      if(hw>3.4&&v_k.y<.5){
        float wear=.35+.65*step(.34,mid), dash=step(fract(v_s/9.),.36)*smoothstep(.09+px,.09,d);
        dash=max(dash,smoothstep(.07+px,.07,abs(d-hw+.45))*step(4.4,hw)*.8);
        c=mix(c,vec3(.88,.87,.81),dash*wear*.8*smoothstep(400.,150.,dist));
      }
    }
    // from above the photo already shows the street: let it through
    if(u_photo>.5&&u_lift>0.&&lane<1.5) a*=mix(lane>.5?.0:.30,1.,low);
  }
  float lamp=(fract(v_s/30.)-.5)*30.; lamp=v_k.y>.5?.25:exp(-lamp*lamp/85.);
  float sh=u_lift>0.?1.:shade(v_p,vec3(0,0,1));
  vec3 r=mix(c*(.80+.42*max(u_sun.z,0.))*mix(.62,1.,sh),c*(vec3(.46,.42,.48)+vec3(1.15,.78,.40)*lamp),u_night);
  o=vec4(haze(r,dist),a*(u_lift>0.?smoothstep(u_far,u_far*.75,dist)*u_alpha:1.)); if(u_lift<=0.&&o.a<.5&&v_k.y<.5) o.a=1.; if(u_lift<=0.&&v_k.y>.5&&o.a<.5) discard; o.rgb*=u_lift>0.?o.a:1.; if(u_lift<=0.) o.a=1.;
}`;

// The land: the photo over real slopes, with soil and grass grain close by.
export const GROUND_VS = `#version 300 es
uniform mat4 u_m; uniform float u_size, u_lift; uniform highp vec3 u_eye; in vec2 a_g; out vec3 v_p;${RELIEF}
void main(){ vec2 p=a_g*u_size; vec3 q=vec3(p,ground(p)); v_p=q; q+=(u_eye-q)*u_lift; gl_Position=u_m*vec4(q,1.); }`;
export const GROUND_FS = `#version 300 es
precision highp float; in vec3 v_p; out vec4 o; uniform sampler2D u_tex; uniform float u_size, u_lift, u_photo; uniform vec2 u_reach;${RELIEF}
${NOISE}${LIGHT}
void main(){
  float dist=length(u_eye-v_p); bool land=u_lift<=0.; float a=smoothstep(u_reach.y,u_reach.x,dist);
  if(land){ if(v_p.z<.05) discard; } else if(a<=0.) discard;
  vec2 g=v_p.xy, w=vec2(vn(g*.9),vn(g*.9+50.))-.5; vec3 c=u_photo>.5?pow(texture(u_tex,(g+w*.9*smoothstep(120.,20.,dist))/u_size).rgb,vec3(.86)):mix(vec3(.90,.89,.84),vec3(.80,.85,.74),smoothstep(2.,30.,v_p.z));
  if(u_photo>.5){ float leafy=clamp((c.g-c.r)*6.,0.,1.); c=mix(c,vec3(c.r*1.16,c.g*.98,c.b*.72),leafy); }
  float gr=smoothstep(-.02,.06,c.g-max(c.r,c.b)), k=smoothstep(170.,25.,dist)*step(.5,u_photo), l=dot(c,vec3(.3,.59,.11));
  if(k>.01){
    float big=vn(g*.35)*.6+vn(g*1.3)*.4; vec3 t1=texture(u_mat,vec3(g*.27,3.)).rgb*2., t2=texture(u_mat,vec3(g*.33,4.)).rgb*2., t3=texture(u_mat,vec3(g*.36,5.)).rgb*2.;
    vec3 soil=mix(t1,t2,smoothstep(.4,.6,vn(g*.12)));
    // darks in the photo are baked shadows: lift them, keep the local colour
    vec3 base=mix(c,vec3(l)*vec3(1.05,1.,.92),.35*k)*mix(1.,clamp(.44/max(l,.12),.9,1.9),.55*k);
    vec3 gd=mix(base*soil*vec3(1.04,1.,.95),mix(vec3(dot(base,vec3(.3,.59,.11)))*vec3(1.02,1.04,.70),vec3(.31,.33,.17),.45)*t3*(.72+.6*big),gr*smoothstep(.34,.62,big+gr*.16+(vn(g*2.7)-.5)*.35)); c=mix(c,gd,.88*k);
  }
  vec3 n=vec3(0,0,1); float s=1.;
  if(land||v_p.z>.05){ float e=9.; n=normalize(vec3(ground(g-vec2(e,0.))-ground(g+vec2(e,0.)),ground(g-vec2(0.,e))-ground(g+vec2(0.,e)),2.*e)); s=shade(v_p,n);
    float dl=max(dot(n,u_sun),0.)*mix(.45,1.,s); vec3 r=mix(c*(.52+.80*dl*(1.-.5*u_dull)),c*vec3(.50,.43,.44)*(.6+.5*n.z),u_night); if(u_photo>.5&&land) r*=1.04;
    a=land?mix(smoothstep(.05,1.2,v_p.z),1.,step(1.2,v_p.z)):a*k; o=vec4(haze(r,dist)*a,a); return; }
  vec3 r=mix(c*(.80+.42*max(u_sun.z,0.)),c*vec3(.50,.43,.44),u_night); o=vec4(haze(r,dist)*a,a);
}`;

// Swept earth and grime where walls meet the ground.
export const APRON_VS = `#version 300 es
uniform mat4 u_m; uniform float u_lift; uniform highp vec3 u_eye; in vec3 a_g; out vec3 v_p; out float v_a;${RELIEF}
void main(){ v_a=a_g.z; vec3 q=vec3(a_g.xy,ground(a_g.xy)); v_p=q; q+=(u_eye-q)*u_lift; gl_Position=u_m*vec4(q,1.); }`;
export const APRON_FS = `#version 300 es
precision highp float; in vec3 v_p; in float v_a; out vec4 o; uniform sampler2D u_tex; uniform float u_size, u_lod, u_photo;
${NOISE}${LIGHT}
void main(){
  float dist=length(u_eye-v_p), m=vn(v_p.xy*1.1), far=smoothstep(420.,160.,dist); if(far<=0.) discard;
  vec3 ph=pow(textureLod(u_tex,v_p.xy/u_size,u_lod*.8).rgb,vec3(.86)); float l=dot(ph,vec3(.3,.59,.11));
  vec3 c=vec3(.55,.49,.41)*mix(vec3(1.),clamp(ph/max(l,.05),.8,1.25),.6*u_photo)*texture(u_mat,vec3(v_p.xy*.23,3.)).rgb*2.;
  float e=smoothstep(0.,.75,v_a+(m-.5)*.7), ao=1.-.42*smoothstep(.55,1.,v_a); float a=e*.85*far*mix(.5,1.,smoothstep(150.,40.,dist));
  vec3 r=mix(c*(.80+.42*max(u_sun.z,0.)),c*vec3(.50,.43,.44),u_night)*ao; o=vec4(haze(r,dist)*a,a);
}`;

// Detailed meshes: campus, poles and roofs. Instanced when a_i / a_j are.
export const PROP_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow; uniform float u_time;
in vec3 a_pos; in vec4 a_nm; in vec4 a_col; in vec4 a_i; in vec4 a_j; uniform float u_abs;${RELIEF}
out vec3 v_p, v_n, v_l; out vec4 v_c; out float v_h; flat out float v_m;
void main(){
  vec3 p=a_pos; float m=a_nm.w, ph=fract(sin(a_j.x*91.7+a_j.y*37.3)*917.)*6.28;
  if(m>9.5&&m<11.5) p.x+=sin(u_time*6.5+ph+(m-10.)*3.1416)*.34*max(0.,.86-abs(p.z-.0))*step(p.z,.9);
  if(m>10.5&&m<11.5&&p.z>.9) p.x+=0.;
  if(m>12.5&&m<13.5) p.xy+=vec2(sin(u_time*1.3+ph+p.x),cos(u_time*1.1+ph+p.y))*.05*length(p.xy);
  if(m>13.5&&m<14.5) p.y+=(sin(p.x*2.2-u_time*5.)+.4*sin(p.x*4.1-u_time*7.3))*.11;
  p*=a_j.w; float c=cos(a_i.w), s=sin(a_i.w); mat2 R=mat2(c,s,-s,c);
  v_l=a_pos; p.xy=R*p.xy; v_n=vec3(R*a_nm.xy,a_nm.z)/127.; v_h=u_abs>.5?9.:p.z; float g0=u_abs>.5?0.:ground(a_i.xy); p+=a_i.xyz; p.z+=g0; v_p=p; v_m=m;
  v_c=a_col.a<.01?vec4(a_col.rgb*a_j.rgb,1.):vec4(a_col.rgb,a_col.a);
  if(u_shadow.z>0.) p=g0>.3||(u_shadow.z>1.5&&a_i.z>.4)?vec3(0.):vec3(p.xy+u_shadow.xy*max(p.z,0.),0.);
  gl_Position=u_m*vec4(p,1.);
}`;
export const PROP_FS = `#version 300 es
precision highp float; in vec3 v_p, v_n, v_l; in vec4 v_c; in float v_h; flat in float v_m; out vec4 o; uniform float u_photo; uniform mediump sampler2DArray u_fac;
${NOISE}${LIGHT}
void main(){
  vec3 n=normalize(v_n), view=u_eye-v_p; float d=length(view); view/=d; if(dot(n,view)<0.) n=-n;
  vec3 c=v_c.rgb; float ao=mix(.6,1.,smoothstep(0.,1.2,v_h)), gloss=0., k=smoothstep(300.,40.,d);
  if(v_m>5.5&&v_m<6.5){ // balustrade: turned posts with gaps between
    vec2 tg=vec2(n.y,-n.x); float s=fract(dot(v_p.xy,tg)*3.6)-.5, z=fract(v_l.z), aa=fwidth(dot(v_p.xy,tg)*3.6);
    if(aa<.7&&abs(s)>.30+aa*.3) { if(d<420.) discard; } c*=.80+.35*(1.-abs(s)*2.); }
  if(v_m>12.5&&v_m<13.5){ // palm frond: leaflets either side of the rib
    float q=abs(fract(length(v_l.xy)*4.5)-.5); if(q>.36&&d<120.) discard; c*=.75+.5*q; }
  if(v_m==4.||v_m==7.){ float l=v_m==4.?0.:6.; c*=mix(vec3(1.),mat3d(v_p,n,l,.21),.22*k)*mix(vec3(1.),mat3d(v_p,n,6.,.05),.10);
    c*=1.-.09*smoothstep(.55,.95,vn(vec2(dot(v_p.xy,vec2(1.7,2.1)),v_p.z*.16)))*(1.-abs(n.z)); }
  if(v_m==8.) c*=mat3d(v_p.yxz,n,7.,.5);
  if(v_m==15.) c=texture(u_fac,vec3(v_c.r*255.,-v_c.g*255.,floor(v_c.b*255.+.5))).rgb*mix(.94,1.02,vn(v_p.xy*.4+v_p.z*.7)); // arches drawn once, seen from afar
  if(v_m==16.){ vec2 b=mat2(.98,.19,-.19,.98)*v_p.xy*vec2(4.,8.); b.x+=.5*mod(floor(b.y),2.); vec2 e=abs(fract(b)-.5); float w=max(fwidth(b.x),fwidth(b.y)), j=smoothstep(.44,.49,max(e.x,e.y)); c*=mix(mix(1.,.72+.5*h2(floor(b)),smoothstep(1.2,.3,w)),.62,j*smoothstep(.6,.1,w)); c*=.86+.28*vn(v_p.xy*.35); c*=mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.3,3.)).rgb*2.,.45*k); }
  if(v_m==18.){ c*=mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.31,1.)).rgb*2.,.8)*mix(vec3(1.),texture(u_mat,vec3(mat2(.8,.6,-.6,.8)*v_p.xy*.13,2.)).rgb*2.,.6); c=mix(c,c*vec3(1.28,1.18,1.04),smoothstep(.45,.8,vn(v_p.xy*.16))*.7); }
  if(v_m==17.){ c*=mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.09,6.)).rgb*2.,.8)*mix(vec3(1.),texture(u_mat,vec3(v_p.xy*.21,0.)).rgb*2.,.5); c*=1.-.30*smoothstep(.45,.75,vn(v_p.xy*.23))-.16*smoothstep(.6,.8,vn(v_p.xy*.9)); }
  float sh=shade(v_p,n);
  vec3 r=lits(c,n,ao*mix(1.,.72,step(n.z,-.5)),sh);
  if(v_m==1.||v_m==2.||v_m==5.){
    vec3 f=reflect(-view,n), sky=mix(vec3(.30,.29,.27),mix(vec3(.80,.87,.93),vec3(.30,.50,.80),smoothstep(0.,.7,f.z)),smoothstep(-.06,.08,f.z));
    sky=mix(mix(sky,vec3(.66,.69,.71),u_dull),vec3(.20,.17,.24),u_night); float fr=pow(1.-max(dot(n,view),0.),4.);
    r=mix(r,sky,v_m==2.?.22+.6*fr:v_m==5.?.35+.4*fr:.05+.45*fr);
    r+=vec3(1.,.93,.80)*pow(max(dot(f,u_sun),0.),v_m==1.?90.:220.)*sh*(1.-u_dull)*(v_m==1.?.55:1.2)*(1.-.7*u_night);
  }
  if(v_m==2.&&v_c.a<.3) r=mix(r,vec3(1.,.78,.46),u_night*step(.45,h2(floor(v_p.xy*.5)+floor(v_p.z/3.5)*7.))*.85);
  if(v_m==3.) r=mix(c,c*1.3+vec3(.25,.18,.08),u_night)*mix(.95,1.5,u_night);
  if(u_photo<.5) r=mix(r,vec3(dot(c,vec3(.33)))*mix(.95,.4,u_night)*mix(.8,1.,sh),.25);
  o=vec4(haze(r,d),1.);
}`;

// Leafy crowns: clusters of leaf cards round the canopy, for trees close by.
export const LEAF_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow; uniform sampler2D u_tex; uniform float u_size,u_lod,u_photo,u_time;${RELIEF}
in vec3 a_v; in vec4 a_t; in vec3 a_k;
out vec3 v_n, v_p; out vec2 v_q; flat out vec3 v_c;
float h1(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float h=a_t.z, sd=a_t.w, a=sd*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float r=(h<2.2?h*.62:min(.8+.30*h,4.9))*(.85+.35*h1(sd*31.));
  // several leafy heads around a tall one, as neem, rain and mango trees grow
  float L=floor(h1(a_k.z*23.+3.)*7.), e=L*1.0472+sd*21.+h1(L*5.+sd)*.7; vec3 c=L<1.?vec3(.12*sin(sd*60.),.12*cos(sd*47.),.52):vec3(vec2(cos(e),sin(e))*(.50+.16*h1(L+sd*3.)),-.30+.55*h1(L*7.+sd*9.));
  float lr=(L<1.?.56:.40+.16*h1(L*3.+sd*17.))*(.86+.28*h1(a_k.z*5.)); vec3 u=c+a_v*vec3(lr,lr,lr*.82); u.xy=R*u.xy; vec3 q=vec3(u.xy*r,h*.62+u.z*h*.40);
  vec3 av=vec3(R*a_v.xy,a_v.z), nn=normalize(av+vec3(u.xy,u.z)*.35+vec3(0.,0.,.2)), t=normalize(cross(nn,vec3(sin(a_k.z*40.),cos(a_k.z*57.),.6))), b=cross(nn,t); nn=normalize(nn+t*(h1(a_k.z*9.)-.5)*.9);
  float s=(.30+.22*h1(a_k.z*77.))*(h<2.2?r*1.5:max(r,1.3)*.92); q+=(t*a_k.x+b*a_k.y)*s; q.xy+=.03*sin(u_time*1.6+q.x*2.+sd*30.);
  v_n=normalize(av*.8+vec3(u.xy,u.z*.8+.35)); v_q=a_k.xy*.5+.5; float g0=ground(a_t.xy); vec3 p=vec3(a_t.xy,g0)+q; v_p=p;
  vec3 g=mix(vec3(.14,.21,.08),vec3(.29,.34,.13),h1(sd*77.)); if(h1(sd*13.)>.9) g=vec3(.36,.36,.17);
  if(u_photo>.5) g=mix(g,textureLod(u_tex,a_t.xy/u_size,max(u_lod-1.,0.)).rgb*vec3(.95,1.12,.80),.28); else g=mix(g,vec3(.52,.68,.42),.5);
  v_c=g*(.58+.42*smoothstep(-.7,.9,u.z)+.30*smoothstep(-.5,.8,a_v.z))*(.8+.4*h1(a_k.z*131.));
  if(u_shadow.z>0.) p=g0>.3?vec3(0.):vec3(p.xy+u_shadow.xy*p.z,0.);
  gl_Position=u_m*vec4(p,1.);
}`;
// Grass and weeds: three upright cards that cross, cut into blades.
export const WEED_VS = `#version 300 es
uniform mat4 u_m; uniform sampler2D u_tex; uniform float u_size,u_lod,u_time;${RELIEF}
in vec3 a_v; in vec4 a_t; out vec3 v_p; out vec2 v_q; flat out vec4 v_c;
float h1(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float h=a_t.z, sd=a_t.w, a=a_v.z+sd*6.283, w=(.55+.5*h1(sd*31.))*h; vec2 d=vec2(cos(a),sin(a)), lean=(vec2(h1(sd*7.),h1(sd*11.))-.5)*.5+.05*sin(u_time*1.7+a_t.x+sd*9.);
  vec3 p=vec3(a_t.xy+d*a_v.x*w+lean*a_v.y*a_v.y*h,ground(a_t.xy)+a_v.y*h-.02); v_p=p; v_q=vec2(a_v.x,a_v.y);
  vec3 t=textureLod(u_tex,a_t.xy/u_size,u_lod*.5).rgb; float g=smoothstep(-.02,.08,t.g-max(t.r,t.b));
  v_c=vec4(mix(vec3(.52,.45,.27),vec3(.29,.35,.13),clamp(g*.8+h1(sd*53.)*.45-.1,0.,1.))*(.8+.4*h1(sd*71.)),sd); gl_Position=u_m*vec4(p,1.);
}`;
export const WEED_FS = `#version 300 es
precision highp float; in vec3 v_p; in vec2 v_q; flat in vec4 v_c; out vec4 o;
${NOISE}${LIGHT}
void main(){
  float dist=length(u_eye-v_p), x=(v_q.x*.5+.5)*13.+v_q.y*v_q.y*sin(v_c.w*40.+v_q.x*3.)*1.6, i=floor(x), top=(.45+.55*h1(i*7.1+v_c.w*99.))*(1.-.55*v_q.x*v_q.x);
  float wd=.46*(1.-v_q.y/top); if(v_q.y>top||abs(fract(x)-.5)>wd) discard;
  vec3 c=v_c.rgb*(.45+.75*v_q.y)*(.8+.4*h1(i*3.3+v_c.w*17.)); o=vec4(haze(lits(c,vec3(0,0,1),.95,shade(v_p,vec3(0,0,1))),dist),1.);
}`;
export const LEAF_FS = `#version 300 es
precision highp float; in vec3 v_n, v_p; in vec2 v_q; flat in vec3 v_c; out vec4 o; uniform sampler2D u_leafs;
${NOISE}${LIGHT}
void main(){
  vec4 t=texture(u_leafs,v_q); if(t.a<.42) discard; vec3 view=u_eye-v_p; float d=length(view); view/=d; vec3 n=normalize(v_n);
  float back=pow(max(dot(-view,u_sun),0.),3.)*.5*(1.-u_night); // light through the leaves
  o=vec4(haze(lits(v_c*(t.g*1.9),n,.75+.25*n.z,mix(shade(v_p,n),1.,.35))+v_c*vec3(1.,1.1,.3)*back,d),1.);
}`;
export const LEAF_SHADOW_FS = `#version 300 es
precision mediump float; in vec2 v_q; uniform sampler2D u_leafs; uniform vec4 u_col; out vec4 o; void main(){ if(texture(u_leafs,v_q).a<.42) discard; o=u_col; }`;

// Sky with sun, haze and drifting cloud, drawn only where a sight line rises above the horizon.
export const SKY_VS = `#version 300 es
in vec2 a_g; out vec2 v_q; void main(){ v_q=a_g*2.-1.; gl_Position=vec4(v_q,.99999,1.); }`;
export const SKY_FS = `#version 300 es
precision highp float; in vec2 v_q; out vec4 o; uniform mat4 u_inv; uniform vec3 u_sun; uniform float u_night,u_dull,u_cloud,u_time;
${NOISE}
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(.8,.6,-.6,.8)*p*2.07; a*=.5; } return s; }
void main(){
  vec4 a=u_inv*vec4(v_q,-.5,1.), b=u_inv*vec4(v_q,.9,1.); vec3 d=normalize(b.xyz/b.w-a.xyz/a.w); if(d.z<-.004) discard;
  float z=max(d.z,0.), s=max(dot(d,u_sun),0.);
  vec3 c=mix(vec3(.84,.86,.88),vec3(.28,.50,.78),pow(smoothstep(0.,.62,z),.55)); c+=vec3(.40,.28,.12)*pow(s,8.)*.55+vec3(1.,.9,.68)*pow(s,900.)*2.;
  c=mix(c,mix(vec3(.72,.74,.76),vec3(.52,.56,.61),smoothstep(0.,.5,z)),u_dull);
  vec3 e=mix(vec3(.72,.40,.26),vec3(.07,.10,.22),pow(smoothstep(0.,.42,z),.5)); e=mix(e,vec3(1.,.55,.28),pow(s,5.)*.5);
  vec2 sp=d.xy/(z+.35)*160.; e+=step(.9975,h2(floor(sp)))*smoothstep(.2,.6,z)*.8*(1.-u_cloud);
  vec2 p=d.xy/(z+.10)*1.1+u_time*.004; float f=fbm(p*1.3+3.), m=smoothstep(.72-.42*u_cloud,.92-.30*u_cloud,f+.10*vn(p*6.));
  float lt=m<.01?.5:clamp(.5+(f-fbm(p*1.3+3.+u_sun.xy*.16))*3.2,0.,1.); vec3 cl=mix(mix(vec3(.66,.70,.76),vec3(1.,.99,.96),lt),vec3(.56,.58,.61),u_dull*.7);
  m*=smoothstep(.015,.16,z); c=mix(c,cl,m*.9); e=mix(e,mix(vec3(.16,.14,.22),vec3(.72,.42,.32),lt*.7),m*.7);
  o=vec4(mix(c,e,u_night),1.);
}`;

// Name boards of real shops and offices.
export const BOARD_VS = `#version 300 es
uniform mat4 u_m; in vec3 a_pos; in vec2 a_uv; in vec2 a_n; out vec2 v_q; out vec3 v_p; flat out vec3 v_n;
void main(){ v_q=a_uv; v_p=a_pos; v_n=vec3(a_n,0.); gl_Position=u_m*vec4(a_pos,1.); }`;
export const BOARD_FS = `#version 300 es
precision highp float; in vec2 v_q; in vec3 v_p; flat in vec3 v_n; out vec4 o; uniform sampler2D u_tex;
${NOISE}${LIGHT}
void main(){ vec3 c=texture(u_tex,v_q).rgb, n=v_n; float d=length(u_eye-v_p); vec3 r=lits(c,n,1.,shade(v_p,n)); r=mix(r,c*1.05,u_night*.85); o=vec4(haze(r,d),1.); }`;
