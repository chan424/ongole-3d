// GLSL for the town renderer. Local frame: x east, y south, z up, in metres.
const NOISE = `
float h1(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
const LIGHT = `
uniform vec3 u_sun; uniform float u_night; uniform vec3 u_eye; uniform vec2 u_haze;
vec3 lit(vec3 c, vec3 n, float ao){
  float d=max(dot(n,u_sun),0.);
  vec3 day=c*(mix(vec3(.42,.44,.48),vec3(.58,.63,.72),n.z*.5+.5)*ao+vec3(.60,.55,.46)*d);
  vec3 eve=c*(mix(vec3(.13,.13,.17),vec3(.20,.22,.33),n.z*.5+.5)*ao+vec3(.42,.21,.09)*d);
  return mix(day,eve,u_night);
}
vec3 haze(vec3 c, float dist){
  float f=1.-exp(-pow(dist*u_haze.x,1.4)); return mix(c,mix(vec3(.80,.86,.90),vec3(.36,.27,.30),u_night),f*u_haze.y);
}`;

export const BODY_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow;
in vec3 a_pos; in vec4 a_w; in vec2 a_c; in vec4 a_n;
out vec3 v_p; out float v_s; flat out vec3 v_i; flat out vec2 v_c; flat out vec4 v_n;
void main(){
  vec3 p=a_pos; v_p=p; v_s=a_w.x*.01; v_i=vec3(a_w.y*.01,a_w.z*.1,a_w.w); v_c=a_c*.1; v_n=vec4(a_n.xy/127.,a_n.zw);
  if(u_shadow.z>0.) p=vec3(p.xy+u_shadow.xy*p.z,0.);
  gl_Position=u_m*vec4(p,1.);
}`;
export const SHADOW_FS = `#version 300 es
precision mediump float; uniform vec4 u_col; out vec4 o; void main(){ o=u_col; }`;

