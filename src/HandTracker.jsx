import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export default function HandTracker() {
  const videoRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const landmarkerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let animationFrameId;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12/wasm"
        );
        
        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
        
        if (!active) return;
        landmarkerRef.current = handLandmarker;
        setIsLoaded(true);

        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 640, height: 480, facingMode: "user" } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener("loadeddata", predictWebcam);
        }
      } catch (err) {
        console.error("웹캠 로드 오류:", err);
      }
    }

    let lastVideoTime = -1;
    function predictWebcam() {
      if (!videoRef.current || !landmarkerRef.current) return;
      
      const video = videoRef.current;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        let startTimeMs = performance.now();
        if (lastVideoTime !== video.currentTime) {
          lastVideoTime = video.currentTime;
          const results = landmarkerRef.current.detectForVideo(video, startTimeMs);
          
          if (results.landmarks && results.landmarks.length > 0) {
            const landmarks = results.landmarks[0];
            const palm = landmarks[9]; 
            
            const screenX = (1 - palm.x) * window.innerWidth;
            const screenY = palm.y * window.innerHeight;
            
            // Helper: 3D point distance
            const dist = (p1, p2) => Math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2);
            
            // Check fist (are fingers curled inwards?)
            const wrist = landmarks[0];
            const tips = [8, 12, 16, 20];
            const pips = [6, 10, 14, 18];
            
            let curledFingers = 0;
            for (let i = 0; i < 4; i++) {
              // If distance from tip to wrist < distance from pip to wrist, it's curled
              if (dist(landmarks[tips[i]], wrist) < dist(landmarks[pips[i]], wrist)) {
                curledFingers++;
              }
            }
            const isFist = curledFingers >= 3; // 3 or 4 fingers curled = fist

            window.dispatchEvent(new CustomEvent('hand-move', { 
              detail: { x: screenX, y: screenY, isFist } 
            }));
          }
        }
      }
      animationFrameId = requestAnimationFrame(predictWebcam);
    }

    init();

    return () => {
      active = false;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (videoRef.current && videoRef.current.srcObject) {
         videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="hand-tracker-container">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="hand-tracker-video"
      />
      {!isLoaded && (
        <div className="hand-tracker-loading">Loading AI...</div>
      )}
    </div>
  );
}
