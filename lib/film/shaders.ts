// The three shader programs, verbatim from the prototype.
// The engine prefixes every fragment shader with 'precision highp float;' when it compiles them.

export interface ShaderSource {
  vs: string;
  fs: string;
  /** Attribute names, bound to locations 0, 1, 2… in this order. */
  attrs: readonly string[];
}

const HAZE = 'vec3(.86,.82,.74)';

/** PL: the hairline threads, drawn as screen-space quads. */
export const LINES: ShaderSource = {
  vs: `attribute vec3 p0,p1;attribute vec2 cn,tt,kc;uniform mat4 PV;uniform vec2 res;uniform float wd;uniform float rev[8];varying float vT,vF,vS,vR;varying vec2 vK;
void main(){vec4 a=PV*vec4(p0,1.),b=PV*vec4(p1,1.);vK=kc;vR=rev[int(kc.x+.5)];if(a.w<.08||b.w<.08){gl_Position=vec4(2.,2.,2.,1.);return;}
vec2 d=(b.xy/b.w-a.xy/a.w)*res;d=normalize(d+vec2(1e-5,0.));vec4 c=mix(a,b,cn.x);float w=wd*(.5+1.4/(1.+c.w*.11))*(kc.y>2.5?2.3:1.)*(abs(kc.x-5.)<.5?2.6:1.);
c.xy+=vec2(-d.y,d.x)*cn.y*w/res*c.w;vT=mix(tt.x,tt.y,cn.x);vF=exp(-c.w*(abs(kc.x-5.)<.5?.02:.042));vS=cn.y;gl_Position=c;}`,
  fs: `varying float vT,vF,vS,vR;varying vec2 vK;
void main(){if(vT>vR)discard;
vec3 c=vK.y<.5?vec3(.1,.07,.05):vK.y<1.5?vec3(.08,.2,.42):vK.y<2.5?vec3(.3,.25,.19):vK.y<3.5?vec3(.74,.46,.04):vec3(.1,.07,.05);float al=(vK.y>1.5&&vK.y<2.5?.3:.92)*vF*(1.-smoothstep(.45,1.,abs(vS)));
if(vK.y>3.5){float q=1.-vT*2.;al*=q*q*.55;}
al*=1.+2.*smoothstep(.012,0.,vR-vT)*step(vR,1.5);gl_FragColor=vec4(c,min(al,1.));}`,
  attrs: ['p0', 'p1', 'cn', 'tt', 'kc'],
};

/** PM: the solids (the monolith and the dominoes). */
export const SOLIDS: ShaderSource = {
  vs: `attribute vec4 p;attribute vec2 h;uniform mat4 PV;uniform float show;uniform float ang[10];varying float vF,vH,vY;
void main(){vec3 q=p.xyz;if(h.y>-.5){if(show<.5){gl_Position=vec4(2.,2.,2.,1.);return;}float an=ang[int(h.y+.5)],c=cos(an),s=sin(an),dx=q.x-h.x,dy=q.y+2.6;q.x=h.x+dx*c+dy*s;q.y=-2.6-dx*s+dy*c;}
vec4 c=PV*vec4(q,1.);vF=exp(-c.w*.026);vH=p.w;vY=p.y;gl_Position=c;}`,
  fs: `varying float vF,vH,vY;void main(){vec3 c=vec3(.036,.032,.028)*vH+vec3(.03,.025,.02)*smoothstep(-2.6,15.,vY);gl_FragColor=vec4(mix(${HAZE},c,vF),1.);}`,
  attrs: ['p', 'h'],
};

/** PB: the background haze, one full-screen triangle. */
export const BACKGROUND: ShaderSource = {
  vs: 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,.9999,1.);}',
  fs: `varying vec2 v;uniform vec2 res;uniform float tm,hz;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float y=v.y-hz;vec3 c=y>0.?mix(vec3(.9,.86,.78),vec3(.76,.72,.65),smoothstep(0.,.6,y)):mix(vec3(.88,.84,.75),vec3(.72,.67,.58),smoothstep(0.,-.55,y));
vec2 s=(v-vec2(.7,hz+.2))*vec2(res.x/res.y,1.);c+=vec3(.1,.09,.06)*exp(-dot(s,s)/.06)+vec3(.05)*exp(-dot(s,s)/.004);
c*=1.-.32*smoothstep(.35,.9,length(v-.5));c+=(h(gl_FragCoord.xy+tm)-.5)*.035;gl_FragColor=vec4(c,1.);}`,
  attrs: ['p'],
};
