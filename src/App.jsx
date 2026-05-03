import React, { useState, useEffect } from 'react';
import { 
  Calendar, MapPin, Users, CheckCircle, Share, 
  Clock, ChevronRight, UserPlus, Utensils, ArrowLeft, Image as ImageIcon,
  Star, Loader2, AlertCircle, PartyPopper, Heart, Ticket
} from 'lucide-react';

import cloudbase from '@cloudbase/js-sdk';

const CLOUDBASE_ENV_ID = 'fanju-2026-d5gkjh3jl5a6afd1d';

let cbApp = null;
let auth = null;
let db = null;

try {
  // 增加安全校验，防止在未取消注释时直接崩溃
  if (typeof cloudbase !== 'undefined') {
    cbApp = cloudbase.init({
      env: CLOUDBASE_ENV_ID
    });
    auth = cbApp.auth({ persistence: 'local' });
    db = cbApp.database();
  }
} catch (e) {
  console.error("CloudBase init error", e);
}

const getTodayStr = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getDefaultDeadline = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(12, 0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

const generateNext7Days = (startStr) => {
  const dates = [];
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const baseDate = startStr ? new Date(`${startStr}T12:00:00`) : new Date();
  
  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push({
      id: `${yyyy}-${mm}-${dd}`,
      label: `${d.getMonth() + 1}/${d.getDate()} (${days[d.getDay()]})`
    });
  }
  return dates;
};

const barcodePattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 2, 1, 3, 2, 1, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2];

const Toast = ({ message, onClose }) => {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(onClose, 3000);
      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className="fixed top-8 left-1/2 transform -translate-x-1/2 z-[99] bg-[#5C4033] text-[#FFF9F2] px-6 py-3.5 rounded-full shadow-[0_8px_20px_rgba(92,64,51,0.2)] text-sm font-bold transition-all flex items-center gap-2 border-2 border-[#5C4033]/20 w-max max-w-[90%]">
      ✨ {message}
    </div>
  );
};

