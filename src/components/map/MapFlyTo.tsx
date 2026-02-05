import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

interface Props {
  center: [number, number] | null;
  zoom?: number;
}

export default function MapFlyTo({ center, zoom = 12 }: Props) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { duration: 1.5 });
    }
  }, [center, zoom, map]);

  return null;
}
