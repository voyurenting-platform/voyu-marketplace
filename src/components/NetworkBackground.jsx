import React, { useEffect, useRef } from 'react';

export default function NetworkBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let nodes = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initNodes();
    };

    const initNodes = () => {
      nodes = [];
      const numNodes = Math.floor((canvas.width * canvas.height) / 12000); // Densidad
      for (let i = 0; i < numNodes; i++) {
        nodes.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          radius: Math.random() * 1.5 + 1,
          pulse: 0,
          isPulsing: false
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update nodes
      nodes.forEach(node => {
        node.x += node.vx;
        node.y += node.vy;

        // Rebote en paredes
        if (node.x < 0 || node.x > canvas.width) node.vx *= -1;
        if (node.y < 0 || node.y > canvas.height) node.vy *= -1;

        // Pulso aleatorio ('match')
        if (!node.isPulsing && Math.random() < 0.0005) {
          node.isPulsing = true;
          node.pulse = 0;
        }

        if (node.isPulsing) {
          node.pulse += 0.03; // Velocidad del pulso
          if (node.pulse >= Math.PI) {
            node.isPulsing = false;
            node.pulse = 0;
          }
        }
      });

      // Draw lines
      ctx.lineWidth = 0.6;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            const opacity = 1 - (dist / 120);
            ctx.strokeStyle = `rgba(156, 163, 175, ${opacity * 0.25})`; // Gris azulado sutil
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      nodes.forEach(node => {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        
        if (node.isPulsing) {
          const pulseIntensity = Math.sin(node.pulse);
          // Color terracota suave de Voyu intenso para el pulso
          ctx.fillStyle = `rgba(230, 126, 110, ${0.7 + pulseIntensity * 0.3})`;
          ctx.shadowColor = '#E67E6E';
          ctx.shadowBlur = 12 * pulseIntensity;
        } else {
          // Color terracota suave de Voyu estándar para todos los nodos
          ctx.fillStyle = 'rgba(230, 126, 110, 0.5)';
          ctx.shadowBlur = 0;
        }
        
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    resize();
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <>
      <div style={styles.meshGradient} />
      <canvas ref={canvasRef} style={styles.canvas} />
      <style>
        {`
          @keyframes meshMovement {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}
      </style>
    </>
  );
}

const styles = {
  canvas: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: -1
  },
  meshGradient: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: -2,
    // Mezcla de tonos crema, gris azulado y salmón muy sutil
    background: 'linear-gradient(135deg, #FDFBF7 0%, #F3F4F6 50%, #FFF0ED 100%)',
    backgroundSize: '400% 400%',
    animation: 'meshMovement 30s ease-in-out infinite'
  }
};
