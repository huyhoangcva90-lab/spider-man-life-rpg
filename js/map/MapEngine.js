/* WEB OPS TRACKER V6 - MAP ENGINE */
import { MapProviderConfig } from './MapProviderConfig.js';

export class MapEngine {
  constructor(eventBus, soundController, fallbackCenter = { lng: 105.9055552, lat: 20.9648722 }) {
    this.bus = eventBus;
    this.sound = soundController;
    this.map = null;
    this.isLoaded = false;
    this.currentProvider = 'CARTO_DARK';
    this.fallbackCenter = fallbackCenter;
  }

  async init(containerId = 'map', providerType = 'CARTO_DARK', customFallback = null) {
    if (customFallback) this.fallbackCenter = customFallback;
    this.currentProvider = providerType;
    const providerConfig = MapProviderConfig.getProviderConfig(providerType);

    if (typeof window.maplibregl === 'undefined') {
      console.error('[MapEngine] MapLibre GL JS library not loaded');
      this.showOfflineGridNotice();
      return false;
    }

    try {
      this.map = new window.maplibregl.Map({
        container: containerId,
        style: providerConfig.styleUrl,
        center: [this.fallbackCenter.lng, this.fallbackCenter.lat], // Kim Lan area, not a personal GPS fix.
        zoom: 13,
        pitch: 0,
        bearing: 0,
        attributionControl: false
      });

      // Custom compact attribution
      this.map.addControl(new window.maplibregl.AttributionControl({
        compact: true,
        customAttribution: providerConfig.attribution
      }), 'bottom-right');

      this.map.on('load', () => {
        this.isLoaded = true;
        document.querySelector('.offline-grid-banner')?.remove();
        console.log('[MapEngine] MapLibre GL initialized successfully');
        this.updateCameraReadout();
      });
      this.map.on('moveend', () => this.updateCameraReadout());

      window.addEventListener('resize', () => {
        if (this.map) {
          this.map.resize();
        }
      });

      this.map.on('error', (e) => {
        console.warn('[MapEngine] MapLibre error (network/tiles):', e);
        if (!this.isLoaded && !this.hasFallenBackToOsm && this.currentProvider !== 'OSM_RASTER') {
          this.hasFallenBackToOsm = true;
          this.currentProvider = 'OSM_RASTER';
          const fallback = MapProviderConfig.getProviderConfig('OSM_RASTER');
          try {
            this.map.setStyle(fallback.styleUrl);
            return;
          } catch {
            // Fall through to offline notice if fallback style also fails
          }
        }
        if (!this.isLoaded) {
          this.showOfflineGridNotice();
        }
      });

      // MAP MODE is navigation-only. A background tap must not create or assign data.

      return true;
    } catch (err) {
      console.error('[MapEngine] Map initialization failed:', err);
      this.showOfflineGridNotice();
      return false;
    }
  }

  showOfflineGridNotice() {
    let notice = document.querySelector('.offline-grid-banner');
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'offline-grid-banner';
      notice.textContent = 'Không tải được bản đồ. Kiểm tra kết nối rồi tải lại.';
      document.querySelector('.frame-main-content')?.appendChild(notice);
    }
  }

  flyTo(lat, lng, zoom = 15) {
    if (!this.map) return;
    this.map.flyTo({
      center: [lng, lat],
      zoom,
      speed: 1.4,
      curve: 1.2,
      essential: true
    });
  }

  fitBounds(boundsList) {
    if (!this.map || !boundsList || boundsList.length === 0) return;
    if (typeof window.maplibregl === 'undefined') return;

    const bounds = new window.maplibregl.LngLatBounds();
    boundsList.forEach(([lat, lng]) => bounds.extend([lng, lat]));

    this.map.fitBounds(bounds, {
      padding: { top: 60, bottom: 60, left: 60, right: 60 },
      maxZoom: 16
    });
  }

  resetNorth() {
    if (!this.map) return;
    this.map.easeTo({
      pitch: 0,
      bearing: 0,
      duration: 500
    });
  }

  zoomIn() {
    if (this.map) this.map.zoomIn();
  }

  showWorld() {
    this.map?.flyTo({ center: [0, 20], zoom: 1.5, pitch: 0, bearing: 0 });
  }

  updateCameraReadout() {
    if (!this.map) return;
    const center = this.map.getCenter();
    const readout = document.getElementById('map-camera-readout');
    if (readout) readout.textContent = `${Math.abs(center.lat).toFixed(3)}°${center.lat < 0 ? 'S' : 'N'} / ${Math.abs(center.lng).toFixed(3)}°${center.lng < 0 ? 'W' : 'E'} · Z${this.map.getZoom().toFixed(1)}`;
    const googleLink = document.getElementById('map-open-google');
    if (googleLink) {
      const url = new URL('https://www.google.com/maps/@');
      url.search = new URLSearchParams({ api: '1', map_action: 'map', center: `${center.lat},${center.lng}`, zoom: String(Math.round(this.map.getZoom())) });
      googleLink.href = url.href;
    }
  }

  zoomOut() {
    if (this.map) this.map.zoomOut();
  }

  resize() {
    if (this.map) this.map.resize();
  }
}
