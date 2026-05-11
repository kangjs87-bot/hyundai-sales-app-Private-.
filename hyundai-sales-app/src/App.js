import './storage.js';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Papa from 'papaparse';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import {
  Plus, Search, Phone, Car, FileText, Edit2, Trash2, X, Users, Zap, Calendar,
  ChevronDown, Bell, BellOff, Download, Upload, RefreshCw, CheckCircle2,
  MessageSquarePlus, AlertTriangle, Clock, Save, Camera, Image as ImageIcon,
  Award, TrendingUp, DollarSign, Wallet, Receipt, Briefcase, ArrowRight,
  CheckSquare, Square, Sparkles, Tag, Info
} from 'lucide-react';

// ─── Reference Data ─────────────────────────────────────────
const VEHICLE_GROUPS = [
  { category: '세단', models: ['아반떼', '쏘나타', '그랜저'] },
  { category: 'SUV', models: ['베뉴', '코나', '투싼', '싼타페', '팰리세이드'] },
  { category: '경차', models: ['캐스퍼'] },
  { category: '전기차', models: ['아이오닉 5', '아이오닉 6', '아이오닉 9', '코나 일렉트릭', '캐스퍼 일렉트릭'] },
  { category: '승합/상용', models: ['스타리아', '포터'] },
  { category: 'N 고성능', models: ['아반떼 N', '코나 N', '아이오닉 5 N'] },
];
const VEHICLE_TO_CATEGORY = VEHICLE_GROUPS.reduce((a, g) => { g.models.forEach(m => a[m] = g.category); return a; }, {});
const TIMINGS = [
  { value: '1개월 이내', short: '즉시', tone: 'red' },
  { value: '1-3개월', short: '단기', tone: 'orange' },
  { value: '3-6개월', short: '중기', tone: 'blue' },
  { value: '6개월 이상', short: '장기', tone: 'slate' },
  { value: '미정', short: '미정', tone: 'gray' },
];
const TIMING_TONE = {
  red:    { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
  blue:   { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500' },
  slate:  { bg: 'bg-slate-100', text: 'text-slate-700',  border: 'border-slate-200',  dot: 'bg-slate-500' },
  gray:   { bg: 'bg-zinc-100',  text: 'text-zinc-600',   border: 'border-zinc-200',   dot: 'bg-zinc-400' },
};
const CONTRACT_STEPS = [
  { key: 'contractDeposit',  label: '계약금 입금', icon: '💰' },
  { key: 'deliveryPayment',  label: '인도금 입금 · 카드결제', icon: '💳' },
  { key: 'installment',      label: '할부 신청 승인 · 집행', icon: '📋' },
  { key: 'release',          label: '차량 출고', icon: '🚗' },
  { key: 'insurance',        label: '보험 가입', icon: '🛡️' },
  { key: 'registration',     label: '등록 완료', icon: '✅' },
];

// ─── 2026년 5월 프로모션 (업로드 자료 기반) ─────────
const PROMO_MONTH = '2026년 5월';
const PROMO_VALID = '2026.05.01 ~ 06.30 출고시';
const COMMON_TARGETS = [
  { name: 'H 패밀리 타겟조건', benefit: '20만원', desc: '직계존비속/배우자/형제자매 中 현대차 신차 구매이력 (출생일 76.01.01~07.12.31)', vehicles: ['쏘나타','그랜저','싼타페','스타리아','아이오닉 5','아이오닉 6','아이오닉 9','넥쏘','포터'] },
  { name: 'MY HERO 타겟조건', benefit: '30만원', desc: '교사/교수/교직원, 공무원(중앙·지방·군인·경찰·소방·교정)', vehicles: ['쏘나타','그랜저','싼타페','스타리아','아이오닉 5','아이오닉 6','아이오닉 9','넥쏘','포터'] },
];
// vehicle name → promotion details
const PROMO_BY_VEHICLE = {
  '아반떼': { highlights: ['모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%','전시차 20만'], targets: [], generation: null, tradeIn: { ours: '50만', others: '30만' } },
  '쏘나타': { highlights: ['H패밀리 20만 / MY HERO 30만','30만 유류비 지원 (전용카드 15만 DC + 15만 캐시백)','쏘나타 유예형 할부 최저 20만원대 월납입금','30만 주유권 추가 혜택','5월 저금리 36M 3.0% / 48M 3.5% / 60M 4.0%'], targets: ['H패밀리','MY HERO'], generation: { '25년 12월 이전': '200만', '26년 1월': '200만', '2월': '200만', '3월': '150만', '4월': '100만' }, tradeIn: { ours: '50만', others: '30만' } },
  '그랜저': { highlights: ['기본조건 150만','H패밀리 20만 / MY HERO 30만','모빌리티 할부 36M 4.7%/48M 4.8%/60M 4.9% (DT23: 5.4%)'], targets: ['H패밀리','MY HERO'], generation: { '25년 12월 이전': '200만', '26년 1월': '200만', '2월': '200만', '3월': '150만', '4월': '100만' }, tradeIn: { ours: '50만', others: '30만' } },
  '베뉴': { highlights: ['운전결심 X PLCC 20만 캐시백','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%'], targets: [], generation: null, tradeIn: { ours: '50만', others: '30만' } },
  '코나': { highlights: ['운전결심 X PLCC 20만 캐시백','HEV 가능','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%'], targets: [], generation: { '25년 12월 이전': '50만', '26년 1월': '50만', '2월': '50만', '3월': '-', '4월': '-' }, tradeIn: { ours: '50만', others: '30만' } },
  '투싼': { highlights: ['HEV 가능','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%','전시차 20만'], targets: [], generation: null, tradeIn: { ours: '50만', others: '30만' } },
  '싼타페': { highlights: ['H패밀리 20만 / MY HERO 30만','30만 유류비 지원 + Welcome Back SUV 50만','싼타페 유예형 할부 최저 30만원대 월납입금','5월 저금리 36M 3.0% / 48M 3.5% / 60M 4.0%','30만 주유권 추가 혜택'], targets: ['H패밀리','MY HERO','Welcome Back SUV'], generation: { '25년 12월 이전': '250만', '26년 1월': '250만', '2월': '250만', '3월': '150만', '4월': '150만' }, tradeIn: { ours: '50만', others: '30만' } },
  '팰리세이드': { highlights: ['특별조건 50만 ~ 최대 100만','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%','전시차 50만'], targets: [], generation: { '25년 12월 이전': '특별조건 50~100만', '26년 1월': '특별조건 50~100만', '2월': '특별조건 50~100만', '3월': '-', '4월': '-' }, tradeIn: { ours: '50만', others: '30만' } },
  '캐스퍼': { highlights: ['운전결심 X PLCC 20만 캐시백 (HEV, N, EV 포함)','전시차 30만'], targets: [], generation: null, tradeIn: { ours: '-', others: '-' } },
  '아이오닉 5': { highlights: ['H패밀리 20만 / MY HERO 30만','7년 이상 노후차 보유 30만','현대 EV 부담 DOWN 통한 최저 10만원대 월납입금','차량반납 유예형 할부 금리 2.8% (유예율/잔가보장율 45%, 39개월)','40만 수소 충전 크레딧 / EV 에브리케어 20만 크레딧','모빌리티 할부 36M 4.7%/48M 4.8%/60M 4.9%'], targets: ['H패밀리','MY HERO','노후차'], generation: { '25년 12월 이전': '특별조건 100~200만', '26년 1월': '특별조건 100~200만', '2월': '특별조건 100~200만', '3월': '-', '4월': '100만' }, tradeIn: { ours: '100만', others: '50만' } },
  '아이오닉 6': { highlights: ['H패밀리 20만 / MY HERO 30만','7년 이상 노후차 보유 30만','현대 EV 부담 DOWN 통한 최저 10만원대 월납입금','차량반납 유예형 할부 금리 2.8% (유예율/잔가보장율 60%, 36개월)','EV 에브리케어 20만 크레딧'], targets: ['H패밀리','MY HERO','노후차'], generation: { '25년 12월 이전': '특별조건 100~200만', '26년 1월': '200만', '2월': '200만', '3월': '200만', '4월': '100만' }, tradeIn: { ours: '100만', others: '50만' } },
  '아이오닉 9': { highlights: ['🏆 올해의 차 3관왕 기념 100만 (5월 계약, 6월 내 출고시)','H패밀리 20만 / MY HERO 30만','7년 이상 노후차 보유 30만','생산월 조건 강화 최대 300만','현대 EV 부담 DOWN 최저 10만원대 월납입금','VIP 플러스 렌트/리스: VIP 서비스형 300만 크레딧 (건강검진·임시컨설팅·바다스파)'], targets: ['H패밀리','MY HERO','노후차','VIP 플러스'], generation: { '25년 12월 이전': '300만', '26년 1월': '300만', '2월': '300만', '3월': '-', '4월': '200만' }, tradeIn: { ours: '100만', others: '50만' } },
  '코나 일렉트릭': { highlights: ['7년 이상 노후차 보유 30만','EV 에브리케어 20만 크레딧','현대 EV 부담 DOWN 최저 10만원대 월납입금','모빌리티 할부 36M 4.7%/48M 4.8%/60M 4.9%'], targets: ['노후차'], generation: { '25년 12월 이전': '특별조건 100~200만', '26년 1월': '특별조건 100~200만', '2월': '특별조건 100~200만', '3월': '-', '4월': '-' }, tradeIn: { ours: '100만', others: '50만' } },
  '캐스퍼 일렉트릭': { highlights: ['EV 에브리케어 20만 크레딧'], targets: [], generation: null, tradeIn: { ours: '-', others: '-' } },
  '스타리아': { highlights: ['상생파트너 충전비 지원 (1차산업, 영업용 50만)','40만 유류비 지원 / 20만 증정비','7년 이상 노후차 보유 50만','H패밀리 20만 / MY HERO 30만','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%','전시차 30만'], targets: ['H패밀리','MY HERO','노후차','상생파트너'], generation: { '25년 12월 이전': '200만', '26년 1월': '100만', '2월': '100만', '3월': '-', '4월': '100만(특장 제외)' }, tradeIn: { ours: '50만', others: '30만' } },
  '포터': { highlights: ['포터 LPDi 유예형 할부 최저 30만원대 월납입금 (유예 최대 55%)','40만 충전비 지원 (20만 할인 + SK가스 20만 충전비)','H패밀리 20만 / MY HERO 30만','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%','전시차 30만/50만'], targets: ['H패밀리','MY HERO','상생파트너'], generation: { '25년 12월 이전': '100만', '26년 1월': '100만', '2월': '100만', '3월': '-', '4월': '100만' }, tradeIn: { ours: '50만', others: '30만' } },
  '아반떼 N': { highlights: ['운전결심 X PLCC 20만 캐시백','모빌리티 할부 36M 5.2%/48M 5.3%/60M 5.4%'], targets: [], generation: null, tradeIn: { ours: '50만', others: '30만' } },
  '코나 N': { highlights: ['운전결심 X PLCC 20만 캐시백 (HEV, N 포함)'], targets: [], generation: null, tradeIn: { ours: '50만', others: '30만' } },
  '아이오닉 5 N': { highlights: ['7년 이상 노후차 보유 30만','40만 수소 충전 크레딧 / EV 에브리케어 20만 크레딧'], targets: ['노후차'], generation: null, tradeIn: { ours: '100만', others: '50만' } },
};
const TRADE_IN_RULES = [
  { car: '현대 국내승용 (상용/팰리세이드/캐스퍼/포터 제외)', ours: '50만', others: '30만' },
  { car: '현대 국내승용 EV (캐스퍼EV 제외)', ours: '100만', others: '50만' },
  { car: '포터EV / ST1 / 포터LPDi', ours: '100만', others: '100만 (매각 차종/브랜드 무관)' },
  { car: '더 올 뉴 넥쏘 (넥쏘 외 차종 매각 적용 26.05~)', ours: '200만', others: '100만' },
];

const STORAGE_KEY = 'hyundai-prospects-v3';
const NOTIFIED_KEY = 'hyundai-notified-v1';
const PROMO_PDF_KEY = 'hyundai-promo-pdf-v1';
const PHOTO_PREFIX = 'photo:';
const HYUNDAI_NAVY = '#002C5F';
const HYUNDAI_BLUE = '#00AAD2';
const POLL_INTERVAL = 15000;
const MAX_PHOTO_SIZE = 1000;
const PHOTO_QUALITY = 0.75;

// ─── Utilities ─────────────────────────────
const fp = v => { const d = (v || '').replace(/\D/g, '').slice(0,11); if(d.length<4)return d; if(d.length<8)return `${d.slice(0,3)}-${d.slice(3)}`; return `${d.slice(0,3)}-${d.slice(3,7)}-${d.slice(7)}`; };
const tt = t => TIMING_TONE[TIMINGS.find(x => x.value === t)?.tone || 'gray'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const fd = ts => { const d = new Date(ts); return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`; };
const fdt = ts => { const d = new Date(ts); return `${fd(ts)} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const fw = n => (n==null||isNaN(n))?'0원':Math.round(n).toLocaleString('ko-KR')+'원';
const pw = s => { const n = Number((s||'').toString().replace(/[^\d-]/g,'')); return isNaN(n)?0:n; };
const ds = s => s ? new Date(`${s}T00:00:00`).getTime() : null;
const db = (a,b) => Math.round((ds(b)-ds(a))/86400000);
const gds = s => { if(!s) return null; const t=today(); if(s===t)return 'today'; if(s<t)return 'overdue'; if(db(t,s)<=3) return 'soon'; return 'future'; };
const mua = list => list.reduce((m,p) => Math.max(m, p.updatedAt||0), 0);
const ml = m => m ? `${m.split('-')[0]}.${m.split('-')[1]}` : '';

function migrate(p) {
  if (p._v === 3) return p;
  const consultations = (p.consultations || []).map(c => ({ ...c, photos: c.photos || [] }));
  if (p.notes && consultations.length === 0) {
    consultations.push({ id: `c_${p.createdAt}_init`, content: p.notes.trim(), timestamp: p.createdAt, photos: [] });
  }
  const { notes, ...rest } = p;
  return { ...rest, consultations, contactDate: p.contactDate || null, contractDate: p.contractDate || null,
    status: p.status || 'prospect', contract: p.contract || null, _v: 3 };
}

// Photo helpers
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = e => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        let { width: w, height: h } = img;
        if (w > h && w > MAX_PHOTO_SIZE) { h = h*MAX_PHOTO_SIZE/w; w = MAX_PHOTO_SIZE; }
        else if (h > MAX_PHOTO_SIZE) { w = w*MAX_PHOTO_SIZE/h; h = MAX_PHOTO_SIZE; }
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'white'; ctx.fillRect(0,0,w,h);
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob(b => {
          if (!b) return reject(new Error('fail'));
          const r2 = new FileReader();
          r2.onload = () => resolve(r2.result);
          r2.onerror = reject;
          r2.readAsDataURL(b);
        }, 'image/jpeg', PHOTO_QUALITY);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
const savePhoto = async d => { const id=`ph_${Date.now()}_${Math.random().toString(36).slice(2,8)}`; try { await window.storage.set(PHOTO_PREFIX+id, d); return id; } catch { return null; } };
const loadPhoto = async id => { try { const r = await window.storage.get(PHOTO_PREFIX+id); return r?.value || null; } catch { return null; } };
const deletePhoto = async id => { try { await window.storage.delete(PHOTO_PREFIX+id); } catch {} };

function newContract(v, c) {
  return {
    contractedAt: Date.now(), finalVehicle: v || '',
    progress: CONTRACT_STEPS.reduce((a,s) => { a[s.key]={done:false,date:null}; return a; }, {}),
    commission: pw(c) || 0, expenses: [],
  };
}
const totExp = c => !c?0:(c.expenses||[]).reduce((s,e)=>s+(Number(e.amount)||0), 0);
const netM = c => !c?0:(c.commission||0) - totExp(c);
const progN = c => !c?0:CONTRACT_STEPS.filter(s=>c.progress?.[s.key]?.done).length;
function monthlyProfit(prospects) {
  const b = new Map();
  prospects.forEach(p => {
    if (p.status !== 'contract' || !p.contract) return;
    const rd = p.contract.progress?.release?.date;
    if (!rd) return;
    const m = rd.slice(0,7);
    if (!b.has(m)) b.set(m, { contracts: 0, commission: 0, expense: 0, net: 0 });
    const x = b.get(m);
    x.contracts++; x.commission += p.contract.commission || 0;
    x.expense += totExp(p.contract); x.net = x.commission - x.expense;
  });
  return Array.from(b.entries()).sort((a,b) => a[0].localeCompare(b[0])).map(([month,d])=>({month,...d}));
}

// ═══════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════
export default function App() {
  const [prospects, setProspects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('prospects');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filterVehicle, setFilterVehicle] = useState('전체');
  const [filterTiming, setFilterTiming] = useState('전체');
  const [filterAlert, setFilterAlert] = useState('전체');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [showPdfViewer, setShowPdfViewer] = useState(false);
  const [convertingId, setConvertingId] = useState(null);
  const [expenseModalFor, setExpenseModalFor] = useState(null);
  const [editCommissionFor, setEditCommissionFor] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [promoPdf, setPromoPdf] = useState(null); // dataUrl
  const [notifPerm, setNotifPerm] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported');
  const [toast, setToast] = useState(null);
  const [, forceTick] = useState(0);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [timing, setTiming] = useState('');
  const [contactDate, setContactDate] = useState('');
  const [contractDate, setContractDate] = useState('');
  const [initialNote, setInitialNote] = useState('');

  const prospectsRef = useRef(prospects);
  prospectsRef.current = prospects;
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const photoCacheRef = useRef(new Map());
  const [photoCacheVersion, setPhotoCacheVersion] = useState(0);

  const getPhoto = id => photoCacheRef.current.get(id);
  const ensurePhoto = useCallback(async id => {
    if (photoCacheRef.current.has(id)) return;
    photoCacheRef.current.set(id, 'loading');
    const url = await loadPhoto(id);
    if (url) photoCacheRef.current.set(id, url);
    else photoCacheRef.current.delete(id);
    setPhotoCacheVersion(v => v+1);
  }, []);

  useEffect(() => {
    if (!document.querySelector('link[data-pretendard]')) {
      const link = document.createElement('link');
      link.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css';
      link.rel = 'stylesheet'; link.setAttribute('data-pretendard','true');
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    const t = setInterval(() => forceTick(n => n+1), 30000);
    return () => clearInterval(t);
  }, []);

  const fetchRemote = useCallback(async (silent=false) => {
    if (!silent) setSyncing(true);
    try {
      const r = await window.storage.get(STORAGE_KEY);
      const remote = (r && r.value) ? JSON.parse(r.value).map(migrate) : [];
      const rm = mua(remote), lm = mua(prospectsRef.current);
      if (rm > lm || remote.length !== prospectsRef.current.length) setProspects(remote);
      setLastSync(Date.now());
    } catch (e) { setLastSync(Date.now()); }
    finally { if (!silent) setSyncing(false); }
  }, []);

  useEffect(() => {
    (async () => {
      await fetchRemote(true);
      try { const r = await window.storage.get(PROMO_PDF_KEY); if (r?.value) setPromoPdf(r.value); } catch {}
      setLoading(false);
    })();
    let id = null;
    const start = () => { if (!id) id = setInterval(() => fetchRemote(true), POLL_INTERVAL); };
    const stop = () => { if (id) { clearInterval(id); id = null; } };
    const onVis = () => { if (document.visibilityState === 'visible') { fetchRemote(true); start(); } else stop(); };
    const onFocus = () => fetchRemote(true);
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onFocus);
    return () => { stop(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', onFocus); };
  }, [fetchRemote]);

  async function persist(list) {
    setProspects(list);
    try { await window.storage.set(STORAGE_KEY, JSON.stringify(list)); setLastSync(Date.now()); }
    catch (e) { showToast('저장 실패','error'); }
  }
  function showToast(message, kind='success') { setToast({message,kind}); setTimeout(()=>setToast(null), 3000); }

  const alerts = useMemo(() => {
    const today_ = [], overdue = [], soon = [];
    const t = today();
    prospects.forEach(p => {
      if (p.status === 'contract') return;
      const cs = gds(p.contactDate), ks = gds(p.contractDate);
      if (cs === 'today') today_.push({ p, kind:'contact' });
      if (ks === 'today') today_.push({ p, kind:'contract' });
      if (cs === 'overdue') overdue.push({ p, kind:'contact', days: -db(t, p.contactDate) });
      if (ks === 'overdue') overdue.push({ p, kind:'contract', days: -db(t, p.contractDate) });
      if (cs === 'soon') soon.push({ p, kind:'contact', days: db(t, p.contactDate) });
      if (ks === 'soon') soon.push({ p, kind:'contract', days: db(t, p.contractDate) });
    });
    return { today: today_, overdue, soon };
  }, [prospects]);

  useEffect(() => {
    if (loading || notifPerm !== 'granted' || alerts.today.length === 0) return;
    (async () => {
      let n = { date:'', ids:[] };
      try { const r = await window.storage.get(NOTIFIED_KEY); if (r?.value) n = JSON.parse(r.value); } catch {}
      const t = today();
      if (n.date !== t) n = { date: t, ids: [] };
      let did = false;
      alerts.today.forEach(({p,kind}) => {
        const k = `${p.id}-${kind}`;
        if (n.ids.includes(k)) return;
        const title = kind === 'contact' ? '📞 오늘 연락 예정' : '✍️ 오늘 계약 예정';
        try { new Notification(title, { body: `${p.name} (${p.phone})\n${p.vehicle}` }); n.ids.push(k); did = true; } catch {}
      });
      if (did) try { await window.storage.set(NOTIFIED_KEY, JSON.stringify(n)); } catch {}
    })();
  }, [alerts.today, loading, notifPerm]);

  async function reqNotif() {
    if (typeof Notification === 'undefined') return showToast('알림 미지원','error');
    try {
      const r = await Notification.requestPermission();
      setNotifPerm(r);
      if (r === 'granted') { showToast('알림이 켜졌습니다'); new Notification('현대자동차 가망고객 관리', {body:'정상 작동합니다.'}); }
      else showToast('권한 거부','error');
    } catch { showToast('실패','error'); }
  }

  function resetForm() { setName('');setPhone('');setVehicle('');setTiming('');setContactDate('');setContractDate('');setInitialNote('');setEditingId(null); }
  function openNew() { resetForm(); setShowForm(true); }
  function openEdit(p) { setName(p.name);setPhone(p.phone);setVehicle(p.vehicle);setTiming(p.timing);setContactDate(p.contactDate||'');setContractDate(p.contractDate||'');setInitialNote('');setEditingId(p.id);setShowForm(true); }
  function handleSubmit() {
    if (!name.trim() || !phone.trim() || !vehicle || !timing) { alert('필수 항목을 입력하세요'); return; }
    const now = Date.now();
    let next;
    if (editingId) {
      next = prospects.map(p => p.id === editingId ? { ...p, name:name.trim(), phone:fp(phone), vehicle, timing, contactDate:contactDate||null, contractDate:contractDate||null, updatedAt:now } : p);
      showToast('수정되었습니다');
    } else {
      const cs = [];
      if (initialNote.trim()) cs.push({id:`c_${now}_init`,content:initialNote.trim(),timestamp:now,photos:[]});
      next = [{id:`p_${now}_${Math.random().toString(36).slice(2,8)}`,name:name.trim(),phone:fp(phone),vehicle,timing,contactDate:contactDate||null,contractDate:contractDate||null,consultations:cs,status:'prospect',contract:null,createdAt:now,updatedAt:now,_v:3}, ...prospects];
      showToast('등록되었습니다');
    }
    persist(next); resetForm(); setShowForm(false);
  }
  async function handleDelete(id) {
    if (!confirm('이 고객을 삭제하시겠습니까?\n모든 상담·사진이 함께 삭제됩니다.')) return;
    const t = prospects.find(p => p.id === id);
    if (t) await Promise.all((t.consultations||[]).flatMap(c=>c.photos||[]).map(deletePhoto));
    persist(prospects.filter(p => p.id !== id));
    if (expandedId === id) setExpandedId(null);
    showToast('삭제되었습니다');
  }
  function addConsult(pid, content, photoIds=[]) {
    if (!content.trim() && photoIds.length === 0) return;
    const now = Date.now();
    persist(prospects.map(p => p.id === pid ? { ...p, consultations:[...(p.consultations||[]),{id:`c_${now}_${Math.random().toString(36).slice(2,6)}`,content:content.trim(),timestamp:now,photos:photoIds}], updatedAt:now } : p));
    showToast('상담 내역 추가됨');
  }
  function updConsult(pid, cid, content) { persist(prospects.map(p => p.id === pid ? { ...p, consultations: p.consultations.map(c => c.id === cid ? {...c, content:content.trim()} : c), updatedAt:Date.now() } : p)); }
  async function delConsult(pid, cid) {
    if (!confirm('삭제하시겠습니까?')) return;
    const t = prospects.find(p => p.id === pid);
    const c = t?.consultations.find(x => x.id === cid);
    if (c?.photos?.length) await Promise.all(c.photos.map(deletePhoto));
    persist(prospects.map(p => p.id === pid ? { ...p, consultations: p.consultations.filter(c => c.id !== cid), updatedAt:Date.now() } : p));
  }
  function addPhotos(pid, cid, ids) {
    persist(prospects.map(p => p.id === pid ? { ...p, consultations: p.consultations.map(c => c.id === cid ? {...c, photos:[...(c.photos||[]),...ids]} : c), updatedAt:Date.now() } : p));
  }
  async function rmPhoto(pid, cid, phid) {
    if (!confirm('이 사진을 삭제하시겠습니까?')) return;
    await deletePhoto(phid);
    persist(prospects.map(p => p.id === pid ? { ...p, consultations: p.consultations.map(c => c.id === cid ? {...c, photos:(c.photos||[]).filter(id => id !== phid)} : c), updatedAt:Date.now() } : p));
  }
  async function uploadPhotos(files, cb) {
    const ids = [];
    for (const f of files) {
      try {
        if (!f.type.startsWith('image/')) continue;
        const d = await compressImage(f);
        const id = await savePhoto(d);
        if (id) { photoCacheRef.current.set(id, d); ids.push(id); }
      } catch {}
    }
    setPhotoCacheVersion(v => v+1);
    if (ids.length) { showToast(`사진 ${ids.length}장 업로드`); cb?.(ids); }
    else showToast('사진 업로드 실패','error');
  }

  function promote(pid, fv, c) {
    persist(prospects.map(p => p.id === pid ? { ...p, status:'contract', contract: newContract(fv || p.vehicle, c), updatedAt:Date.now() } : p));
    showToast('계약 고객으로 전환되었습니다');
  }
  function revert(pid) {
    if (!confirm('계약을 취소하고 가망고객으로 되돌리시겠습니까?\n진행 단계·수당·지출 정보가 모두 삭제됩니다.')) return;
    persist(prospects.map(p => p.id === pid ? { ...p, status:'prospect', contract:null, updatedAt:Date.now() } : p));
  }
  function toggleStep(pid, k) {
    persist(prospects.map(p => {
      if (p.id !== pid || !p.contract) return p;
      const cur = p.contract.progress[k]; const nd = !cur.done;
      return { ...p, contract: { ...p.contract, progress: { ...p.contract.progress, [k]: { done:nd, date: nd ? (cur.date || today()) : null } } }, updatedAt: Date.now() };
    }));
  }
  function updStepDate(pid, k, d) {
    persist(prospects.map(p => p.id === pid && p.contract ? { ...p, contract: { ...p.contract, progress: { ...p.contract.progress, [k]: { ...p.contract.progress[k], date: d || null } } }, updatedAt: Date.now() } : p));
  }
  function updCommission(pid, a) { persist(prospects.map(p => p.id === pid && p.contract ? { ...p, contract:{...p.contract, commission: pw(a)}, updatedAt:Date.now() } : p)); showToast('수당 저장됨'); }
  function addExp(pid, l, a, d) {
    if (!l.trim() || !a) return;
    const e = { id:`e_${Date.now()}_${Math.random().toString(36).slice(2,6)}`, label:l.trim(), amount:pw(a), date:d||today() };
    persist(prospects.map(p => p.id === pid && p.contract ? { ...p, contract:{...p.contract, expenses:[...(p.contract.expenses||[]), e]}, updatedAt:Date.now() } : p));
    showToast('지출 추가됨');
  }
  function updExp(pid, eid, l, a, d) {
    persist(prospects.map(p => p.id === pid && p.contract ? { ...p, contract:{...p.contract, expenses: p.contract.expenses.map(e => e.id === eid ? {...e, label:l.trim(), amount:pw(a), date:d||e.date} : e)}, updatedAt:Date.now() } : p));
  }
  function delExp(pid, eid) {
    if (!confirm('이 지출 항목을 삭제하시겠습니까?')) return;
    persist(prospects.map(p => p.id === pid && p.contract ? { ...p, contract:{...p.contract, expenses:p.contract.expenses.filter(e => e.id !== eid)}, updatedAt:Date.now() } : p));
  }

  // PDF upload
  async function handlePdfUpload(e) {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.type !== 'application/pdf') { showToast('PDF 파일만 가능합니다','error'); return; }
    if (f.size > 8*1024*1024) { showToast('파일이 너무 큽니다 (최대 8MB)','error'); return; }
    const r = new FileReader();
    r.onload = async (ev) => {
      const data = ev.target.result;
      try { await window.storage.set(PROMO_PDF_KEY, data); setPromoPdf(data); showToast('프로모션 자료가 업로드되었습니다'); }
      catch { showToast('업로드 실패','error'); }
    };
    r.readAsDataURL(f);
    e.target.value = '';
  }
  async function removePdf() {
    if (!confirm('업로드된 프로모션 자료를 삭제하시겠습니까?')) return;
    try { await window.storage.delete(PROMO_PDF_KEY); setPromoPdf(null); showToast('삭제되었습니다'); } catch {}
  }

  function exportCSV() {
    const rows = prospects.map(p => {
      const r = { 상태:p.status==='contract'?'계약':'가망', 이름:p.name, 전화번호:p.phone, 상담차종:p.vehicle, 희망시기:p.timing,
        희망연락일:p.contactDate||'', 희망계약일:p.contractDate||'',
        상담내역:(p.consultations||[]).slice().sort((a,b)=>a.timestamp-b.timestamp).map(c=>`[${fdt(c.timestamp)}] ${c.content}${c.photos?.length?` 📷×${c.photos.length}`:''}`).join('\n'),
        등록일: fdt(p.createdAt) };
      if (p.contract) {
        r['최종차종']=p.contract.finalVehicle; r['계약일']=fd(p.contract.contractedAt);
        CONTRACT_STEPS.forEach(s => { const x=p.contract.progress[s.key]; r[s.label+'_완료일']=x?.done?(x.date||'✓'):''; });
        r['수당']=p.contract.commission||0; r['지출합계']=totExp(p.contract); r['순마진']=netM(p.contract);
        r['지출내역']=(p.contract.expenses||[]).map(e=>`[${e.date}] ${e.label} ${fw(e.amount)}`).join('\n');
      }
      return r;
    });
    const csv = Papa.unparse(rows);
    triggerDl(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'}), `현대_고객데이터_${today()}.csv`);
    showToast('CSV 다운로드');
  }
  function exportJSON() { triggerDl(new Blob([JSON.stringify(prospects,null,2)],{type:'application/json'}), `현대_백업_${today()}.json`); showToast('JSON 백업'); }
  function triggerDl(b, n) { const u=URL.createObjectURL(b); const a=document.createElement('a'); a.href=u; a.download=n; a.click(); URL.revokeObjectURL(u); }
  function handleImport(e) {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const t = ev.target.result;
        let imp;
        if (f.name.toLowerCase().endsWith('.json')) {
          const ps = JSON.parse(t); if (!Array.isArray(ps)) throw new Error('배열이어야 함');
          imp = ps.map(migrate);
        } else {
          const cl = t.replace(/^\uFEFF/,'');
          const rs = Papa.parse(cl, { header:true, skipEmptyLines:true });
          imp = rs.data.map(parseRow).filter(Boolean);
        }
        if (imp.length === 0) return showToast('가져올 데이터 없음','error');
        if (!confirm(`${imp.length}개를 가져옵니다.\n현재 데이터(${prospects.length}개)는 모두 교체됩니다.\n계속?`)) return;
        persist(imp);
        showToast(`${imp.length}개 가져옴`);
        setShowSyncModal(false);
      } catch (err) { alert('오류: '+err.message); }
    };
    r.readAsText(f, 'UTF-8');
    e.target.value = '';
  }
  function parseRow(row) {
    const n=(row['이름']||'').trim(), ph=(row['전화번호']||'').trim();
    if (!n||!ph) return null;
    const ct=(row['상담내역']||'').trim();
    const cs=[];
    if (ct) {
      const ents = ct.split(/\n(?=\[\d{4}\.\d{2}\.\d{2})/);
      ents.forEach((e,i) => {
        const m = e.match(/^\[(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})\]\s*([\s\S]*)/);
        if (m) {
          const [,y,mo,d,h,mi,c] = m;
          const ts = new Date(`${y}-${mo}-${d}T${h}:${mi}:00`).getTime();
          if (c.trim()) cs.push({id:`c_${ts}_${i}_${Math.random().toString(36).slice(2,6)}`,content:c.trim().replace(/\s*📷×\d+\s*$/,''),timestamp:ts,photos:[]});
        } else if (e.trim()) cs.push({id:`c_imp_${Date.now()}_${i}_${Math.random().toString(36).slice(2,6)}`,content:e.trim(),timestamp:Date.now()-i,photos:[]});
      });
    }
    const now = Date.now();
    const status = (row['상태']||'').trim()==='계약' ? 'contract' : 'prospect';
    let contract = null;
    if (status === 'contract') {
      contract = newContract(row['최종차종']||row['상담차종']||'', row['수당']);
      CONTRACT_STEPS.forEach(s => { const ds_=(row[s.label+'_완료일']||'').trim(); if (ds_) contract.progress[s.key] = { done:true, date: ds_==='✓'?null:ds_ }; });
      const et = (row['지출내역']||'').trim();
      if (et) et.split('\n').forEach((line,i) => { const m=line.match(/^\[([0-9-]+)\]\s*(.+?)\s+([\d,]+)원\s*$/); if (m) contract.expenses.push({id:`e_imp_${now}_${i}_${Math.random().toString(36).slice(2,6)}`,date:m[1],label:m[2].trim(),amount:pw(m[3])}); });
    }
    return {id:`p_imp_${now}_${Math.random().toString(36).slice(2,8)}`,name:n,phone:fp(ph),vehicle:(row['상담차종']||'').trim(),timing:(row['희망시기']||'미정').trim(),contactDate:(row['희망연락일']||'').trim()||null,contractDate:(row['희망계약일']||'').trim()||null,consultations:cs,status,contract,createdAt:now,updatedAt:now,_v:3};
  }

  const prospectsList = useMemo(() => prospects.filter(p => p.status !== 'contract'), [prospects]);
  const contractsList = useMemo(() => prospects.filter(p => p.status === 'contract'), [prospects]);
  const filteredProspects = useMemo(() => prospectsList.filter(p => {
    if (filterVehicle !== '전체') {
      const isCat = VEHICLE_GROUPS.some(g => g.category === filterVehicle);
      if (isCat) { if (VEHICLE_TO_CATEGORY[p.vehicle] !== filterVehicle) return false; }
      else if (p.vehicle !== filterVehicle) return false;
    }
    if (filterTiming !== '전체' && p.timing !== filterTiming) return false;
    if (filterAlert !== '전체') {
      const cs = gds(p.contactDate), ks = gds(p.contractDate);
      if (filterAlert === '오늘' && !(cs === 'today' || ks === 'today')) return false;
      if (filterAlert === '지연' && !(cs === 'overdue' || ks === 'overdue')) return false;
      if (filterAlert === '임박' && !(cs === 'soon' || ks === 'soon')) return false;
    }
    if (search) {
      const q = search.trim().toLowerCase();
      const ct = (p.consultations||[]).map(c => c.content).join(' ');
      if (!`${p.name} ${p.phone} ${p.vehicle} ${ct}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [prospectsList, filterVehicle, filterTiming, filterAlert, search]);
  const filteredContracts = useMemo(() => contractsList.filter(p => {
    if (search) {
      const q = search.trim().toLowerCase();
      if (!`${p.name} ${p.phone} ${p.vehicle} ${p.contract?.finalVehicle||''}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [contractsList, search]);

  const stats = useMemo(() => ({
    prospects: prospectsList.length,
    urgent: prospectsList.filter(p => p.timing === '1개월 이내').length,
    contracts: contractsList.length,
    activeContracts: contractsList.filter(p => progN(p.contract) < 6).length,
    completedContracts: contractsList.filter(p => progN(p.contract) === 6).length,
  }), [prospectsList, contractsList]);

  const monthly = useMemo(() => monthlyProfit(prospects), [prospects]);
  const thisMonth = monthly.find(m => m.month === today().slice(0,7));
  const totalNet = monthly.reduce((s,m) => s+m.net, 0);
  const fontStack = "'Pretendard', 'Pretendard Variable', -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50" style={{fontFamily:fontStack}}><div className="text-slate-500 text-sm">불러오는 중…</div></div>;
  const totalAlerts = alerts.today.length + alerts.overdue.length;

  return (
    <div className="min-h-screen bg-slate-50 pb-20" style={{fontFamily:fontStack}}>
      <header className="text-white" style={{background:`linear-gradient(135deg, ${HYUNDAI_NAVY} 0%, #003d7a 100%)`}}>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-1 h-5 rounded-full" style={{background:HYUNDAI_BLUE}}></div>
                <span className="text-[10px] sm:text-xs font-medium tracking-[0.2em] text-blue-200 uppercase">Hyundai Sales</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">영업 통합 관리</h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <SyncIndicator lastSync={lastSync} syncing={syncing} onClick={()=>fetchRemote(false)} />
              <button onClick={()=>setShowSyncModal(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium border border-white/10">
                <Download size={14} /><span className="hidden sm:inline">데이터</span>
              </button>
              <button onClick={openNew} className="flex items-center gap-1.5 px-4 py-2 sm:px-5 sm:py-3 rounded-xl bg-white text-slate-900 font-semibold text-xs sm:text-sm shadow-lg hover:-translate-y-0.5 transition-transform">
                <Plus size={16} strokeWidth={2.5} /><span>등록</span>
              </button>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-8">
          <nav className="flex gap-1 -mb-px overflow-x-auto scrollbar-thin">
            <TabBtn active={tab==='prospects'} onClick={()=>setTab('prospects')} icon={<Users size={15}/>} label="가망고객" badge={stats.prospects} alert={totalAlerts && tab!=='prospects'} />
            <TabBtn active={tab==='contracts'} onClick={()=>setTab('contracts')} icon={<Briefcase size={15}/>} label="계약 진행" badge={stats.contracts} />
            <TabBtn active={tab==='profit'} onClick={()=>setTab('profit')} icon={<TrendingUp size={15}/>} label="수익 현황" />
            <TabBtn active={tab==='promo'} onClick={()=>setTab('promo')} icon={<Sparkles size={15}/>} label="이달 프로모션" />
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-8">
        {/* Promo Banner — only on prospects tab */}
        {tab === 'prospects' && (
          <PromoBanner
            onOpenPromo={() => setTab('promo')}
            onOpenPdf={() => promoPdf ? setShowPdfViewer(true) : pdfInputRef.current?.click()}
            hasPdf={!!promoPdf}
          />
        )}

        {tab === 'prospects' && (
          <ProspectsView prospects={prospectsList} filtered={filteredProspects} stats={stats} alerts={alerts}
            filterVehicle={filterVehicle} setFilterVehicle={setFilterVehicle}
            filterTiming={filterTiming} setFilterTiming={setFilterTiming}
            filterAlert={filterAlert} setFilterAlert={setFilterAlert}
            search={search} setSearch={setSearch}
            expandedId={expandedId} setExpandedId={setExpandedId}
            onAdd={openNew} onEdit={openEdit} onDelete={handleDelete}
            onAddConsultation={addConsult} onUpdateConsultation={updConsult} onDeleteConsultation={delConsult}
            onAddPhotos={addPhotos} onRemovePhoto={rmPhoto} onUploadPhoto={uploadPhotos}
            onConvertToContract={(p)=>setConvertingId(p.id)}
            notifPerm={notifPerm} onRequestNotif={reqNotif}
            getPhotoFromCache={getPhoto} ensurePhotoLoaded={ensurePhoto}
            onPhotoClick={(u)=>setLightbox({dataUrl:u})} photoCacheVersion={photoCacheVersion}
          />
        )}

        {tab === 'contracts' && (
          <ContractsView contracts={filteredContracts} stats={stats}
            search={search} setSearch={setSearch}
            expandedId={expandedId} setExpandedId={setExpandedId}
            onToggleStep={toggleStep} onUpdateStepDate={updStepDate}
            onAddExpense={(pid)=>setExpenseModalFor({pid,expense:null})}
            onEditExpense={(pid,e)=>setExpenseModalFor({pid,expense:e})}
            onDeleteExpense={delExp}
            onEditCommission={(pid)=>setEditCommissionFor(pid)}
            onRevert={revert} onEdit={openEdit} onDelete={handleDelete} />
        )}

        {tab === 'profit' && (
          <ProfitView monthlyProfit={monthly} thisMonthData={thisMonth} totalNet={totalNet} stats={stats} contracts={contractsList} />
        )}

        {tab === 'promo' && (
          <PromoView promoPdf={promoPdf} onUploadPdf={() => pdfInputRef.current?.click()} onRemovePdf={removePdf} onViewPdf={() => setShowPdfViewer(true)} />
        )}
      </main>

      {showForm && <FormModal editing={!!editingId} name={name} setName={setName} phone={phone} setPhone={setPhone}
        vehicle={vehicle} setVehicle={setVehicle} timing={timing} setTiming={setTiming}
        contactDate={contactDate} setContactDate={setContactDate} contractDate={contractDate} setContractDate={setContractDate}
        initialNote={initialNote} setInitialNote={setInitialNote}
        onClose={()=>{setShowForm(false);resetForm();}} onSubmit={handleSubmit} fontStack={fontStack} />}

      {showSyncModal && <SyncModal onClose={()=>setShowSyncModal(false)} onExportCSV={exportCSV} onExportJSON={exportJSON}
        onImport={()=>fileInputRef.current?.click()} notifPerm={notifPerm} onRequestNotif={reqNotif} fontStack={fontStack} totalCount={prospects.length} />}

      {convertingId && <ContractConvertModal prospect={prospects.find(p=>p.id===convertingId)}
        onClose={()=>setConvertingId(null)} onConfirm={(fv,c)=>{promote(convertingId,fv,c);setConvertingId(null);setTab('contracts');}} fontStack={fontStack} />}

      {expenseModalFor && <ExpenseModal prospect={prospects.find(p=>p.id===expenseModalFor.pid)} existing={expenseModalFor.expense}
        onClose={()=>setExpenseModalFor(null)} onSave={(l,a,d)=>{ if(expenseModalFor.expense)updExp(expenseModalFor.pid,expenseModalFor.expense.id,l,a,d); else addExp(expenseModalFor.pid,l,a,d); setExpenseModalFor(null); }} fontStack={fontStack} />}

      {editCommissionFor && <CommissionModal prospect={prospects.find(p=>p.id===editCommissionFor)}
        onClose={()=>setEditCommissionFor(null)} onSave={(a)=>{updCommission(editCommissionFor,a);setEditCommissionFor(null);}} fontStack={fontStack} />}

      {lightbox && <PhotoLightbox dataUrl={lightbox.dataUrl} onClose={()=>setLightbox(null)} />}

      {showPdfViewer && promoPdf && (
        <div className="fixed inset-0 z-[70] bg-black/90 flex flex-col" onClick={()=>setShowPdfViewer(false)}>
          <div className="flex items-center justify-between p-3 text-white">
            <div className="font-semibold">{PROMO_MONTH} 프로모션 자료</div>
            <button onClick={()=>setShowPdfViewer(false)} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"><X size={18}/></button>
          </div>
          <iframe src={promoPdf} className="flex-1 bg-white" title="프로모션 자료" onClick={(e)=>e.stopPropagation()} />
        </div>
      )}

      <input ref={fileInputRef} type="file" accept=".csv,.json" onChange={handleImport} className="hidden" />
      <input ref={pdfInputRef} type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium animate-fadeIn"
          style={{background:toast.kind==='error'?'#dc2626':HYUNDAI_NAVY,color:'white'}}>
          {toast.kind==='error' ? <AlertTriangle size={16}/> : <CheckCircle2 size={16}/>}
          {toast.message}
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .scrollbar-thin::-webkit-scrollbar { width: 4px; height: 4px; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 2px; }
      `}</style>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────
function TabBtn({ active, onClick, icon, label, badge, alert }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl transition-colors relative whitespace-nowrap ${active?'bg-slate-50 text-slate-900':'text-blue-100 hover:bg-white/10'}`}>
      {icon}<span>{label}</span>
      {badge !== undefined && badge > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${active?'bg-slate-200 text-slate-700':'bg-white/20 text-white'}`}>{badge}</span>}
      {alert > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-blue-900"></span>}
    </button>
  );
}

function SyncIndicator({ lastSync, syncing, onClick }) {
  const t = !lastSync ? '동기화 대기' : (() => { const s = Math.floor((Date.now()-lastSync)/1000); if (s<10) return '방금'; if (s<60) return `${s}초 전`; if (s<3600) return `${Math.floor(s/60)}분 전`; return '오래 전'; })();
  return <button onClick={onClick} className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium border border-white/10"><RefreshCw size={13} className={syncing?'animate-spin':''} />{t}</button>;
}

function PromoBanner({ onOpenPromo, onOpenPdf, hasPdf }) {
  return (
    <section className="mb-5 rounded-2xl overflow-hidden shadow-md" style={{background:`linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)`}}>
      <div className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4 flex-wrap">
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/80 flex items-center justify-center flex-shrink-0">
          <Sparkles size={22} className="text-amber-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold text-amber-700 mb-0.5">{PROMO_MONTH} 판매조건</div>
          <div className="text-sm sm:text-base font-bold text-slate-900">차종별 프로모션 정리 · {PROMO_VALID}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={onOpenPromo} className="px-3 py-2 rounded-lg bg-white text-slate-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 shadow-sm">차종별 보기</button>
          <button onClick={onOpenPdf} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 shadow-sm">{hasPdf?'원본 PDF':'PDF 업로드'}</button>
        </div>
      </div>
    </section>
  );
}

// ─── Promo View ────────────────────────────────────────
function PromoView({ promoPdf, onUploadPdf, onRemovePdf, onViewPdf }) {
  const [selectedVehicle, setSelectedVehicle] = useState('아이오닉 9');
  const [selectedCat, setSelectedCat] = useState('전기차');

  const filteredVehicles = VEHICLE_GROUPS.find(g => g.category === selectedCat)?.models || [];
  const promo = PROMO_BY_VEHICLE[selectedVehicle];

  return (
    <>
      {/* Header card */}
      <section className="rounded-2xl overflow-hidden mb-5" style={{background:`linear-gradient(135deg, ${HYUNDAI_NAVY} 0%, #003d7a 100%)`}}>
        <div className="p-5 sm:p-6 text-white">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <div>
              <div className="text-xs font-semibold tracking-wider text-blue-200 uppercase mb-1">2026년 5월 판매조건</div>
              <h2 className="text-xl sm:text-2xl font-bold">차종별 프로모션 요약</h2>
              <p className="text-sm text-blue-100/90 mt-1">{PROMO_VALID}</p>
            </div>
            <div className="flex gap-2">
              {promoPdf ? (
                <>
                  <button onClick={onViewPdf} className="px-3 py-2 rounded-lg bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100">원본 PDF 보기</button>
                  <button onClick={onRemovePdf} className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold">PDF 삭제</button>
                </>
              ) : (
                <button onClick={onUploadPdf} className="px-3 py-2 rounded-lg bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100 flex items-center gap-1.5"><Upload size={13}/>PDF 업로드</button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Common targets summary */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Tag size={14}/>공통 타겟 조건</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COMMON_TARGETS.map((t,i) => (
            <div key={i} className="border border-slate-200 rounded-xl p-3.5">
              <div className="flex items-center gap-2 mb-1">
                <div className="font-bold text-slate-900">{t.name}</div>
                <span className="px-2 py-0.5 rounded-md text-xs font-bold text-white" style={{background:HYUNDAI_BLUE}}>{t.benefit}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{t.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trade-in summary */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Receipt size={14}/>트레이드-인 특별조건 (AA1, BA1)</h3>
        <div className="space-y-1.5">
          {TRADE_IN_RULES.map((r,i) => (
            <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50">
              <div className="text-sm text-slate-700 flex-1">{r.car}</div>
              <div className="text-xs flex gap-2">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">당사 {r.ours}</span>
                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">타사 {r.others}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Vehicle selector */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">차종 선택</h3>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {VEHICLE_GROUPS.map(g => (
            <button key={g.category} onClick={()=>{setSelectedCat(g.category); setSelectedVehicle(g.models[0]);}}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${selectedCat===g.category?'text-white border-transparent':'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
              style={selectedCat===g.category?{background:HYUNDAI_NAVY}:{}}>{g.category}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filteredVehicles.map(v => (
            <button key={v} onClick={()=>setSelectedVehicle(v)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${selectedVehicle===v?'border-transparent text-white':'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
              style={selectedVehicle===v?{background:HYUNDAI_BLUE}:{}}>{v}</button>
          ))}
        </div>
      </section>

      {/* Selected vehicle promo detail */}
      {promo ? (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100" style={{background:`linear-gradient(135deg, ${HYUNDAI_BLUE}10, ${HYUNDAI_NAVY}05)`}}>
            <div className="flex items-center gap-2">
              <Car size={18} style={{color:HYUNDAI_NAVY}} />
              <h3 className="text-xl font-bold text-slate-900">{selectedVehicle}</h3>
              <span className="text-xs px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">{VEHICLE_TO_CATEGORY[selectedVehicle]}</span>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Highlights */}
            {promo.highlights?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Sparkles size={12}/>주요 혜택</h4>
                <ul className="space-y-1.5">
                  {promo.highlights.map((h,i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-800 px-3 py-2 rounded-lg bg-blue-50/50 border border-blue-100">
                      <CheckCircle2 size={14} className="text-blue-600 mt-0.5 flex-shrink-0"/>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Targets */}
            {promo.targets?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">적용 가능 타겟</h4>
                <div className="flex flex-wrap gap-1.5">
                  {promo.targets.map(t => (
                    <span key={t} className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">{t}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Generation Conditions */}
            {promo.generation && (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">생산월 조건</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        {Object.keys(promo.generation).map(k => <th key={k} className="px-2 py-1.5 text-left font-medium">{k}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {Object.values(promo.generation).map((v,i) => (
                          <td key={i} className="px-2 py-2 font-semibold text-slate-900">{v}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Trade-in */}
            {promo.tradeIn && (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">트레이드-인 혜택</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-blue-50 p-3 border border-blue-100">
                    <div className="text-xs text-blue-700 mb-0.5">당사 차종 매각</div>
                    <div className="text-base font-bold text-blue-900">{promo.tradeIn.ours}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                    <div className="text-xs text-slate-600 mb-0.5">타사 차종 매각</div>
                    <div className="text-base font-bold text-slate-900">{promo.tradeIn.others}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 text-xs text-amber-900">
              <Info size={14} className="flex-shrink-0 mt-0.5"/>
              <span>본 요약은 업로드 자료 기반 핵심 정보입니다. 정확한 적용 조건 · 중복 가능 여부 · 세부 유의사항은 반드시 <strong>원본 PDF</strong>를 확인해주세요.</span>
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">선택한 차종의 프로모션 정보가 없습니다</div>
      )}
    </>
  );
}

function ProspectsView({ prospects, filtered, stats, alerts, filterVehicle, setFilterVehicle, filterTiming, setFilterTiming, filterAlert, setFilterAlert, search, setSearch, expandedId, setExpandedId, onAdd, onEdit, onDelete, onAddConsultation, onUpdateConsultation, onDeleteConsultation, onAddPhotos, onRemovePhoto, onUploadPhoto, onConvertToContract, notifPerm, onRequestNotif, getPhotoFromCache, ensurePhotoLoaded, onPhotoClick, photoCacheVersion }) {
  const totalAlerts = alerts.today.length + alerts.overdue.length;
  const hasFilters = filterVehicle !== '전체' || filterTiming !== '전체' || filterAlert !== '전체' || search;
  const breakdown = useMemo(() => { const c = {}; VEHICLE_GROUPS.forEach(g => c[g.category]=0); prospects.forEach(p => { const k = VEHICLE_TO_CATEGORY[p.vehicle]; if (k) c[k]=(c[k]||0)+1; }); return c; }, [prospects]);

  return (
    <>
      {totalAlerts > 0 && <AlertsBanner alerts={alerts} notifPerm={notifPerm} onRequestNotif={onRequestNotif} />}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 mb-6">
        <StatCard icon={<Users size={16}/>} label="전체 가망고객" value={stats.prospects} accent={HYUNDAI_NAVY} />
        <StatCard icon={<Zap size={16}/>} label="즉시 구매" value={stats.urgent} accent="#dc2626" highlight={stats.urgent>0} />
        <StatCard icon={<Calendar size={16}/>} label="오늘 일정" value={alerts.today.length} accent={HYUNDAI_BLUE} highlight={alerts.today.length>0} />
        <StatCard icon={<AlertTriangle size={16}/>} label="지연" value={alerts.overdue.length} accent="#ea580c" highlight={alerts.overdue.length>0} />
      </section>
      {prospects.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-5">
          <h2 className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">차종별 분포</h2>
          <div className="flex flex-wrap gap-2">
            {VEHICLE_GROUPS.map(g => (
              <button key={g.category} onClick={()=>setFilterVehicle(filterVehicle===g.category?'전체':g.category)}
                className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors ${filterVehicle===g.category?'text-white border-transparent':'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                style={filterVehicle===g.category?{background:HYUNDAI_NAVY}:{}}>
                {g.category}<span className={`ml-1.5 ${filterVehicle===g.category?'text-blue-200':'text-slate-400'}`}>{breakdown[g.category]||0}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-5 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input type="text" placeholder="이름·전화·상담내용 검색" value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" /></div>
          <SelectField value={filterVehicle} onChange={setFilterVehicle} icon={<Car size={15} className="text-slate-400"/>}
            options={[{value:'전체',label:'전체 차종'}, ...VEHICLE_GROUPS.flatMap(g=>[{value:g.category,label:`── ${g.category} 전체`}, ...g.models.map(m=>({value:m,label:`   ${m}`}))])]} />
          <SelectField value={filterTiming} onChange={setFilterTiming} icon={<Clock size={15} className="text-slate-400"/>}
            options={[{value:'전체',label:'전체 희망시기'}, ...TIMINGS.map(t=>({value:t.value,label:t.value}))]} />
        </div>
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          {['전체','오늘','지연','임박'].map(v => (
            <button key={v} onClick={()=>setFilterAlert(v)} className={`px-3 py-1 rounded-full text-xs font-medium ${filterAlert===v?'bg-slate-900 text-white':'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{v==='전체'?'전체 일정':v}</button>
          ))}
          {hasFilters && <div className="flex-1 flex items-center justify-end gap-2 text-xs"><span className="text-slate-500"><strong className="text-slate-900">{filtered.length}명</strong> 검색됨</span><button onClick={()=>{setFilterVehicle('전체');setFilterTiming('전체');setFilterAlert('전체');setSearch('');}} className="text-slate-500 hover:text-slate-900 font-medium">초기화</button></div>}
        </div>
      </section>
      {prospects.length === 0 ? <EmptyState onAdd={onAdd} title="아직 등록된 가망고객이 없습니다" subtitle="첫 가망고객을 등록하고 영업을 시작하세요" /> :
        filtered.length === 0 ? <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center"><p className="text-slate-500 text-sm">조건에 맞는 가망고객이 없습니다</p></div> :
        <ul className="space-y-3">
          {filtered.map(p => <ProspectCard key={p.id} prospect={p}
            expanded={expandedId===p.id} onToggle={()=>setExpandedId(expandedId===p.id?null:p.id)}
            onEdit={()=>onEdit(p)} onDelete={()=>onDelete(p.id)}
            onAddConsultation={(c,ph)=>onAddConsultation(p.id,c,ph)}
            onUpdateConsultation={(cid,c)=>onUpdateConsultation(p.id,cid,c)}
            onDeleteConsultation={(cid)=>onDeleteConsultation(p.id,cid)}
            onAddPhotosToConsult={(cid,ids)=>onAddPhotos(p.id,cid,ids)}
            onRemovePhoto={(cid,pid)=>onRemovePhoto(p.id,cid,pid)}
            onUploadPhoto={onUploadPhoto}
            onConvertToContract={()=>onConvertToContract(p)}
            getPhotoFromCache={getPhotoFromCache} ensurePhotoLoaded={ensurePhotoLoaded}
            onPhotoClick={onPhotoClick} photoCacheVersion={photoCacheVersion} />)}
        </ul>
      }
    </>
  );
}

function ContractsView({ contracts, stats, search, setSearch, expandedId, setExpandedId, onToggleStep, onUpdateStepDate, onAddExpense, onEditExpense, onDeleteExpense, onEditCommission, onRevert, onEdit, onDelete }) {
  const totC = contracts.reduce((s,p)=>s+(p.contract?.commission||0),0);
  const totE = contracts.reduce((s,p)=>s+totExp(p.contract),0);
  const totN = totC - totE;
  return (
    <>
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 mb-6">
        <StatCard icon={<Briefcase size={16}/>} label="전체 계약" value={stats.contracts} accent={HYUNDAI_NAVY} />
        <StatCard icon={<Clock size={16}/>} label="진행 중" value={stats.activeContracts} accent="#ea580c" highlight={stats.activeContracts>0} />
        <StatCard icon={<CheckCircle2 size={16}/>} label="완료" value={stats.completedContracts} accent="#16a34a" />
        <StatCard icon={<TrendingUp size={16}/>} label="누적 순마진" value={fw(totN)} accent={HYUNDAI_BLUE} valueIsText />
      </section>
      <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 mb-4">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input type="text" placeholder="이름·전화·차종 검색" value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" /></div>
      </section>
      {contracts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-12 text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{background:`${HYUNDAI_NAVY}10`,color:HYUNDAI_NAVY}}><Briefcase size={26}/></div>
          <h3 className="font-bold text-slate-900 mb-1">아직 계약 고객이 없습니다</h3>
          <p className="text-sm text-slate-500">가망고객 카드에서 <strong>계약 전환</strong> 버튼을 누르면 표시됩니다</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {contracts.map(p => <ContractCard key={p.id} prospect={p}
            expanded={expandedId===p.id} onToggle={()=>setExpandedId(expandedId===p.id?null:p.id)}
            onToggleStep={(k)=>onToggleStep(p.id,k)} onUpdateStepDate={(k,d)=>onUpdateStepDate(p.id,k,d)}
            onAddExpense={()=>onAddExpense(p.id)} onEditExpense={(e)=>onEditExpense(p.id,e)} onDeleteExpense={(eid)=>onDeleteExpense(p.id,eid)}
            onEditCommission={()=>onEditCommission(p.id)} onRevert={()=>onRevert(p.id)} onEdit={()=>onEdit(p)} onDelete={()=>onDelete(p.id)} />)}
        </ul>
      )}
    </>
  );
}

function ProfitView({ monthlyProfit, thisMonthData, totalNet, stats, contracts }) {
  const last6 = monthlyProfit.slice(-6);
  const ipNet = contracts.filter(p => p.contract && !p.contract.progress?.release?.done).reduce((s,p) => s+netM(p.contract), 0);
  const ipCount = contracts.filter(p => p.contract && !p.contract.progress?.release?.done).length;
  return (
    <>
      <section className="rounded-2xl overflow-hidden mb-5 shadow-lg" style={{background:`linear-gradient(135deg, ${HYUNDAI_NAVY} 0%, #003d7a 100%)`}}>
        <div className="p-5 sm:p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-semibold tracking-wider text-blue-200 uppercase">이번 달 수익 ({ml(today().slice(0,7))})</div>
            <Award size={20} className="text-blue-200"/>
          </div>
          <div className="text-3xl sm:text-4xl font-bold tracking-tight mb-1">{fw(thisMonthData?.net || 0)}</div>
          <div className="text-sm text-blue-100/90">
            {thisMonthData ? <>출고 {thisMonthData.contracts}건 · 수당 {fw(thisMonthData.commission)} − 지출 {fw(thisMonthData.expense)}</> : '이번 달에는 아직 출고된 계약이 없습니다'}
          </div>
        </div>
      </section>
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-1.5"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:'#16a34a15',color:'#16a34a'}}><DollarSign size={16}/></div><span className="text-xs font-medium text-slate-500">누적 순마진</span></div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{fw(totalNet)}</div>
          <div className="text-xs text-slate-400 mt-1">출고 완료 기준</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-1.5"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:'#ea580c15',color:'#ea580c'}}><Clock size={16}/></div><span className="text-xs font-medium text-slate-500">진행 중 예상 마진</span></div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{fw(ipNet)}</div>
          <div className="text-xs text-slate-400 mt-1">출고 미완료 {ipCount}건</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-1.5"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:HYUNDAI_BLUE+'15',color:HYUNDAI_BLUE}}><Briefcase size={16}/></div><span className="text-xs font-medium text-slate-500">총 계약</span></div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{stats.contracts}<span className="text-sm font-medium text-slate-400 ml-1">건</span></div>
          <div className="text-xs text-slate-400 mt-1">완료 {stats.completedContracts} · 진행 {stats.activeContracts}</div>
        </div>
      </section>
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 mb-5">
        <div className="flex items-center justify-between mb-4"><h2 className="font-bold text-slate-900">최근 6개월 수익 추이</h2><span className="text-xs text-slate-500">출고 기준</span></div>
        {last6.length === 0 ? <div className="text-center py-12 text-slate-400 text-sm">아직 출고된 계약이 없습니다</div> :
          <div style={{width:'100%',height:240}}>
            <ResponsiveContainer>
              <BarChart data={last6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false}/>
                <XAxis dataKey="month" tickFormatter={ml} tick={{fontSize:11,fill:'#64748b'}}/>
                <YAxis tickFormatter={v=>v>=10000?`${Math.round(v/10000)}만`:v} tick={{fontSize:11,fill:'#64748b'}}/>
                <Tooltip formatter={(v,n)=>[fw(v), n==='net'?'순마진':n==='commission'?'수당':'지출']} labelFormatter={ml} contentStyle={{borderRadius:8,border:'1px solid #e2e8f0',fontSize:12}}/>
                <Bar dataKey="net" radius={[6,6,0,0]}>
                  {last6.map((e,i) => <Cell key={i} fill={e.month===today().slice(0,7)?HYUNDAI_BLUE:HYUNDAI_NAVY}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        }
      </section>
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex items-center justify-between"><h2 className="font-bold text-slate-900">월별 상세 내역</h2><span className="text-xs text-slate-500">{monthlyProfit.length}개월</span></div>
        {monthlyProfit.length === 0 ? <div className="p-10 text-center text-sm text-slate-400">월별 수익 데이터가 없습니다</div> :
          <ul className="divide-y divide-slate-100">
            {[...monthlyProfit].reverse().map(m => (
              <li key={m.month} className="p-4 sm:p-5 flex items-center justify-between gap-3">
                <div><div className="font-bold text-slate-900">{ml(m.month)}</div><div className="text-xs text-slate-500 mt-0.5">출고 {m.contracts}건 · 수당 {fw(m.commission)} · 지출 {fw(m.expense)}</div></div>
                <div className="text-right"><div className={`font-bold text-base sm:text-lg ${m.net>=0?'text-slate-900':'text-red-600'}`}>{fw(m.net)}</div><div className="text-xs text-slate-400">평균 {fw(Math.round(m.net/Math.max(m.contracts,1)))}</div></div>
              </li>
            ))}
          </ul>
        }
      </section>
    </>
  );
}

function AlertsBanner({ alerts, notifPerm, onRequestNotif }) {
  return (
    <section className="mb-5 rounded-2xl border-2 overflow-hidden" style={{borderColor:'#fecaca'}}>
      <div className="bg-gradient-to-r from-red-50 to-orange-50 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-red-500 text-white flex items-center justify-center"><Bell size={18}/></div>
            <div><h2 className="font-bold text-slate-900">오늘의 일정 알림</h2><p className="text-xs text-slate-600">연락 또는 계약 예정 항목이 있습니다</p></div>
          </div>
          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && <button onClick={onRequestNotif} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"><BellOff size={13}/>알림 켜기</button>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <AlertItem tone="red" label="오늘" count={alerts.today.length} items={alerts.today.map(a=>({text:`${a.p.name} · ${a.kind==='contact'?'연락':'계약'}`}))} />
          <AlertItem tone="orange" label="지연" count={alerts.overdue.length} items={alerts.overdue.map(a=>({text:`${a.p.name} · ${a.kind==='contact'?'연락':'계약'} (${a.days}일 지남)`}))} />
          <AlertItem tone="blue" label="3일 이내" count={alerts.soon.length} items={alerts.soon.map(a=>({text:`${a.p.name} · ${a.kind==='contact'?'연락':'계약'} (${a.days}일 후)`}))} />
        </div>
      </div>
    </section>
  );
}
function AlertItem({ tone, label, count, items }) {
  const c = { red:{border:'border-red-200',text:'text-red-700',badge:'bg-red-500 text-white'}, orange:{border:'border-orange-200',text:'text-orange-700',badge:'bg-orange-500 text-white'}, blue:{border:'border-blue-200',text:'text-blue-700',badge:'bg-blue-500 text-white'} }[tone];
  return (
    <div className={`bg-white border ${c.border} rounded-xl p-3`}>
      <div className="flex items-center justify-between mb-1.5"><span className={`text-xs font-bold ${c.text}`}>{label}</span><span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.badge}`}>{count}</span></div>
      {items.length===0 ? <p className="text-xs text-slate-400">없음</p> : <ul className="space-y-1">{items.slice(0,3).map((it,i)=><li key={i} className="text-xs text-slate-700 truncate">{it.text}</li>)}{items.length>3 && <li className="text-xs text-slate-400">외 {items.length-3}건</li>}</ul>}
    </div>
  );
}

function StatCard({ icon, label, value, accent, highlight, valueIsText }) {
  return (
    <div className="bg-white rounded-2xl border p-3 sm:p-5" style={highlight?{borderColor:accent+'60'}:{borderColor:'#e2e8f0'}}>
      <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2"><div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center" style={{background:`${accent}15`,color:accent}}>{icon}</div><span className="text-[10px] sm:text-xs font-medium text-slate-500">{label}</span></div>
      <div className={`${valueIsText?'text-base sm:text-xl':'text-xl sm:text-3xl'} font-bold text-slate-900 tracking-tight`}>{value}{!valueIsText && <span className="text-sm sm:text-base font-medium text-slate-400 ml-1">건</span>}</div>
    </div>
  );
}
function SelectField({ value, onChange, icon, options }) {
  return (
    <div className="relative"><div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">{icon}</div>
      <select value={value} onChange={e=>onChange(e.target.value)} className="w-full pl-9 pr-9 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 appearance-none bg-white text-slate-900">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
    </div>
  );
}
function DateBadge({ dateStr, label }) {
  if (!dateStr) return null;
  const s = gds(dateStr); const t = today(); const d = db(t, dateStr);
  const c = { today:'bg-red-50 text-red-700 border-red-200', overdue:'bg-orange-50 text-orange-700 border-orange-200', soon:'bg-blue-50 text-blue-700 border-blue-200', future:'bg-slate-50 text-slate-600 border-slate-200' };
  const r = s==='today'?'오늘':s==='overdue'?`${-d}일 지남`:s==='soon'?`${d}일 후`:null;
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${c[s]}`}><span className="text-slate-400">{label}</span><span>{dateStr}</span>{r && <span className="font-semibold">· {r}</span>}</span>;
}
function EmptyState({ onAdd, title, subtitle }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-12 text-center">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{background:`${HYUNDAI_NAVY}10`,color:HYUNDAI_NAVY}}><Users size={26}/></div>
      <h3 className="font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 mb-5">{subtitle}</p>
      <button onClick={onAdd} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm hover:opacity-90" style={{background:HYUNDAI_NAVY}}><Plus size={16} strokeWidth={2.5}/>등록하기</button>
    </div>
  );
}

function PhotoThumb({ photoId, getPhotoFromCache, ensurePhotoLoaded, onClick, onRemove }) {
  useEffect(() => { ensurePhotoLoaded(photoId); }, [photoId, ensurePhotoLoaded]);
  const u = getPhotoFromCache(photoId); const ready = u && u !== 'loading';
  return (
    <div className="relative group flex-shrink-0">
      {ready ? <button onClick={()=>onClick(u)} className="block w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 hover:opacity-90"><img src={u} alt="첨부" className="w-full h-full object-cover"/></button> :
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center"><ImageIcon size={20} className="text-slate-300 animate-pulse"/></div>}
      {onRemove && <button onClick={onRemove} className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-opacity"><X size={12}/></button>}
    </div>
  );
}
function PhotoLightbox({ dataUrl, onClose }) {
  return (
    <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"><X size={20}/></button>
      <img src={dataUrl} alt="확대" className="max-w-full max-h-full object-contain rounded-lg" onClick={e=>e.stopPropagation()}/>
    </div>
  );
}

function ProspectCard({ prospect, expanded, onToggle, onEdit, onDelete, onAddConsultation, onUpdateConsultation, onDeleteConsultation, onAddPhotosToConsult, onRemovePhoto, onUploadPhoto, onConvertToContract, getPhotoFromCache, ensurePhotoLoaded, onPhotoClick, photoCacheVersion }) {
  const tone = tt(prospect.timing);
  const cat = VEHICLE_TO_CATEGORY[prospect.vehicle];
  const ts = TIMINGS.find(t => t.value === prospect.timing)?.short || prospect.timing;
  const cs = (prospect.consultations||[]).slice().sort((a,b)=>b.timestamp-a.timestamp);
  const [newNote, setNewNote] = useState('');
  const [newPhotos, setNewPhotos] = useState([]);
  const [editingCid, setEditingCid] = useState(null);
  const [editingText, setEditingText] = useState('');
  const newPhotoRef = useRef(null);
  const consultPhotoRef = useRef(null);
  const [photoTarget, setPhotoTarget] = useState(null);
  const cStatus = gds(prospect.contactDate); const kStatus = gds(prospect.contractDate);
  const isUrgent = cStatus==='today' || cStatus==='overdue' || kStatus==='today' || kStatus==='overdue';
  const promoInfo = PROMO_BY_VEHICLE[prospect.vehicle];

  function submitNew() {
    if (!newNote.trim() && newPhotos.length === 0) return;
    onAddConsultation(newNote, newPhotos);
    setNewNote(''); setNewPhotos([]);
  }
  async function handleNewPhotoFiles(e) { const f = Array.from(e.target.files||[]); if (f.length===0) return; onUploadPhoto(f, ids => setNewPhotos(prev=>[...prev,...ids])); e.target.value=''; }
  async function handleAddPhotoToExisting(e) { const f = Array.from(e.target.files||[]); if (f.length===0||!photoTarget) return; const cid = photoTarget; onUploadPhoto(f, ids => onAddPhotosToConsult(cid, ids)); setPhotoTarget(null); e.target.value=''; }

  return (
    <li className={`bg-white rounded-2xl border overflow-hidden hover:border-slate-300 transition-colors ${isUrgent?'border-red-200 ring-1 ring-red-100':'border-slate-200'}`}>
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">{prospect.name}</h3>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold border ${tone.bg} ${tone.text} ${tone.border}`}><span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}></span>{ts}</span>
            </div>
            <a href={`tel:${prospect.phone.replace(/-/g,'')}`} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"><Phone size={13}/>{prospect.phone}</a>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button onClick={onEdit} className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"><Edit2 size={15}/></button>
            <button onClick={onDelete} className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"><Trash2 size={15}/></button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap text-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"><Car size={13}/><span className="font-semibold">{prospect.vehicle}</span>{cat && <span className="text-slate-400 text-xs">· {cat}</span>}</div>
          {promoInfo?.targets?.length > 0 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200"><Sparkles size={10}/>프로모션 {promoInfo.targets.length}건</span>}
        </div>
        {(prospect.contactDate || prospect.contractDate) && <div className="mt-2.5 flex flex-wrap gap-1.5">{prospect.contactDate && <DateBadge dateStr={prospect.contactDate} label="📞 연락"/>}{prospect.contractDate && <DateBadge dateStr={prospect.contractDate} label="✍️ 계약"/>}</div>}
        <button onClick={onToggle} className="mt-3 w-full text-left rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0"><FileText size={14} className="text-slate-400 flex-shrink-0"/>
              <span className="text-sm text-slate-700 truncate">상담 내역 <span className="font-semibold text-slate-900">{cs.length}건</span>
                {cs.length > 0 && !expanded && <span className="text-slate-500"> · 최근: {cs[0].content.slice(0,30) || '(사진만)'}{cs[0].content.length > 30 ? '…' : ''}</span>}
              </span>
            </div>
            <ChevronDown size={15} className={`text-slate-400 transition-transform flex-shrink-0 ${expanded?'rotate-180':''}`}/>
          </div>
        </button>
        {expanded && (
          <div className="mt-3 space-y-3">
            {/* Promo summary */}
            {promoInfo?.highlights?.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1.5"><Sparkles size={12}/>{prospect.vehicle} · {PROMO_MONTH} 프로모션</div>
                <ul className="space-y-1 text-xs text-slate-800">
                  {promoInfo.highlights.slice(0, 3).map((h,i) => <li key={i} className="flex items-start gap-1.5"><span className="text-amber-600 mt-0.5">•</span><span>{h}</span></li>)}
                  {promoInfo.highlights.length > 3 && <li className="text-amber-700 text-xs font-medium pt-1">외 {promoInfo.highlights.length - 3}건 (이달 프로모션 탭에서 전체 확인)</li>}
                </ul>
              </div>
            )}
            <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-3">
              <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"><MessageSquarePlus size={13}/>새 상담 내역 추가</label>
              <textarea value={newNote} onChange={e=>setNewNote(e.target.value)} placeholder="예) 시승 진행. 화이트 선호." rows={2} className="w-full px-3 py-2 rounded-md border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"/>
              {newPhotos.length > 0 && <div className="mt-2 flex gap-2 flex-wrap">{newPhotos.map(pid => <PhotoThumb key={pid} photoId={pid} getPhotoFromCache={getPhotoFromCache} ensurePhotoLoaded={ensurePhotoLoaded} onClick={onPhotoClick} onRemove={()=>setNewPhotos(prev=>prev.filter(id=>id!==pid))}/>)}</div>}
              <div className="flex items-center justify-between gap-2 mt-2">
                <button onClick={()=>newPhotoRef.current?.click()} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"><Camera size={13}/>사진 첨부</button>
                <input ref={newPhotoRef} type="file" accept="image/*" multiple capture="environment" onChange={handleNewPhotoFiles} className="hidden"/>
                <button onClick={submitNew} disabled={!newNote.trim() && newPhotos.length===0} className="px-3 py-1.5 rounded-md text-xs font-semibold text-white disabled:opacity-40" style={{background:HYUNDAI_NAVY}}><Save size={12} className="inline mr-1"/>저장</button>
              </div>
            </div>
            {cs.length === 0 ? <p className="text-center text-sm text-slate-400 py-4">아직 상담 내역이 없습니다</p> :
              <ol className="relative border-l-2 border-slate-100 ml-2 space-y-3 pl-4 py-1">
                {cs.map(c => (
                  <li key={c.id} className="relative">
                    <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full border-2 border-white" style={{background:HYUNDAI_BLUE}}></div>
                    <div className="text-xs text-slate-500 mb-0.5 flex items-center gap-2 flex-wrap">
                      <Clock size={11}/><time>{fdt(c.timestamp)}</time>
                      {editingCid !== c.id && (
                        <span className="ml-auto flex items-center gap-1">
                          <button onClick={()=>{setPhotoTarget(c.id);consultPhotoRef.current?.click();}} className="text-slate-400 hover:text-slate-700 p-0.5" title="사진 추가"><Camera size={11}/></button>
                          <button onClick={()=>{setEditingCid(c.id);setEditingText(c.content);}} className="text-slate-400 hover:text-slate-700 p-0.5"><Edit2 size={11}/></button>
                          <button onClick={()=>onDeleteConsultation(c.id)} className="text-slate-400 hover:text-red-600 p-0.5"><Trash2 size={11}/></button>
                        </span>
                      )}
                    </div>
                    {editingCid === c.id ? (
                      <div className="space-y-2">
                        <textarea value={editingText} onChange={e=>setEditingText(e.target.value)} rows={3} className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none" autoFocus/>
                        <div className="flex gap-1.5 justify-end">
                          <button onClick={()=>setEditingCid(null)} className="px-2.5 py-1 rounded-md text-xs text-slate-600 hover:bg-slate-100">취소</button>
                          <button onClick={()=>{onUpdateConsultation(c.id, editingText);setEditingCid(null);}} className="px-2.5 py-1 rounded-md text-xs font-semibold text-white" style={{background:HYUNDAI_NAVY}}>저장</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {c.content && <p className="text-sm text-slate-800 whitespace-pre-wrap mb-1.5">{c.content}</p>}
                        {c.photos?.length > 0 && <div className="flex gap-1.5 flex-wrap mt-1">{c.photos.map(pid => <PhotoThumb key={pid} photoId={pid} getPhotoFromCache={getPhotoFromCache} ensurePhotoLoaded={ensurePhotoLoaded} onClick={onPhotoClick} onRemove={()=>onRemovePhoto(c.id, pid)}/>)}</div>}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            }
            <input ref={consultPhotoRef} type="file" accept="image/*" multiple capture="environment" onChange={handleAddPhotoToExisting} className="hidden"/>
            <div className="border-t border-slate-100 pt-3">
              <button onClick={onConvertToContract} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-green-300 text-green-700 hover:bg-green-50 font-semibold text-sm">
                <CheckCircle2 size={16}/>계약 고객으로 전환<ArrowRight size={14}/>
              </button>
            </div>
          </div>
        )}
        <div className="mt-3 text-xs text-slate-400">등록 {fd(prospect.createdAt)}{prospect.updatedAt !== prospect.createdAt && ` · 최근 수정 ${fd(prospect.updatedAt)}`}</div>
      </div>
    </li>
  );
}

function ContractCard({ prospect, expanded, onToggle, onToggleStep, onUpdateStepDate, onAddExpense, onEditExpense, onDeleteExpense, onEditCommission, onRevert, onEdit, onDelete }) {
  const c = prospect.contract; if (!c) return null;
  const done = progN(c); const isComplete = done === CONTRACT_STEPS.length;
  const margin = netM(c); const exp = totExp(c);
  return (
    <li className={`bg-white rounded-2xl border overflow-hidden ${isComplete?'border-green-200':'border-slate-200'}`}>
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-bold text-slate-900 text-base sm:text-lg truncate">{prospect.name}</h3>
              {isComplete ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700"><CheckCircle2 size={11}/>완료</span> :
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700"><Clock size={11}/>{done}/{CONTRACT_STEPS.length}</span>}
            </div>
            <a href={`tel:${prospect.phone.replace(/-/g,'')}`} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"><Phone size={13}/>{prospect.phone}</a>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button onClick={onEdit} className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"><Edit2 size={15}/></button>
            <button onClick={onDelete} className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"><Trash2 size={15}/></button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap text-sm mb-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"><Car size={13}/><span className="font-semibold">{c.finalVehicle || prospect.vehicle}</span></div>
          <span className="text-xs text-slate-500">계약일 {fd(c.contractedAt)}</span>
        </div>
        <div className="mb-3"><div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full transition-all" style={{width:`${(done/CONTRACT_STEPS.length)*100}%`,background:isComplete?'#16a34a':HYUNDAI_BLUE}}/></div></div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          <button onClick={onEditCommission} className="bg-slate-50 hover:bg-slate-100 rounded-lg p-2.5 text-left transition-colors"><div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">수당</div><div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">{fw(c.commission)}</div></button>
          <div className="bg-slate-50 rounded-lg p-2.5"><div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">지출</div><div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">{fw(exp)}</div></div>
          <div className={`rounded-lg p-2.5 ${margin>=0?'bg-blue-50':'bg-red-50'}`}><div className={`text-[10px] font-semibold uppercase tracking-wider ${margin>=0?'text-blue-700':'text-red-700'}`}>순마진</div><div className={`text-sm sm:text-base font-bold mt-0.5 ${margin>=0?'text-blue-900':'text-red-900'}`}>{fw(margin)}</div></div>
        </div>
        <button onClick={onToggle} className="w-full flex items-center justify-between gap-2 text-left rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors p-3"><span className="text-sm font-medium text-slate-700">진행 단계 · 지출 내역</span><ChevronDown size={15} className={`text-slate-400 transition-transform ${expanded?'rotate-180':''}`}/></button>
        {expanded && (
          <div className="mt-4 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">진행 단계</h4>
              <ul className="space-y-1">
                {CONTRACT_STEPS.map(step => {
                  const s = c.progress[step.key]; const d = s?.done;
                  return (
                    <li key={step.key} className={`rounded-lg p-2.5 flex items-center gap-3 transition-colors ${d?'bg-green-50':'bg-slate-50'}`}>
                      <button onClick={()=>onToggleStep(step.key)} className="flex-shrink-0">{d ? <CheckSquare size={20} className="text-green-600"/> : <Square size={20} className="text-slate-400"/>}</button>
                      <div className="flex-1 min-w-0"><div className={`text-sm font-semibold ${d?'text-green-900':'text-slate-700'}`}><span className="mr-1.5">{step.icon}</span>{step.label}</div></div>
                      {d && <input type="date" value={s.date||''} onChange={e=>onUpdateStepDate(step.key, e.target.value)} className="text-xs px-2 py-1 rounded border border-green-200 bg-white text-green-800 focus:outline-none focus:ring-2 focus:ring-green-500/30"/>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2"><h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">지출 내역</h4><button onClick={onAddExpense} className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-white" style={{background:HYUNDAI_NAVY}}><Plus size={12}/>지출 추가</button></div>
              {(!c.expenses || c.expenses.length === 0) ? <p className="text-center text-xs text-slate-400 py-3">등록된 지출이 없습니다</p> :
                <ul className="space-y-1.5">
                  {[...c.expenses].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(e => (
                    <li key={e.id} className="bg-slate-50 rounded-lg p-2.5 flex items-center gap-3">
                      <Receipt size={14} className="text-slate-400 flex-shrink-0"/>
                      <div className="flex-1 min-w-0"><div className="text-sm font-medium text-slate-900 truncate">{e.label}</div><div className="text-xs text-slate-500">{e.date}</div></div>
                      <div className="text-sm font-bold text-slate-900">{fw(e.amount)}</div>
                      <button onClick={()=>onEditExpense(e)} className="p-1 text-slate-400 hover:text-slate-700"><Edit2 size={12}/></button>
                      <button onClick={()=>onDeleteExpense(e.id)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={12}/></button>
                    </li>
                  ))}
                </ul>
              }
            </div>
            <div className="border-t border-slate-100 pt-3 flex justify-end"><button onClick={onRevert} className="text-xs text-slate-500 hover:text-red-600 font-medium">계약 취소 · 가망고객으로 되돌리기</button></div>
          </div>
        )}
      </div>
    </li>
  );
}

// ─── Modals ────────────────────────────────────────
function FormModal({ editing, name, setName, phone, setPhone, vehicle, setVehicle, timing, setTiming, contactDate, setContactDate, contractDate, setContractDate, initialNote, setInitialNote, onClose, onSubmit, fontStack }) {
  return (
    <ModalShell onClose={onClose} fontStack={fontStack} title={editing?'가망고객 정보 수정':'새 가망고객 등록'} subtitle="필수 항목을 정확히 기록해 주세요">
      <div className="p-5 sm:p-6 space-y-4">
        <Field label="이름" required><input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="홍길동" autoFocus className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/></Field>
        <Field label="전화번호" required><input type="tel" inputMode="numeric" value={phone} onChange={e=>setPhone(fp(e.target.value))} placeholder="010-1234-5678" className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/></Field>
        <Field label="상담 차종" required>
          <select value={vehicle} onChange={e=>setVehicle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
            <option value="">차종을 선택해주세요</option>
            {VEHICLE_GROUPS.map(g => <optgroup key={g.category} label={g.category}>{g.models.map(m => <option key={m} value={m}>{m}</option>)}</optgroup>)}
          </select>
        </Field>
        <Field label="구매 희망시기" required>
          <div className="grid grid-cols-5 gap-1.5">
            {TIMINGS.map(t => { const a = timing===t.value; const tn = TIMING_TONE[t.tone];
              return <button key={t.value} type="button" onClick={()=>setTiming(t.value)} className={`px-2 py-2.5 rounded-lg text-xs font-semibold border transition-all ${a?`${tn.bg} ${tn.text} ${tn.border}`:'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{t.short}</button>;
            })}
          </div>
          {timing && <p className="text-xs text-slate-500 mt-2">선택: <strong className="text-slate-900">{timing}</strong></p>}
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="📞 희망 연락일"><input type="date" value={contactDate} onChange={e=>setContactDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white"/></Field>
          <Field label="✍️ 희망 계약일"><input type="date" value={contractDate} onChange={e=>setContractDate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white"/></Field>
        </div>
        <p className="text-xs text-slate-500 -mt-2">설정한 날짜가 되면 자동 알림이 표시됩니다</p>
        {!editing && <Field label="첫 상담 내용 (선택)"><textarea value={initialNote} onChange={e=>setInitialNote(e.target.value)} placeholder="예) 가족용 SUV 알아보는 중. 시승 희망." rows={3} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"/><p className="text-xs text-slate-400 mt-1">등록 후 카드에서 사진 첨부 · 시간순 누적이 가능합니다</p></Field>}
      </div>
      <ModalFooter onClose={onClose} onSubmit={onSubmit} submitLabel={editing?'수정 완료':'등록하기'}/>
    </ModalShell>
  );
}

function ContractConvertModal({ prospect, onClose, onConfirm, fontStack }) {
  const [fv, setFv] = useState(prospect?.vehicle || '');
  const [c, setC] = useState('');
  return (
    <ModalShell onClose={onClose} fontStack={fontStack} title="계약 고객으로 전환" subtitle={`${prospect?.name} · ${prospect?.phone}`}>
      <div className="p-5 sm:p-6 space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">계약 전환 후 진행 단계(6단계) 체크리스트와 수당·지출 관리가 활성화됩니다.</div>
        <Field label="최종 계약 차종" required>
          <select value={fv} onChange={e=>setFv(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white">
            <option value="">차종을 선택해주세요</option>
            {VEHICLE_GROUPS.map(g => <optgroup key={g.category} label={g.category}>{g.models.map(m => <option key={m} value={m}>{m}</option>)}</optgroup>)}
          </select>
        </Field>
        <Field label="차량 수당 (선택, 나중에 입력 가능)">
          <div className="relative"><Wallet size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input type="text" inputMode="numeric" value={c?Number(c.replace(/\D/g,'')).toLocaleString('ko-KR'):''} onChange={e=>setC(e.target.value)} placeholder="800,000" className="w-full pl-9 pr-12 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">원</span>
          </div>
        </Field>
      </div>
      <ModalFooter onClose={onClose} onSubmit={()=>{ if(!fv){alert('최종 차종 선택');return;} onConfirm(fv, c); }} submitLabel="계약으로 전환"/>
    </ModalShell>
  );
}

function ExpenseModal({ prospect, existing, onClose, onSave, fontStack }) {
  const [l, setL] = useState(existing?.label || '');
  const [a, setA] = useState(existing?.amount ? String(existing.amount) : '');
  const [d, setD] = useState(existing?.date || today());
  return (
    <ModalShell onClose={onClose} fontStack={fontStack} title={existing?'지출 내역 수정':'지출 내역 추가'} subtitle={prospect?.name}>
      <div className="p-5 sm:p-6 space-y-4">
        <Field label="항목" required><input type="text" value={l} onChange={e=>setL(e.target.value)} placeholder="예) 부품 비용, 광택 작업" autoFocus className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/></Field>
        <Field label="금액" required>
          <div className="relative"><input type="text" inputMode="numeric" value={a?Number(a.replace(/\D/g,'')).toLocaleString('ko-KR'):''} onChange={e=>setA(e.target.value)} placeholder="50,000" className="w-full pl-3.5 pr-12 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/><span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">원</span></div>
        </Field>
        <Field label="날짜"><input type="date" value={d} onChange={e=>setD(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white"/></Field>
      </div>
      <ModalFooter onClose={onClose} onSubmit={()=>{ if(!l.trim()||!a){alert('항목과 금액을 입력하세요');return;} onSave(l, a, d); }} submitLabel={existing?'수정':'추가'}/>
    </ModalShell>
  );
}

function CommissionModal({ prospect, onClose, onSave, fontStack }) {
  const [a, setA] = useState(String(prospect?.contract?.commission || ''));
  return (
    <ModalShell onClose={onClose} fontStack={fontStack} title="차량 수당 입력" subtitle={prospect?.name}>
      <div className="p-5 sm:p-6 space-y-4">
        <Field label="수당 금액">
          <div className="relative"><Wallet size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input type="text" inputMode="numeric" autoFocus value={a?Number(a.replace(/\D/g,'')).toLocaleString('ko-KR'):''} onChange={e=>setA(e.target.value)} placeholder="800,000" className="w-full pl-9 pr-12 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"/>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">원</span>
          </div>
        </Field>
      </div>
      <ModalFooter onClose={onClose} onSubmit={()=>onSave(a)} submitLabel="저장"/>
    </ModalShell>
  );
}

function SyncModal({ onClose, onExportCSV, onExportJSON, onImport, notifPerm, onRequestNotif, fontStack, totalCount }) {
  return (
    <ModalShell onClose={onClose} fontStack={fontStack} title="데이터 관리 · 동기화" subtitle={`전체 ${totalCount}명`}>
      <div className="p-5 sm:p-6 space-y-5">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2"><RefreshCw size={15} className="text-blue-600"/>패드 · 핸드폰 실시간 사용</h3>
          <p className="text-sm text-slate-700 leading-relaxed">패드와 핸드폰 모두 <strong>같은 Claude 계정으로 로그인</strong>한 뒤 이 대화를 열면 데이터가 자동 공유됩니다. 앱이 열려있을 때 <strong>15초마다 변경 사항을 확인</strong>하며, 상단의 새로고침 버튼으로 즉시 동기화도 가능합니다.</p>
        </div>
        {notifPerm !== 'unsupported' && (
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">브라우저 알림</h3>
            {notifPerm === 'granted' ? <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm font-medium"><CheckCircle2 size={16}/>알림이 켜져 있습니다</div> :
              <button onClick={onRequestNotif} className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm"><Bell size={16} className="text-slate-500"/><span className="flex-1 text-left"><span className="block font-semibold text-slate-900">알림 켜기</span><span className="block text-xs text-slate-500">희망연락일·계약일 자동 알림</span></span></button>}
          </div>
        )}
        <div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">내보내기</h3>
          <div className="space-y-2">
            <button onClick={onExportCSV} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm text-left"><div className="w-9 h-9 rounded-lg bg-green-100 text-green-700 flex items-center justify-center flex-shrink-0"><Download size={16}/></div><span className="flex-1"><span className="block font-semibold text-slate-900">CSV 다운로드</span><span className="block text-xs text-slate-500">엑셀·구글 시트·계약·수익 데이터 포함</span></span></button>
            <button onClick={onExportJSON} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm text-left"><div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0"><Download size={16}/></div><span className="flex-1"><span className="block font-semibold text-slate-900">JSON 백업</span><span className="block text-xs text-slate-500">전체 데이터 안전 보관</span></span></button>
          </div>
        </div>
        <div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">가져오기</h3>
          <button onClick={onImport} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm text-left"><div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0"><Upload size={16}/></div><span className="flex-1"><span className="block font-semibold text-slate-900">CSV / JSON 파일 가져오기</span><span className="block text-xs text-slate-500">기존 데이터는 모두 교체됩니다</span></span></button>
        </div>
        <details className="bg-slate-50 rounded-xl border border-slate-200">
          <summary className="cursor-pointer px-4 py-3 font-semibold text-sm text-slate-900">Google Drive에서 편집하는 방법</summary>
          <div className="px-4 pb-4 text-sm text-slate-700 space-y-2 leading-relaxed">
            <p><strong>1.</strong> 위 <strong>CSV 다운로드</strong>로 파일을 받습니다</p>
            <p><strong>2.</strong> Google Drive에 업로드 후, 우클릭 → <strong>연결 앱 → Google 스프레드시트</strong></p>
            <p><strong>3.</strong> 시트에서 자유롭게 편집 · 정렬 · 필터링 · 공유</p>
            <p><strong>4.</strong> 편집 완료 후 시트에서 <strong>파일 → 다운로드 → CSV</strong></p>
            <p><strong>5.</strong> 위 <strong>가져오기</strong>로 업로드하면 반영됩니다</p>
          </div>
        </details>
      </div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose, fontStack, title, subtitle }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto" onClick={e=>e.stopPropagation()} style={{fontFamily:fontStack}}>
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 sm:px-6 py-4 flex items-center justify-between z-10">
          <div className="min-w-0"><h2 className="text-lg font-bold text-slate-900 truncate">{title}</h2>{subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}</div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 flex-shrink-0"><X size={18}/></button>
        </div>
        {children}
      </div>
    </div>
  );
}
function ModalFooter({ onClose, onSubmit, submitLabel }) {
  return (
    <div className="sticky bottom-0 bg-white border-t border-slate-100 px-5 sm:px-6 py-3 flex items-center gap-2">
      <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50">취소</button>
      <button onClick={onSubmit} className="flex-[2] px-4 py-2.5 rounded-lg text-white font-semibold text-sm hover:opacity-90" style={{background:HYUNDAI_NAVY}}>{submitLabel}</button>
    </div>
  );
}
function Field({ label, required, children }) {
  return <div><label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}{required && <span className="text-red-500 ml-1">*</span>}</label>{children}</div>;
}
