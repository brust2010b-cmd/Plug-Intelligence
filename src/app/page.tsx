'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { T, t as tf, langNames, langFlags, type LangCode, countriesByRegion } from '@/lib/i18n';
import { usePWA } from '@/lib/usePWA';

/* ═══════════════════════════════════════
   DATA & TYPES
   ═══════════════════════════════════════ */

type Screen = 'home'|'alerts'|'list'|'detail'|'favorites'|'settings'|'scan'|'map'|'energy'|'history'|'scheduler'|'network'|'assistant'|'stats';
type DeviceStatus = 'safe'|'warning'|'danger';
type FilterType = 'all'|'outlet'|'light'|'cable'|'switch'|'sensor';

interface Device {
  id: string; type: string; name: string; loc: string; status: DeviceStatus;
  icon: string; volt: number; stab: number; lastseen: string;
}

interface AlertItem {
  id: string; level: 'danger'|'warning'; icon: string; name: string;
  msg: string; time: string;
}

interface RoomItem {
  id?: string; icon: string; name: string; count: number; safe: number; warn: number; danger: number;
}

interface HouseItem {
  id: string; name: string; icon: string; address?: string;
  count: number; safe: number; warn: number; danger: number;
  rooms: RoomItem[];
}

interface RoomDevice {
  id: string; type: string; name: string; icon: string; status: DeviceStatus;
  isOn: boolean; volt: number; stab: number; lastseen: string; loc: string;
}

interface ScheduleItem {
  id: string; icon: string; name: string; time: string; days: string; enabled: boolean;
}

interface NetDevice {
  id: string; name: string; ip: string; status: string; signal: number;
}

interface EventItem {
  id: string; type: string; title: string; subtitle: string; time: string; day: string;
}

const NAV_SCREENS: Screen[] = ['home','alerts','list','favorites','settings'];
const SCREEN_ICONS: Record<Screen,string> = {home:'🏠',alerts:'🔔',list:'📋',detail:'📌',favorites:'⭐',settings:'⚙️',scan:'🔍',map:'🗺️',energy:'⚡',history:'📊',scheduler:'🕐',network:'📡',assistant:'🤖',stats:'📈'};

const FEATS: Record<string,string[]> = {
  outlet:['Protección sobretensiones','Compatible USB','Tipo F'],
  light:['Control por voz','Programación horaria','Regulable'],
  cable:['Protección sobrecargas','Alta potencia','Industrial'],
  thermostat:['Control por app','Geolocalización','Aprendizaje automático'],
  sensor:['Notificaciones','Auto-diagnóstico','Alarma inteligente'],
  switch:['Control remoto','Programación','Monitoreo'],
};

// Fallback data used while API loads
const FALLBACK_DEVICES: Device[] = [];
const FALLBACK_ALERTS: AlertItem[] = [];

// Daily tips rotation
const DAILY_TIPS = [
  {icon:'⚡',title:'Revisa los enchufes calientes',desc:'Si un enchufe está caliente al tacto, puede indicar sobrecarga o mala conexión. Desconecta los dispositivos y consulta a un electricista.'},
  {icon:'🔌',title:'No sobrecargues regletas',desc:'Conecta máximo 4 dispositivos por regleta. La suma de watts no debe superar los 2500W para evitar sobrecalentamiento.'},
  {icon:'💡',title:'Usa bombillas LED',desc:'Las bombillas LED consumen hasta 80% menos que las incandescentes y duran 25 veces más. Cambiar 5 bombillas ahorra ~$40/año.'},
  {icon:'🌡️',title:'Optimiza el termostato',desc:'Cada grado menos en calefacción o más en aire acondicionado ahorra hasta un 8% de energía. Programa horarios inteligentes.'},
  {icon:'📡',title:'Actualiza tus sensores',desc:'Los sensores con firmware actualizado detectan anomalías con mayor precisión. Revisa actualizaciones cada mes.'},
  {icon:'🔋',title:'Desconecta cargadores',desc:'Los cargadores conectados sin usar consumen entre 0.1W y 0.5W de energía fantasma. Desconéctalos cuando no los uses.'},
  {icon:'🗺️',title:'Conoce tu instalación',desc:'Identifica qué circuito controla cada sector de tu casa. Saber esto facilita diagnosticar problemas y apagar zonas en emergencia.'},
];

// AI assistant pre-built suggestions
const ASSISTANT_SUGGESTIONS = [
  '¿Cómo mejorar el voltaje de mis enchufes?',
  '¿Es normal que mi cable se caliente?',
  'Tips para reducir consumo eléctrico',
  '¿Cómo interpretar las alertas de voltaje?',
  'Recomendaciones para tormentas eléctricas',
  '¿Cuándo debo llamar a un electricista?',
];

// Weekly stats mock data for sparklines
const WEEKLY_STATS = {
  voltage: [221,219,223,218,225,220,222],
  consumption: [2.1,1.8,2.4,1.9,2.2,2.0,1.7],
  stability: [92,88,95,91,87,93,90],
};

// Tips/consejos para arreglar cada tipo de dispositivo
const DEVICE_TIPS: Record<string, {title:string; desc:string}[]> = {
  outlet: [
    {title: 'Verificar conexiones flojas', desc: 'Desconecta y reconecta firmly cada enchufe. Las conexiones flojas generan calor excesivo y pueden causar arcos eléctricos.'},
    {title: 'Revisar el cableado interno', desc: 'Abre la tapa del enchufe y verifica que los cables estén firmemente conectados. Aflojar tornillos es causa común de fallas.'},
    {title: 'Probar con otro dispositivo', desc: 'Conecta un aparato diferente para descartar que el problema sea del enchufe y no del dispositivo original.'},
    {title: 'Medir voltaje con multímetro', desc: 'Usa un multímetro para verificar que el voltaje esté entre 220-240V. Fuera de este rango indica un problema de red eléctrica.'},
    {title: 'Reemplazar si está dañado', desc: 'Si el enchufe presenta grietas, quemaduras o contacto débil, reemplázalo inmediatamente por uno de calidad certificada.'},
  ],
  light: [
    {title: 'Probar con una bombilla nueva', desc: 'Antes de descartar la instalación, prueba con una bombilla que sepas que funciona. Muchas veces el problema es la bombilla.'},
    {title: 'Revisar el interruptor de la luz', desc: 'Los interruptores de pared se desgastan con el tiempo. Si cruje o no responde bien, puede ser el causante del problema.'},
    {title: 'Verificar el balastro/transformador', desc: 'Si es luz LED o fluorescente, el balastro puede estar fallando. Reemplázalo por uno de la misma potencia.'},
    {title: 'Limpiar los contactos', desc: 'Los contactos oxidados impiden el paso de corriente. Limpia con un paño seco o papel de lija fino los terminales.'},
    {title: 'Revisar cableado de techo', desc: 'Si parpadea intermitentemente, puede haber un cable suelto en la caja de conexiones del techo. Corta la energía antes de revisar.'},
  ],
  cable: [
    {title: 'Inspeccionar visualmente el cable', desc: 'Busca cortes, peladuras, zonas aplastadas o hundidas. Un cable dañado visible debe reemplazarse de inmediato.'},
    {title: 'Probar continuidad con multímetro', desc: 'Mide la resistencia del cable de punta a punta. Si marca infinito o resistencia muy alta, hay una rotura interna.'},
    {title: 'No superar la capacidad de carga', desc: 'Verifica los amperios máximos del cable. Un cable de 10A no debe soportar más de 2200W. Si se sobrecarga, usa uno de mayor capacidad.'},
    {title: 'Evitar enrollar cables en uso', desc: 'Un cable enrollado con corriente genera calor por inducción magnética. Desenróllalo completamente antes de usarlo.'},
    {title: 'Reemplazar por uno certificando', desc: 'Compra cables con certificación IRAM o equivalente. Los cables genéricos sin certificar son riesgosos y duran mucho menos.'},
  ],
  switch: [
    {title: 'Testear con puente', desc: 'Puentea los contactos del interruptor para verificar si el problema está en el switch o en el cableado posterior.'},
    {title: 'Revisar los bornes de conexión', desc: 'Con el poder cortado, verifica que los cables en los bornes del interruptor estén firmes. Un borne flojo causa chisporroteos.'},
    {title: 'Limpiar contactos internos', desc: 'Si el interruptor crujen al accionar, los contactos están sucios o desgastados. Limpia con spray de contactos eléctricos.'},
    {title: 'Verificar la capacidad del switch', desc: 'Los interruptores tienen una capacidad máxima en amperios. Si controla cargas pesadas, verifica que soporte la corriente.'},
    {title: 'Reemplazar por uno de calidad', desc: 'Los interruptores económicos duran 2-3 años. Invierte en uno de buena marca con certificación para mayor durabilidad.'},
  ],
  thermostat: [
    {title: 'Calibrar la temperatura', desc: 'Usa un termómetro independiente para verificar que la lectura del termostato coincida. Si hay desviación mayor a 2°C, recalibra.'},
    {title: 'Revisar la batería', desc: 'Si la pantalla está débil o no responde, reemplaza las baterías. Una batería baja causa lecturas erráticas.'},
    {title: 'Limpiar el sensor', desc: 'El polvo sobre el sensor de temperatura afecta las mediciones. Limpia suavemente con un hisopo de algodón seco.'},
    {title: 'Verificar la conexión WiFi', desc: 'Si es un termostato inteligente, una señal WiFi débil impide el control remoto. Acerca el router o usa un repetidor.'},
    {title: 'Reiniciar a fábrica', desc: 'Si presenta comportamientos erráticos, un reseteo a valores de fábrica suele resolver problemas de software.'},
  ],
  sensor: [
    {title: 'Verificar la alimentación', desc: 'Asegúrate de que el sensor reciba energía correctamente. Revisa baterías, cableado o conexión USB según el tipo.'},
    {title: 'Limpiar el sensor', desc: 'Polvo, humedad o suciedad en la lente del sensor afecta su detección. Limpia con un paño suave y seco.'},
    {title: 'Probar la sensibilidad', desc: 'Ajusta el nivel de sensibilidad en la app o en el dispositivo. Si detecta falsas alarmas, bájalo; si no detecta, súbelo.'},
    {title: 'Verificar el rango de comunicación', desc: 'Los sensores inalámbricos tienen un alcance limitado. Si no responde, verifica que esté dentro del rango del hub central.'},
    {title: 'Actualizar firmware', desc: 'Los sensores inteligentes reciben actualizaciones que corrigen bugs. Verifica en la app si hay firmware pendiente de actualizar.'},
  ],
};

