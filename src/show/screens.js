// Video walls: a live camera picture of the performer, or moving pictures made in the shader (stars, fire, sky, moon, plain light).
import * as THREE from 'three';
import { U } from '../core/rig.js';
export const SHOTS = { live: 0, stars: 1, fire: 2, moon: 3, sky: 4, light: 5, bars: 6 };
export function screenMat({ live = null, mode = 'live', k = 1, round = false, cell = 220 } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uL: { value: live }, uMode: { value: SHOTS[mode] }, uK: { value: k }, uA: { value: new THREE.Color(1, 0.5, 0.15) }, uB: { value: new THREE.Color(1, 0.8, 0.6) }, uDark: { value: 0 }, uCell: { value: cell }, uRound: { value: round ? 1 : 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp sampler3D;varying vec2 vU;uniform sampler2D uL;uniform sampler3D uNoise;uniform float uT,uK,uDark,uPulse,uCell,uRound,uBeat;uniform int uMode;uniform vec3 uA,uB;
float n2(vec2 p,float z){return textureLod(uNoise,vec3(p,z),0.).r;}float fb(vec2 p,float z){return n2(p,z)*.55+n2(p*2.1+.3,z*1.3)*.28+n2(p*4.3+.7,z*1.7)*.17;}float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
void main(){vec2 q=vU-.5;if(uRound>.5&&length(q)>.5)discard;vec3 c;
if(uMode==0){vec3 s=textureLod(uL,vU,0.).rgb;float l=dot(s,vec3(.3,.6,.1));l=pow(clamp(l*2.4,0.,1.3),.8);c=mix(uA*.03,mix(uA,uB,smoothstep(.35,1.1,l)),l)*1.25;c*=.9+.1*sin(vU.y*900.);}
else if(uMode==1){vec2 p=vU*60.,i=floor(p);float s=step(.94,h(i))*smoothstep(.4,.0,length(fract(p)-.5));c=vec3(.7,.8,1.)*s*(.5+.5*sin(uT*2.+h(i)*40.))*2.+uA*pow(fb(vU*.5+uT*.004,.2),3.)*1.8;}
else if(uMode==2){float f=fb(vec2(vU.x*1.1,vU.y*.8-uT*.22),uT*.06);f=smoothstep(.25,.8,f*1.5-vU.y*.35);c=mix(vec3(.25,.01,0.),vec3(1.6,.5,.08),f)*f*1.6+vec3(1.5,1.,.4)*smoothstep(.75,1.,f);}
else if(uMode==3){vec2 p=q*2.5;float r=length(p);float m=smoothstep(1.,.97,r);float cr=smoothstep(.3,.68,fb(p*.42+.4,.4))*.7+.5*n2(p*1.9,.2);c=vec3(.95,.93,.88)*(.22+1.1*cr)*m*(.35+.65*smoothstep(-.6,.9,p.x*.6+p.y*.5))+vec3(.5,.6,.8)*.25*exp(-max(r-1.,0.)*5.);}
else if(uMode==4){float f=fb(vU*vec2(.8,.5)+vec2(uT*.006,0.),uT*.008);c=mix(uA*.10,uB*.9,smoothstep(.35,.75,f));}
else if(uMode==5){c=uB*(.25+.9*uPulse);}
else{float b=step(h(vec2(floor(vU.x*36.),floor(uBeat))),.35+.4*uPulse)*step(vU.y,.2+.8*h(vec2(floor(vU.x*36.),floor(uBeat*2.))));c=uB*b;}
vec2 px=abs(fract(vU*uCell)-.5);c*=.72+.5*step(max(px.x,px.y),.4);gl_FragColor=vec4(c*uK*(1.-uDark),1.);}` }); return m;
}
