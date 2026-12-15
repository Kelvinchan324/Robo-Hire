import * as THREE from "three";

// Local model coordinates are in mm, with X forward and Z up.
export function bindGo2(root:THREE.Object3D) {
  root.scale.setScalar(.59);
  root.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(
    0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1
  ));
  root.rotateZ(.78);
  const base=root.getObjectByName("base")!;
  const legs=["FL","FR","RL","RR"].map(id=>{
    const hip=root.getObjectByName(id+"_hip")!;
    const thigh=root.getObjectByName(id+"_thigh")!;
    const calf=root.getObjectByName(id+"_calf")!;
    const offset=thigh.position.y;
    const foot=new THREE.Vector3(hip.position.x,hip.position.y+offset,22);
    return {hip,thigh,calf,foot,offset};
  });
  const inverse=new THREE.Quaternion(), delta=new THREE.Vector3();
  return (yaw:number,pitch:number)=>{
    // The camera is fixed to the chassis. Solve the three joints of each leg
    // against its original foot position after changing body orientation.
    base.position.set(0,0,337);
    base.rotation.set(0,pitch*.63,yaw*.31,"ZYX");
    inverse.copy(base.quaternion).invert();
    for(const {hip,thigh,calf,foot,offset} of legs){
      delta.copy(foot).sub(base.position).applyQuaternion(inverse).sub(hip.position);
      const {x,y,z}=delta;
      const down=Math.sqrt(Math.max(0,y*y+z*z-offset*offset));
      hip.rotation.x=Math.atan2(y,-z)-Math.atan2(offset,down);
      const half=Math.acos(Math.min(1,Math.hypot(x,down)/426));
      thigh.rotation.y=Math.atan2(-x,down)+half;
      calf.rotation.y=-2*half;
    }
  };
}
