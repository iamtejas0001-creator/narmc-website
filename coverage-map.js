// <coverage-map> — Leaflet + OpenStreetMap map of NA RMC's office, plant and aggregate source.
(function () {
  const CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  const JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  const CSS_SRI = 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';
  const JS_SRI = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';

  let loader = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (loader) return loader;
    loader = new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-leaflet]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = CSS;
        link.integrity = CSS_SRI;
        link.crossOrigin = 'anonymous';
        link.setAttribute('data-leaflet', '');
        document.head.appendChild(link);
      }
      const s = document.createElement('script');
      s.src = JS;
      s.integrity = JS_SRI;
      s.crossOrigin = 'anonymous';
      s.onload = () => resolve(window.L);
      s.onerror = () => reject(new Error('Leaflet failed to load'));
      document.head.appendChild(s);
    });
    return loader;
  }

  const PLANT_URL = 'https://www.google.com/maps/place/NA+RMC/@26.2995837,91.7141307,974m/data=!3m2!1e3!4b1!4m6!3m5!1s0x375a51314083cfdb:0xf59b8b6d7f801d5d!8m2!3d26.2995789!4d91.7167056!16s%2Fg%2F11z1xt8vkz';
  const CRUSHER_URL = 'https://www.google.com/maps/place/N.A.+STONE+CRUSHER+%26+SCREENING+PLANT/@26.7572555,91.8673696,970m/data=!3m2!1e3!4b1!4m6!3m5!1s0x375b0b28c7ce6bd7:0xa172c75127ed428!8m2!3d26.7572507!4d91.8699445!16s%2Fg%2F11t6lbcptj';

  const SITES = [
    { name: 'NA RMC — Office', sub: 'M.T. Road, Forest Gate, Narengi, Guwahati – 781026', ll: [26.1780, 91.8440], color: '#0B1B2E' },
    { name: 'NA RMC — Batching Plant', sub: 'N.H.31, Near Madanpur Toll Plaza, Darakahara, Kamrup (R) – 781101', ll: [26.2995789, 91.7167056], color: '#E8730F', url: PLANT_URL },
    { name: 'NA Stone Crusher & Screening Plant', sub: 'Nepali Gaon, Kachubil, Paneri, Udalguri – 784523', ll: [26.7572507, 91.8699445], color: '#C41E28', url: CRUSHER_URL },
  ];

  class CoverageMap extends HTMLElement {
    connectedCallback() {
      if (this._mounted) return;
      this._mounted = true;
      this.style.display = 'block';
      const host = document.createElement('div');
      host.style.cssText = 'width:100%;height:100%;min-height:520px;background:#E8E3DC';
      this.appendChild(host);
      loadLeaflet().then((L) => {
        const map = L.map(host, { scrollWheelZoom: false, zoomAnimation: false }).setView([26.40, 91.79], 9);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 18,
        }).addTo(map);
        const PLANT = SITES[1].ll;

        // Delivery radius rings around the batching plant
        const RINGS = [
          { km: 25, color: '#E8730F', dash: '4 6', fill: 0 },
          { km: 50, color: '#E8730F', dash: '4 6', fill: 0 },
          { km: 100, color: '#E8730F', dash: null, fill: 0.09 },
        ];
        RINGS.forEach((r) => {
          L.circle(PLANT, {
            radius: r.km * 1000,
            color: r.color,
            weight: r.dash ? 1.5 : 2.5,
            dashArray: r.dash || undefined,
            opacity: r.dash ? 0.65 : 0.95,
            fillColor: r.color,
            fillOpacity: r.fill,
            interactive: false,
          }).addTo(map);
          // ring label, due north of the plant
          const latOffset = r.km / 111.32;
          L.marker([PLANT[0] + latOffset, PLANT[1]], {
            interactive: false,
            icon: L.divIcon({
              className: '',
              html:
                '<div style="transform:translate(-50%,-50%);background:#fff;border:1px solid #E8730F;border-radius:2px;padding:3px 7px;font-family:Archivo,system-ui,sans-serif;font-weight:700;font-size:10px;letter-spacing:.08em;color:#C1560B;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.18)">' +
                r.km + ' KM</div>',
              iconSize: [0, 0],
              iconAnchor: [0, 0],
            }),
          }).addTo(map);
        });

        const radiusBounds = L.latLng(PLANT).toBounds(200000);

        const bounds = [];
        SITES.forEach((s) => {
          const icon = L.divIcon({
            className: '',
            html:
              '<div style="width:18px;height:18px;border-radius:50%;background:' + s.color +
              ';border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });
          const link = s.url
            ? '<a href="' + s.url + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;font-family:Archivo,system-ui,sans-serif;font-weight:700;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#C1560B;text-decoration:none;border-bottom:2px solid #E8730F;padding-bottom:2px">Open in Google Maps</a>'
            : '';
          L.marker(s.ll, { icon, title: s.name })
            .addTo(map)
            .bindPopup(
              '<div style="font-family:Archivo,system-ui,sans-serif;font-weight:700;font-size:13.5px;color:#0B1B2E;margin-bottom:4px">' +
              s.name + '</div><div style="font-family:system-ui,sans-serif;font-size:12.5px;line-height:1.5;color:#5A6472;max-width:220px">' +
              s.sub + '</div>' + link
            );
          bounds.push(s.ll);
        });
        map.fitBounds(radiusBounds, { padding: [24, 24], animate: false });

        // Clip the visible service area to Assam: grey out everything outside the state,
        // and outline the state border on top.
        fetch('assets/assam-mask.geojson')
          .then((r) => r.json())
          .then((mask) => {
            L.geoJSON(mask, {
              interactive: false,
              style: { color: 'transparent', weight: 0, fillColor: '#F1EEE9', fillOpacity: 0.80 },
            }).addTo(map);
            return fetch('assets/assam-border.geojson').then((r) => r.json());
          })
          .then((border) => {
            L.geoJSON(border, {
              interactive: false,
              style: { color: '#0B1B2E', weight: 3, opacity: 0.9 },
            }).addTo(map);
          })
          .catch(() => {});

        const legend = L.control({ position: 'bottomleft' });
        legend.onAdd = function () {
          const div = L.DomUtil.create('div', '');
          div.style.cssText =
            'background:rgba(255,255,255,.95);border:1px solid #DCD6CE;border-radius:2px;padding:14px 16px;box-shadow:0 2px 10px rgba(0,0,0,.16);font-family:system-ui,sans-serif';
          div.innerHTML =
            '<div style="font-family:Archivo,system-ui,sans-serif;font-weight:700;font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:#8A8377;margin-bottom:10px">Delivery radius</div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:7px"><span style="width:22px;height:0;border-top:2.5px solid #E8730F;display:block"></span><span style="font-size:12.5px;color:#0B1B2E;font-weight:600">100 km — within Assam only</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:7px"><span style="width:22px;height:0;border-top:1.5px dashed #E8730F;display:block"></span><span style="font-size:12.5px;color:#5A6472">25 &amp; 50 km rings</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:7px"><span style="width:22px;height:0;border-top:3px solid #0B1B2E;display:block"></span><span style="font-size:12.5px;color:#5A6472">Assam state border</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:12px"><span style="width:22px;height:12px;background:#F1EEE9;border:1px solid #C9C2B8;display:block"></span><span style="font-size:12.5px;color:#5A6472">Outside Assam — no delivery</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:6px"><span style="width:11px;height:11px;border-radius:50%;background:#E8730F;border:2px solid #fff;box-shadow:0 0 0 1px #DCD6CE;display:block"></span><span style="font-size:12.5px;color:#5A6472">Batching plant</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px;margin-bottom:6px"><span style="width:11px;height:11px;border-radius:50%;background:#0B1B2E;border:2px solid #fff;box-shadow:0 0 0 1px #DCD6CE;display:block"></span><span style="font-size:12.5px;color:#5A6472">Office</span></div>' +
            '<div style="display:flex;align-items:center;gap:9px"><span style="width:11px;height:11px;border-radius:50%;background:#C41E28;border:2px solid #fff;box-shadow:0 0 0 1px #DCD6CE;display:block"></span><span style="font-size:12.5px;color:#5A6472">Aggregate source</span></div>';
          return div;
        };
        legend.addTo(map);

        this._map = map;
        const refit = () => {
          map.invalidateSize();
          map.fitBounds(radiusBounds, { padding: [24, 24], animate: false });
        };
        setTimeout(refit, 120);
        let rt = null;
        window.addEventListener('resize', () => {
          clearTimeout(rt);
          rt = setTimeout(refit, 160);
        });
      }).catch(() => {
        host.style.cssText += ';display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;font-size:14px;color:#5A6472;padding:24px;text-align:center';
        host.textContent = 'Map could not be loaded. Office: Narengi, Guwahati · Plant: Darakahara, Kamrup (R) · Aggregate: Paneri, Udalguri.';
      });
    }
  }

  if (!customElements.get('coverage-map')) customElements.define('coverage-map', CoverageMap);
})();
