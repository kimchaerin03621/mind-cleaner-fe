import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function PlaneModel({ foldState, paperColor, handPos, initPos, flyDelay = 0 }) {
  const rootRef = useRef();
  const leftGroupRef = useRef();   
  const rightGroupRef = useRef();  
  const leftWingRef = useRef();    
  const rightWingRef = useRef();   

  const { viewport } = useThree();

  const shapes = useMemo(() => {
    const scale = 0.5; 
    const lb = new THREE.Shape();
    lb.moveTo(0, 15 * scale); lb.lineTo(-2 * scale, -15 * scale); lb.lineTo(0, -15 * scale); lb.lineTo(0, 15 * scale);
    const rb = new THREE.Shape();
    rb.moveTo(0, 15 * scale); rb.lineTo(0, -15 * scale); rb.lineTo(2 * scale, -15 * scale); rb.lineTo(0, 15 * scale);
    const lw = new THREE.Shape();
    lw.moveTo(0, 15 * scale); lw.lineTo(-11 * scale, -15 * scale); lw.lineTo(-2 * scale, -15 * scale); lw.lineTo(0, 15 * scale);
    const rw = new THREE.Shape();
    rw.moveTo(0, 15 * scale); rw.lineTo(2 * scale, -15 * scale); rw.lineTo(11 * scale, -15 * scale); rw.lineTo(0, 15 * scale);
    return { lb, rb, lw, rw, scale };
  }, []);

  const paperMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({ 
      color: paperColor || '#ffffff', 
      side: THREE.DoubleSide,
      roughness: 1.0,  
      metalness: 0.0,
    });
  }, [paperColor]);

  const targetRots = useRef({
    leftY: 0, rightY: 0,
    leftWingRot: 0, rightWingRot: 0,
    flyRootY: 0, flyRootZ: 0, 
    flyPos: initPos ? new THREE.Vector3(...initPos) : new THREE.Vector3(0, 0, 0)
  });

  const timeRef = useRef(0);

  const actualDelay = useMemo(() => {
    // 혼자 날아갈 때는 즉시(0) 출발.
    // 바구니에서 여러 대가 날아갈 때(initPos 존재 시)는 무작위로 "그룹(티어)"을 배정
    // 0초, 0.2초, 0.4초, 0.6초, 0.8초 등 특정한 이산(discrete) 시간대에 여러 비행기가 묶이도록 하여 2~3대씩 동시 발사 연출
    if (initPos) {
      const tier = Math.floor(Math.random() * 5); // 0단계부터 4단계까지
      return tier * 0.25; // 0, 0.25, 0.5, 0.75, 1.0 초 중 하나 배정
    }
    return 0;
  }, [initPos]);

  useEffect(() => {
    if (foldState === 'FLAT') {
      targetRots.current = {
        leftY: 0, rightY: 0,
        leftWingRot: 0, rightWingRot: 0, 
        flyRootY: 0, flyRootZ: 0, flyPos: new THREE.Vector3(0, 0, 0)
      };
    } else {
      // 그 외의 모든 상태(SCATTERED, FLYING 포함)에서는 무조건 비행기 형태로 접혀있어야 함
      targetRots.current.leftY = Math.PI / 2 - 0.1; 
      targetRots.current.rightY = -Math.PI / 2 + 0.1;
      targetRots.current.leftWingRot = Math.PI / 2 + 0.3;
      targetRots.current.rightWingRot = -Math.PI / 2 - 0.3;

      if (foldState === 'FOLDING' || foldState === 'FOLDED' || foldState === 'SCATTERED') {
        // SCATTERED 렌더링 시에는 자신의 고정된 위치를 유지
        if (initPos) {
           targetRots.current.flyPos = new THREE.Vector3(...initPos);
        }
      } else if (foldState === 'FLYING' || foldState === 'FLYING_ALL') {
        // 우다다닥 무작위로 흩어지게 설정 (스캐터 상태일 경우 더 큰 변동 폭)
        const startX = initPos ? initPos[0] : 0;
        const randX = initPos ? (Math.random() - 0.5) * 60 : 10;
        const randY = initPos ? (Math.random() - 0.5) * 20 : 0;
        const randZRot = initPos ? -0.8 + (Math.random() - 0.5) * 0.6 : -0.8;
        
        targetRots.current.flyPos = new THREE.Vector3(startX + randX, 40 + randY, -100); 
        targetRots.current.flyRootZ = randZRot; 
        targetRots.current.flySpeed = 4.0 + Math.random() * 3.0; // 4.0 ~ 7.0 속도 랜덤
        timeRef.current = 0; // 시작 시간 초기화
      }
    }
  }, [foldState, initPos]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const foldSpeed = 2.5; 
    
    if (leftGroupRef.current && rightGroupRef.current) {
      leftGroupRef.current.rotation.y = THREE.MathUtils.lerp(leftGroupRef.current.rotation.y, targetRots.current.leftY, dt * foldSpeed);
      rightGroupRef.current.rotation.y = THREE.MathUtils.lerp(rightGroupRef.current.rotation.y, targetRots.current.rightY, dt * foldSpeed);
    }
    
    if (leftWingRef.current && rightWingRef.current) {
      leftWingRef.current.rotation.y = THREE.MathUtils.lerp(leftWingRef.current.rotation.y, -targetRots.current.leftWingRot, dt * foldSpeed);
      rightWingRef.current.rotation.y = THREE.MathUtils.lerp(rightWingRef.current.rotation.y, -targetRots.current.rightWingRot, dt * foldSpeed);
    }

    if (rootRef.current) {
      if (foldState === 'FLYING' || foldState === 'FLYING_ALL') {
        timeRef.current += dt;
        // 딜레이 적용: 비행기들이 서로 다른 시점에 출발하게 함 (우다다닥 효과)
        if (timeRef.current > actualDelay) {
          const p = rootRef.current.position;
          const speed = targetRots.current.flySpeed || 5.0;
          p.lerp(targetRots.current.flyPos, dt * speed);
          rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRots.current.flyRootZ, dt * (speed * 0.8));
        }
      } else {
        // 드래깅 구현 (FOLDED 이며 initPos가 없는 액티브 비행기만 손을 따라다님)
        if (foldState === 'FOLDED' && !initPos && handPos) {
          // 화면 좌표를 R3F Viewport 좌표로 변환
          const x = (handPos.x / window.innerWidth) * viewport.width - viewport.width / 2;
          const y = -(handPos.y / window.innerHeight) * viewport.height + viewport.height / 2;
          
          targetRots.current.flyPos.set(x, y, 0);
          rootRef.current.position.lerp(targetRots.current.flyPos, dt * 10.0);
        } else if (initPos) {
           // SCATTERED 된 놈들
          rootRef.current.position.lerp(targetRots.current.flyPos, dt * foldSpeed);
        } else {
          // 기본 중앙
          rootRef.current.position.lerp(new THREE.Vector3(0,0,0), dt * foldSpeed);
        }
        rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, 0, dt * foldSpeed);
      }
    }
  });

  return (
    <group ref={rootRef} position={initPos || [0,0,0]} visible={foldState !== 'FLAT' || initPos != null}>
      {/* 둥둥 떠다니는 애니메이션 (옵션) */}
      <group position-y={initPos ? Math.sin(Date.now()/500)*0.5 : 0}>
        {/* 왼쪽 파트 */}
        <group ref={leftGroupRef}>
          <mesh geometry={new THREE.ShapeGeometry(shapes.lb)} material={paperMaterial} castShadow receiveShadow />
          <group ref={leftWingRef}>
            <mesh geometry={new THREE.ShapeGeometry(shapes.lw)} material={paperMaterial} castShadow receiveShadow />
          </group>
        </group>
        
        {/* 오른쪽 파트 */}
        <group ref={rightGroupRef}>
          <mesh geometry={new THREE.ShapeGeometry(shapes.rb)} material={paperMaterial} castShadow receiveShadow />
          <group ref={rightWingRef}>
            <mesh geometry={new THREE.ShapeGeometry(shapes.rw)} material={paperMaterial} castShadow receiveShadow />
          </group>
        </group>
      </group>
    </group>
  );
}
