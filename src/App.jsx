import { useState, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, OrthographicCamera, ContactShadows } from '@react-three/drei'
import HandTracker from './HandTracker'
import CustomCursor from './CustomCursor'
import PlaneModel from './PlaneModel'
import ArsenalDock from './ArsenalDock'
import WeatherOverlay from './WeatherOverlay'
import './App.css'

const PAPER_COLORS = ['#ffffff', '#ffcdd2', '#fff9c4', '#c8e6c9', '#bbdefb'];

const BACKGROUNDS = [
  '/backgrounds/meadow_bg.png',
  '/backgrounds/river_bg.png',
  '/backgrounds/rooftop_bg.png',
  '/backgrounds/mountain_bg.png'
];

const WEATHERS = ['맑음', '흐림', '비', '눈'];

export default function App() {
  const [foldState, setFoldState] = useState('FLAT') 
  const [worryText, setWorryText] = useState('') 
  const [paperColor, setPaperColor] = useState(PAPER_COLORS[0])
  const [bgIndex, setBgIndex] = useState(0)
  const [weatherIndex, setWeatherIndex] = useState(0)
  const [collectedPlanes, setCollectedPlanes] = useState([]) 
  const [handPos, setHandPos] = useState(null)
  
  const containerRef = useRef(null)
  const dockRef = useRef(null)
  const foldStateRef = useRef(foldState)

  useEffect(() => {
    foldStateRef.current = foldState;
  }, [foldState]);

  useEffect(() => {
    const handleHandMove = (e) => {
      const { x, y, isFist } = e.detail;
      
      const currentFoldState = foldStateRef.current;
      
      // 드래그 중(FOLDED)일 때만 위치 상태 업데이트 (입력 프레임드랍 방지)
      if (currentFoldState === 'FOLDED') {
        setHandPos({ x, y });
      }
      
      let isHoveringPaper = false;
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          isHoveringPaper = true;
        }
      }

      if (currentFoldState === 'FLAT' && isHoveringPaper && isFist) {
        setFoldState('FOLDING');
        foldStateRef.current = 'FOLDING';
      }
      else if (currentFoldState === 'FOLDED' && !isFist) {
        let isOnDock = false;
        const dockEl = document.querySelector('.arsenal-dock-container');
        if (dockEl) {
           const dRect = dockEl.getBoundingClientRect();
           if (x >= dRect.left - 20 && x <= dRect.right + 20 && y >= dRect.top - 20 && y <= dRect.bottom + 20) {
             isOnDock = true;
           }
        }

        if (isOnDock) {
           setCollectedPlanes(arr => [...arr, { 
             id: Date.now(), 
             color: paperColor,
             initPos: [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20, Math.random() * 5] 
           }]);
           setWorryText('');
           setFoldState('FLAT');
           foldStateRef.current = 'FLAT';
        } else {
           setFoldState('FLYING');
           foldStateRef.current = 'FLYING';
        }
      }
      else if (currentFoldState === 'SCATTERED' && isFist) {
        window.scatterFistDetected = true;
      }
      else if (currentFoldState === 'SCATTERED' && !isFist && window.scatterFistDetected) {
         window.scatterFistDetected = false;
         setFoldState('FLYING_ALL');
         foldStateRef.current = 'FLYING_ALL';
      }
    };

    window.addEventListener('hand-move', handleHandMove);
    return () => window.removeEventListener('hand-move', handleHandMove);
  }, [paperColor]); // paperColor dependency need for gathering latest color

  // 자동 상태 전환 효과
  useEffect(() => {
    if (foldState === 'FOLDING') {
      const timer = setTimeout(() => setFoldState('FOLDED'), 1000);
      return () => clearTimeout(timer);
    }
    
    if (foldState === 'FLYING') {
      const timer = setTimeout(() => {
        setFoldState('FLAT');
        setWorryText('');
      }, 3000);
      return () => clearTimeout(timer);
    }

    if (foldState === 'FLYING_ALL') {
      const timer = setTimeout(() => {
        setCollectedPlanes([]);
        setFoldState('FLAT');
        setWorryText('');
      }, 4000); // 전부 날아가고 비워짐
      return () => clearTimeout(timer);
    }
  }, [foldState]);

  const handleFlyAll = () => {
     setFoldState('SCATTERED');
  };

  return (
    <div 
      className="app-container"
      style={{ backgroundImage: `url(${BACKGROUNDS[bgIndex]})`, backgroundSize: 'cover', backgroundPosition: 'center', transition: 'background-image 0.5s ease-in-out' }}
    >
      <WeatherOverlay weather={WEATHERS[weatherIndex]} />
      
      <div className="bg-toggle-container">
        <button 
          className="bg-toggle-btn" 
          onClick={() => setWeatherIndex((prev) => (prev + 1) % WEATHERS.length)}
        >
          날씨 전환: {WEATHERS[weatherIndex]} {weatherIndex===0?'☀️':weatherIndex===1?'☁️':weatherIndex===2?'🌧️':'❄️'}
        </button>
        <button 
          className="bg-toggle-btn" 
          onClick={() => setBgIndex((prev) => (prev + 1) % BACKGROUNDS.length)}
        >
          풍경 전환하기 🌄
        </button>
      </div>

      <h1 className="title" style={{ color: bgIndex > 0 ? '#ffffff' : '#111827', textShadow: bgIndex > 0 ? '0 2px 4px rgba(0,0,0,0.4)' : 'none' }}>고민을 날려버리세요</h1>
      <p className="subtitle" style={{ color: bgIndex > 0 ? '#e0f2fe' : '#3b82f6', textShadow: bgIndex > 0 ? '0 1px 3px rgba(0,0,0,0.5)' : 'none' }}>
        {foldState === 'FLAT' && "적은 고민을 접어 바구니(우측 하단)로 드래그 하거나, 그 자리에서 펴서 날려보세요!"}
        {foldState === 'FOLDING' && "종이비행기를 접는 중..."}
        {foldState === 'FOLDED' && "주먹을 꽉 쥔 채로 움직여보세요."}
        {foldState === 'FLYING' && "고민이 날아갑니다~"}
        {foldState === 'SCATTERED' && "대기중인 비행기들! 허공에서 주먹을 크게 쥐었다가 펴면 모조리 날아갑니다!"}
        {foldState === 'FLYING_ALL' && "수많은 고민들이 한꺼번에 사라집니다!"}
      </p>

      {foldState === 'FLAT' && (
        <div className="color-palette-container">
          {PAPER_COLORS.map(color => (
            <button
              key={color}
              className={`color-btn ${paperColor === color ? 'active' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setPaperColor(color)}
              title="종이 색상 변경"
            />
          ))}
        </div>
      )}

      {foldState !== 'SCATTERED' && foldState !== 'FLYING_ALL' && (
         <ArsenalDock planes={collectedPlanes} onClickFlyAll={handleFlyAll} />
      )}

      {/* 3D 캔버스를 a4 종이 영역 밖으로 완전히 분리하여 전체 절단 없이 이동 가능하게 설정 */}
      <Canvas shadows className="three-canvas" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: foldState === 'SCATTERED' ? 200 : 1, pointerEvents: 'none' }}>
        <OrthographicCamera makeDefault position={[0, 0, 50]} zoom={20} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
        <ContactShadows position={[0, 0, -2]} opacity={0.4} scale={40} blur={2} far={10} />

        {/* 렌더링 로직: 떼창일 경우(scattered/flying_all) 배열 렌더, 아니면 1개짜리 진행중인 렌더 */}
        {(foldState === 'SCATTERED' || foldState === 'FLYING_ALL') ? (
           collectedPlanes.map((p, idx) => (
              <PlaneModel 
                key={p.id} 
                foldState={foldState} 
                paperColor={p.color} 
                initPos={p.initPos} 
                flyDelay={idx * 0.15} // 순차발사 딜레이
              />
           ))
        ) : (
           <PlaneModel foldState={foldState} paperColor={paperColor} handPos={handPos} />
        )}

        <Environment preset="city" />
      </Canvas>

      <div 
        className={`a4-paper-container ${(foldState !== 'FLAT' && foldState !== 'SCATTERED') ? 'hide-border' : ''}`} 
        style={foldState === 'SCATTERED' ? { border: 'none', background: 'transparent', boxShadow: 'none', zIndex: 0 } : { zIndex: 100, position: 'relative' }}
        ref={containerRef}
      >
        {/* 새 종이일 때 오버레이 */}
        <div 
          className={`a4-content-overlay ${foldState !== 'FLAT' ? 'hidden' : ''}`}
          style={{ backgroundColor: paperColor, zIndex: 101 }}
        >
           <textarea 
             className="worry-input"
             placeholder="버리고 싶은 고민을 적고 주먹을 쥐어보세요"
             value={worryText}
             onChange={(e) => setWorryText(e.target.value)}
           />
        </div>
      </div>

      <HandTracker />
      <CustomCursor />
    </div>
  )
}