export const BODY_FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform float u_size, u_lod, u_photo;
in vec3 v_p; in float v_s; flat in vec3 v_i; flat in vec2 v_c; flat in vec4 v_n; out vec4 o;
${NOISE}${LIGHT}
vec3 grade(vec3 c){ c=pow(c,vec3(.86)); float g=dot(c,vec3(.3,.59,.11)); return clamp(mix(vec3(g),c,1.08)*1.05,0.,1.); }
vec3 paint(float r){
  if(u_photo<.5) return mix(vec3(.95,.94,.92),vec3(.90,.89,.87),h1(r*7.));
  float k=floor(r*12.);
  return k<3.?vec3(.90,.85,.74):k<4.?vec3(.93,.92,.90):k<5.?vec3(.86,.84,.80):k<6.?vec3(.91,.78,.55):k<7.?vec3(.85,.66,.55):k<8.?vec3(.74,.81,.76):
         k<9.?vec3(.73,.80,.86):k<10.?vec3(.88,.76,.76):k<11.?vec3(.78,.75,.71):vec3(.93,.86,.68);
}
float box(vec2 d, float px){ return smoothstep(px,-px,max(d.x,d.y)); }
void main(){
  float kind=v_n.z, flags=v_n.w, L=v_i.x, H=v_i.y, seed=v_i.z/65535.;
  vec3 view=u_eye-v_p; float dist=length(view); view/=dist;
  vec3 roofMean=grade(textureLod(u_tex,v_c/u_size,u_lod).rgb);
  vec3 wall=paint(seed); if(mod(flags,8.)>=4.) wall=vec3(.80,.55,.42);
  if(u_photo>.5) wall=mix(pow(wall,vec3(1.25)),wall*.55+roofMean*.5,.26);
  vec3 c, n;
  if(kind<.5){
    n=vec3(v_n.xy,0.); bool back=!gl_FrontFacing; if(back) n=-n;
    float z=v_p.z, px=max(fwidth(v_s),fwidth(z))*.75+.004;
    float ao=mix(.62,1.,smoothstep(0.,3.2,z));
    c=wall*(.95+.08*vn(vec2(v_s*.7,z*.5)+seed*90.));
    float streak=vn(vec2(v_s*2.3+seed*50.,z*.12)); c*=1.-.09*smoothstep(.55,.95,streak)*smoothstep(0.,H,z);
    if(back||z>H){ c*=back?.80:1.03; o=vec4(haze(lit(c,n,1.),dist),1.); return; }
    float floors=max(1.,floor(H/3.1+.5)), fh=H/floors, f=min(floor(z/fh),floors-1.), fz=z-f*fh;
    float bays=max(1.,floor((L-.6)/2.9)), st=L/bays, bay=clamp(floor(v_s/st),0.,bays-1.), fx=v_s-(bay+.5)*st;
    float rnd=h1(bay*17.3+f*5.7+seed*911.), fade=smoothstep(1.1,.35,px*(1.-.45*u_night));
    bool front=mod(flags,2.)>=1., shop=mod(flags,4.)>=2.;
    vec3 glow=vec3(0.);
    // slab line and plinth
    float slab=smoothstep(px+.09,.09,abs(fz-.02))*step(.5,f); c=mix(c,c*1.07,slab); 
    c=mix(c,c*.70,smoothstep(.45+px,.45,z));
    vec3 det=c;
    if(L>1.8){
      bool ground=f<.5&&front;
      if(ground&&(shop||bay==floor(bays*.5))){
        float w=shop?min(1.35,st*.5-.18):.55, t=min(shop?2.55:2.15,fh-.35);
        float m=box(vec2(abs(fx)-w,max(.06-fz,fz-t)),px);
        vec3 s=rnd<.22?vec3(.22,.42,.62):rnd<.45?vec3(.62,.63,.62):rnd<.62?vec3(.20,.45,.36):rnd<.78?vec3(.66,.28,.22):vec3(.20,.17,.15);
        if(shop) s*=rnd<.78?.82+.18*smoothstep(.2,.6,abs(fract(fz*7.)-.5)*2.):1.; else s=vec3(.40,.26,.17);
        s*=mix(1.,.60,smoothstep(t-.45,t,fz));
        det=mix(det,s,m); if(shop&&rnd>.5) glow+=m*vec3(1.,.80,.50)*.9;
        if(shop){ float b=box(vec2(abs(fx)-(st*.5-.06),max(t+.08-fz,fz-min(t+.75,fh-.05))),px);
          float q=h1(rnd*77.); vec3 sg=q<.25?vec3(.82,.16,.14):q<.5?vec3(.95,.76,.16):q<.7?vec3(.12,.30,.62):q<.85?vec3(.93,.93,.90):vec3(.10,.46,.30);
          float tx=step(.42,vn(vec2(fx*7.+rnd*40.,fz*3.)))*box(vec2(abs(fx)-(st*.5-.35),abs(fz-(t+.41))-.13),px);
          sg=mix(sg,q>.7&&q<.85?vec3(.15):vec3(.97),tx*.8); det=mix(det,sg,b); glow+=b*sg*.55; }
      } else if(fh>2.3&&st>1.7&&rnd>(front?.06:.42)){
        float w=min(.66,st*.5-.35), lo=.95, hi=min(2.2,fh-.42), m=box(vec2(abs(fx)-w,max(lo-fz,fz-hi)),px);
        float in_=box(vec2(abs(fx)-w+.07,max(lo+.07-fz,fz-hi+.07)),px)*smoothstep(0.,px,abs(fx)-.025);
        vec3 r=reflect(-view,n); vec3 sky=mix(vec3(.42,.47,.48),vec3(.62,.76,.88),smoothstep(-.1,.5,r.z));
        float fr=.18+.62*pow(1.-max(dot(n,view),0.),3.);
        vec3 gl=mix(vec3(.13,.17,.19)+.10*h1(rnd*31.),sky,fr); if(h1(rnd*57.)>.72) gl=mix(gl,vec3(.80,.74,.64),.55);
        vec3 fc=rnd<.35?vec3(.36,.25,.18):rnd<.7?vec3(.88,.88,.86):vec3(.30,.33,.35);
        gl*=mix(1.,.52,smoothstep(hi-.42,hi-.03,fz)); fc*=mix(1.,.62,smoothstep(hi-.25,hi,fz));
        det=mix(det,fc,m); det=mix(det,gl,in_);
        if(h1(rnd*91.)>.48) glow+=in_*1.15*mix(vec3(1.,.76,.42),vec3(.86,.94,1.),step(.8,h1(rnd*13.)))*(.75+.25*fz);
        // sunshade ("chajja") over the window and its shadow
        float sh=box(vec2(abs(fx)-w-.18,max(hi+.03-fz,fz-hi-.15)),px); det=mix(det,wall*1.10,sh);
        det*=1.-.22*box(vec2(abs(fx)-w-.18,max(hi-.42-fz,fz-hi-.03)),.08)*(1.-in_);
      }
    }
    c=mix(c*.90,det,fade);
    vec3 r=lit(c,n,ao); r=mix(r,r*.45+min(glow,vec3(1.))*vec3(.92,.86,.80),u_night*fade*min(1.,max(glow.r,glow.b))); r+=u_night*(1.-fade)*vec3(.34,.23,.10)*step(.62,rnd);
    if(u_photo<.5) r=mix(r,wall*mix(vec3(.93),vec3(.30,.33,.42),u_night)*mix(.86,1.,abs(n.y)),.6);
    o=vec4(haze(r,dist),1.); return;
  }
  if(kind<1.5){
    n=vec3(0,0,1);
    if(u_photo>.5){ c=grade(texture(u_tex,v_p.xy/u_size).rgb); c*=.97+.06*vn(v_p.xy*2.2); }
    else c=wall*(.99+.03*vn(v_p.xy*1.5));
    vec3 r=mix(c*(.86+.18*max(u_sun.z,0.)),c*vec3(.33,.34,.41),u_night); o=vec4(haze(r,dist),1.); return;
  }
  n=vec3(v_n.xy,0.);
  float under=1.; if(abs(v_n.x)+abs(v_n.y)<.05){ n=vec3(0,0,u_eye.z>v_p.z?1.:-1.); under=n.z>0.?1.:.62; }
  if(kind<2.5) c=wall*1.02; else c=u_photo<.5?vec3(.80):seed<.62?vec3(.10,.10,.11):seed<.8?vec3(.16,.33,.58):vec3(.88,.88,.85);
  o=vec4(haze(lit(c,n,under),dist),1.);
}`;

export const TREE_VS = `#version 300 es
uniform mat4 u_m; uniform vec3 u_shadow; uniform sampler2D u_tex; uniform float u_size,u_lod,u_photo;
in vec3 a_v; in vec4 a_t;
out vec3 v_n; out vec3 v_p; out vec3 v_o; flat out vec3 v_c; flat out float v_trunk;
float h1(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float h=a_t.z, sd=a_t.w, a=sd*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  float r=min(.9+.33*h,5.6)*(.85+.35*h1(sd*31.)); vec3 q; v_trunk=step(5.,a_v.z);
  if(v_trunk>.5){ q=vec3(a_v.xy*(.05+.018*h),(a_v.z-6.)*h*.55); v_n=vec3(a_v.xy,0.); }
  else { float b=1.+.20*sin(a_v.x*3.1+sd*40.)*sin(a_v.y*3.7+sd*23.)+.12*sin(a_v.z*5.+sd*61.);
    vec3 u=a_v*b; u.xy=R*u.xy; u.z=max(u.z,-.72); q=vec3(u.xy*r,h*.62+u.z*h*.40); v_n=normalize(vec3(u.xy/r,u.z/(h*.40))); }
  v_o=a_v*1.7+sd*17.; vec3 p=vec3(a_t.xy,0.)+q; v_p=p;
  vec3 g=mix(vec3(.20,.31,.11),vec3(.33,.42,.16),h1(sd*77.)); if(h1(sd*13.)>.9) g=vec3(.40,.42,.18);
  if(u_photo>.5) g=mix(g,textureLod(u_tex,a_t.xy/u_size,max(u_lod-1.,0.)).rgb*vec3(.95,1.12,.80),.35); else g=mix(g,vec3(.52,.68,.42),.62);
  v_c=g;
  if(u_shadow.z>0.) p=vec3(p.xy+u_shadow.xy*p.z,0.);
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
  vec3 c=v_c*(.62+.55*k*.6+.40*k2*.8);
  o=vec4(haze(lit(c,normalize(n+vec3(k-.5,k2-.5,.25)*.9),mix(.55,1.,n.z*.5+.5)),d),1.);
}`;

export const ROAD_VS = `#version 300 es
uniform mat4 u_m; uniform float u_grow; in vec4 a_r; in vec4 a_d;
out vec2 v_p; out float v_s; out vec2 v_q; flat out vec2 v_k;
void main(){ float hw=a_d.z+u_grow; vec2 p=a_r.xy+a_r.zw*hw; v_p=p; v_q=a_d.w>.5?a_r.zw*hw:vec2(a_d.y*hw,0.); v_s=a_d.x; v_k=vec2(a_d.z,a_d.w);
  gl_Position=u_m*vec4(p,0.,1.); }`;
export const ROAD_FS = `#version 300 es
precision highp float; in vec2 v_p; in float v_s; in vec2 v_q; flat in vec2 v_k; out vec4 o; uniform float u_grow, u_far, u_alpha;
${NOISE}${LIGHT}
void main(){
  float d=length(v_q), hw=v_k.x, dist=length(u_eye-vec3(v_p,0.)), px=fwidth(d)+.01;
  float big=vn(v_p*.09), mid=vn(v_p*.8), fin=mix(.5,vn(mat2(.8,.6,-.6,.8)*v_p*17.)*.5+vn(mat2(.6,-.8,.8,.6)*v_p*41.)*.5,smoothstep(26.,5.,dist));
  vec3 c; float a;
  if(u_grow>0.){ float e=(hw+u_grow-d)/u_grow; a=smoothstep(0.,1.,e+(mid-.5)*.9)*.85; c=vec3(.60,.53,.43)*(.84+.18*mid+.14*fin); }
  else {
    a=smoothstep(0.,.22+px,hw-d+(mid-.5)*.30);
    float g=.37+.05*big+.035*mid+.05*(fin-.5); c=vec3(g,g*.995,g*.985);
    c=mix(c,vec3(.52,.47,.40),.42*smoothstep(hw*.55,hw,d)*(.4+.6*mid));
    c*=1.-.10*smoothstep(.62,.70,big);
    if(hw>3.4&&v_k.y<.5){
      float wear=.55+.45*step(.30,mid), dash=step(fract(v_s/9.),.36)*smoothstep(.09+px,.09,d);
      c=mix(c,vec3(.90,.89,.84),dash*wear*.85*smoothstep(400.,150.,dist));
    }
  }
  float lamp=(fract(v_s/30.)-.5)*30.; lamp=v_k.y>.5?.25:exp(-lamp*lamp/85.);
  vec3 r=mix(c*(.80+.42*max(u_sun.z,0.)),c*(vec3(.46,.42,.48)+vec3(1.15,.78,.40)*lamp),u_night);
  o=vec4(haze(r,dist),a*smoothstep(u_far,u_far*.75,dist)*u_alpha); o.rgb*=o.a;
}`;

// Close to the ground the photo runs out of detail: add soil and grass grain.
export const GROUND_VS = `#version 300 es
uniform mat4 u_m; uniform float u_size; in vec2 a_g; out vec2 v_p;
void main(){ v_p=a_g*u_size; gl_Position=u_m*vec4(v_p,0.,1.); }`;
export const GROUND_FS = `#version 300 es
precision highp float; in vec2 v_p; out vec4 o; uniform sampler2D u_tex; uniform float u_size;
${NOISE}${LIGHT}
void main(){
  float dist=length(u_eye-vec3(v_p,0.)), a=smoothstep(190.,60.,dist); if(a<=0.) discard;
  vec2 w=vec2(vn(v_p*.9),vn(v_p*.9+50.))-.5; vec3 c=pow(texture(u_tex,(v_p+w*1.6)/u_size).rgb,vec3(.84));
  float g=smoothstep(-.02,.06,c.g-max(c.r,c.b)), near=smoothstep(30.,5.,dist), mid=smoothstep(90.,25.,dist);
  float big=vn(v_p*.35)*.6+vn(v_p*1.3)*.4, fine=mix(.5,vn(mat2(.8,.6,-.6,.8)*v_p*6.),mid), tiny=mix(.5,vn(mat2(.6,-.8,.8,.6)*v_p*27.),near);
  vec3 soil=vec3(.58,.49,.38), grass=vec3(.36,.42,.20); c=mix(c,mix(soil,grass,g*smoothstep(.35,.6,big)),.42);
  c*=.62+.26*big+.26*fine+.24*tiny; c=mix(c,vec3(.72,.66,.58),step(.86,tiny)*near*.35);
  vec3 r=mix(c*(.80+.42*max(u_sun.z,0.)),c*vec3(.50,.43,.44),u_night); o=vec4(haze(r,dist)*a,a);
}`;