const SuperButton = ({ children, onClick, disabled, className, variant = 'primary' }) => {
  const baseStyle = "w-full font-bold py-4 rounded-full transition-all flex items-center justify-center gap-2 text-lg active:translate-y-[6px]";
  const variants = {
    primary: "bg-[#FF7A59] hover:bg-[#FF6B4A] text-white shadow-[0_6px_0_#D95A3B] active:shadow-[0_0px_0_#D95A3B]",
    secondary: "bg-[#FFE8D6] hover:bg-[#FFDCC0] text-[#FF7A59] shadow-[0_6px_0_#F0C4A3] active:shadow-[0_0px_0_#F0C4A3]",
    disabled: "bg-gray-200 text-gray-400 shadow-[0_6px_0_#D1D5DB] cursor-not-allowed transform-none active:translate-y-0"
  };

  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyle} ${disabled ? variants.disabled : variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

const TimeGrid = ({ availableDates, selectedTimes, toggleTime, existingSelections = {} }) => {
  return (
    <div className="space-y-4 mt-3">
      {availableDates.map(date => {
        const lunchId = `${date.id}-lunch`;
        const dinnerId = `${date.id}-dinner`;
        const lunchUsers = existingSelections[lunchId];
        const dinnerUsers = existingSelections[dinnerId];

        return (
          <div key={date.id} className="flex flex-col bg-white p-4 rounded-3xl shadow-[0_4px_16px_rgba(255,122,89,0.06)] border-2 border-[#FFF0E8] transition-all hover:border-[#FFD3B6]">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#5C4033] w-28 text-sm">{date.label}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleTime(lunchId, `${date.label} 午餐`)}
                  className={`px-4 py-2 rounded-2xl text-sm font-bold transition-all ${
                    selectedTimes.some(t => t.id === lunchId)
                      ? 'bg-[#FF7A59] text-white shadow-[0_3px_0_#D95A3B] active:translate-y-[3px] active:shadow-none'
                      : 'bg-[#FFF5F0] text-[#FF7A59] border-2 border-transparent hover:bg-[#FFE8D6]'
                  }`}
                >
                  ☀️ 午饭
                </button>
                <button
                  onClick={() => toggleTime(dinnerId, `${date.label} 晚餐`)}
                  className={`px-4 py-2 rounded-2xl text-sm font-bold transition-all ${
                    selectedTimes.some(t => t.id === dinnerId)
                      ? 'bg-[#5C4033] text-[#FFF9F2] shadow-[0_3px_0_#3A2820] active:translate-y-[3px] active:shadow-none'
                      : 'bg-[#FFF5F0] text-[#5C4033] border-2 border-transparent hover:bg-[#EAE0D8]'
                  }`}
                >
                  🌙 晚饭
                </button>
              </div>
            </div>
            
            {(lunchUsers || dinnerUsers) && (
              <div className="mt-3 pt-3 border-t-2 border-dashed border-[#FFF0E8] flex flex-col gap-2 text-xs">
                {lunchUsers && (
                  <div className="flex items-start gap-1.5">
                    <span className="text-[#FF7A59] font-bold mt-1">☀️ 约饭:</span>
                    <div className="flex flex-wrap gap-1.5 flex-1">
                      {lunchUsers.map((name, idx) => (
                        <span key={idx} className="bg-[#FFE8D6] text-[#FF7A59] px-2 py-1 rounded-lg font-bold border border-[#FFDCC0]">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {dinnerUsers && (
                  <div className="flex items-start gap-1.5">
                    <span className="text-[#5C4033] font-bold mt-1">🌙 约饭:</span>
                    <div className="flex flex-wrap gap-1.5 flex-1">
                      {dinnerUsers.map((name, idx) => (
                        <span key={idx} className="bg-[#F0EBE6] text-[#5C4033] px-2 py-1 rounded-lg font-bold border border-[#E0D7CF]">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const RestaurantAutocomplete = ({ value, onChange }) => {
  const AMAP_KEY = '5313e8542e68a4908177b8db45a7121b'; 
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => { setSearchTerm(value); }, [value]);

  useEffect(() => {
    if (!searchTerm) { setResults([]); return; }

    const fetchAmapData = async () => {
      setIsLoading(true);
      if (!AMAP_KEY) {
        const mockData = [
          { name: '海底捞火锅 (市中心店)', address: '繁华大道88号购物中心5楼', location: '116.481488,39.990464', rating: '4.9', cost: '125' },
          { name: '外婆家 (湖滨店)', address: '湖滨步行街3号', location: '120.161693,30.254162', rating: '4.6', cost: '78' }
        ];
        await new Promise(resolve => setTimeout(resolve, 600)); 
        const filtered = mockData.filter(r => r.name.includes(searchTerm) || searchTerm.includes(r.name.substring(0, 2)));
        setResults(filtered);
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch(`https://restapi.amap.com/v3/place/text?keywords=${encodeURIComponent(searchTerm)}&types=050000&city=全国&offset=10&page=1&extensions=all&key=${AMAP_KEY}`);
        const data = await res.json();
        if (data.status === '1' && data.pois) {
          const formatted = data.pois.map(p => ({
            name: p.name,
            address: p.address && typeof p.address === 'string' ? p.address : p.adname,
            location: p.location,
            rating: p.biz_ext && p.biz_ext.rating && p.biz_ext.rating !== '[]' ? p.biz_ext.rating : null,
            cost: p.biz_ext && p.biz_ext.cost && p.biz_ext.cost !== '[]' ? p.biz_ext.cost : null
          }));
          setResults(formatted);
        }
      } catch (e) { console.error(e); } finally { setIsLoading(false); }
    };
    const timeoutId = setTimeout(fetchAmapData, 500); 
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  return (
    <div className="relative w-full">
      <input
        type="text"
        className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] focus:ring-4 focus:ring-[#FF7A59]/20 outline-none transition-all font-bold text-[#5C4033] bg-white placeholder-[#D0C0B0]"
        placeholder="搜店名或敲出你想吃的..."
        value={searchTerm}
        onChange={e => { setSearchTerm(e.target.value); onChange(e.target.value, null); setIsOpen(true); }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
      />
      {isOpen && (results.length > 0 || searchTerm || isLoading) && (
        <ul className="absolute z-50 w-full left-0 bg-white border-2 border-[#FFF0E8] mt-2 rounded-2xl shadow-[0_10px_30px_rgba(92,64,51,0.1)] max-h-64 overflow-y-auto">
          {isLoading ? (
            <li className="px-4 py-6 text-center text-[#FF7A59] flex flex-col items-center justify-center font-bold">
              <Loader2 className="w-6 h-6 animate-spin mb-2" />
              <span className="text-sm">美食雷达扫描中... 📡</span>
            </li>
          ) : (
            <>
              {results.map((r, index) => (
                <li 
                  key={index} 
                  onClick={() => { onChange(r.name, r); setIsOpen(false); }} 
                  className="px-4 py-3 hover:bg-[#FFF5F0] cursor-pointer border-b border-[#FFF0E8] last:border-0 group transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-extrabold text-[#5C4033] group-hover:text-[#FF7A59] transition-colors leading-tight">
                      {r.name}
                    </span>
                    <div className="flex items-center gap-1 text-[10px] ml-2 shrink-0">
                      {r.rating && (
                        <span className="flex items-center text-[#FF7A59] font-extrabold bg-[#FFE8D6] px-1.5 py-0.5 rounded-md">
                          <Star className="w-3 h-3 mr-0.5 fill-current" /> {r.rating}
                        </span>
                      )}
                      {r.cost && (
                        <span className="text-[#8D7B68] bg-[#F5EFEA] font-bold px-1.5 py-0.5 rounded-md">
                          ¥{r.cost}/人
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] text-[#A69485] mt-1.5 flex items-center font-medium leading-tight">
                     <MapPin className="w-3 h-3 mr-1 shrink-0" /> <span className="truncate">{r.address}</span>
                  </div>
                </li>
              ))}
              {searchTerm && !results.some(r => r.name === searchTerm) && (
                <li 
                  onClick={() => { onChange(searchTerm, null); setIsOpen(false); }} 
                  className="px-4 py-3.5 hover:bg-[#FFF5F0] cursor-pointer text-sm text-[#FF7A59] font-extrabold bg-[#FFF9F2]"
                >
                  ✏️ 就用我自己写的: "{searchTerm}"
                </li>
              )}
            </>
          )}
        </ul>
      )}
    </div>
  );
};

const FinalizeView = ({ eventData, eventId, setView, showToast }) => {
  const allUsers = [eventData.initiator, ...(eventData.participants || [])];
  const totalUsers = allUsers.length;
  
  const timeCount = {};
  allUsers.forEach(u => {
    u.times.forEach(t => {
      if (!timeCount[t.id]) timeCount[t.id] = { label: t.label, count: 0, users: [] };
      timeCount[t.id].count += 1;
      timeCount[t.id].users.push(u.name);
    });
  });

  const sortedTimes = Object.entries(timeCount).sort((a, b) => b[1].count - a[1].count);
  
  const suggestions = allUsers
    .filter(u => u.restaurant || u.cuisine)
    .map(u => ({ name: u.name, restaurant: u.restaurant, cuisine: u.cuisine }));

  const defaultFinalRestaurant = suggestions.length > 0 ? (suggestions[0].restaurant || suggestions[0].cuisine || '') : '';

  const [selectedTimeId, setSelectedTimeId] = useState(sortedTimes.length > 0 ? sortedTimes[0][0] : '');
  const [finalRestaurant, setFinalRestaurant] = useState(defaultFinalRestaurant);
  const [finalAddress, setFinalAddress] = useState('');
  const [finalLocation, setFinalLocation] = useState(''); 
  const [exactTime, setExactTime] = useState('18:30');

  useEffect(() => {
    if (selectedTimeId) {
      if (selectedTimeId.includes('lunch')) setExactTime('12:00');
      if (selectedTimeId.includes('dinner')) setExactTime('18:30');
    }
  }, [selectedTimeId]);

  const handleFinalizeSubmit = async () => {
    if (!selectedTimeId || !exactTime || !finalRestaurant) { showToast('时间地点都得敲定呀！🧐'); return; }
    
    const timeLabel = sortedTimes.find(t => t[0] === selectedTimeId)?.[1].label || '';
    
    try {
      if(db) {
         await db.collection('events').doc(eventId).update({
          finalDetails: { 
            timeId: selectedTimeId, 
            timeLabel: timeLabel, 
            exactTime: exactTime, 
            restaurant: finalRestaurant, 
            address: finalAddress || '定位丢失啦👽',
            location: finalLocation || null 
          }
        });
      }
      showToast('当当当当！海报生成！🎉');
    } catch (e) {
      showToast('服务器开小差了，再试一次！');
      console.error(e);
    }
  };

  return (
    <div className="animate-fade-in bg-[#FFF9F2] min-h-screen p-6 pb-20">
      <button 
        onClick={() => setView('DASHBOARD')}
        className="text-[#A69485] flex items-center gap-1 mb-6 text-sm font-bold hover:text-[#FF7A59] transition-colors bg-white px-4 py-2 rounded-full shadow-sm w-max"
      >
        <ArrowLeft className="w-4 h-4" /> 溜回上页
      </button>
      
      <h1 className="text-3xl font-extrabold text-[#5C4033] mb-8 flex items-center gap-2">
        敲定干饭大计 <PartyPopper className="w-8 h-8 text-[#FF7A59]"/>
      </h1>

      <div className="bg-white rounded-[2rem] shadow-[0_8px_24px_rgba(255,122,89,0.06)] p-6 mb-6 border-2 border-[#FFF0E8]">
        <h2 className="text-lg font-extrabold text-[#5C4033] mb-4 flex items-center gap-2">
          <span className="bg-[#FFE8D6] p-1.5 rounded-xl"><Clock className="w-5 h-5 text-[#FF7A59]"/></span>
          大家啥时候有空？
        </h2>
        <div className="space-y-3">
          {sortedTimes.map(([id, data]) => {
            const isPerfect = data.count === totalUsers;
            return (
              <div 
                key={id} 
                onClick={() => setSelectedTimeId(id)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTimeId === id 
                    ? 'border-[#FF7A59] bg-[#FFF5F0] shadow-[0_4px_0_#FFE8D6]' 
                    : 'border-[#FFF0E8] bg-white hover:border-[#FFD3B6]'
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-extrabold text-[#5C4033] text-base">{data.label}</span>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    isPerfect ? 'bg-[#D1FAE5] text-[#059669]' : 'bg-[#F0EBE6] text-[#8D7B68]'
                  }`}>
                    {data.count}/{totalUsers} 人可行 {isPerfect && '🎉'}
                  </span>
                </div>
                <div className="text-xs text-[#A69485] font-medium flex gap-1 flex-wrap">
                  谁行: {data.users.map((u, i) => <span key={i} className="bg-white px-1.5 rounded text-[#5C4033] border border-[#F0EBE6]">{u}</span>)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-[0_8px_24px_rgba(255,122,89,0.06)] p-6 mb-6 border-2 border-[#FFF0E8]">
        <h2 className="text-lg font-extrabold text-[#5C4033] mb-4 flex items-center gap-2">
          <span className="bg-[#EAE0D8] p-1.5 rounded-xl"><MapPin className="w-5 h-5 text-[#5C4033]"/></span>
          大家的点菜清单 🤤
        </h2>
        <div className="flex flex-wrap gap-2 mb-2">
          {suggestions.length > 0 ? suggestions.map((s, i) => (
            <div key={i} className="bg-[#FFF9F2] px-3 py-2 rounded-xl border border-[#FFE8D6] text-sm flex items-center shadow-sm">
              {s.cuisine && <span className="font-extrabold text-[#FF7A59] mr-2">{s.cuisine}</span>}
              {s.restaurant && <span className="font-bold text-[#5C4033]">{s.restaurant}</span>}
              {(!s.restaurant && !s.cuisine) && <span className="font-bold text-[#A69485] italic">随便都行~</span>}
              <span className="text-[#A69485] text-xs ml-2 font-medium">({s.name} 提议)</span>
            </div>
          )) : <p className="text-sm font-bold text-[#A69485] bg-gray-50 p-3 rounded-xl w-full text-center">大家都说随便，你来定夺吧！👑</p>}
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-[0_8px_24px_rgba(255,122,89,0.06)] p-6 mb-8 border-2 border-[#FFF0E8]">
        <h2 className="text-lg font-extrabold text-[#FF7A59] mb-5 flex items-center gap-2">
          <span className="bg-[#FFE8D6] p-1.5 rounded-xl"><CheckCircle className="w-5 h-5 text-[#FF7A59]"/></span>
          拍板！就定这了 🔨
        </h2>
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2">几点开吃？</label>
            <input
              type="time"
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]"
              value={exactTime}
              onChange={e => setExactTime(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2">去哪家吃？(选高德商户自动获取地址和地图)</label>
            <RestaurantAutocomplete 
              value={finalRestaurant} 
              onChange={(val, obj) => {
                setFinalRestaurant(val);
                if (obj && obj.address) setFinalAddress(obj.address);
                if (obj && obj.location) setFinalLocation(obj.location); 
              }} 
            />
          </div>
          <div>
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2">具体位置在哪？(已自动生成，可微调)</label>
            <input
              type="text"
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]"
              placeholder="自动填充高德地址，方便朋友直接打车~"
              value={finalAddress}
              onChange={e => setFinalAddress(e.target.value)}
            />
          </div>
        </div>
      </div>

      <SuperButton onClick={handleFinalizeSubmit}>
        <ImageIcon className="w-6 h-6" /> 生成聚餐邀请函
      </SuperButton>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [eventId, setEventId] = useState(() => new URLSearchParams(window.location.search).get('eventId'));
  const [eventData, setEventData] = useState(null);
  const [isLoadingData, setIsLoadingData] = useState(!!eventId);

  const [view, setView] = useState('COVER');
  const [toast, setToast] = useState('');
  
  const [startDate, setStartDate] = useState(getTodayStr());
  const [deadline, setDeadline] = useState(getDefaultDeadline());

  const currentStartDate = eventData ? eventData.startDate : startDate;
  const availableDates = generateNext7Days(currentStartDate);
  
  const [formData, setFormData] = useState({ title: '周末干饭局 🍲', message: '', name: '', cuisine: '', restaurant: '', times: [] });
  const [joinId, setJoinId] = useState(''); 
  const [isRoleplaying, setIsRoleplaying] = useState(false);

  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    if (!document.getElementById('html2canvas-script')) {
      const script = document.createElement('script');
      script.id = 'html2canvas-script';
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        const loginState = await auth.getLoginState();
        if (loginState) {
          setUser({ uid: loginState.user.uid });
        } else {
          await auth.anonymousAuthProvider().signIn();
          const newState = await auth.getLoginState();
          setUser({ uid: newState.user.uid });
        }
      } catch(e) { 
        console.error("CloudBase Auth error", e);
        showToast("登录授权失败，请确保后台开启了匿名登录！");
      }
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (!user || !eventId || !db) return;
    setIsLoadingData(true);
    
    const watcher = db.collection('events').doc(eventId).watch({
      onChange: (snapshot) => {
        if (snapshot.docs && snapshot.docs.length > 0) {
          setEventData(snapshot.docs[0]);
        } else if (snapshot.type === 'init' && snapshot.docs.length === 0) {
          showToast("该饭局不存在或已被删除 😭");
          setEventId(null);
        }
        setIsLoadingData(false);
      },
      onError: (err) => {
        console.error("CloudBase watch error:", err);
        setIsLoadingData(false);
      }
    });

    return () => watcher.close();
  }, [user, eventId]);

  useEffect(() => {
    if (!eventData || !user) return;
    
    if (eventData.finalDetails) {
      if (view !== 'POSTER') setView('POSTER');
      return;
    } 
    
    if (user.uid === eventData.initiatorUid) {
      if (!isRoleplaying && view !== 'DASHBOARD' && view !== 'FINALIZE') {
        setView('DASHBOARD');
      }
    } else {
      const alreadyParticipated = (eventData.participants || []).some(p => p.uid === user.uid);
      if (alreadyParticipated && view !== 'DASHBOARD') {
        setView('DASHBOARD');
      } else if (!alreadyParticipated && view !== 'PARTICIPANT') {
        setView('PARTICIPANT');
      }
    }
  }, [eventData, user, isRoleplaying, view]);

  const handleToggleTime = (id, label) => {
    setFormData(prev => {
      const exists = prev.times.find(t => t.id === id);
      if (exists) return { ...prev, times: prev.times.filter(t => t.id !== id) };
      return { ...prev, times: [...prev.times, { id, label }] };
    });
  };

  const handleCreateEvent = async () => {
    if (!formData.title || !formData.name || formData.times.length === 0) { showToast('标题、称呼、时间都要填鸭！🦆'); return; }
    if (!user || !db) { showToast('环境未就绪，请稍后重试~'); return; }

    const newEventId = Math.random().toString(36).substring(2, 8).toUpperCase().padEnd(6, 'A');
    const newEventData = {
      _id: newEventId,
      title: formData.title, message: formData.message, startDate: startDate, deadline: deadline,
      initiatorUid: user.uid,
      initiator: { name: formData.name, cuisine: formData.cuisine, restaurant: formData.restaurant, times: formData.times },
      participants: [], finalDetails: null
    };

    try {
      await db.collection('events').add(newEventData);

      try {
        const newUrl = window.location.origin === 'null' || window.location.href.startsWith('blob:') 
          ? `?eventId=${newEventId}`
          : `${window.location.origin}${window.location.pathname}?eventId=${newEventId}`;
        window.history.pushState({path:newUrl}, '', newUrl);
      } catch(err) {}

      setEventId(newEventId);
      setFormData({ title: '', message: '', name: '', cuisine: '', restaurant: '', times: [] });
      showToast('干饭局创建成功！专属房间已生成🥳');
    } catch (e) {
      console.error(e);
      showToast('创建失败了，是不是没建 events 集合呀？');
    }
  };

  const handleAddParticipant = async () => {
    if (!formData.name || formData.times.length === 0) { showToast('大名和时间是必须要填的哟！🐥'); return; }
    if (!user || !eventId || !db) return;

    try {
      const participantData = {
        uid: isRoleplaying ? `ROLEPLAY-${Math.random()}` : user.uid,
        name: formData.name, 
        cuisine: formData.cuisine, 
        restaurant: formData.restaurant, 
        times: formData.times
      };

      const _ = db.command;
      await db.collection('events').doc(eventId).update({
        participants: _.push(participantData)
      });
      
      setFormData({ title: '', name: '', cuisine: '', restaurant: '', times: [] });
      showToast('上车成功！数据已同步至云端😋');
      
      if (isRoleplaying) {
        setIsRoleplaying(false);
      }
    } catch (e) {
      console.error(e);
      showToast('提交失败啦，重试一下');
    }
  };

  const simulateShare = () => {
    const shareDomain = window.location.origin === 'null' || window.location.href.startsWith('blob:') 
      ? window.location.href 
      : (window.location.origin + window.location.pathname);
    const shareUrl = `${shareDomain}?eventId=${eventId}`;
    const shareText = `🍲 我发起了一个干饭局，快来填时间！\n👉 请戳链接直接上车：\n${shareUrl}`;
    
    const input = document.createElement('textarea');
    input.value = shareText;
    document.body.appendChild(input);
    input.select();
    try {
      document.execCommand('copy');
      showToast(`🔗 房间链接 已复制！快发给群友们！`);
    } catch (err) {
      showToast('复制失败，请手动复制');
    } finally {
      document.body.removeChild(input);
    }
  };

  const handleReset = () => {
    setEventId(null);
    setEventData(null);
    setJoinId('');
    try {
      window.history.pushState({}, '', window.location.pathname);
    } catch(err) {}
    setView('COVER');
  };

  const handleDownloadPoster = async () => {
    const element = document.getElementById('poster-canvas');
    if (!element) return;
    
    let h2c = window.html2canvas;
    if (typeof html2canvas !== 'undefined') h2c = html2canvas;

    if (!h2c) {
      showToast('截图引擎还在准备中，请稍等几秒再点~');
      return;
    }

    try {
      showToast('📸 正在为你生成超清小票...');
      
      const canvas = await h2c(element, {
        scale: window.devicePixelRatio || 2, 
        useCORS: true,       
        allowTaint: false,   
        backgroundColor: '#FFFFFF', 
      });
      
      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = `🎫${eventData.title}-干饭邀请.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showToast('✅ 邀请函已保存！快去群里甩图吧！');
    } catch (error) {
      console.error('海报生成失败', error);
      showToast('😭 哎呀，保存失败了，麻烦局长先手动截图一下~');
    }
  };

  const handleAddToCalendar = () => {
    if (!eventData || !eventData.finalDetails) return;

    try {
      const { title, message, finalDetails } = eventData;
      const { timeId, exactTime, restaurant, address } = finalDetails;

      const datePart = timeId.split('-').slice(0, 3).join('-');
      const startDateTime = new Date(`${datePart}T${exactTime}:00`);
      const endDateTime = new Date(startDateTime.getTime() + 2 * 60 * 60 * 1000);

      const formatDateForICS = (date) => {
        return date.toISOString().replace(/-|:|\.\d+/g, '').substring(0, 15) + 'Z';
      };

      const startIcs = formatDateForICS(startDateTime);
      const endIcs = formatDateForICS(endDateTime);
      const fullLocation = `${restaurant || ''} ${address || ''}`.trim();
      const description = message ? `局长号召：${message}` : '准时赴约，不见不散！';

      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Fanjuju//CN',
        'BEGIN:VEVENT',
        `DTSTART:${startIcs}`,
        `DTEND:${endIcs}`,
        `SUMMARY:🍲 ${title}`,
        `DESCRIPTION:${description}`,
        `LOCATION:${fullLocation}`,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title}日程.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('📅 已尝试拉起日历，请在弹窗中允许保存~');
    } catch (e) {
      console.error('日历生成失败', e);
      showToast('⚠️ 生成日历失败，可能浏览器不支持');
    }
  };
  
  if (isLoadingData) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#FF7A59] animate-spin mb-4" />
        <p className="text-[#5C4033] font-bold">加载包间数据中...</p>
      </div>
    )
  }

  const renderCoverView = () => (
    <div className="animate-fade-in bg-[#FFF9F2] min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-10 right-[-20px] text-8xl opacity-20 rotate-12 bounce-animation">🍔</div>
      <div className="absolute bottom-20 left-[-10px] text-7xl opacity-20 -rotate-12 bounce-animation" style={{animationDelay: '1s'}}>🍻</div>
      <div className="absolute top-1/3 left-[10%] text-5xl opacity-20 rotate-45">🍕</div>

      <div className="z-10 flex flex-col items-center w-full max-w-sm">
        <div className="w-32 h-32 bg-[#FF7A59] rounded-[2.5rem] shadow-[0_10px_30px_rgba(255,122,89,0.3)] flex items-center justify-center mb-6 transform rotate-3 border-4 border-white">
          <span className="text-6xl text-white">🥘</span>
        </div>
        <div className="bg-white/50 px-4 py-1.5 rounded-full text-[#FF7A59] text-xs font-black tracking-widest shadow-sm mb-4 border border-[#FFE8D6]">
          腾讯云 CloudBase 版 ⚡️
        </div>
        <h1 className="text-5xl font-black text-[#5C4033] tracking-wider mb-4 text-center leading-tight">饭局<br/>情报局</h1>
        <p className="text-[#A69485] font-bold text-center mb-10 text-sm">一键生成专属房间，微信摇人填表！<br/>实时同步进度，拯救选择困难症🤤</p>

        <div className="w-full flex flex-col gap-4">
          <SuperButton onClick={() => setView('CREATE')} className="!py-4 text-xl shadow-[0_8px_0_#D95A3B] active:shadow-[0_0px_0_#D95A3B] active:translate-y-[8px]">
            <PartyPopper className="w-6 h-6"/> 创建新饭局房间！
          </SuperButton>
        </div>
      </div>
    </div>
  );

  const renderCreateView = () => (
    <div className="animate-fade-in p-6 bg-[#FFF9F2] min-h-screen">
      <div className="text-center mb-8 pt-4 relative">
        <button 
          onClick={() => setView('COVER')}
          className="absolute left-0 top-2 text-[#A69485] flex items-center gap-1 text-sm font-bold hover:text-[#FF7A59] transition-colors bg-white px-3 py-1.5 rounded-full shadow-sm border border-[#FFF0E8]"
        >
          <ArrowLeft className="w-4 h-4" /> 首页
        </button>
        <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full mb-4 shadow-[0_8px_20px_rgba(255,122,89,0.15)] border-4 border-[#FFE8D6]">
          <span className="text-4xl">🍔</span>
        </div>
        <h1 className="text-3xl font-black text-[#5C4033] tracking-wide">组个局吃啥呀？</h1>
        <p className="text-[#A69485] mt-2 font-bold">建立一个云端饭局，召唤饭搭子！</p>
      </div>

      <div className="space-y-6">
        <div className="bg-white p-6 rounded-[2rem] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-2 border-[#FFF0E8]">
          <div className="mb-5">
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2 flex items-center gap-1"><span className="text-lg">🏷️</span> 这个局叫啥</label>
            <input type="text" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] focus:ring-4 focus:ring-[#FF7A59]/20 outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" placeholder="例如：周末疯狂炫肉局 🥩" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          </div>
          <div className="mb-5">
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2 flex items-center gap-1"><span className="text-lg">🦸‍♂️</span> 你的大名/花名</label>
            <input type="text" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] focus:ring-4 focus:ring-[#FF7A59]/20 outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" placeholder="比如：带头大哥" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2 flex items-center gap-1"><span className="text-lg">📢</span> 局长号召 / 碎碎念 (选填)</label>
            <textarea 
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] focus:ring-4 focus:ring-[#FF7A59]/20 outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8] resize-none h-24 placeholder-[#D0C0B0]" 
              placeholder="比如：兄弟们，这家店种草好久了，周末速来拔草！！" 
              value={formData.message} 
              onChange={e => setFormData({...formData, message: e.target.value})} 
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-2 border-[#FFF0E8] space-y-5">
          <div>
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2">馋什么菜系?🤤</label>
            <input type="text" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" placeholder="川菜/火锅" value={formData.cuisine} onChange={e => setFormData({...formData, cuisine: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2">指定个餐厅?</label>
            <RestaurantAutocomplete value={formData.restaurant} onChange={(val) => setFormData({...formData, restaurant: val})} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-2 border-[#FFF0E8]">
          <div className="mb-6">
            <label className="block text-sm font-extrabold text-[#5C4033] mb-2 flex items-center gap-1"><span className="text-lg">⏳</span> 报名截止到啥时候？</label>
            <input type="datetime-local" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-extrabold text-[#5C4033] flex items-center gap-1"><span className="text-lg">📅</span> 框出你的空闲时间</label>
              <div className="flex items-center text-[#FF7A59] bg-[#FFF5F0] px-3 py-2 rounded-xl border border-[#FFE8D6] font-bold">
                <Calendar className="w-4 h-4 mr-1.5" />
                <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); setFormData(prev => ({ ...prev, times: [] })); }} className="bg-transparent text-sm outline-none cursor-pointer appearance-none" />
              </div>
            </div>
            <TimeGrid availableDates={availableDates} selectedTimes={formData.times} toggleTime={handleToggleTime} />
          </div>
        </div>

        <div className="pt-2 pb-8">
          <SuperButton onClick={handleCreateEvent}>
            <span className="text-xl">🚀</span> 生成专属邀请链接
          </SuperButton>
        </div>
      </div>
    </div>
  );

  const renderDashboardView = () => {
    const allUsers = [eventData.initiator, ...(eventData.participants || [])];
    const isExpired = new Date() > new Date(eventData.deadline);
    const isInitiator = user && eventData.initiatorUid === user.uid;
    
    return (
      <div className="animate-fade-in bg-[#FFF9F2] min-h-screen">
        <div className="bg-[#FF7A59] p-8 pt-12 pb-16 text-white rounded-b-[3rem] shadow-[0_10px_30px_rgba(255,122,89,0.3)] relative overflow-hidden">
          <div className="absolute top-[-20px] right-[-20px] text-8xl opacity-10 rotate-12">🍔</div>
          <div className="absolute bottom-[-10px] left-10 text-6xl opacity-10 -rotate-12">🍻</div>
          
          <button onClick={handleReset} className="absolute top-5 left-5 flex items-center text-sm font-bold bg-white/20 px-3 py-1.5 rounded-full hover:bg-white/30 transition-colors backdrop-blur-sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> 重开一局
          </button>
          
          <div className="relative z-10 mt-6">
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-white/20 text-white px-3 py-1 rounded-lg text-xs font-black tracking-widest inline-block">
                {isInitiator ? "局长控制台" : "饭局等待厅"}
              </span>
            </div>
            <h1 className="text-3xl font-black">{eventData.title}</h1>
            <p className="opacity-90 mt-2 font-bold flex items-center gap-1.5 text-sm bg-black/10 w-max px-3 py-1 rounded-full">
              👑 局长: {eventData.initiator.name}
            </p>
          </div>
        </div>

        <div className="p-6 -mt-10 relative z-20 space-y-5">
          <div className="bg-white rounded-[2rem] shadow-[0_8px_24px_rgba(255,122,89,0.08)] p-6 border-2 border-[#FFF0E8]">
            <h2 className="text-lg font-extrabold text-[#5C4033] mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2"><Users className="w-5 h-5 text-[#FF7A59]"/> 上车名单 ({allUsers.length}人)</span>
            </h2>
            <div className="flex flex-wrap gap-2 mb-5">
              {allUsers.map((u, i) => (
                <span key={i} className="px-4 py-2 bg-[#FFF5F0] text-[#FF7A59] rounded-xl text-sm font-bold border-2 border-[#FFE8D6] shadow-sm">
                  {i===0 && '👑'} {u.name}
                </span>
              ))}
            </div>
            
            {isInitiator && (
              <>
                <SuperButton onClick={simulateShare} variant="secondary" className="!py-3 !text-base">
                  <Share className="w-5 h-5" /> 点击复制专属联机口令
                </SuperButton>
                <p className="text-xs text-center text-[#A69485] font-bold mt-3">把链接发给朋友，他们提交后这里会实时刷新！🔄</p>
              </>
            )}
          </div>

          {isInitiator ? (
            <div className="bg-white rounded-[2rem] shadow-[0_8px_24px_rgba(255,122,89,0.08)] p-6 border-2 border-[#FFF0E8]">
              <h2 className="text-lg font-extrabold text-[#5C4033] mb-2 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-[#059669]"/> 局长终极操作
              </h2>
              <p className="text-sm text-[#A69485] font-medium mb-5">等兄弟们填完，就可以挑选良辰吉日，一锤定音啦！</p>
              <SuperButton 
                onClick={() => setView('FINALIZE')}
                disabled={!eventData.participants || eventData.participants.length === 0}
                className={(!eventData.participants || eventData.participants.length === 0) ? '!py-3' : ''}
              >
                <ImageIcon className="w-6 h-6" /> 偷看重合度 & 拍板！
              </SuperButton>
              {(!eventData.participants || eventData.participants.length === 0) && (
                <p className="text-xs text-center text-[#FF7A59] font-bold mt-3 bg-[#FFF5F0] py-2 rounded-lg">还没人响应呢，快去群里摇人叭~ 📣</p>
              )}
            </div>
          ) : (
            <div className="bg-[#FFF5F0] rounded-[2rem] shadow-sm p-6 border-2 border-[#FFE8D6] text-center">
               <Loader2 className="w-8 h-8 text-[#FF7A59] animate-spin mx-auto mb-3" />
               <h2 className="text-lg font-extrabold text-[#5C4033] mb-2">已上车，等待发车 🚌</h2>
               <p className="text-sm text-[#FF7A59] font-bold">局长 {eventData.initiator.name} 正在挑选良辰吉日，一旦敲定，这里会自动刷新海报！</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderParticipantView = () => {
    const isExpired = new Date() > new Date(eventData.deadline);
    const dlDate = new Date(eventData.deadline);
    const dlString = `${dlDate.getMonth()+1}月${dlDate.getDate()}日 ${String(dlDate.getHours()).padStart(2,'0')}:${String(dlDate.getMinutes()).padStart(2,'0')}`;

    const existingSelections = {};
    const allUsers = [eventData.initiator, ...(eventData.participants || [])];
    allUsers.forEach(user => {
      user.times.forEach(time => {
        if (!existingSelections[time.id]) existingSelections[time.id] = [];
        existingSelections[time.id].push(user.name);
      });
    });

    const initiatorRecommends = [];
    if (eventData.initiator.cuisine) initiatorRecommends.push(eventData.initiator.cuisine);
    if (eventData.initiator.restaurant) initiatorRecommends.push(eventData.initiator.restaurant);
    const initiatorText = initiatorRecommends.length > 0 
      ? `局长的提议: ${initiatorRecommends.join(' / ')}` 
      : "局长说随便，你来定！";

    return (
      <div className="animate-fade-in p-6 bg-[#FFF9F2] min-h-screen">
        <button 
          onClick={handleReset} 
          className="bg-white px-4 py-2 rounded-full shadow-sm text-[#A69485] font-bold flex items-center gap-1 mb-6 text-sm hover:text-[#FF7A59] border border-[#FFF0E8]"
        >
          <ArrowLeft className="w-4 h-4" /> 回到首页
        </button>

        <div className="mb-6 bg-white p-5 rounded-[2rem] border-2 border-[#FFF0E8] shadow-sm relative overflow-hidden">
          <div className="absolute right-[-10px] bottom-[-10px] text-5xl opacity-20">🍻</div>
          <h1 className="text-2xl font-black text-[#5C4033] relative z-10">{eventData.title}</h1>
          <p className="text-[#FF7A59] font-bold mt-1 mb-3 text-sm relative z-10">
            {eventData.initiator.name} 喊你来干饭啦！🍲
          </p>
          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border-2 relative z-10 ${isExpired ? 'bg-gray-100 text-gray-500 border-gray-200' : 'bg-[#FFF0F0] text-[#E02424] border-[#FDBA8C]'}`}>
            <Clock className="w-4 h-4" /> 截止上车: {dlString}
          </div>
        </div>

        {eventData.message && (
          <div className="mb-6 relative mx-2">
            <div className="bg-[#FFF5F0] p-4 rounded-3xl rounded-tl-sm border-2 border-[#FFE8D6] shadow-sm relative z-10">
              <p className="text-[#5C4033] font-bold text-sm leading-relaxed">
                <span className="text-[#FF7A59] text-xl font-black mr-1 font-serif">“</span>
                {eventData.message}
                <span className="text-[#FF7A59] text-xl font-black ml-1 font-serif">”</span>
              </p>
            </div>
            <div className="absolute top-[-8px] left-[20px] w-4 h-4 bg-[#FFF5F0] border-l-2 border-t-2 border-[#FFE8D6] transform rotate-45 z-0"></div>
          </div>
        )}

        {isExpired ? (
          <div className="bg-white rounded-[2rem] shadow-sm p-8 text-center border-2 border-[#FFF0E8] my-8">
            <div className="text-6xl mb-4 flex justify-center">😭</div>
            <h2 className="text-xl font-black text-[#5C4033] mb-2">来晚啦，车门已焊死</h2>
            <p className="text-sm text-[#A69485] font-bold">局长设定的截止时间已过，想加塞请私信局长！</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-[2rem] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-2 border-[#FFF0E8]">
              <div className="mb-5">
                <label className="block text-sm font-extrabold text-[#5C4033] mb-2 flex items-center gap-1"><span className="text-lg">🦸‍♂️</span> 你是大名/花名</label>
                <input type="text" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" placeholder="怎么称呼？" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-extrabold text-[#5C4033] mb-2">馋点啥？(选填)</label>
                  <input type="text" className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#FFE8D6] focus:border-[#FF7A59] outline-none transition-all font-bold text-[#5C4033] bg-[#FFFDF8]" placeholder="烤肉/日料" value={formData.cuisine} onChange={e => setFormData({...formData, cuisine: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-extrabold text-[#5C4033] mb-2">安利个店？(选填)</label>
                  <RestaurantAutocomplete value={formData.restaurant} onChange={(val) => setFormData({...formData, restaurant: val})} />
                  
                  <div className="mt-3 bg-[#FFF5F0] px-3 py-2.5 rounded-xl border border-[#FFE8D6]">
                    <p className="text-[#FF7A59] text-[13px] font-bold flex items-center gap-1.5">
                      <span className="text-lg leading-none">👑</span> {initiatorText}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-[2rem] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-2 border-[#FFF0E8]">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-extrabold text-[#5C4033] flex items-center gap-1"><span className="text-lg">📅</span> 挑个良辰吉日</label>
                <span className="text-[10px] text-[#FF7A59] bg-[#FFF5F0] px-2 py-1 rounded-lg font-bold border border-[#FFE8D6]">局长圈定的档期</span>
              </div>
              <TimeGrid availableDates={availableDates} selectedTimes={formData.times} toggleTime={handleToggleTime} existingSelections={existingSelections} />
            </div>

            <div className="pt-2 pb-10">
              <SuperButton onClick={handleAddParticipant}>
                <span className="text-xl">🏃‍♂️</span> 冲鸭！提交上传云端
              </SuperButton>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderPosterView = () => {
    const allUsers = [eventData.initiator, ...(eventData.participants || [])];
    
    const AMAP_KEY = '5313e8542e68a4908177b8db45a7121b';
    const mapLocation = eventData.finalDetails.location;
    const staticMapUrl = mapLocation 
      ? `https://restapi.amap.com/v3/staticmap?location=${mapLocation}&zoom=15&size=400*200&key=${AMAP_KEY}`
      : "https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=400&q=80";

    const datePart = eventData.finalDetails.timeId.split('-').slice(0, 3).join('-');
    const mealDate = new Date(datePart);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const receiptNo = !isNaN(mealDate.getTime()) 
      ? `${String(mealDate.getDate()).padStart(2, '0')}${months[mealDate.getMonth()]}${mealDate.getFullYear()}`
      : '888888';

    return (
      <div className="animate-fade-in p-4 min-h-screen flex flex-col items-center justify-center bg-[#E8DFD8] overflow-y-auto pt-8">
        
        <div 
          id="poster-canvas" 
          className="w-full max-w-[350px] bg-white relative flex flex-col p-6 shadow-2xl mb-8"
          style={{ fontFamily: '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial, sans-serif' }}
        >
          <div className="absolute top-[-8px] left-0 right-0 flex justify-between overflow-hidden px-1">
            {Array.from({length: 22}).map((_, i) => <div key={i} className="w-3.5 h-3.5 bg-[#E8DFD8] rounded-full shrink-0 -mx-[2px]"></div>)}
          </div>

          <div className="text-center border-b-[3px] border-dashed border-[#D0C0B0] pb-5 mb-5 mt-2">
            <h2 className="text-[#A69485] font-black tracking-[0.2em] text-[10px] mb-2 flex items-center justify-center gap-1">
              <Ticket size={14}/> RECEIPT / 干饭凭证
            </h2>
            <h1 className="text-3xl font-black text-[#5C4033] leading-tight px-2">{eventData.title}</h1>
            {eventData.message && (
              <p className="mt-3 text-[#FF7A59] font-bold text-sm bg-[#FFF5F0] px-3 py-2 mx-4 rounded-lg">
                “{eventData.message}”
              </p>
            )}
          </div>

          <div className="absolute top-28 right-2 border-4 border-[#EF4444] text-[#EF4444] rounded-full w-[4.5rem] h-[4.5rem] flex flex-col items-center justify-center font-black text-lg leading-none transform rotate-12 opacity-80 border-double bg-white z-20 shadow-sm pt-0.5">
            <span>不见</span>
            <span>不散</span>
          </div>

          <div className="space-y-5 mb-6 px-1">
            <div>
              <p className="text-[10px] text-[#A69485] tracking-widest font-black mb-1">DATE & TIME</p>
              <p className="text-lg font-black text-[#5C4033]">
                {eventData.finalDetails.timeLabel} 
                <span className="text-[#FF7A59] ml-2">{eventData.finalDetails.exactTime}</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A69485] tracking-widest font-black mb-1">LOCATION</p>
              <p className="text-lg font-black text-[#5C4033] leading-tight">{eventData.finalDetails.restaurant}</p>
              <p className="text-[13px] text-[#8D7B68] font-bold mt-1 leading-snug">{eventData.finalDetails.address}</p>
            </div>
          </div>

          <div className="w-full h-32 bg-gray-100 mb-6 relative overflow-hidden rounded-xl border-2 border-[#5C4033] shadow-inner">
            <img src={staticMapUrl} crossOrigin="anonymous" className="w-full h-full object-cover grayscale-[20%] contrast-110 opacity-90" alt="Map" />
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 drop-shadow-md">
              <MapPin size={36} fill="#FF7A59" color="#FFFFFF" strokeWidth={2} />
            </div>
          </div>

          <div className="mb-6 px-1">
            <p className="text-[10px] text-[#A69485] tracking-widest font-black mb-3">V.I.P GUESTS ({allUsers.length})</p>
            <div className="flex flex-wrap gap-2.5">
              {allUsers.map((u, i) => (
                <span key={i} className="px-2.5 py-1 bg-white border-2 border-[#5C4033] text-[#5C4033] text-[13px] font-black rounded-md shadow-[2px_2px_0_#FFE8D6]">
                  {i === 0 && <span className="text-[#FF7A59] mr-1">★</span>} 
                  {u.name}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t-[3px] border-dashed border-[#D0C0B0] pt-5 text-center flex flex-col items-center">
            <p className="text-[10px] font-bold text-[#A69485] mb-4 mt-2">放鸽子者自觉群发红包，解释权归局长所有</p>
            
            <div className="flex justify-center h-12 w-full opacity-80 mb-1">
              {barcodePattern.map((width, i) => (
                <div key={i} className="bg-[#5C4033] h-full" style={{ width: `${width * 2}px`, marginRight: `${(width % 2 + 1) * 2}px` }}></div>
              ))}
            </div>
            <p className="text-[9px] tracking-[0.3em] text-[#A69485] font-mono">NO.{receiptNo}</p>
          </div>

          <div className="absolute bottom-[-8px] left-0 right-0 flex justify-between overflow-hidden px-1">
            {Array.from({length: 22}).map((_, i) => <div key={i} className="w-3.5 h-3.5 bg-[#E8DFD8] rounded-full shrink-0 -mx-[2px]"></div>)}
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-[350px] mt-auto mb-8">
          <SuperButton onClick={handleDownloadPoster} className="w-full !py-4 !text-base">
            <ImageIcon className="w-5 h-5" /> 打印邀请发给朋友
          </SuperButton>
          
          <div className="flex gap-3">
            <button 
              onClick={handleAddToCalendar}
              className="flex-1 px-4 py-3.5 bg-white text-[#5C4033] border-2 border-[#5C4033] rounded-full font-bold shadow-[0_4px_0_#5C4033] active:shadow-none active:translate-y-[4px] transition-all flex justify-center items-center gap-1.5 text-sm"
            >
              <Calendar className="w-4 h-4"/> 加入日历
            </button>
            <button 
              onClick={handleReset}
              className="flex-1 px-4 py-3.5 bg-[#FFF0E8] text-[#FF7A59] border-2 border-transparent rounded-full font-bold shadow-[0_4px_0_#FFE0D2] active:shadow-none active:translate-y-[4px] transition-all flex justify-center items-center gap-1.5 text-sm"
            >
              <ArrowLeft className="w-4 h-4"/> 返回大厅
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#E8DFD8] font-sans text-gray-900 flex justify-center selection:bg-[#FFE8D6]">
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl relative overflow-hidden flex flex-col">
        <Toast message={toast} onClose={() => setToast('')} />
        
        {view === 'COVER' && renderCoverView()}
        {view === 'CREATE' && renderCreateView()}
        {view === 'DASHBOARD' && renderDashboardView()}
        {view === 'PARTICIPANT' && renderParticipantView()}
        {view === 'FINALIZE' && <FinalizeView eventData={eventData} eventId={eventId} setView={setView} showToast={showToast} />}
        {view === 'POSTER' && renderPosterView()}

      </div>
    </div>
  );
}