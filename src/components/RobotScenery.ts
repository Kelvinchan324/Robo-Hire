import * as THREE from "three";

export const venues = [
  ["studio","Studio","攝影棚"], ["park","Park","公園"],
  ["warehouse","Warehouse","倉庫"], ["court","Basketball court","籃球場"]
] as const;
export type Venue = typeof venues[number][0];

export function venueScenery() {
  const root = new THREE.Group();
  const palettes = {
    park: [0xbde5ff,0x87b97a], warehouse: [0xbac6cf,0x919da6], court: [0xd8e8f7,0xd7a473]
  };
  for (const id of ["park","warehouse","court"] as const) {
    const group = new THREE.Group();
    group.name = id;
    root.add(group);
    const blocks: [number,number,number,number,number,number,number][] = [];
    function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number) {
      blocks.push([x,y,z,w,h,d,c]);
    }
    if (id === "park") {
      box(0,.001,0,4,.002,42,0xd4c5ae);
      for (const side of [-1,1]) for (let i=-4;i<=4;i++) {
        const x = side*(6+Math.cos(i*3)), z = i*4;
        box(x,1,z,.32,2,.32,0x84573c);
        box(x,2.5,z,2,2,2,i%2?0x388566:0x589747);
        box(x,3.6,z,1.4,1,1.4,0x79af58);
        if (i%2) {
          box(3*side,.46,z,.48,.09,1.8,0xa46134);
          box(3.22*side,.75,z,.08,.45,1.8,0xb77548);
          for(const dz of [-.65,.65]) box(3*side,.22,z+dz,.38,.44,.08,0x354553);
        }
      }
    } else if (id === "warehouse") {
      for (const s of [-1,1]) {
        box(s*2,.002,0,.09,.003,40,0xffbc24);
        for(let i=-5;i<=5;i++) {
          box(s*4,2,i*2,.12,4,.12,0x244c73);
          if(i===5) continue;
          for(let j=0;j<3;j++) {
            box(s*4,j*1.25+.1,i*2+1,1,.14,2,0xf37021);
            box(s*4,j*1.25+.66,i*2+1,.9,.97,1.6,(i+j)%2?0xb48763:0xd4b589);
          }
        }
      }
      box(0,3,-11,20,6,.2,0x788897);
    } else {
      for(let i=-55;i<=55;i++) box(i*.25,.001,0,.006,.002,15,0xbf895c);
      box(0,.003,0,.05,.003,15,0xffffff);
      const circle = new THREE.Mesh(new THREE.RingGeometry(1.75,1.8,80),new THREE.MeshBasicMaterial({color:0xffffff}));
      circle.rotation.x=-Math.PI/2;
      circle.position.y=.005;
      group.add(circle);
      for(const s of [-1,1]) {
        box(0,.003,s*7.5,28,.003,.05,0xffffff);
        box(s*11,.003,0,5.8,.003,4.9,0x3976b4);
        box(s*14,1.6,0,.2,3.2,.2,0x234566);
        box(s*13.9,3.4,0,.1,1.05,1.8,0xffffff);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(.23,.018,8,32),new THREE.MeshStandardMaterial({color:0xff491b}));
        hoop.position.set(s*13.6,3.05,0);
        hoop.rotation.x=Math.PI/2;
        group.add(hoop);
      }
    }
    const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),blocks.length);
    blocks.forEach(([x,y,z,w,h,d,c],i)=>{
      batch.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      batch.setColorAt(i,new THREE.Color(c));
    });
    batch.receiveShadow=true;
    group.add(batch);
  }
  return {root,palettes};
}
