// useHeading.ts
import { useEffect, useState } from 'react';
import { Magnetometer } from 'expo-sensors';

// converte leitura do magnetômetro em heading 0–360°
function calculateHeading({ x, y }: { x: number; y: number }) {
  let angle = Math.atan2(y, x) * (180 / Math.PI);

  // normaliza para 0–360°
  if (angle < 0) angle += 360;

  return Math.round(angle);
}

export default function useHeading() {
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    let subscription: any;

    // define frequência de atualização
    Magnetometer.setUpdateInterval(100); // 100ms

    subscription = Magnetometer.addListener(data => {
      if (data && typeof data.x === 'number' && typeof data.y === 'number') {
        setHeading(calculateHeading(data));
      }
    });

    return () => {
      subscription && subscription.remove();
    };
  }, []);

  return heading;
}
