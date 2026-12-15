// Derived from the bundled Unitree meshes. See public/mujoco/unitree_go2/LICENSE.
import fs from "node:fs";
import init from "mujoco-js";
import * as T from "three";
import {GLTFExporter} from "three/examples/jsm/exporters/GLTFExporter.js";
import {mergeVertices,toCreasedNormals} from "three/examples/jsm/utils/BufferGeometryUtils.js";
const m=await init(), F=m.FS, root="public/mujoco/unitree_go2";
F.mkdir("/assets");
for(const file of ["go2.xml",...fs.readdirSync(root+"/assets").map(n=>"assets/"+n)])
  F.writeFile("/"+file,fs.readFileSync(root+"/"+file));
const a=m.MjModel.loadFromXML("/go2.xml");
const name=i=>new TextDecoder().decode(a.names.slice(i,a.names.indexOf(0,i)));
const scene=new T.Scene(), nodes=[scene], cache=new Map();
scene.userData.license="/mujoco/unitree_go2/LICENSE";
for(let i=1;i<a.nbody;i++){
  const node=new T.Group();
  node.name=name(a.name_bodyadr[i]);
  node.position.fromArray(a.body_pos,3*i).multiplyScalar(1000);
  nodes[a.body_parentid[i]].add(node);
  nodes.push(node);
}
for(let i=0;i<a.ngeom;i++){
  if(a.geom_type[i]!==7||a.geom_group[i]!==2)continue;
  const id=a.geom_dataid[i];
  if(!cache.has(id)){
    const points=[],idx=[],weld=new Map(),lookup=[];
    for(let v=a.mesh_vertadr[id];v<a.mesh_vertadr[id]+a.mesh_vertnum[id];v++){
      const xyz=Array.from(a.mesh_vert.slice(v*3,v*3+3),x=>1000*x);
      const key=xyz.map(x=>Math.round(x/.85)).join(",");
      if(!weld.has(key)){weld.set(key,points.length/3);points.push(...xyz)}
      lookup.push(weld.get(key));
    }
    for(let f=a.mesh_faceadr[id];f<a.mesh_faceadr[id]+a.mesh_facenum[id];f++){
      const [x,y,z]=[0,1,2].map(j=>lookup[a.mesh_face[f*3+j]]);
      if(x!==y&&y!==z&&x!==z)idx.push(x,y,z);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setIndex(idx);
    cache.set(id,mergeVertices(toCreasedNormals(g,Math.PI/4),.0001));
  }
  const mat=name(a.name_matadr[a.geom_matid[i]]);
  const color={black:0x1f242b,white:0xf8f9fa,metal:0xc5cdd2,gray:0x969da7}[mat];
  const mesh=new T.Mesh(cache.get(id),new T.MeshStandardMaterial({color,metalness:mat==="metal"?.45:.08,roughness:.42}));
  mesh.position.fromArray(a.geom_pos,i*3).multiplyScalar(1000);
  const q=a.geom_quat,j=i*4;
  mesh.quaternion.set(q[j+1],q[j+2],q[j+3],q[j]);
  nodes[a.geom_bodyid[i]].add(mesh);
}
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
};
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
fs.writeFileSync("public/images/go2-hero.glb",Buffer.from(glb));
console.log(glb.byteLength,nodes.map(n=>n.name));
