import React, { useEffect, useState, useRef } from 'react';

const CustomCursor = () => {
  const cursorRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  
  // Performance-optimized movement tracking
  const mousePos = useRef({ x: 0, y: 0 });
  const cursorPos = useRef({ x: 0, y: 0 });
  const isActiveRef = useRef(false);

  useEffect(() => {
    // Check for touch device to disable custom cursor
    const touchCheck = window.matchMedia('(pointer: coarse)').matches;
    setIsTouchDevice(touchCheck);
    if (touchCheck) return;

    // Track mouse position with minimal overhead
    const onMouseMove = (e) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseDown = () => setIsClicking(true);
    const onMouseUp = () => setIsClicking(false);

    // Efficient hover detection
    const onMouseOver = (e) => {
      const target = e.target;
      if (!target) return;
      
      const shouldActive = 
        target.tagName?.toLowerCase() === 'button' ||
        target.tagName?.toLowerCase() === 'a' ||
        target.closest?.('.service-card') ||
        target.closest?.('.glass-panel') ||
        target.closest?.('[data-cursor-icon]');

      if (shouldActive !== isActiveRef.current) {
        isActiveRef.current = shouldActive;
        setIsActive(shouldActive);
      }
    };

    const onMouseOut = () => {
      if (isActiveRef.current) {
        isActiveRef.current = false;
        setIsActive(false);
      }
    };

    let animationFrameId;
    const render = () => {
      // Use a responsive lerp factor (0.4) for a premium, lag-free feel
      // Increase this value (up to 1.0) for even faster response
      const lerpFactor = 0.4;
      
      cursorPos.current.x += (mousePos.current.x - cursorPos.current.x) * lerpFactor;
      cursorPos.current.y += (mousePos.current.y - cursorPos.current.y) * lerpFactor;

      if (cursorRef.current) {
        const scale = isActiveRef.current ? 1.5 : 1;
        cursorRef.current.style.transform = `translate3d(${cursorPos.current.x}px, ${cursorPos.current.y}px, 0) translate(-50%, -50%) scale(${scale})`;
      }
      
      animationFrameId = requestAnimationFrame(render);
    };

    // Add listeners once and keep them stable
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mouseover', onMouseOver);
    window.addEventListener('mouseout', onMouseOut);
    
    // Start the high-frequency render loop
    render();

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mouseover', onMouseOver);
      window.removeEventListener('mouseout', onMouseOut);
      cancelAnimationFrame(animationFrameId);
    };
  }, []); // Empty dependency array ensures stability

  if (isTouchDevice) return null;

  return (
    <div 
      ref={cursorRef} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 10000,
        width: '12px',
        height: '12px',
        background: isActive ? 'var(--accent-blue)' : 'var(--accent-purple)',
        borderRadius: '50%',
        boxShadow: `0 0 25px ${isActive ? 'rgba(0, 229, 255, 0.8)' : 'rgba(192, 132, 252, 0.5)'}`,
        // Transition only visual styles, never 'transform' which is handled by rAF
        transition: 'width 0.2s, height 0.2s, background 0.3s, box-shadow 0.3s',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1.5px solid rgba(255, 255, 255, 0.2)',
        willChange: 'transform'
      }}
    >
      {isClicking && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '100%',
          height: '100%',
          background: 'var(--accent-cyan)',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          animation: 'cursor-pulse 0.4s ease-out forwards'
        }} />
      )}
    </div>
  );
};

export default CustomCursor;