// Dynamic scan tips based on device type and voltage reading
const getScanTip = (type: string, volt: number) => {
  const diff = volt - 220;
  const high = diff > 0;
  const tipsByType: Record<string, {h: string, l: string}> = {
    outlet: {
      h: `Voltaje ${volt}V — ${high ? 'excede' : 'inferior al'} estándar (220V). ${high ? 'Puede quemar dispositivos conectados. Revisa la conexión al tablero y usa un regulador de voltaje.' : 'Verifica que no haya cables sueltos o corroídos. Mide con multímetro directamente en los contactos.'}`,
      l: `Voltaje ${volt}V — ${high ? 'excede' : 'inferior al'} estándar (220V). ${high ? 'Puede quemar dispositivos conectados. Revisa la conexión al tablero y usa un regulador de voltaje.' : 'Verifica que no haya cables sueltos o corroídos. Mide con multímetro directamente en los contactos.'}`,
    },
    light: {
      h: `Voltaje ${volt}V detectado. ${high ? 'Sobretensión puede fundir la bombilla. Revisa el balastro y la conexión al techo. Considera instalar un protector de sobretensión.' : 'Voltaje bajo causa parpadeo. Verifica el transformador LED y los cables de la instalación.'}`,
      l: `Voltaje ${volt}V detectado. ${high ? 'Sobretensión puede fundir la bombilla. Revisa el balastro y la conexión al techo. Considera instalar un protector de sobretensión.' : 'Voltaje bajo causa parpadeo. Verifica el transformador LED y los cables de la instalación.'}`,
    },
    cable: {
      h: `${volt}V — ${high ? 'Sobrecarga detectada en el cable. Reduce la cantidad de dispositivos conectados y verifica la capacidad en amperios del cable. Un cable sobrecargado es riesgo de incendio.' : 'Caída de voltaje por cable largo o dañado. Revisa si hay cortes internos o conexiones flojas en los extremos. Reemplaza si muestra signos de desgaste.'}`,
      l: `${volt}V — ${high ? 'Sobrecarga detectada en el cable. Reduce la cantidad de dispositivos conectados y verifica la capacidad en amperios del cable. Un cable sobrecargado es riesgo de incendio.' : 'Caída de voltaje por cable largo o dañado. Revisa si hay cortes internos o conexiones flojas en los extremos. Reemplaza si muestra signos de desgaste.'}`,
    },
    switch: {
      h: `Interruptor con ${volt}V. ${high ? 'Voltaje alto puede dañar los contactos del switch. Revisa el cableado tras el interruptor y verifica la derivación desde el tablero.' : 'Bajo voltaje indica contacto deficiente. Limpia los bornes del interruptor y aprieta las conexiones. Si está oxidado, reemplázalo.'}`,
      l: `Interruptor con ${volt}V. ${high ? 'Voltaje alto puede dañar los contactos del switch. Revisa el cableado tras el interruptor y verifica la derivación desde el tablero.' : 'Bajo voltaje indica contacto deficiente. Limpia los bornes del interruptor y aprieta las conexiones. Si está oxidado, reemplázalo.'}`,
    },
    thermostat: {
      h: `${volt}V afecta el termostato. ${high ? 'Sobretensión puede dañar la placa electrónica. Instala un protector de sobretensión entre la pared y el termostato.' : 'Voltaje bajo causa apagados repentinos. Revisa la conexión a la línea de alimentación y el transformador interno.'}`,
      l: `${volt}V afecta el termostato. ${high ? 'Sobretensión puede dañar la placa electrónica. Instala un protector de sobretensión entre la pared y el termostato.' : 'Voltaje bajo causa apagados repentinos. Revisa la conexión a la línea de alimentación y el transformador interno.'}`,
    },
    sensor: {
      h: `Sensor con ${volt}V. ${high ? 'Sobretensión puede quemar el sensor. Verifica la fuente de alimentación y las protecciones. Un sensor dañado envía falsas alertas.' : 'Voltaje bajo causa lecturas erráticas. Revisa las baterías o la fuente USB. Un sensor inestable no detecta correctamente.'}`,
      l: `Sensor con ${volt}V. ${high ? 'Sobretensión puede quemar el sensor. Verifica la fuente de alimentación y las protecciones. Un sensor dañado envía falsas alertas.' : 'Voltaje bajo causa lecturas erráticas. Revisa las baterías o la fuente USB. Un sensor inestable no detecta correctamente.'}`,
    },
  };
  const t = tipsByType[type] || tipsByType.outlet;
  return high ? t.h : t.l;
};

/* ═══════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════ */

