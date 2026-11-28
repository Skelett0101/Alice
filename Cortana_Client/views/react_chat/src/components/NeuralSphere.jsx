import { useEffect, useRef } from 'react';

export default function NeuralSphere({
  estado = 'ready', // 'forming' | 'ready' | 'thinking' | 'writing'
  onFormed,
  size = 240,
  radius = 95,
}) {
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const estadoRef = useRef(estado);

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const numPoints = 380;
    const targetRadius = radius;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    const points = [];

    // Generar puntos objetivo en la esfera y posición dispersa inicial caótica
    for (let i = 0; i < numPoints; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / numPoints);

      const tx = targetRadius * Math.sin(phi) * Math.cos(theta);
      const ty = targetRadius * Math.sin(phi) * Math.sin(theta);
      const tz = targetRadius * Math.cos(phi);

      // Coordenadas completamente dispersas (nube cósmica inicial)
      const spreadDistance = 240 + Math.random() * 220;
      const randAngle1 = Math.random() * Math.PI * 2;
      const randAngle2 = Math.random() * Math.PI - Math.PI / 2;

      const sx = spreadDistance * Math.cos(randAngle2) * Math.cos(randAngle1);
      const sy = spreadDistance * Math.cos(randAngle2) * Math.sin(randAngle1);
      const sz = spreadDistance * Math.sin(randAngle2);

      points.push({
        targetX: tx,
        targetY: ty,
        targetZ: tz,
        curX: sx,
        curY: sy,
        curZ: sz,
        dispersedX: sx,
        dispersedY: sy,
        dispersedZ: sz,
        seed: Math.random() * 10,
      });
    }

    let rotX = 0.3;
    let rotY = 0;
    const baseSpeed = 0.005;
    let currentSpeed = baseSpeed;

    const startTime = performance.now();
    const formationDuration = 2200; // 2.2 segundos para ensamblarse completamente
    let yaNotificadoFormed = false;

    function render(timestamp) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const actualState = estadoRef.current;

      if (actualState === 'forming') {
        currentSpeed = 0.016; // Rotación durante ensamblado
        const elapsed = timestamp - startTime;
        const formProgress = Math.min(1, elapsed / formationDuration);
        // Curva cúbica suave de atracción magnética
        const t = 1 - Math.pow(1 - formProgress, 3);

        points.forEach((p) => {
          p.curX = p.dispersedX + (p.targetX - p.dispersedX) * t;
          p.curY = p.dispersedY + (p.targetY - p.dispersedY) * t;
          p.curZ = p.dispersedZ + (p.targetZ - p.dispersedZ) * t;
        });

        if (formProgress >= 1 && !yaNotificadoFormed) {
          yaNotificadoFormed = true;
          if (onFormed) onFormed();
        }
      } else if (actualState === 'thinking') {
        // Modular velocidad alta y pulsación vibrante mientras piensa
        currentSpeed = 0.024;
        points.forEach((p) => {
          const jitter = 1 + Math.sin(timestamp * 0.009 + p.seed) * 0.22;
          p.curX += (p.targetX * jitter - p.curX) * 0.12;
          p.curY += (p.targetY * jitter - p.curY) * 0.12;
          p.curZ += (p.targetZ * jitter - p.curZ) * 0.12;
        });
      } else if (actualState === 'writing') {
        // Modular actividad: mientras Alice escribe, los puntos se dispersan en ondas rítmicas
        currentSpeed = 0.016;
        points.forEach((p) => {
          const wave = 1 + Math.sin(timestamp * 0.012 + p.curY * 0.05) * 0.28;
          const targetExpX = p.targetX * wave;
          const targetExpY = p.targetY * wave;
          const targetExpZ = p.targetZ * wave;

          p.curX += (targetExpX - p.curX) * 0.1;
          p.curY += (targetExpY - p.curY) * 0.1;
          p.curZ += (targetExpZ - p.curZ) * 0.1;
        });
      } else {
        // 'ready': Esfera ordenada, armónica y en reposo
        currentSpeed = baseSpeed;
        points.forEach((p) => {
          p.curX += (p.targetX - p.curX) * 0.08;
          p.curY += (p.targetY - p.curY) * 0.08;
          p.curZ += (p.targetZ - p.curZ) * 0.08;
        });
      }

      rotY += currentSpeed;
      rotX += currentSpeed * 0.45;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        // Rotar eje Y
        const x1 = p.curX * cosY + p.curZ * sinY;
        const y1 = p.curY;
        const z1 = -p.curX * sinY + p.curZ * cosY;

        // Rotar eje X
        const x2 = x1;
        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;

        // Proyección en perspectiva
        const fov = 300;
        const scale = fov / (fov + z2);
        const px = cx + x2 * scale;
        const py = cy + y2 * scale;
        const alpha = Math.max(0.12, (z2 + targetRadius) / (2 * targetRadius));

        projected.push({ px, py, z: z2, alpha, scale });
      }

      projected.sort((a, b) => a.z - b.z);

      // Resplandor de aura del núcleo (se intensifica con actividad)
      const isDynamic = actualState === 'thinking' || actualState === 'writing';
      const glowRadius = isDynamic ? targetRadius * 1.15 : targetRadius * 0.8;
      const glowGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
      glowGrad.addColorStop(
        0,
        isDynamic ? 'rgba(0, 240, 255, 0.5)' : 'rgba(0, 240, 255, 0.22)'
      );
      glowGrad.addColorStop(0.55, 'rgba(0, 180, 216, 0.12)');
      glowGrad.addColorStop(1, 'rgba(4, 9, 20, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Renderizar partículas
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const dotRadius = Math.max(0.6, (pt.z > 0 ? 1.7 : 1.0) * pt.scale);

        ctx.beginPath();
        ctx.arc(pt.px, pt.py, dotRadius, 0, Math.PI * 2);

        if (pt.z > 15) {
          ctx.fillStyle =
            'rgba(255, 255, 255, ' + Math.min(1, pt.alpha * 1.35) + ')';
          ctx.shadowColor = '#00F0FF';
          ctx.shadowBlur = isDynamic ? 8 : 4;
        } else {
          ctx.fillStyle = isDynamic
            ? 'rgba(0, 240, 255, ' + pt.alpha * 0.95 + ')'
            : 'rgba(0, 210, 255, ' + pt.alpha * 0.75 + ')';
          ctx.shadowBlur = 0;
        }

        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(render);
    }

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [radius, onFormed]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="w-full h-full rounded-full select-none"
    />
  );
}
