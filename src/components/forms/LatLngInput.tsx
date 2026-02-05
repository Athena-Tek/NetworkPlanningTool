import { useState, useRef, useCallback, useEffect } from 'react';
import { latLngToMGRS, mgrsToLatLng } from '../../lib/geo/mgrs';
import { TextField } from './TextField';

type Props = {
  value: { lat?: number; lng?: number; mgrs?: string };
  onChange: (v: { lat?: number; lng?: number; mgrs?: string }) => void;
};

export default function LatLngInput({ value, onChange }: Props) {
  const [lat, setLat] = useState<string>(value.lat?.toString() || '');
  const [lng, setLng] = useState<string>(value.lng?.toString() || '');
  const [mgrs, setMgrs] = useState<string>(value.mgrs || '');

  // Track which field is being edited to prevent circular updates
  const editingRef = useRef<'latLng' | 'mgrs' | null>(null);

  // Sync internal state when external value changes (e.g., from AO drawing)
  useEffect(() => {
    // Only sync if not currently editing
    if (editingRef.current) return;

    const newLat = value.lat?.toFixed(6) || '';
    const newLng = value.lng?.toFixed(6) || '';
    const newMgrs = value.mgrs || '';

    // Update if values are different
    if (newLat !== lat || newLng !== lng || newMgrs !== mgrs) {
      setLat(newLat);
      setLng(newLng);
      setMgrs(newMgrs);
    }
  }, [value.lat, value.lng, value.mgrs]);

  // Convert lat/lng to MGRS when user finishes editing lat/lng fields
  const handleLatLngBlur = useCallback(() => {
    if (editingRef.current !== 'latLng') return;
    editingRef.current = null;

    const la = parseFloat(lat);
    const ln = parseFloat(lng);

    if (!Number.isNaN(la) && !Number.isNaN(ln) &&
        la >= -90 && la <= 90 && ln >= -180 && ln <= 180) {
      try {
        const code = latLngToMGRS(la, ln, 5);
        setMgrs(code);
        onChange({ lat: la, lng: ln, mgrs: code });
      } catch {
        // Invalid coordinates for MGRS conversion
        onChange({ lat: la, lng: ln, mgrs: '' });
      }
    }
  }, [lat, lng, onChange]);

  // Convert MGRS to lat/lng when user finishes editing MGRS field
  const handleMgrsBlur = useCallback(() => {
    if (editingRef.current !== 'mgrs') return;
    editingRef.current = null;

    const trimmed = mgrs.trim().toUpperCase();
    if (!trimmed) return;

    // MGRS format: Grid Zone (e.g., 18T), 100km Square (e.g., WL),
    // then even number of digits (easting + northing)
    // Minimum valid: "18TWL" (5 chars), typical: "18TWL8549034921" (15 chars)
    if (trimmed.length < 5) return;

    try {
      const { lat: la, lng: ln } = mgrsToLatLng(trimmed);
      setLat(la.toFixed(6));
      setLng(ln.toFixed(6));
      setMgrs(trimmed); // Normalize to uppercase
      onChange({ lat: la, lng: ln, mgrs: trimmed });
    } catch {
      // Invalid MGRS - don't update lat/lng
    }
  }, [mgrs, onChange]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <TextField
        label="Latitude"
        value={lat}
        onChange={e => {
          editingRef.current = 'latLng';
          setLat(e.target.value);
        }}
        onBlur={handleLatLngBlur}
        placeholder="-90 to 90"
      />
      <TextField
        label="Longitude"
        value={lng}
        onChange={e => {
          editingRef.current = 'latLng';
          setLng(e.target.value);
        }}
        onBlur={handleLatLngBlur}
        placeholder="-180 to 180"
      />
      <TextField
        label="MGRS"
        value={mgrs}
        onChange={e => {
          editingRef.current = 'mgrs';
          setMgrs(e.target.value);
        }}
        onBlur={handleMgrsBlur}
        placeholder="e.g., 18TWL8549034921"
      />
    </div>
  );
}
