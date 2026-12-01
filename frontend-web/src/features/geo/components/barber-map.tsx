'use client';

import * as React from 'react';
import L from 'leaflet';
import type { EstablecimientoCercano } from '../api/geo.api';

export function BarberMap({
  items,
  centerLat = -12.1211,
  centerLng = -77.0297,
  onSelect,
}: {
  items: EstablecimientoCercano[];
  centerLat?: number;
  centerLng?: number;
  onSelect?: (item: EstablecimientoCercano) => void;
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const layerRef = React.useRef<L.LayerGroup | null>(null);

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [centerLat, centerLng]);

  React.useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (items.length > 0 && items[0]) {
      map.setView([items[0].latitud, items[0].longitud], 13);
    }

    items.forEach((item) => {
      if (!Number.isFinite(item.latitud) || !Number.isFinite(item.longitud)) return;

      const marker = L.circleMarker([item.latitud, item.longitud], {
        radius: 9,
        color: '#181411',
        weight: 2,
        fillColor: '#A67C46',
        fillOpacity: 0.95,
      });

      marker.bindPopup(
        `<div style="font-family: sans-serif; min-width: 160px;">
          <strong style="color:#181411;">${item.nombre}</strong><br/>
          <span style="color:#5E554B;font-size:12px;">${item.direccion}</span><br/>
          <a href="/b/${item.slug}" style="color:#8C6534;font-weight:600;font-size:12px;">Ver barbería →</a>
        </div>`,
      );

      marker.on('click', () => {
        onSelect?.(item);
      });

      marker.addTo(layer);
    });
  }, [items, onSelect]);

  return (
    <div
      ref={containerRef}
      className="h-[420px] w-full rounded-sm border border-[#D9CFC0] bg-[#ECE5D8]"
    />
  );
}
