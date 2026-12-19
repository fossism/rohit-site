import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Kind = 'hatchback' | 'sedan';
type Ring = [height: number, rear: number, nose: number, halfWidth: number, radius: number];
const templates = new Map<Kind, THREE.Group>();
const paints = new Map<number, THREE.MeshStandardMaterial>();
const trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56 });
const glass = new THREE.MeshStandardMaterial({ color: 0x203342, roughness: .19, metalness: .35 });
const shade = new THREE.MeshBasicMaterial({ color: 0x17131a, transparent: true, opacity: .13, depthWrite: false });

// Rounded horizontal sections, wound clockwise as viewed from above.
function loft(rows: Ring[]) {
  const xyz: number[] = [], indices: number[] = [];
  const count = 20;
  for (const [y, rear, front, w, r] of rows) {
    const base = xyz.length / 3;
    for (let q = 0; q < 4; q++) {
      for (let i = 0; i <= 4; i++) {
        const a = (q + i / 4) * Math.PI / 2;
        xyz.push((q === 0 || q === 3 ? front - r : rear + r) + r * Math.cos(a),
          y, (q < 2 ? w - r : r - w) + r * Math.sin(a));
      }
    }
    if (base) for (let i = 0; i < count; i++) {
      const a = base + i, b = base + (i + 1) % count;
      indices.push(a - count, a, b, a - count, b, b - count);
    }
  }
  const top = xyz.length / 3 - count;
  for (let i = 1; i < count - 1; i++) indices.push(0, i, i + 1, top, top + i + 1, top + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function makeTemplate(kind: Kind) {
  // Swift-style upright tail versus the longer boot and lower roof of a Dzire.
  const hatch = kind === 'hatchback';
  const l = hatch ? 1.93 : 2, h = hatch ? 1.49 : 1.42;
  const back = hatch ? -1.78 : -1.47, roof = hatch ? -1.43 : -.91;
  const group = new THREE.Group();
  const paint: THREE.BufferGeometry[] = [], details: THREE.BufferGeometry[] = [];
  function part(g: THREE.BufferGeometry, color?: number) {
    g.deleteAttribute('uv');
    if (color === undefined) { paint.push(g); return; }
    const c = new THREE.Color(color);
    const rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    details.push(g);
  }
  function box(x:number,y:number,z:number,dx:number,dy:number,dz:number,c?:number,angle=0) {
    part(new THREE.BoxGeometry(dx,dy,dz).rotateZ(angle).translate(x,y,z),c);
  }
  const black = 0x14191e, silver = 0xc5cbd0, white = 0xf6f3df;
  part(loft([
    [.19,-l+.13,l-.13,.75,.25],[.26,-l+.035,l-.04,.824,.26],
    [.43,-l,l,.848,.27],[.69,-l+.025,l-.025,.855,.27],
    [.795,-l+.07,l-.095,.841,.29],[.86,-l+.12,l-.29,.815,.3],
    [.925,-l+.22,1.07,.786,.23],[.948,back+.12,.88,.74,.2],
  ]));
  group.add(new THREE.Mesh(loft([
    [.915,back,.995,.79,.19],[.99,back+.045,.916,.776,.18],
    [h-.07,roof-.04,.385,.661,.15],[h,roof,.31,.63,.15],
  ]),glass));
  part(loft([[h-.045,roof-.075,.385,.676,.165],[h+.009,roof-.02,.32,.65,.19],
    [h+.052,roof+.095,.21,.546,.21],[h+.065,roof+.26,.08,.39,.17]]));
  for (const s of [-1,1]) {
    // Pillars rake longitudinally and lean inward with the glass.
    for (const [x,u,width,c] of [[back+.14,roof+.12,hatch?.24:.19,undefined],
      [-.24,-.32,.105,black],[.85,.235,.09,undefined]] as const) {
      const d = h-.96;
      part(new THREE.BoxGeometry(width,Math.hypot(d,u-x,.13)+.045,.052)
        .rotateX(-s*Math.atan2(.13,Math.hypot(d,u-x))).rotateZ(-Math.atan2(u-x,d))
        .translate((x+u)/2,.93+d/2,s*.726),c);
    }
    box(-.19,.927,s*.791,2.12,.022,.022,silver);
    box(0,.248,s*.823,1.83,.055,.037,black);
    for (const x of [-.24,.815,-.86]) box(x,.594,s*.851,.012,.49,.01,0x394046);
    for (const x of [-.81,-.094]) box(x,.787,s*.849,.156,.031,.034,silver);
    box(.715,.986,s*.831,.107,.052,.18,black);
    part(new THREE.SphereGeometry(1,10,6).scale(.121,.066,.089).translate(.69,1.035,s*.929));
    box(.607,1.035,s*.934,.018,.077,.122,0x566976);
    for (const x of [-1.225,1.225]) {
      function disc(r:number,z:number,t:number,c:number) {
        part(new THREE.CylinderGeometry(r,r,t,24).rotateX(Math.PI/2).translate(x,.307,s*z),c);
      }
      part(new THREE.CylinderGeometry(.349,.349,.04,16,1,false,-Math.PI/2,Math.PI)
        .rotateX(Math.PI/2).rotateZ(Math.PI).translate(x,.307,s*.838),0x24272a);
      disc(.307,.788,.19,0x101215);
      disc(.211,.885,.009,silver);
      disc(.184,.891,.008,0x41474d);
      for (let i=0;i<4;i++) box(x,.307,s*.899,.375,.036,.013,silver,i*Math.PI/4);
      disc(.055,.909,.012,0x979fa6);
    }
    for (const end of [-1,1]) {
      const lamp = end===1 ? 0xddebfa : 0xb91f25;
      part(new THREE.SphereGeometry(1,12,6).scale(.076,.084,.235)
        .rotateY(end*s*.29).translate(end*(l-.087),.709,s*.566),lamp);
      box(end*(l-.041),.69,s*.47,.039,.029,.121,end===1?0xffb340:white);
    }
    box(l-.01,.414,s*.578,.038,.103,.194,black);
    box(l+.011,.418,s*.578,.012,.044,.098,white);
  }
  box(l-.011,.55,0,.047,.272,.755,black);
  for (const y of [.46,.52,.58,.646]) box(l+.015,y,0,.012,.014,.728,y>.63?silver:0x394047);
  box(-l,.622,0,.035,.024,.83,silver);
  for (const e of [-1,1]) {
    box(e*(l+.022),.49,0,.026,.113,.426,white);
    box(e*(l+.037),.49,-.19,.006,.103,.034,0x245799);
    for (let i=-4;i<=4;i++) box(e*(l+.038),.49,i*.036+.014,.006,.055,.018,black);
  }
  const shell = new THREE.Mesh(mergeGeometries(paint),trim);
  shell.name = 'paint';
  group.add(shell,new THREE.Mesh(mergeGeometries(details),trim));
  for (const mesh of group.children) mesh.castShadow = true;
  for (const k of [1,.84]) group.add(new THREE.Mesh(new THREE.CircleGeometry(1,32)
    .rotateX(-Math.PI/2).scale(l*k,1,.934*k).translate(0,.009,0),shade));
  return group;
}

export function buildCampusCar(kind: Kind, color: number): THREE.Group {
  if (!templates.has(kind)) templates.set(kind,makeTemplate(kind));
  if (!paints.has(color)) paints.set(color,new THREE.MeshStandardMaterial({color,metalness:.27,roughness:.32}));
  const car = templates.get(kind)!.clone();
  (car.getObjectByName('paint') as THREE.Mesh).material = paints.get(color)!;
  return car;
}