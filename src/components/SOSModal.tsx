import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Phone, MapPin, AlertTriangle, Navigation } from 'lucide-react';
import { Lang, t } from '../i18n';

interface Props { onClose: () => void; lang: Lang; }

const helplines = [
  { name: 'iCall (India)', number: '9152987821', flag: '🇮🇳' },
  { name: 'Vandrevala Foundation', number: '1860-2662-345', flag: '🇮🇳' },
  { name: 'NIMHANS', number: '080-46110007', flag: '🇮🇳' },
  { name: 'Crisis Text Line (US)', number: '741741', flag: '🇺🇸' },
  { name: '988 Suicide & Crisis (US)', number: '988', flag: '🇺🇸' },
  { name: 'Samaritans (UK)', number: '116 123', flag: '🇬🇧' },
];

export const SOSModal: React.FC<Props> = ({ onClose, lang }) => {
  const [tab, setTab] = useState<'helplines' | 'map'>('helplines');
  const [locError, setLocError] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);

  const loadMap = async (lat: number, lng: number) => {
    if (mapInstance.current) return;
    // Dynamically import leaflet to avoid SSR issues
    const L = (await import('leaflet')).default;
    await import('leaflet/dist/leaflet.css');

    if (!mapRef.current) return;
    const map = L.map(mapRef.current).setView([lat, lng], 14);
    mapInstance.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // User location marker
    const userIcon = L.divIcon({
      html: `<div style="width:14px;height:14px;background:#10b981;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>`,
      className: '', iconAnchor: [7, 7]
    });
    L.marker([lat, lng], { icon: userIcon }).addTo(map).bindPopup('You are here 📍').openPopup();

    // Hospital icon
    const hospitalIcon = L.divIcon({
      html: `<div style="background:#ef4444;color:white;border-radius:8px;padding:3px 6px;font-size:11px;font-weight:bold;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.2)">🏥 Hospital</div>`,
      className: '', iconAnchor: [40, 12]
    });
    // Therapist icon
    const therapistIcon = L.divIcon({
      html: `<div style="background:#8b5cf6;color:white;border-radius:8px;padding:3px 6px;font-size:11px;font-weight:bold;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.2)">🧠 Therapist</div>`,
      className: '', iconAnchor: [44, 12]
    });

    // Query Overpass API for nearby hospitals & mental health facilities
    const radius = 3000;
    const query = `[out:json][timeout:10];(
      node["amenity"="hospital"](around:${radius},${lat},${lng});
      node["amenity"="clinic"](around:${radius},${lat},${lng});
      node["healthcare"="psychotherapist"](around:${radius},${lat},${lng});
      node["healthcare"="psychiatrist"](around:${radius},${lat},${lng});
    );out body;`;

    try {
      const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      const data = await res.json();
      (data.elements || []).slice(0, 15).forEach((el: any) => {
        const name = el.tags?.name || 'Nearby Facility';
        const isTherapist = el.tags?.healthcare === 'psychotherapist' || el.tags?.healthcare === 'psychiatrist';
        L.marker([el.lat, el.lon], { icon: isTherapist ? therapistIcon : hospitalIcon })
          .addTo(map)
          .bindPopup(`<b>${name}</b>`);
      });
    } catch (_) {
      // Overpass may fail — map still shows user location
    }
  };

  const getLocation = () => {
    setLocLoading(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocLoading(false);
        loadMap(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocLoading(false);
        setLocError('Location access denied. Please enable location permissions.');
      }
    );
  };

  useEffect(() => {
    if (tab === 'map') getLocation();
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, [tab]);

  return (
    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-red-500 to-rose-600 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <AlertTriangle className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">{t(lang, 'sosTitle')}</h2>
              <p className="text-red-100 text-xs">{t(lang, 'sosSubtitle')}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-white/20 rounded-xl text-white hover:bg-white/30">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-stone-50 p-1 mx-4 mt-4 rounded-2xl gap-1">
          {(['helplines', 'map'] as const).map(tab_ => (
            <button key={tab_} onClick={() => setTab(tab_)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all capitalize ${tab === tab_ ? 'bg-white shadow text-stone-900' : 'text-stone-400'}`}>
              {tab_ === 'helplines' ? `📞 ${t(lang, 'helplines')}` : `🗺️ ${t(lang, 'nearbyHelp')}`}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'helplines' && (
            <div className="space-y-2">
              {helplines.map(h => (
                <div key={h.number} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{h.flag}</span>
                    <div>
                      <p className="font-semibold text-stone-900 text-sm">{h.name}</p>
                      <p className="text-stone-500 text-xs">{h.number}</p>
                    </div>
                  </div>
                  <a href={`tel:${h.number}`}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-200">
                    <Phone size={13} /> {t(lang, 'callNow')}
                  </a>
                </div>
              ))}
            </div>
          )}

          {tab === 'map' && (
            <div>
              {locLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-stone-400">
                  <Navigation size={32} className="animate-pulse mb-3 text-emerald-500" />
                  <p className="text-sm">Getting your location...</p>
                </div>
              )}
              {locError && (
                <div className="p-4 bg-red-50 rounded-2xl text-red-600 text-sm text-center">
                  <p>{locError}</p>
                  <button onClick={getLocation} className="mt-2 px-4 py-2 bg-red-500 text-white rounded-xl text-xs font-bold">
                    Try Again
                  </button>
                </div>
              )}
              <div ref={mapRef} className="w-full rounded-2xl overflow-hidden" style={{ height: 320 }} />
              {!locLoading && !locError && (
                <div className="mt-3 flex gap-3 text-xs text-stone-500">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 rounded-sm inline-block" /> {t(lang, 'hospitals')}</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-purple-500 rounded-sm inline-block" /> {t(lang, 'therapists')}</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-emerald-500 rounded-full inline-block" /> You</span>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