export default function Page() {
  const [screen, setScreen] = useState<Screen>('home');
  const [prevScreen, setPrevScreen] = useState<Screen>('home');
  const [detailPrev, setDetailPrev] = useState<Screen>('home');
  const [isDark, setIsDark] = useState(true);
  const [lang, setLang] = useState<LangCode>('es');
  const [allDevices, setAllDevices] = useState<Device[]>(FALLBACK_DEVICES);
  const [alerts, setAlerts] = useState<AlertItem[]>(FALLBACK_ALERTS);
  const [favoriteDevices, setFavoriteDevices] = useState<Device[]>([]);
  const [energyData, setEnergyData] = useState<Record<string,{kwh:string;cost:string;peak:string;avg:string}>>({});
  const [roomData, setRoomData] = useState<RoomItem[]>([]);
  const [scheduleData, setScheduleData] = useState<ScheduleItem[]>([]);
  const [networkData, setNetworkData] = useState<NetDevice[]>([]);
  const [eventData, setEventData] = useState<EventItem[]>([]);
  const [dashStats, setDashStats] = useState({safe:0,warn:0,danger:0});
  const [dataLoaded, setDataLoaded] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [histFilter, setHistFilter] = useState('all');
  const [scanMsg, setScanMsg] = useState('');
  const [scanAnim, setScanAnim] = useState('🔍');
  const [scanState, setScanState] = useState<'idle'|'scanning'|'done'>('idle');
  const [scanResults, setScanResults] = useState<{name:string;icon:string;type:string;volt:number;expected:number;diff:number;status:'safe'|'warn'|'danger';room:string}[]>([]);
  const [scanProgress, setScanProgress] = useState(0);
  const [toasting, setToasting] = useState('');
  const [detailDevice, setDetailDevice] = useState<Device|null>(null);
  const [modal, setModal] = useState<string|null>(null);
  const [valPais, setValPais] = useState('Uruguay');
  const [valSensibilidad, setValSensibilidad] = useState('Alta');
  const [valTono, setValTono] = useState('Alerta Clásica');
  const [valIntervalo, setValIntervalo] = useState('Cada 5 min');
  const [housesData, setHousesData] = useState<HouseItem[]>([]);
  const [selectedHouseId, setSelectedHouseId] = useState<string|null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string|null>(null);
  const [energyTab, setEnergyTab] = useState('hoy');
  const [assistantMsgs, setAssistantMsgs] = useState<{role:'user'|'ai';text:string}[]>([]);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [dailyTipIdx] = useState(() => Math.floor(Date.now() / 86400000) % DAILY_TIPS.length);
  const [homeHouseIdx, setHomeHouseIdx] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const swipeTrackRef = useRef<HTMLDivElement>(null);
  // Carousel refs
  const carouselDragStartX = useRef(0);
  const carouselOffset = useRef(0);
  const isCarouselDragging = useRef(false);
  // Global screen drag-to-scroll refs
  const screenDragStartX = useRef(0);
  const screenDragStartY = useRef(0);
  const screenScrollStartY = useRef(0);
  const screenDragMoved = useRef(false);
  const screenIsDragging = useRef(false);
  const screenDragPreventClick = useRef(false);

  const L = T[lang];
  const { isInstallable, isInstalled, install: installApp } = usePWA();

  // Helper: find closest horizontally scrollable parent
  const findHScrollParent = useCallback((el: HTMLElement): HTMLElement | null => {
    let current = el.parentElement;
    while (current && current !== screenRef.current) {
      if (current.scrollWidth > current.clientWidth + 1) return current;
      current = current.parentElement;
    }
    return null;
  }, []);

  // Global drag-to-scroll handlers for the entire screen
  const handleScreenDragStart = useCallback((e: React.MouseEvent) => {
    screenDragStartX.current = e.clientX;
    screenDragStartY.current = e.clientY;
    screenScrollStartY.current = screenRef.current?.scrollTop || 0;
    screenDragMoved.current = false;
    screenIsDragging.current = true;
    if (screenRef.current) screenRef.current.classList.add('dragging');
  }, []);

  const handleScreenDragMove = useCallback((e: React.MouseEvent) => {
    if (!screenIsDragging.current) return;
    const dx = e.clientX - screenDragStartX.current;
    const dy = e.clientY - screenDragStartY.current;
    if (!screenDragMoved.current && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    screenDragMoved.current = true;
    screenDragPreventClick.current = true;
    const el = screenRef.current;
    if (!el) return;
    // Find closest horizontally scrollable parent (e.g. quick-actions, list-filters)
    const target = e.target as HTMLElement;
    const hScrollParent = findHScrollParent(target);
    if (hScrollParent && Math.abs(dx) > Math.abs(dy)) {
      hScrollParent.scrollLeft -= dx;
    } else {
      el.scrollTop = screenScrollStartY.current - dy;
    }
  }, [findHScrollParent]);

  const handleScreenDragEnd = useCallback(() => {
    screenIsDragging.current = false;
    if (screenRef.current) screenRef.current.classList.remove('dragging');
    setTimeout(() => { screenDragPreventClick.current = false; }, 80);
  }, []);

  // Swipe/drag handlers for house carousel
  const handleSwipeStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    isCarouselDragging.current = true;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    carouselDragStartX.current = clientX - carouselOffset.current;
    if (swipeTrackRef.current) {
      swipeTrackRef.current.style.transition = 'none';
    }
  }, []);

  const handleSwipeMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isCarouselDragging.current || !swipeTrackRef.current || housesData.length <= 1) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const containerW = swipeTrackRef.current.parentElement?.offsetWidth || 300;
    const cardW = containerW * 0.78;
    const gap = 10;
    const maxOffset = 0;
    const minOffset = -(housesData.length - 1) * (cardW + gap);
    carouselOffset.current = Math.min(maxOffset, Math.max(minOffset, clientX - carouselDragStartX.current));
    swipeTrackRef.current.style.transform = `translateX(${carouselOffset.current}px)`;
  }, [housesData.length]);

  const handleSwipeEnd = useCallback(() => {
    if (!isCarouselDragging.current) return;
    isCarouselDragging.current = false;
    if (!swipeTrackRef.current || housesData.length <= 1) return;
    const containerW = swipeTrackRef.current.parentElement?.offsetWidth || 300;
    const cardW = containerW * 0.78;
    const gap = 10;
    const idx = Math.round(-carouselOffset.current / (cardW + gap));
    const newIdx = Math.min(housesData.length - 1, Math.max(0, idx));
    setHomeHouseIdx(newIdx);
    carouselOffset.current = -newIdx * (cardW + gap);
    swipeTrackRef.current.style.transition = 'transform 0.3s ease';
    swipeTrackRef.current.style.transform = `translateX(${carouselOffset.current}px)`;
  }, [housesData.length]);

  // Sync homeHouseIdx when housesData loads
  useEffect(() => {
    if (housesData.length > 0 && homeHouseIdx >= housesData.length) {
      setHomeHouseIdx(0);
      carouselOffset.current = 0;
    }
  }, [housesData.length, homeHouseIdx]);

  // Fetch all data from backend
  const fetchAllData = useCallback(async () => {
    try {
      const [devicesRes, alertsRes, energyRes, roomsRes, schedulesRes, networkRes, eventsRes, dashRes, favRes] = await Promise.all([
        fetch('/api/devices').then(r=>r.json()),
        fetch('/api/alerts').then(r=>r.json()),
        fetch('/api/energy').then(r=>r.json()),
        fetch('/api/rooms').then(r=>r.json()),
        fetch('/api/schedules').then(r=>r.json()),
        fetch('/api/network').then(r=>r.json()),
        fetch('/api/events').then(r=>r.json()),
        fetch('/api/dashboard').then(r=>r.json()),
        fetch('/api/favorites?userId=demo').then(r=>r.json()).catch(()=>[]),
      ]);

      // Map devices from DB format to UI format
      const mappedDevices: Device[] = (devicesRes || []).map((d: any) => ({
        id: d.id, type: d.type, name: d.name, loc: d.location,
        status: d.status as DeviceStatus, icon: d.icon,
        volt: d.voltage, stab: d.stability, lastseen: d.lastSeen,
      }));
      setAllDevices(mappedDevices);

      // Map alerts from DB format to UI format
      const mappedAlerts: AlertItem[] = (alertsRes || []).map((a: any) => ({
        id: a.id, level: a.level, icon: a.icon,
        name: a.title, msg: a.message, time: a.time,
      }));
      setAlerts(mappedAlerts);

      // Map energy data
      const eMap: Record<string,{kwh:string;cost:string;peak:string;avg:string}> = {};
      (energyRes || []).forEach((e: any) => {
        eMap[e.period] = { kwh: String(e.kwh), cost: e.cost, peak: e.peakHour, avg: String(e.avgPower) };
      });
      setEnergyData(eMap);

      setRoomData(roomsRes || []);
      setScheduleData((schedulesRes || []).map((s: any) => ({
        id: s.id, icon: s.icon, name: s.name, time: s.time, days: s.days, enabled: s.enabled,
      })));
      setNetworkData((networkRes || []).map((n: any) => ({
        id: n.id, name: n.name, ip: n.ip, status: n.status, signal: n.signal,
      })));
      setEventData(eventsRes || []);
      setDashStats(dashRes || {safe:0,warn:0,danger:0});

      // Map favorites
      const mappedFavs: Device[] = (favRes || []).map((d: any) => ({
        id: d.id, type: d.type, name: d.name, loc: d.location,
        status: d.status as DeviceStatus, icon: d.icon,
        volt: d.voltage, stab: d.stability, lastseen: d.lastSeen,
      }));
      setFavoriteDevices(mappedFavs);

      setDataLoaded(true);
    } catch (err) {
      console.error('Error fetching data:', err);
      setDataLoaded(true);
    }
  }, []);

  useEffect(() => {
    const savedLang = localStorage.getItem('plug_lang') as LangCode|null;
    if (savedLang && T[savedLang]) setLang(savedLang);
    const savedDark = localStorage.getItem('plug_dark');
    if (savedDark !== null) setIsDark(savedDark === 'true');
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const showToast = useCallback((msg: string) => {
    setToasting(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToasting(''), 2000);
  }, []);

  const navigate = useCallback((s: Screen) => {
    setPrevScreen(screen);
    setScreen(s);
    if (s === 'list') { setSearchQ(''); setFilterType('all'); }
    setTimeout(() => screenRef.current && (screenRef.current.scrollTop = 0), 10);
  }, [screen]);

  const showDetail = useCallback((d: Device) => {
    setDetailPrev(screen);
    setDetailDevice(d);
    setScreen('detail');
  }, [screen]);

  const changeLang = (l: LangCode) => {
    setLang(l);
    localStorage.setItem('plug_lang', l);
    closeModal();
    showToast(L.saved + (langNames[l]||l));
  };

  const closeModal = () => setModal(null);

  const dismissAlert = async (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
    try {
      await fetch('/api/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, dismissed: true }),
      });
    } catch (err) {
      console.error('Error dismissing alert:', err);
    }
  };

  const startScan = () => {
    setScanState('scanning');
    setScanAnim('🔍');
    setScanResults([]);
    setScanProgress(0);

    const msgs = [L.scanSearching, L.scanAnalyzing, L.scanMeasuring, L.scanComparing, L.scanDone];
    let step = 0;
    setScanMsg(msgs[0]);

    const progressIv = setInterval(() => {
      setScanProgress(prev => Math.min(prev + Math.random() * 15 + 5, 95));
    }, 400);

    const iv = setInterval(() => {
      step++;
      if (step < msgs.length) setScanMsg(msgs[step]);
      if (step >= msgs.length) {
        clearInterval(iv);
        clearInterval(progressIv);
        setScanProgress(100);
        setScanAnim('✅');
        setScanState('done');

        // Generate scan results from real device data with voltage variations
        const rooms = ['Cocina','Salón','Garaje','Dormitorio','Baño','Jardín','Oficina'];
        const types = ['outlet','light','cable','switch','sensor','thermostat'];
        const icons = ['⚡','💡','🔌','🔘','📡','🌡️'];
        const names = [
          'Enchufe principal','Luz techo','Cable extensión','Interruptor pared','Sensor humedad','Termostato smart',
          'Enchufe cocina','Luz LED baño','Cable carga','Switch vitro','Sensor movimiento','Enchufe USB',
          'Luz jardín','Cable garaje','Enchufe bedroom','Sensor puerta','Termostato sala','Enchufe oficina',
        ];
        const expectedV = 220;
        const results = names.map((name, idx) => {
          const t = idx % types.length;
          const r = rooms[idx % rooms.length];
          const isUneven = Math.random() < 0.35;
          const variation = isUneven ? (Math.random() * 30 + 8) * (Math.random() > 0.5 ? 1 : -1) : (Math.random() * 6 - 3);
          const volt = Math.round((expectedV + variation) * 10) / 10;
          const diff = Math.round(Math.abs(volt - expectedV) * 10) / 10;
          const status = diff > 15 ? 'danger' as const : diff > 8 ? 'warn' as const : 'safe' as const;
          return { name, icon: icons[t], type: types[t], volt, expected: expectedV, diff, status, room: r };
        });
        setScanResults(results.sort((a,b) => b.diff - a.diff));
        showToast(results.filter(r => r.status !== 'safe').length + ' ' + L.scanUnevenFound);
      }
    }, 1000);
  };

  const resetScan = () => {
    setScanState('idle');
    setScanAnim('🔍');
    setScanMsg('');
    setScanResults([]);
    setScanProgress(0);
  };

  // AI Assistant
  const sendAssistantMsg = async (msg: string) => {
    if (!msg.trim() || assistantLoading) return;
    const userMsg = {role:'user' as const, text: msg.trim()};
    const newMsgs = [...assistantMsgs, userMsg];
    setAssistantMsgs(newMsgs);
    setAssistantInput('');
    setAssistantLoading(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs.map(m=>({role:m.role,content:m.text})) }),
      });
      const data = await res.json();
      const aiText = data.reply || L.assistantError;
      setAssistantMsgs([...newMsgs, {role:'ai',text:aiText}]);
    } catch {
      setAssistantMsgs([...newMsgs, {role:'ai',text:L.assistantError}]);
    }
    setAssistantLoading(false);
  };

  const scanUneven = scanResults.filter(r => r.status !== 'safe');
  const scanSafe = scanResults.filter(r => r.status === 'safe');

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return L.greetingMorning;
    if (h < 19) return L.greetingAfternoon;
    return L.greetingEvening;
  })();

  const statusClass = (s: DeviceStatus) => s === 'safe' ? 'dev-safe' : s === 'warning' ? 'dev-warn' : 'dev-danger';
  const pillClass = (s: DeviceStatus) => s === 'safe' ? 'pill-safe' : s === 'warning' ? 'pill-warn' : 'pill-danger';
  const pillText = (s: DeviceStatus) => s === 'safe' ? L.pillSafe : s === 'warning' ? L.pillWarn : L.pillDanger;
  const heroStyle = (s: DeviceStatus) => {
    if (s === 'safe') return {background:'rgba(34,197,94,.08)',borderColor:'rgba(34,197,94,.2)'};
    if (s === 'warning') return {background:'rgba(234,179,8,.08)',borderColor:'rgba(234,179,8,.2)'};
    return {background:'rgba(239,68,68,.08)',borderColor:'rgba(239,68,68,.2)'};
  };

  const filteredDevices = allDevices.filter(d => {
    const typeOk = filterType === 'all' || d.type === filterType;
    const searchOk = !searchQ || d.name.toLowerCase().includes(searchQ.toLowerCase());
    return typeOk && searchOk;
  });

  const ed = energyData[energyTab as keyof typeof energyData] || {kwh:'--',cost:'--',peak:'--',avg:'--'};

  // Computed dashboard stats from device data
  const computedStats = {
    safe: dashStats.safe || allDevices.filter(d => d.status === 'safe').length,
    warn: dashStats.warn || allDevices.filter(d => d.status === 'warning').length,
    danger: dashStats.danger || allDevices.filter(d => d.status === 'danger').length,
  };

  // Category counts from device data
  const catCounts = {
    outlet: allDevices.filter(d => d.type === 'outlet').length,
    light: allDevices.filter(d => d.type === 'light').length,
    cable: allDevices.filter(d => d.type === 'cable').length,
    switch: allDevices.filter(d => d.type === 'switch').length,
    thermostat: allDevices.filter(d => d.type === 'thermostat').length,
    sensor: allDevices.filter(d => d.type === 'sensor').length,
  };

  // Map history events for the history screen
  const histDotMap: Record<string,string> = { danger:'hist-dot-d', warn:'hist-dot-w', info:'hist-dot-i', success:'hist-dot-s' };
  const histFilterMap: Record<string,string> = { danger:'danger', warn:'warn', info:'info', success:'info' };
  const filteredEvents = eventData.filter(e => histFilter === 'all' || histFilterMap[e.type] === histFilter);
  const groupedEvents: Record<string, EventItem[]> = {};
  filteredEvents.forEach(e => {
    if (!groupedEvents[e.day]) groupedEvents[e.day] = [];
    groupedEvents[e.day].push(e);
  });

  // Houses data
  useEffect(() => {
    fetch('/api/houses').then(r=>r.json()).then((data: HouseItem[]) => {
      setHousesData(data || []);
      if (data && data.length > 0) setSelectedHouseId(data[0].id);
    }).catch(()=>{});
  }, []);

  const selectedHouse = housesData.find(h => h.id === selectedHouseId);
  const selectedHouseRooms = selectedHouse?.rooms || [];
  const selectedRoom = selectedHouseRooms.find(r => r.id === selectedRoomId);

  const toggleDevice = async (deviceId: string, currentState: boolean) => {
    try {
      await fetch('/api/devices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deviceId, isOn: !currentState }),
      });
      // Update local state
      setHousesData(prev => prev.map(h => ({
        ...h,
        rooms: h.rooms.map(r => ({
          ...r,
          devices: (r as any).devices?.map((d: any) => d.id === deviceId ? {...d, isOn: !currentState} : d),
        })),
      })));
      showToast(L.deviceToggled);
    } catch { showToast(L.deviceToggled); }
  };

  // Most critical room
  const criticalRoom = roomData.find(r => r.danger > 0) || roomData[0];

  // Energy by room
  const energyByRoom = [
    {n:'Cocina',v:0.9,w:75,c:'#14b8a6'},
    {n:'Salón',v:0.6,w:55,c:'#14b8a6'},
    {n:'Garaje',v:0.5,w:45,c:'#ef4444'},
    {n:'Dormitorio',v:0.2,w:25,c:'#14b8a6'},
    {n:'Jardín',v:0.1,w:18,c:'#14b8a6'},
  ];

  /* ═══════════════════════════════════════
     MAIN APP (with phone frame)
     ═══════════════════════════════════════ */
  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:isDark?'#050810':'#e2e8f0',padding:'16px 0'}}>
      <div className={`phone ${isDark?'':'light'}`}>
        {/* Toast */}
        <div className={`toast ${toasting?'show':''}`}>{toasting}</div>

        <div className="screen" ref={screenRef} onMouseDown={handleScreenDragStart} onMouseMove={handleScreenDragMove} onMouseUp={handleScreenDragEnd} onMouseLeave={handleScreenDragEnd} onDragStart={e=>e.preventDefault()}>
        {/* ═══ HOME ═══ */}
        {screen==='home' && (<>
          {/* Install banner */}
          {isInstallable && (
            <div style={{background:'linear-gradient(135deg,#0f766e,#115e59)',borderRadius:14,padding:'12px 14px',marginBottom:12,display:'flex',alignItems:'center',gap:10,cursor:'pointer'}} onClick={async()=>{const ok = await installApp();if(ok)showToast('App instalada correctamente');}}>
              <div style={{width:40,height:40,borderRadius:10,background:'rgba(255,255,255,.15)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>📲</div>
              <div style={{flex:1}}>
                <div style={{color:'#fff',fontSize:13,fontWeight:600}}>Instalar Plug Intelligence</div>
                <div style={{color:'rgba(255,255,255,.7)',fontSize:11}}>Usa la app sin navegador, como una app nativa</div>
              </div>
              <div style={{background:'rgba(255,255,255,.2)',borderRadius:20,padding:'6px 14px',color:'#fff',fontSize:11,fontWeight:600}}>Instalar</div>
            </div>
          )}
          <div className="top-bar">
            <div className="greeting"><p>{greeting}</p><h2>{L.user}</h2></div>
            <div className="top-actions">
              <button className="icon-btn" onClick={()=>navigate('alerts')}>🔔<span className="badge">{alerts.length}</span></button>
              <button className="icon-btn" onClick={()=>navigate('settings')}>⚙️</button>
            </div>
          </div>
          {/* ── HOUSE CAROUSEL (swipeable) ── */}
          {housesData.length > 0 && (<>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
              <span style={{color:'var(--text-primary)',fontSize:14,fontWeight:600}}>🏠 {L.housesTitle}</span>
              <button style={{background:'none',border:'none',color:'#14b8a6',fontSize:11,cursor:'pointer',fontWeight:500}} onClick={()=>navigate('map')}>{L.viewAll} ›</button>
            </div>
            <div className="house-carousel" onMouseDown={(e)=>{e.stopPropagation();handleSwipeStart(e);}} onMouseMove={(e)=>{e.stopPropagation();handleSwipeMove(e);}} onMouseUp={(e)=>{e.stopPropagation();handleSwipeEnd(e);}} onMouseLeave={(e)=>{e.stopPropagation();handleSwipeEnd(e);}} onTouchStart={handleSwipeStart} onTouchMove={handleSwipeMove} onTouchEnd={handleSwipeEnd} style={{userSelect:'none',cursor:'grab',WebkitOverflowHidden:'touch'}}>
              <div ref={swipeTrackRef} className="house-carousel-track">
                {housesData.map((h, idx) => (
                  <div key={h.id} className={`house-carousel-card ${h.danger>0?'has-danger':h.warn>0?'has-warn':''} ${idx===homeHouseIdx?'active':''}`} onClick={()=>{setHomeHouseIdx(idx);const cw=swipeTrackRef.current?.parentElement?.offsetWidth||300;const w=cw*0.78+10;carouselOffset.current=-idx*w;if(swipeTrackRef.current){swipeTrackRef.current.style.transition='transform 0.3s ease';swipeTrackRef.current.style.transform=`translateX(${carouselOffset.current}px)`;}}} style={{flex:'0 0 78%',minWidth:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                      <div style={{fontSize:28,lineHeight:1}}>{h.icon}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div className="house-name" style={{fontSize:13,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{h.name}</div>
                        <div className="house-address" style={{fontSize:10}}>{h.address || ''}</div>
                      </div>
                      <div className={`status-pill ${h.danger>0?'pill-danger':h.warn>0?'pill-warn':'pill-safe'}`} style={{fontSize:9,flexShrink:0}}>{h.count} {L.devices}</div>
                    </div>
                    <div className="house-stats" style={{gap:8,marginTop:0}}>
                      <div className="house-stat"><span className="s-safe" style={{fontSize:11}}>{h.safe} ✓</span></div>
                      <div className="house-stat"><span className="s-warn" style={{fontSize:11}}>{h.warn} △</span></div>
                      <div className="house-stat"><span className="s-danger" style={{fontSize:11}}>{h.danger} ✕</span></div>
                      <div className="house-stat" style={{marginLeft:'auto'}}><span style={{color:'var(--text-secondary)',fontSize:10}}>{h.rooms.length} {L.roomsLabel}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{display:'flex',justifyContent:'center',gap:6,marginBottom:14}}>
              {housesData.map((_, idx) => (
                <div key={idx} style={{width: idx===homeHouseIdx ? 18 : 6, height: 6, borderRadius: 3, background: idx===homeHouseIdx ? '#14b8a6' : 'rgba(128,128,128,.2)', transition: 'all 0.3s ease', cursor:'pointer'}} onClick={()=>{setHomeHouseIdx(idx);const cw=swipeTrackRef.current?.parentElement?.offsetWidth||300;const w=cw*0.78+10;carouselOffset.current=-idx*w;if(swipeTrackRef.current){swipeTrackRef.current.style.transition='transform 0.3s ease';swipeTrackRef.current.style.transform=`translateX(${carouselOffset.current}px)`;}}}></div>
              ))}
            </div>
          </>)}

          <div className="quick-actions">
            {[{s:'map' as Screen,i:'🗺️',l:L.qaMap},{s:'energy' as Screen,i:'⚡',l:L.qaEnergy},{s:'stats' as Screen,i:'📈',l:L.qaStats},{s:'assistant' as Screen,i:'🤖',l:L.qaAssistant},{s:'scheduler' as Screen,i:'🕐',l:L.qaScheduler},{s:'scan' as Screen,i:'🔍',l:L.qaScan}].map(q=>(
              <button key={q.s} className="qa-btn" onClick={()=>navigate(q.s)}><div className="qa-icon">{q.i}</div><div className="qa-label">{q.l}</div></button>
            ))}
          </div>
          <div className="alert-banner">
            <div className="alert-left"><div className="alert-icon">⚠️</div><div className="alert-text"><p>{L.alertBannerTitle}</p><p>{L.alertBannerSub}</p></div></div>
            <button className="alert-go" onClick={()=>navigate('alerts')}>›</button>
          </div>
          <div className="card">
            <div className="card-title">{L.mainPanel}</div>
            <div className="stats-grid">
              <div className="stat-box stat-safe"><div style={{fontSize:18}}>✓</div><span className="stat-num">{computedStats.safe}</span><span className="s-safe">{L.safe}</span></div>
              <div className="stat-box stat-warn"><div style={{fontSize:18}}>△</div><span className="stat-num">{computedStats.warn}</span><span className="s-warn">{L.warn}</span></div>
              <div className="stat-box stat-danger"><div style={{fontSize:18}}>✕</div><span className="stat-num">{computedStats.danger}</span><span className="s-danger">{L.danger}</span></div>
            </div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',background:'rgba(20,184,166,.08)',border:'1px solid rgba(20,184,166,.2)',borderRadius:10,padding:'10px 12px'}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}><span style={{fontSize:18}}>⚡</span><div><div style={{color:'var(--text-primary)',fontSize:12,fontWeight:500}}>{L.consumptionToday}</div><div style={{color:'var(--text-secondary)',fontSize:11}}>{ed.kwh} kWh · {ed.cost}</div></div></div>
              <button onClick={()=>navigate('energy')} style={{background:'none',border:'none',color:'#14b8a6',fontSize:12,cursor:'pointer'}}>{L.seeMore}</button>
            </div>
          </div>
          <div className="section-header"><span className="section-title">{L.categories}</span></div>
          <div className="cat-grid">
            {[{i:'⚡',bg:'rgba(20,184,166,.2)',l:L.plugs,c:catCounts.outlet},{i:'💡',bg:'rgba(234,179,8,.2)',l:L.lights,c:catCounts.light},{i:'🔌',bg:'rgba(59,130,246,.2)',l:L.cables,c:catCounts.cable},{i:'🔘',bg:'rgba(168,85,247,.2)',l:L.switches,c:catCounts.switch},{i:'🌡️',bg:'rgba(249,115,22,.2)',l:L.thermostats,c:catCounts.thermostat},{i:'📡',bg:'rgba(6,182,212,.2)',l:L.sensors,c:catCounts.sensor}].map((c,i)=>(
              <button key={i} className="cat-btn" onClick={()=>navigate('list')}><div className="cat-icon" style={{background:c.bg}}>{c.i}</div><span className="cat-label">{c.l}</span><span className="cat-count">{c.c}</span></button>
            ))}
          </div>
          <div className="section-header" style={{marginTop:4}}><span className="section-title">{L.nearDevices}</span><button className="view-all" onClick={()=>navigate('list')}>{L.viewAll}</button></div>
          <div className="device-list">
            {allDevices.slice(0,4).map(d=>(
              <button key={d.id} className="device-row" onClick={()=>showDetail(d)}>
                <div className={`dev-icon ${statusClass(d.status)}`}>{d.icon}</div>
                <div className="dev-info"><div className="dev-name">{d.name}</div><div className="dev-loc">{d.loc.split('·')[0].trim()}</div></div>
                <div className={`status-pill ${pillClass(d.status)}`}>{pillText(d.status)}</div>
              </button>
            ))}
          </div>

          {/* ── DAILY TIP ── */}
          <div className="card" style={{marginTop:12,background:'linear-gradient(135deg,rgba(20,184,166,.12),rgba(59,130,246,.08))',borderColor:'rgba(20,184,166,.25)'}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
              <div style={{width:32,height:32,borderRadius:10,background:'rgba(20,184,166,.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>{DAILY_TIPS[dailyTipIdx].icon}</div>
              <div style={{flex:1}}><div style={{color:'var(--text-primary)',fontSize:12,fontWeight:600}}>{L.dailyTip}</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.dailyTipSub}</div></div>
              <button onClick={()=>{setAssistantMsgs([]);navigate('assistant');}} style={{background:'rgba(20,184,166,.15)',border:'1px solid rgba(20,184,166,.3)',borderRadius:20,padding:'4px 10px',color:'#14b8a6',fontSize:10,cursor:'pointer',whiteSpace:'nowrap'}}>🤖 {L.askAssistant}</button>
            </div>
            <div style={{color:'var(--text-secondary)',fontSize:11,lineHeight:1.5}}>{DAILY_TIPS[dailyTipIdx].desc}</div>
          </div>

          {/* ── HOUSE HEALTH SCORE ── */}
          {selectedHouse && (
          <div className="card" style={{marginTop:4}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
              <div className="card-title" style={{marginBottom:0}}>{L.healthScore}</div>
              <div style={{display:'flex',alignItems:'center',gap:6}}>
                <span style={{fontSize:24,fontWeight:700,color:selectedHouse.danger>0?'#ef4444':selectedHouse.warn>0?'#eab308':'#22c55e'}}>{Math.round((selectedHouse.safe/Math.max(selectedHouse.count,1))*100)}%</span>
              </div>
            </div>
            <div style={{height:8,background:'var(--hover-row)',borderRadius:4,overflow:'hidden',display:'flex'}}>
              <div style={{height:'100%',background:'#22c55e',borderRadius:'4px 0 0 4px',width:`${(selectedHouse.safe/Math.max(selectedHouse.count,1))*100}%`,transition:'width .5s ease'}}></div>
              <div style={{height:'100%',background:'#eab308',width:`${(selectedHouse.warn/Math.max(selectedHouse.count,1))*100}%`,transition:'width .5s ease'}}></div>
              <div style={{height:'100%',background:'#ef4444',borderRadius:'0 4px 4px 0',width:`${(selectedHouse.danger/Math.max(selectedHouse.count,1))*100}%`,transition:'width .5s ease'}}></div>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',marginTop:6}}>
              <span style={{color:'#22c55e',fontSize:10}}>✓ {L.safe}: {selectedHouse.safe}</span>
              <span style={{color:'#eab308',fontSize:10}}>△ {L.warn}: {selectedHouse.warn}</span>
              <span style={{color:'#ef4444',fontSize:10}}>✕ {L.danger}: {selectedHouse.danger}</span>
            </div>
          </div>
          )}
        </>)}

        {/* ═══ ALERTS ═══ */}
        {screen==='alerts' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.alertsTitle}</span></div>
          {alerts.length === 0 && <div style={{textAlign:'center',color:'var(--text-secondary)',padding:40,fontSize:13}}>✓ {L.alertsTitle} — 0</div>}
          {alerts.map(a=>(
            <div key={a.id} className={`alert-item ${a.level==='danger'?'alert-d':'alert-w'}`}>
              <div className={`alert-dot ${a.level==='danger'?'dot-d':'dot-w'}`}>{a.icon}</div>
              <div className="alert-body"><div className="alert-name">{a.name}</div><div className="alert-msg">{a.msg}</div><div className="alert-time">{a.time}</div></div>
              <button className="dismiss-btn" onClick={()=>dismissAlert(a.id)}>×</button>
            </div>
          ))}
        </>)}

        {/* ═══ LIST ═══ */}
        {screen==='list' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.allDevices}</span></div>
          <div className="search-bar"><span>🔍</span><input type="text" placeholder={L.searchPlaceholder} value={searchQ} onChange={e=>setSearchQ(e.target.value)} /></div>
          <div className="list-filters">
            {[{k:'all' as FilterType,l:L.filterAll},{k:'outlet' as FilterType,l:L.filterPlugs},{k:'light' as FilterType,l:L.filterLights},{k:'cable' as FilterType,l:L.filterCables},{k:'switch' as FilterType,l:L.filterSwitches},{k:'sensor' as FilterType,l:L.filterSensors}].map(f=>(
              <button key={f.k} className={`filter-btn ${filterType===f.k?'active':''}`} onClick={()=>setFilterType(f.k)}>{f.l}</button>
            ))}
          </div>
          <div className="device-list">
            {filteredDevices.map(d=>(
              <button key={d.id} className="device-row" onClick={()=>showDetail(d)}>
                <div className={`dev-icon ${statusClass(d.status)}`}>{d.icon}</div>
                <div className="dev-info"><div className="dev-name">{d.name}</div><div className="dev-loc">{d.loc}</div></div>
                <div className={`status-pill ${pillClass(d.status)}`}>{pillText(d.status)}</div>
              </button>
            ))}
          </div>
        </>)}

        {/* ═══ DETAIL ═══ */}
        {screen==='detail' && detailDevice && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate(detailPrev)}>‹</button><span className="detail-title">{detailDevice.name}</span></div>
          <div className="detail-hero" style={heroStyle(detailDevice.status)}>
            <div className="detail-icon-big">{detailDevice.icon}</div>
            <div className="detail-name">{detailDevice.name}</div>
            <div className="detail-loc">{detailDevice.loc}</div>
            <div className={`status-pill ${pillClass(detailDevice.status)}`}>{pillText(detailDevice.status)}</div>
          </div>
          <div className="metric-grid">
            <div className="metric-box"><div className="metric-label">{L.voltage}</div><div className="metric-val">{detailDevice.volt}</div><div className="metric-unit">V</div></div>
            <div className="metric-box"><div className="metric-label">{L.stability}</div><div className="metric-val">{detailDevice.stab}</div><div className="metric-unit">%</div></div>
          </div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
            <span style={{color:'var(--text-secondary)',fontSize:11}}>{L.lastReading} <span style={{color:'var(--text-primary)'}}>{detailDevice.lastseen}</span></span>
            <span className="last-seen">{detailDevice.lastseen}</span>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:12}}>
            <button onClick={()=>showToast(L.diagnosticStarted)} style={{background:'rgba(20,184,166,.15)',border:'1px solid rgba(20,184,166,.3)',borderRadius:12,padding:10,color:'#0d9488',fontSize:12,cursor:'pointer',fontWeight:500}}>🔬 {L.diagnostic}</button>
            <button onClick={()=>showToast(L.reportGenerated)} style={{background:'var(--bg-row)',border:'1px solid var(--border-card)',borderRadius:12,padding:10,color:'var(--text-primary)',fontSize:12,cursor:'pointer',fontWeight:500}}>📤 {L.export_}</button>
          </div>
          <div className="card"><div className="card-title">{L.features}</div><div className="feat-list">{(FEATS[detailDevice.type]||FEATS.outlet).map((f,i)=><span key={i} className="feat-tag">{f}</span>)}</div></div>
          <div className="card" style={{marginTop:8}}>
            <div className="card-title">{L.tipsTitle}</div>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {(DEVICE_TIPS[detailDevice.type]||DEVICE_TIPS.outlet).map((t,i)=>(
                <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start',padding:'8px 10px',background:'var(--bg-row)',borderRadius:10,border:'1px solid var(--border-card)'}}>
                  <div style={{minWidth:20,height:20,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(20,184,166,.15)',borderRadius:6,fontSize:11,color:'#0d9488',fontWeight:700}}>#{i+1}</div>
                  <div style={{flex:1}}>
                    <div style={{color:'var(--text-primary)',fontSize:12,fontWeight:500,marginBottom:2}}>{t.title}</div>
                    <div style={{color:'var(--text-secondary)',fontSize:11,lineHeight:1.4}}>{t.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>)}

        {/* ═══ FAVORITES ═══ */}
        {screen==='favorites' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.navFavorites}</span></div>
          <div className="device-list">
            {favoriteDevices.length === 0 && <div style={{textAlign:'center',color:'var(--text-secondary)',padding:40,fontSize:13}}>Sin favoritos</div>}
            {favoriteDevices.map(d=>(
              <button key={d.id} className="device-row" onClick={()=>showDetail(d)}>
                <div className={`dev-icon ${statusClass(d.status)}`}>{d.icon}</div>
                <div className="dev-info"><div className="dev-name">{d.name}</div><div className="dev-loc">{d.loc}</div></div>
                <div className={`status-pill ${pillClass(d.status)}`}>{pillText(d.status)}</div>
              </button>
            ))}
          </div>
        </>)}

        {/* ═══ MAP ═══ */}
        {screen==='map' && (<>
          <div className="detail-header">
            <button className="back-btn" onClick={()=>{
              if(selectedRoomId) { setSelectedRoomId(null); }
              else if(selectedHouseId) { setSelectedHouseId(null); }
              else { navigate('home'); }
            }}>‹</button>
            <span className="detail-title">{selectedRoomId ? selectedRoom?.name : selectedHouseId ? selectedHouse?.name : L.housesTitle}</span>
          </div>

          {/* ── HOUSE SELECTOR ── */}
          {!selectedHouseId && !selectedRoomId && (<>
            <div className="section-header"><span className="section-title">{L.housesTitle}</span><span style={{color:'var(--text-secondary)',fontSize:11}}>{housesData.reduce((a,h)=>a+h.count,0)} {L.totalDevices}</span></div>
            <div className="house-list">
              {housesData.map(h=>(
                <div key={h.id} className={`house-card ${h.danger>0?'has-danger':h.warn>0?'has-warn':''}`} onClick={()=>{setSelectedHouseId(h.id);setSelectedRoomId(null);setTimeout(()=>screenRef.current&&(screenRef.current.scrollTop=0),10);}}>
                  <div className="house-header">
                    <div style={{fontSize:32}}>{h.icon}</div>
                    <div className="house-info">
                      <div className="house-name">{h.name}</div>
                      <div className="house-address">{h.address || ''}</div>
                    </div>
                    <div className={`status-pill ${h.danger>0?'pill-danger':h.warn>0?'pill-warn':'pill-safe'}`} style={{fontSize:10}}>{h.count} {L.devices}</div>
                  </div>
                  <div className="house-stats">
                    <div className="house-stat"><span className="s-safe">{h.safe} ✓</span></div>
                    <div className="house-stat"><span className="s-warn">{h.warn} △</span></div>
                    <div className="house-stat"><span className="s-danger">{h.danger} ✕</span></div>
                    <div className="house-stat" style={{marginLeft:'auto'}}><span style={{color:'var(--text-secondary)',fontSize:11}}>{h.rooms.length} {L.roomsLabel}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </>)}

          {/* ── ROOMS GRID ── */}
          {selectedHouseId && !selectedRoomId && (<>
            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:12}}>
              <button className="back-btn" style={{width:28,height:28,fontSize:14}} onClick={()=>{setSelectedHouseId(null);setTimeout(()=>screenRef.current&&(screenRef.current.scrollTop=0),10);}}>‹</button>
              <span style={{color:'var(--text-primary)',fontSize:14,fontWeight:500}}>{selectedHouse?.name}</span>
              <span style={{color:'var(--text-secondary)',fontSize:11,marginLeft:4}}>{selectedHouseRooms.length} {L.roomsLabel}</span>
            </div>
            <div className="room-grid">
              {selectedHouseRooms.map((r,i)=>(
                <div key={r.id||i} className={`room-card ${r.danger>0?'has-danger':r.warn>0?'has-warn':''}`} onClick={()=>{setSelectedRoomId(r.id||null);setTimeout(()=>screenRef.current&&(screenRef.current.scrollTop=0),10);}}>
                  <div className="room-icon">{r.icon}</div>
                  <div className="room-name">{r.name}</div>
                  <div className="room-count">{r.count} {L.roomDevices}</div>
                  <div className="room-pills">
                    {r.safe>0&&<span className="rpill rpill-s">{r.safe} ✓</span>}
                    {r.warn>0&&<span className="rpill rpill-w">{r.warn} △</span>}
                    {r.danger>0&&<span className="rpill rpill-d">{r.danger} ✕</span>}
                  </div>
                </div>
              ))}
            </div>
            {selectedHouse && selectedHouse.danger > 0 && (
            <div className="card" style={{marginTop:4}}>
              <div className="card-title">{L.mostCritical}</div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div style={{fontSize:32}}>{selectedHouseRooms.find(r=>r.danger>0)?.icon}</div>
                <div><div style={{color:'var(--text-primary)',fontSize:14,fontWeight:500}}>{selectedHouseRooms.find(r=>r.danger>0)?.name}</div><div style={{color:'#dc2626',fontSize:12,marginTop:2}}>{selectedHouse.danger} {L.devicesInDanger}</div><div style={{color:'var(--text-secondary)',fontSize:11,marginTop:2}}>{L.requiresAttention}</div></div>
              </div>
            </div>
            )}
          </>)}

          {/* ── ROOM DEVICES (INTERACTIVE) ── */}
          {selectedHouseId && selectedRoomId && selectedRoom && (<>
            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:12}}>
              <button className="back-btn" style={{width:28,height:28,fontSize:14}} onClick={()=>{setSelectedRoomId(null);setTimeout(()=>screenRef.current&&(screenRef.current.scrollTop=0),10);}}>‹</button>
              <span style={{fontSize:20}}>{selectedRoom.icon}</span>
              <span style={{color:'var(--text-primary)',fontSize:14,fontWeight:500}}>{selectedRoom.name}</span>
              <span style={{color:'var(--text-secondary)',fontSize:11,marginLeft:4}}>{(selectedRoom as any).devices?.length || 0} {L.roomDevices}</span>
            </div>
            <div className="room-devices">
              {((selectedRoom as any).devices || []).map((d: RoomDevice)=>(
                <div key={d.id} className={`room-device-card ${d.status==='danger'?'dev-border-danger':d.status==='warning'?'dev-border-warn':''}`}>
                  <div style={{display:'flex',alignItems:'center',gap:10,flex:1}}>
                    <div className={`dev-icon ${statusClass(d.status)}`} style={{opacity:d.isOn?1:0.4}}>{d.icon}</div>
                    <div className="dev-info">
                      <div className="dev-name" style={{opacity:d.isOn?1:0.5}}>{d.name}</div>
                      <div className="dev-loc">{d.loc.split('·')[0].trim()}</div>
                    </div>
                  </div>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <div style={{textAlign:'right'}}>
                      <div style={{color:d.isOn?'var(--text-primary)':'var(--text-secondary)',fontSize:12,fontWeight:500}}>{d.isOn?L.deviceOn:L.deviceOff}</div>
                      <div style={{color:'var(--text-secondary)',fontSize:10}}>{d.volt}V · {d.stab}%</div>
                    </div>
                    <button className={`toggle ${d.isOn?'on':'off'}`} onClick={()=>toggleDevice(d.id,d.isOn)}></button>
                  </div>
                </div>
              ))}
            </div>
            {((selectedRoom as any).devices || []).length === 0 && (
              <div style={{textAlign:'center',color:'var(--text-secondary)',padding:40,fontSize:13}}>Sin dispositivos en esta habitación</div>
            )}
          </>)}
        </>)}

        {/* ═══ ENERGY ═══ */}
        {screen==='energy' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.energyTitle}</span></div>
          <div className="list-filters">
            {[{k:'hoy',l:L.today},{k:'semana',l:L.week},{k:'mes',l:L.month}].map(tb=>(
              <button key={tb.k} className={`filter-btn ${energyTab===tb.k?'active':''}`} onClick={()=>setEnergyTab(tb.k)}>{tb.l}</button>
            ))}
          </div>
          <div className="energy-summary">
            <div className="energy-box"><div className="energy-val">{ed.kwh}</div><div className="energy-unit">kWh</div><div className="energy-label">{L.consumption}</div></div>
            <div className="energy-box"><div className="energy-val">{ed.cost}</div><div className="energy-unit">{L.estimated}</div><div className="energy-label">{L.cost}</div></div>
            <div className="energy-box"><div className="energy-val">{ed.peak}</div><div className="energy-unit">{L.peakHour}</div><div className="energy-label">{L.highestUse}</div></div>
            <div className="energy-box"><div className="energy-val">{ed.avg}</div><div className="energy-unit">W {L.power}</div><div className="energy-label">{L.power}</div></div>
          </div>
          <div className="card">
            <div className="card-title">{L.byRoom}</div>
            <div className="bar-chart">
              {energyByRoom.map(b=>(
                <div key={b.n} className="bar-row"><span className="bar-name">{b.n}</span><div className="bar-track"><div className="bar-fill" style={{width:b.w+'%',background:b.c}}></div></div><span className="bar-val">{b.v}</span></div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">{L.comparison}</div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--settings-border)'}}><span style={{color:'var(--text-secondary)',fontSize:12}}>{L.yesterdayAtThisTime}</span><span style={{color:'#16a34a',fontSize:12,fontWeight:500}}>▼ 12% {L.less}</span></div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 0'}}><span style={{color:'var(--text-secondary)',fontSize:12}}>{L.weeklyAvg}</span><span style={{color:'#ca8a04',fontSize:12,fontWeight:500}}>▲ 5% {L.more}</span></div>
          </div>
        </>)}

        {/* ═══ HISTORY ═══ */}
        {screen==='history' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.historyTitle}</span></div>
          <div className="list-filters">
            {[{k:'all',l:L.filterAllH},{k:'danger',l:L.filterDangers},{k:'warn',l:L.filterAlertsH},{k:'info',l:L.filterInfo}].map(f=>(
              <button key={f.k} className={`filter-btn ${histFilter===f.k?'active':''}`} onClick={()=>setHistFilter(f.k)}>{f.l}</button>
            ))}
          </div>
          {eventData.length === 0 && <div style={{textAlign:'center',color:'var(--text-secondary)',padding:40,fontSize:13}}>Sin eventos</div>}
          {Object.entries(groupedEvents).map(([day, events]) => (
            <React.Fragment key={day}>
              <div className="hist-day">{day}</div>
              {events.map((e) => (
                <div key={e.id} className="hist-item">
                  <div className={`hist-dot ${histDotMap[e.type] || 'hist-dot-i'}`} style={{marginTop:4}}></div>
                  <div className="hist-body">
                    <div className="hist-title">{e.title}</div>
                    <div className="hist-sub">{e.subtitle}</div>
                    <div className="hist-time">{e.time}</div>
                  </div>
                </div>
              ))}
            </React.Fragment>
          ))}
        </>)}

        {/* ═══ SCHEDULER ═══ */}
        {screen==='scheduler' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.schedulerTitle}</span></div>
          <div style={{color:'var(--text-secondary)',fontSize:12,marginBottom:12}}>{L.schedulerSub}</div>
          {scheduleData.map((s,i)=>(
            <SchedulerItem key={s.id} icon={s.icon} name={s.name} time={s.time} days={s.days} on={s.enabled} onToggle={async()=>{
              try {
                await fetch('/api/schedules', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id: s.id, enabled: !s.enabled }),
                });
                setScheduleData(prev => prev.map(sc => sc.id === s.id ? {...sc, enabled: !sc.enabled} : sc));
                showToast(L.scheduleUpdated);
              } catch { showToast(L.scheduleUpdated); }
            }} L={L} />
          ))}
          <button className="add-sched-btn" onClick={()=>showToast(L.scheduleEditorSoon)}>{L.newSchedule}</button>
        </>)}

        {/* ═══ NETWORK ═══ */}
        {screen==='network' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.networkTitle}</span></div>
          <div className="net-hero">
            <div style={{display:'flex',alignItems:'center',justifyContent:'center',marginBottom:8}}><span className="net-status-dot"></span><span className="net-label">{L.networkActive}</span></div>
            <div className="net-sub">WiFi · PlugNet-5G · 20 {L.devices}</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginTop:14}}>
              <div><div style={{color:'var(--text-primary)',fontSize:16,fontWeight:600}}>98%</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.availability}</div></div>
              <div><div style={{color:'var(--text-primary)',fontSize:16,fontWeight:600}}>12ms</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.latency}</div></div>
              <div><div style={{color:'var(--text-primary)',fontSize:16,fontWeight:600}}>54Mbps</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.speed}</div></div>
            </div>
          </div>
          <div className="card">
            <div className="card-title">{L.connectedDevices}</div>
            {networkData.map((n,i)=>(
              <div key={n.id} className="net-device-row">
                <div className="net-dev-info"><div className="net-dev-name">{n.name}</div><div className="net-dev-ip">{n.ip} · {n.status}</div></div>
                <div className="signal-bars">{[6,9,12,15].map((h,j)=><div key={j} className={`sb ${j<n.signal?'on':''}`} style={{height:h}}></div>)}</div>
              </div>
            ))}
          </div>
          <button onClick={()=>showToast(L.networkDiagStarted)} style={{width:'100%',padding:12,background:'rgba(20,184,166,.1)',border:'1px solid rgba(20,184,166,.3)',borderRadius:12,color:'#0d9488',fontSize:13,cursor:'pointer',fontWeight:500}}>🔧 {L.runNetworkDiag}</button>
        </>)}

        {/* ═══ SCAN ═══ */}
        {screen==='scan' && (<>
          <div className="detail-header">
            <button className="back-btn" onClick={()=>{if(scanState==='done'){resetScan();}navigate('home');}}>‹</button>
            <span className="detail-title">{L.scanTitle}</span>
            {scanState==='done' && <button className="back-btn" style={{marginLeft:'auto',width:28,height:28,fontSize:12}} onClick={resetScan}>↻</button>}
          </div>

          {/* ── IDLE / SCANNING STATE ── */}
          {scanState !== 'done' && (
          <div style={{textAlign:'center',padding:'32px 20px 20px'}}>
            <div className={scanState==='scanning'?`scan-anim-pulse`:''} style={{fontSize:64,marginBottom:16}}>{scanAnim}</div>
            <p style={{color:'var(--text-primary)',fontSize:15,fontWeight:600,marginBottom:6}}>{scanMsg||L.scanReady}</p>
            <p style={{color:'var(--text-secondary)',fontSize:12,marginBottom:24}}>{L.scanDesc}</p>
            {scanState==='scanning' && (
              <div style={{maxWidth:260,margin:'0 auto 20px'}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                  <span style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanProgress}</span>
                  <span style={{color:'var(--text-secondary)',fontSize:10}}>{Math.round(scanProgress)}%</span>
                </div>
                <div style={{height:6,background:'var(--border-card)',borderRadius:3,overflow:'hidden'}}>
                  <div style={{height:'100%',width:scanProgress+'%',background:'linear-gradient(90deg,#0d9488,#14b8a6)',borderRadius:3,transition:'width 0.3s ease'}}></div>
                </div>
              </div>
            )}
            {scanState==='idle' && (
              <button onClick={startScan} style={{background:'#0f766e',border:'none',color:'#fff',padding:'14px 40px',borderRadius:24,fontSize:14,cursor:'pointer',fontWeight:600,boxShadow:'0 4px 14px rgba(20,184,166,.35)'}}>{L.startScan}</button>
            )}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginTop:32,maxWidth:300,marginLeft:'auto',marginRight:'auto'}}>
              <div style={{background:'rgba(20,184,166,.08)',border:'1px solid rgba(20,184,166,.2)',borderRadius:12,padding:12}}>
                <div style={{fontSize:20,marginBottom:4}}>📡</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanStep1Title}</div>
                <div style={{color:'var(--text-secondary)',fontSize:9,marginTop:2}}>{L.scanStep1Desc}</div>
              </div>
              <div style={{background:'rgba(234,179,8,.08)',border:'1px solid rgba(234,179,8,.2)',borderRadius:12,padding:12}}>
                <div style={{fontSize:20,marginBottom:4}}>⚡</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanStep2Title}</div>
                <div style={{color:'var(--text-secondary)',fontSize:9,marginTop:2}}>{L.scanStep2Desc}</div>
              </div>
              <div style={{background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.2)',borderRadius:12,padding:12}}>
                <div style={{fontSize:20,marginBottom:4}}>📊</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanStep3Title}</div>
                <div style={{color:'var(--text-secondary)',fontSize:9,marginTop:2}}>{L.scanStep3Desc}</div>
              </div>
            </div>
          </div>
          )}

          {/* ── RESULTS STATE ── */}
          {scanState==='done' && (<>
            {/* Summary cards */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:12}}>
              <div style={{background:'rgba(20,184,166,.1)',border:'1px solid rgba(20,184,166,.25)',borderRadius:10,padding:'10px 8px',textAlign:'center'}}>
                <div style={{fontSize:22,fontWeight:700,color:'#14b8a6'}}>{scanResults.length}</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanTotalFound}</div>
              </div>
              <div style={{background:'rgba(234,179,8,.1)',border:'1px solid rgba(234,179,8,.25)',borderRadius:10,padding:'10px 8px',textAlign:'center'}}>
                <div style={{fontSize:22,fontWeight:700,color:'#eab308'}}>{scanUneven.length}</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanUneven}</div>
              </div>
              <div style={{background:'rgba(239,68,68,.1)',border:'1px solid rgba(239,68,68,.25)',borderRadius:10,padding:'10px 8px',textAlign:'center'}}>
                <div style={{fontSize:22,fontWeight:700,color:'#ef4444'}}>{scanResults.filter(r=>r.status==='danger').length}</div>
                <div style={{color:'var(--text-secondary)',fontSize:10}}>{L.scanDanger}</div>
              </div>
            </div>

            {/* Uneven voltage devices */}
            {scanUneven.length > 0 && (<>
              <div className="card" style={{borderColor:'rgba(239,68,68,.2)'}}>
                <div className="card-title" style={{color:'#ef4444'}}>⚠ {L.scanUnevenTitle}</div>
                <div style={{color:'var(--text-secondary)',fontSize:11,marginBottom:10}}>{L.scanUnevenDesc}</div>
                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                  {scanUneven.map((r,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:10,background:r.status==='danger'?'rgba(239,68,68,.06)':'rgba(234,179,8,.06)',borderRadius:10,border:`1px solid ${r.status==='danger'?'rgba(239,68,68,.2)':'rgba(234,179,8,.2)'}`}}>
                      <div className={`dev-icon ${r.status==='danger'?'dev-danger':'dev-warn'}`} style={{minWidth:36,height:36,fontSize:18}}>{r.icon}</div>
                      <div style={{flex:1}}>
                        <div style={{color:'var(--text-primary)',fontSize:12,fontWeight:600}}>{r.name}</div>
                        <div style={{color:'var(--text-secondary)',fontSize:10}}>{r.room} · {r.diff > 15 ? L.scanVoltHigh : L.scanVoltLow}</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{color:r.status==='danger'?'#ef4444':'#eab308',fontSize:14,fontWeight:700}}>{r.volt}V</div>
                        <div style={{color:'var(--text-secondary)',fontSize:9}}>{r.diff > 0 ? '+' : ''}{(r.volt - r.expected).toFixed(1)}V</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Repair tips for uneven devices */}
              <div className="card" style={{marginTop:8,borderColor:'rgba(234,179,8,.2)'}}>
                <div className="card-title" style={{color:'#eab308'}}>🔧 {L.scanRepairTitle}</div>
                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                  {scanUneven.slice(0,5).map((r,i)=>(
                    <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start',padding:'8px 10px',background:'var(--bg-row)',borderRadius:10,border:'1px solid var(--border-card)'}}>
                      <div style={{minWidth:22,height:22,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(234,179,8,.15)',borderRadius:6,fontSize:10,color:'#ca8a04',fontWeight:700}}>#{i+1}</div>
                      <div style={{flex:1}}>
                        <div style={{color:'var(--text-primary)',fontSize:11,fontWeight:600}}>{r.icon} {r.name} — {r.room}</div>
                        <div style={{color:'var(--text-secondary)',fontSize:10,lineHeight:1.4,marginTop:2}}>{getScanTip(r.type, r.volt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>)}

            {/* All devices safe message */}
            {scanUneven.length === 0 && (
              <div className="card" style={{borderColor:'rgba(34,197,94,.2)'}}>
                <div style={{textAlign:'center',padding:16}}>
                  <div style={{fontSize:40,marginBottom:8}}>✅</div>
                  <div style={{color:'#22c55e',fontSize:15,fontWeight:600,marginBottom:4}}>{L.scanAllGood}</div>
                  <div style={{color:'var(--text-secondary)',fontSize:11}}>{L.scanAllGoodDesc}</div>
                </div>
              </div>
            )}

            {/* Safe devices list */}
            <div className="card" style={{marginTop:8}}>
              <div className="card-title" style={{color:'#22c55e'}}>✓ {L.scanSafeTitle} ({scanSafe.length})</div>
              <div style={{display:'flex',flexDirection:'column',gap:4}}>
                {scanSafe.map((r,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 8px',borderRadius:8}}>
                    <span style={{fontSize:14}}>{r.icon}</span>
                    <span style={{color:'var(--text-primary)',fontSize:11,flex:1}}>{r.name}</span>
                    <span style={{color:'var(--text-secondary)',fontSize:10}}>{r.room}</span>
                    <span style={{color:'#22c55e',fontSize:11,fontWeight:600}}>{r.volt}V</span>
                  </div>
                ))}
              </div>
            </div>
          </>)}
        </>)}

        {/* ═══ ASSISTANT (AI) ═══ */}
        {screen==='assistant' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">🤖 {L.assistantTitle}</span></div>
          <div style={{color:'var(--text-secondary)',fontSize:12,marginBottom:12,lineHeight:1.4}}>{L.assistantSub}</div>
          {/* Chat messages */}
          <div className="chat-messages" ref={(el) => { if (el) { (el as HTMLElement).scrollTop = (el as HTMLElement).scrollHeight; } }}>
            {assistantMsgs.length === 0 && (
              <div style={{textAlign:'center',padding:'30px 16px'}}>
                <div style={{width:64,height:64,margin:'0 auto 12px',borderRadius:20,background:'linear-gradient(135deg,#0f766e 0%,#115e59 50%,#134e4a 100%)',border:'1px solid rgba(20,184,166,.35)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32}}>🤖</div>
                <div style={{color:'#fff',fontSize:15,fontWeight:600,marginBottom:6}}>{L.assistantGreeting}</div>
                <div style={{display:'inline-block',background:'rgba(20,184,166,.15)',border:'1px solid rgba(20,184,166,.3)',borderRadius:10,padding:'2px 10px',color:'#14b8a6',fontSize:10,fontWeight:500,marginBottom:10}}>⚡ AI Assistant</div>
                <div style={{color:'var(--text-secondary)',fontSize:11,lineHeight:1.5}}>{L.assistantEmpty}</div>
              </div>
            )}
            {assistantMsgs.map((m,i)=>(
              <div key={i} className={`chat-bubble ${m.role==='user'?'chat-user':'chat-ai'}`}>
                {m.role==='ai' && <div style={{fontSize:9,color:'rgba(255,255,255,.5)',marginBottom:3,fontWeight:500}}>PlugBot</div>}
                <div className="chat-bubble-text">{m.text}</div>
              </div>
            ))}
            {assistantLoading && (
              <div className="chat-bubble chat-ai">
                <div className="chat-typing"><span></span><span></span><span></span></div>
              </div>
            )}
          </div>
          {/* Suggestions */}
          {assistantMsgs.length === 0 && !assistantLoading && (
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12}}>
            {ASSISTANT_SUGGESTIONS.map((s,i)=>(
              <button key={i} className="suggestion-chip" onClick={()=>sendAssistantMsg(s)}>{s}</button>
            ))}
          </div>
          )}
          {/* Input */}
          <div className="chat-input-wrap">
            <input type="text" className="chat-input" placeholder={L.assistantPlaceholder} value={assistantInput} onChange={e=>setAssistantInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')sendAssistantMsg(assistantInput);}} />
            <button className="chat-send-btn" onClick={()=>sendAssistantMsg(assistantInput)} disabled={assistantLoading || !assistantInput.trim()}>➤</button>
          </div>
        </>)}

        {/* ═══ STATS ═══ */}
        {screen==='stats' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">📈 {L.statsTitle}</span></div>

          {/* Voltage sparkline */}
          <div className="card">
            <div className="card-title">⚡ {L.statsVoltageWeek}</div>
            <div className="stat-sparkline-wrap">
              <svg viewBox="0 0 300 60" className="stat-sparkline">
                <defs>
                  <linearGradient id="voltGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14b8a6" stopOpacity="0.3"/><stop offset="100%" stopColor="#14b8a6" stopOpacity="0"/></linearGradient>
                </defs>
                {(() => {
                  const data = WEEKLY_STATS.voltage;
                  const min = Math.min(...data)-3; const max = Math.max(...data)+3;
                  const pts = data.map((v,i)=>`${i*(300/(data.length-1))},${60-((v-min)/(max-min))*55}`).join(' ');
                  const area = pts + ` ${300},${60} 0,60`;
                  return <><path d={`M${area}`} fill="url(#voltGrad)"/><polyline points={pts} fill="none" stroke="#14b8a6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{data.map((v,i)=><circle key={i} cx={i*(300/(data.length-1))} cy={60-((v-min)/(max-min))*55} r="3.5" fill="#14b8a6" stroke="var(--bg-card)" strokeWidth="2"/>)}</>;
                })()}
              </svg>
            </div>
            <div style={{display:'flex',justifyContent:'space-between'}}>
              <span style={{color:'var(--text-secondary)',fontSize:10}}>Lun</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mar</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Jue</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Vie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Sab</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Dom</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'#14b8a6',fontSize:18,fontWeight:600}}>{Math.round(WEEKLY_STATS.voltage.reduce((a,b)=>a+b)/WEEKLY_STATS.voltage.length)}V</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsAvg}</div></div>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'var(--text-primary)',fontSize:18,fontWeight:600}}>{Math.min(...WEEKLY_STATS.voltage)}-{Math.max(...WEEKLY_STATS.voltage)}V</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsRange}</div></div>
            </div>
          </div>

          {/* Consumption sparkline */}
          <div className="card">
            <div className="card-title">🔌 {L.statsConsumptionWeek}</div>
            <div className="stat-sparkline-wrap">
              <svg viewBox="0 0 300 60" className="stat-sparkline">
                <defs>
                  <linearGradient id="consGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/></linearGradient>
                </defs>
                {(() => {
                  const data = WEEKLY_STATS.consumption;
                  const min = 0; const max = Math.max(...data)+0.5;
                  const pts = data.map((v,i)=>`${i*(300/(data.length-1))},${60-((v-min)/(max-min))*55}`).join(' ');
                  const area = pts + ` ${300},${60} 0,60`;
                  return <><path d={`M${area}`} fill="url(#consGrad)"/><polyline points={pts} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{data.map((v,i)=><circle key={i} cx={i*(300/(data.length-1))} cy={60-((v-min)/(max-min))*55} r="3.5" fill="#3b82f6" stroke="var(--bg-card)" strokeWidth="2"/>)}</>;
                })()}
              </svg>
            </div>
            <div style={{display:'flex',justifyContent:'space-between'}}>
              <span style={{color:'var(--text-secondary)',fontSize:10}}>Lun</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mar</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Jue</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Vie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Sab</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Dom</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'#3b82f6',fontSize:18,fontWeight:600}}>{WEEKLY_STATS.consumption.reduce((a,b)=>a+b).toFixed(1)} kWh</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsTotal}</div></div>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'var(--text-primary)',fontSize:18,fontWeight:600}}>{(WEEKLY_STATS.consumption.reduce((a,b)=>a+b)/7).toFixed(1)} kWh</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsAvgDaily}</div></div>
            </div>
          </div>

          {/* Stability sparkline */}
          <div className="card">
            <div className="card-title">📡 {L.statsStabilityWeek}</div>
            <div className="stat-sparkline-wrap">
              <svg viewBox="0 0 300 60" className="stat-sparkline">
                <defs>
                  <linearGradient id="stabGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a855f7" stopOpacity="0.3"/><stop offset="100%" stopColor="#a855f7" stopOpacity="0"/></linearGradient>
                </defs>
                {(() => {
                  const data = WEEKLY_STATS.stability;
                  const min = 80; const max = 100;
                  const pts = data.map((v,i)=>`${i*(300/(data.length-1))},${60-((v-min)/(max-min))*55}`).join(' ');
                  const area = pts + ` ${300},${60} 0,60`;
                  return <><path d={`M${area}`} fill="url(#stabGrad)"/><polyline points={pts} fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{data.map((v,i)=><circle key={i} cx={i*(300/(data.length-1))} cy={60-((v-min)/(max-min))*55} r="3.5" fill="#a855f7" stroke="var(--bg-card)" strokeWidth="2"/>)}</>;
                })()}
              </svg>
            </div>
            <div style={{display:'flex',justifyContent:'space-between'}}>
              <span style={{color:'var(--text-secondary)',fontSize:10}}>Lun</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mar</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Mie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Jue</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Vie</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Sab</span><span style={{color:'var(--text-secondary)',fontSize:10}}>Dom</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'#a855f7',fontSize:18,fontWeight:600}}>{Math.round(WEEKLY_STATS.stability.reduce((a,b)=>a+b)/WEEKLY_STATS.stability.length)}%</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsAvg}</div></div>
              <div style={{background:'var(--bg-row)',borderRadius:10,padding:10,textAlign:'center'}}><div style={{color:'var(--text-primary)',fontSize:18,fontWeight:600}}>{Math.min(...WEEKLY_STATS.stability)}%</div><div style={{color:'var(--text-secondary)',fontSize:10}}>{L.statsMin}</div></div>
            </div>
          </div>

          {/* Device status summary */}
          <div className="card">
            <div className="card-title">{L.statsDeviceSummary}</div>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              {Object.entries(catCounts).map(([type, count])=>(
                <div key={type} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 10px',background:'var(--bg-row)',borderRadius:10}}>
                  <span style={{fontSize:16}}>{SCREEN_ICONS[type as Screen] || '⚡'}</span>
                  <span style={{color:'var(--text-primary)',fontSize:12,flex:1,textTransform:'capitalize'}}>{type}</span>
                  <span style={{color:'var(--text-secondary)',fontSize:11}}>{count} {L.devices}</span>
                  <div style={{width:60,height:6,background:'var(--hover-row)',borderRadius:3,overflow:'hidden'}}>
                    <div style={{height:'100%',background:'#14b8a6',borderRadius:3,width:`${Math.min(count/Math.max(allDevices.length,1)*100*3,100)}%`,transition:'width .5s ease'}}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>)}

        {/* ═══ SETTINGS ═══ */}
        {screen==='settings' && (<>
          <div className="detail-header"><button className="back-btn" onClick={()=>navigate('home')}>‹</button><span className="detail-title">{L.settingsTitle}</span></div>
          <div className="settings-section-label">{L.appearance}</div>
          <div className="card" style={{marginBottom:8}}>
            <div className="settings-item" style={{cursor:'default'}}>
              <div className="settings-left"><div className="settings-icon si-teal">🌙</div><div><div className="settings-label">{L.darkMode}</div><div className="settings-sub">{L.darkModeSub}</div></div></div>
              <button className={`toggle ${isDark?'on':'off'}`} onClick={()=>{setIsDark(!isDark);localStorage.setItem('plug_dark',String(!isDark));showToast(isDark?L.darkModeOff:L.darkModeOn);}}></button>
            </div>
            <div className="settings-item" style={{cursor:'default'}}>
              <div className="settings-left"><div className="settings-icon si-blue">🔔</div><div><div className="settings-label">{L.notifications}</div><div className="settings-sub">{L.notifSub}</div></div></div>
              <button className="toggle on" onClick={e=>{e.currentTarget.classList.toggle('on');e.currentTarget.classList.toggle('off');}}></button>
            </div>
            <div className="settings-item" style={{cursor:'default'}}>
              <div className="settings-left"><div className="settings-icon si-purple">📳</div><div><div className="settings-label">{L.vibration}</div><div className="settings-sub">{L.vibrationSub}</div></div></div>
              <button className="toggle off" onClick={e=>{e.currentTarget.classList.toggle('on');e.currentTarget.classList.toggle('off');}}></button>
            </div>
          </div>
          <div className="settings-section-label">{L.regional}</div>
          <div className="card" style={{marginBottom:8}}>
            <div className="settings-item" onClick={()=>setModal('idioma')}>
              <div className="settings-left"><div className="settings-icon si-orange">🌐</div><div><div className="settings-label">{L.language}</div><div className="settings-sub">{langNames[lang]}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
            <div className="settings-item" onClick={()=>setModal('pais')}>
              <div className="settings-left"><div className="settings-icon si-blue">📍</div><div><div className="settings-label">{L.country}</div><div className="settings-sub">{valPais}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
          </div>
          <div className="settings-section-label">{L.navAlerts}</div>
          <div className="card" style={{marginBottom:8}}>
            <div className="settings-item" onClick={()=>setModal('sensibilidad')}>
              <div className="settings-left"><div className="settings-icon si-red">⚡</div><div><div className="settings-label">{L.sensitivity}</div><div className="settings-sub">{valSensibilidad}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
            <div className="settings-item" onClick={()=>setModal('tono')}>
              <div className="settings-left"><div className="settings-icon si-gray">🔊</div><div><div className="settings-label">{L.alarmTone}</div><div className="settings-sub">{valTono}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
            <div className="settings-item" onClick={()=>setModal('intervalo')}>
              <div className="settings-left"><div className="settings-icon si-teal">⏱️</div><div><div className="settings-label">{L.scanInterval}</div><div className="settings-sub">{valIntervalo}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
          </div>
          <div className="settings-section-label">{L.functions}</div>
          <div className="card" style={{marginBottom:8}}>
            {[
              {icon:'🗺️',bg:'si-green',label:L.homeMap,sub:L.homeMapSub,s:'map' as Screen},
              {icon:'⚡',bg:'si-orange',label:L.energySettings,sub:L.energySettingsSub,s:'energy' as Screen},
              {icon:'🕐',bg:'si-blue',label:L.schedSettings,sub:L.schedSettingsSub,s:'scheduler' as Screen},
              {icon:'📡',bg:'si-purple',label:L.networkSettings,sub:L.networkSettingsSub,s:'network' as Screen},
            ].map(f=>(
              <div key={f.s} className="settings-item" onClick={()=>navigate(f.s)}>
                <div className="settings-left"><div className={`settings-icon ${f.bg}`}>{f.icon}</div><div><div className="settings-label">{f.label}</div><div className="settings-sub">{f.sub}</div></div></div>
                <span className="settings-chevron">›</span>
              </div>
            ))}
          </div>
          <div className="settings-section-label">{L.dataAndSupport}</div>
          <div className="card" style={{marginBottom:8}}>
            {isInstallable && (
            <div className="settings-item" onClick={async()=>{const ok = await installApp();if(ok)showToast('App instalada correctamente');}} style={{cursor:'pointer'}}>
              <div className="settings-left"><div className="settings-icon si-green">📲</div><div><div className="settings-label">Instalar App</div><div className="settings-sub">Instala Plug Intelligence en tu dispositivo</div></div></div>
              <span style={{color:'#14b8a6',fontSize:13,fontWeight:600}}>Instalar</span>
            </div>
            )}
            {isInstalled && (
            <div className="settings-item" style={{cursor:'default'}}>
              <div className="settings-left"><div className="settings-icon si-green">✅</div><div><div className="settings-label">App Instalada</div><div className="settings-sub">Plug Intelligence está instalada en tu dispositivo</div></div></div>
              <span style={{color:'#16a34a',fontSize:12}}>Activada</span>
            </div>
            )}
            <div className="settings-item" onClick={()=>showToast(L.exportingData)}>
              <div className="settings-left"><div className="settings-icon si-gray">📦</div><div><div className="settings-label">{L.exportData}</div><div className="settings-sub">{L.exportDataSub}</div></div></div>
              <span className="settings-chevron">›</span>
            </div>
          </div>
          <div style={{textAlign:'center',marginTop:16,color:'var(--text-secondary)',fontSize:11}}>Plug Intelligence v2.1.0</div>
        </>)}
        </div>

        {/* ═══ NAV ═══ */}
        <nav className="nav">
          {[
            {s:'home' as Screen,i:'🏠',l:L.navHome},
            {s:'alerts' as Screen,i:'🔔',l:L.navAlerts},
            {s:'list' as Screen,i:'📋',l:L.navList},
            {s:'favorites' as Screen,i:'⭐',l:L.navFavorites},
            {s:'settings' as Screen,i:'⚙️',l:L.navSettings},
          ].map(n=>(
            <button key={n.s} className={`nav-btn ${NAV_SCREENS.includes(screen)?(screen===n.s?'active':''):''}`} onClick={()=>navigate(n.s)}><div className="nav-icon">{n.i}</div>{n.l}</button>
          ))}
        </nav>

        {/* ═══ MODALS ═══ */}

        {/* Language Modal */}
        <div className={`modal-overlay ${modal==='idioma'?'open':''}`} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div className="modal-sheet"><div className="modal-handle"></div><div className="modal-title">{L.selectLanguage}</div>
            {(Object.keys(T) as LangCode[]).map(l=>(
              <button key={l} className={`modal-option ${lang===l?'selected':''}`} onClick={()=>changeLang(l)}>
                <span className="modal-option-label">{langFlags[l]} {langNames[l]}</span><span className="modal-option-check">✓</span>
              </button>
            ))}
            <button className="modal-cancel" onClick={closeModal}>{L.cancel}</button>
          </div>
        </div>

        {/* Country Modal */}
        <div className={`modal-overlay ${modal==='pais'?'open':''}`} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div className="modal-sheet"><div className="modal-handle"></div><div className="modal-title">{L.selectCountry}</div>
            {countriesByRegion[lang].map(region=>(
              <React.Fragment key={region.regionKey}>
                <div className="region-label">{region.regionName}</div>
                {region.countries.map(c=>(
                  <button key={c.code+region.regionKey} className={`modal-option ${valPais===c.name?'selected':''}`} onClick={()=>{setValPais(c.name);closeModal();showToast(L.saved+c.name);}}>
                    <span className="modal-option-label">{c.flag} {c.name}</span><span className="modal-option-check">✓</span>
                  </button>
                ))}
              </React.Fragment>
            ))}
            <button className="modal-cancel" onClick={closeModal}>{L.cancel}</button>
          </div>
        </div>

        {/* Sensitivity Modal */}
        <div className={`modal-overlay ${modal==='sensibilidad'?'open':''}`} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div className="modal-sheet"><div className="modal-handle"></div><div className="modal-title">{L.sensitivity}</div>
            {[
              {l:'🟢 Baja — solo alertas críticas',v:'Baja'},
              {l:'🟡 Media — alertas y advertencias',v:'Media'},
              {l:'🔴 Alta — detección completa',v:'Alta'},
            ].map(o=>(
              <button key={o.v} className={`modal-option ${valSensibilidad===o.v?'selected':''}`} onClick={()=>{setValSensibilidad(o.v);closeModal();showToast(L.saved+o.v);}}>
                <span className="modal-option-label">{o.l}</span><span className="modal-option-check">✓</span>
              </button>
            ))}
            <button className="modal-cancel" onClick={closeModal}>{L.cancel}</button>
          </div>
        </div>

        {/* Tone Modal */}
        <div className={`modal-overlay ${modal==='tono'?'open':''}`} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div className="modal-sheet"><div className="modal-handle"></div><div className="modal-title">{L.alarmTone}</div>
            {[{l:'🔔 Alerta Clásica',v:'Alerta Clásica'},{l:'🎵 Pulso Suave',v:'Pulso Suave'},{l:'🚨 Sirena',v:'Sirena'},{l:'📟 Beep Digital',v:'Beep Digital'},{l:'📳 Solo vibración',v:'Solo vibración'}].map(o=>(
              <button key={o.v} className={`modal-option ${valTono===o.v?'selected':''}`} onClick={()=>{setValTono(o.v);closeModal();showToast(L.saved+o.v);}}>
                <span className="modal-option-label">{o.l}</span><span className="modal-option-check">✓</span>
              </button>
            ))}
            <button className="modal-cancel" onClick={closeModal}>{L.cancel}</button>
          </div>
        </div>

        {/* Interval Modal */}
        <div className={`modal-overlay ${modal==='intervalo'?'open':''}`} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div className="modal-sheet"><div className="modal-handle"></div><div className="modal-title">{L.scanInterval}</div>
            {[{l:'⚡ Cada 1 min — mayor consumo',v:'Cada 1 min'},{l:'✅ Cada 5 min — recomendado',v:'Cada 5 min'},{l:'🔋 Cada 15 min — ahorro energía',v:'Cada 15 min'},{l:'🖐 Manual — solo al escanear',v:'Manual'}].map(o=>(
              <button key={o.v} className={`modal-option ${valIntervalo===o.v?'selected':''}`} onClick={()=>{setValIntervalo(o.v);closeModal();showToast(L.saved+o.v);}}>
                <span className="modal-option-label">{o.l}</span><span className="modal-option-check">✓</span>
              </button>
            ))}
            <button className="modal-cancel" onClick={closeModal}>{L.cancel}</button>
          </div>
        </div>

      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   SCHEDULER ITEM COMPONENT
   ═══════════════════════════════════════ */
function SchedulerItem({icon,name,time,days,on,onToggle,L}: {
  icon:string;name:string;time:string;days:string;on:boolean;onToggle:()=>void;L:typeof T.es;
}) {
  const [isOn, setIsOn] = useState(on);
  return (
    <div className="sched-item">
      <div className="sched-left">
        <div className="sched-icon">{icon}</div>
        <div>
          <div className="sched-name">{name}</div>
          <div className="sched-time">{time}</div>
          <div className="sched-days">{days.split('').map((d,i)=><div key={i} className={`day-chip ${isOn?'on':''}`}>{d}</div>)}</div>
        </div>
      </div>
      <button className={`toggle ${isOn?'on':'off'}`} onClick={()=>{setIsOn(!isOn);onToggle();}}></button>
    </div>
  );
}
