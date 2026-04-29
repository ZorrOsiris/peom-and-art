/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HashRouter as Router, Routes, Route, Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import React, { useState, useEffect, createContext, useContext } from "react";
import { Menu, X, Plus, LogIn, Trash2, Camera, ChevronLeft, ChevronRight, GripVertical, Image as ImageIcon, Type, Trash, Save, LogOut, Check, ArrowUp, ArrowDown, MessageSquare, Send } from "lucide-react";
import { auth, db, googleProvider, collection, doc, onSnapshot, query, orderBy, setDoc, updateDoc, deleteDoc, serverTimestamp, signInWithPopup, signOut, onAuthStateChanged, User, testConnection } from "./lib/firebase";

// --- Types & Context ---

interface StoryBlock {
  type: 'text' | 'image';
  content?: string;
  index?: number;
}

interface WorkItem {
  id: string;
  title: string;
  date: string;
  desc: string;
  content: string;
  images: string[];
  layout: 'standard' | 'narrative';
  story?: StoryBlock[];
  notes?: string;
  tidesText?: string;
  tidesAudio?: string;
  order?: number;
  createdAt?: any;
  updatedAt?: any;
}

interface SiteData {
  poems: WorkItem[];
  crafts: WorkItem[];
  about: {
    title: string;
    content: string;
    images: string[];
    personalSeal: string;
  };
  isLoading: boolean;
  user: User | null;
}

const DataContext = createContext<SiteData | null>(null);

const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used within DataProvider");
  return context;
};

// --- Seed & Migration Data ---
const SEED_DATA = {
  about: {
    title: "愿旅途中\n多些诗意, 常怀琴心",
    content: "此人姓周，因四十多年前出生时五行缺水，得单名“涛”。慕公瑾英姿，遂将本名自解为“周郎临崖听涛”。少喜文，体弱常被“擂肥”（家乡方言，指被不良少年抢钱）。后习武，所學不便表露。而立之年有小成。後歸隱。",
    images: ["https://i.postimg.cc/htg4GdcK/mmexport1776654109131.jpg"],
    personalSeal: "https://i.postimg.cc/65VDjGK4/Yinzhang.png"
  }
};

const LEGACY_INITIAL_DATA = {
  poems: [
    { id: "p1", title: "如梦令", date: "乙巳年 2025", desc: "初晴", content: "一袖海棠香送，几许青丝牵动。巧笑乍回眸，花落云飞一纵。惘然，成梦。水阔山遥烟重。", images: ["https://i.postimg.cc/zfQPR2G1/1768361222072.png"], layout: 'standard' },
    { id: "p2", title: "青玉案", date: "丙午年 2026", desc: "晚登磨基逢雨", content: "空山一诺半生渡。凝眸处、终迟赴。醉里风回香暗度。翩然轻舞，莞尔还顾，散作青霞去。独向孤桥听残曲，弦外韵、沉幽渚。莫问暮寒深几许。一江春水，滿川煙絮，零落瀟瀟雨。", images: ["https://i.postimg.cc/qRCDcczD/1771923833315.png"], layout: 'standard' },
    { id: "p3", title: "点绛唇", date: "2015", desc: "中秋寄北", content: "昨日秋分，半城瑟瑟半城雨。游丝飞絮，零落皆随遇。似水华年，追忆从何叙？无名曲，将吟一句，落木逐风去。", images: ["https://picsum.photos/seed/natural/1200/800"], layout: 'standard' }
  ],
  crafts: [
    { 
      id: "c1", 
      title: "陶杯与禅", 
      date: "癸卯年 2023", 
      desc: "轻抿一口浪漫", 
      layout: "narrative",
      story: [
        { type: "image", index: 0 },
        { type: "text", content: "这两个马克杯，是送给爱妻的生日礼物。一个诉说循环，一个藏着正反——看似两件作品，说的其实是同一份心意。" },
        { type: "image", index: 2 },
        { type: "text", content: "第一个杯子上，写的是一个脍炙人口的故事：\n\n从前有座山，\n山上有座庙，\n庙里有个老和尚。\n老和尚给小和尚讲了一个故事：\n从前有座山……\n\n这个故事没有尽头，因为它本身就是循环。\n装一杯心情，慢慢地逆时针转动杯子，循环便随着杯身的曲线自然流淌，让你慢慢·慢下来。" },
        { type: "image", index: 3 },
        { type: "text", content: "第二个杯子，将爱妻的中文名字化作一张笑脸。无论正看还是反看，诉说的都是同一份心意。" },
        { type: "image", index: 4 },
        { type: "text", content: "循环与正反，看似对立，其实相通。熟悉的往复之中，也藏着每次不同的心情。\n\n正与反，循与复，简单之中，皆是同一份心意。" },
        { type: "image", index: 1 }
      ],
      content: "", 
      notes: "在优美曲线上描述自己的禅意", 
      images: ["https://i.postimg.cc/W45q9Mcm/1776617309866.png", "https://i.postimg.cc/pds50DMn/1776617279538.png", "https://i.postimg.cc/QMfK6pZ9/1776617270291.png", "https://i.postimg.cc/1zvVWp1g/1776617305327.png", "https://i.postimg.cc/hG2QC9RQ/1776617295712.png"] 
    },
    { id: "c2", title: "折扇扇面", date: " ", desc: "让清风多一丝盎然", content: "一幅扇面，一段心情，一篇故事", images: ["https://picsum.photos/seed/craft2/1200/800"], layout: 'standard' },
    { id: "c3", title: "妙手偶得", date: "乙巳年 2025", desc: "来自天成的美不胜收", content: "", images: ["https://picsum.photos/seed/natural/1200/800"], layout: 'standard' }
  ]
};

const DataProvider = ({ children }: { children: React.ReactNode }) => {
  const [poems, setPoems] = useState<WorkItem[]>([]);
  const [crafts, setCrafts] = useState<WorkItem[]>([]);
  const [about, setAbout] = useState(SEED_DATA.about);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    testConnection();
    
    // Auth Listener
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });

    // Real-time Firestore Listeners
    const qPoems = query(collection(db, "poems"));
    const unsubscribePoems = onSnapshot(qPoems, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WorkItem[];
      // In-memory sort to ensure items without 'order' field aren't filtered out
      items.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setPoems(items);
    });

    const qCrafts = query(collection(db, "crafts"));
    const unsubscribeCrafts = onSnapshot(qCrafts, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WorkItem[];
      items.sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setCrafts(items);
    });

    const unsubscribeAbout = onSnapshot(doc(db, "siteSettings", "about"), (docSnap) => {
      if (docSnap.exists()) {
        setAbout(docSnap.data() as any);
      }
      setIsLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribePoems();
      unsubscribeCrafts();
      unsubscribeAbout();
    };
  }, []);

  return (
    <DataContext.Provider value={{ poems, crafts, about, isLoading, user }}>
      {children}
    </DataContext.Provider>
  );
};


enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
};

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <nav className={`fixed top-0 left-0 w-full z-50 px-8 transition-all duration-300 ease-in-out flex justify-between items-center ${
        isScrolled 
          ? "bg-[#fcfaf2]/90 backdrop-blur-md py-4 border-b border-black/[0.05] text-black shadow-sm" 
          : "bg-transparent py-8 text-black"
      }`}>
        <Link to="/" className="text-2xl font-black tracking-tighter uppercase font-serif hover:text-[#9d2933] transition-all duration-300">诗意琴心</Link>
        
        <div className="hidden md:flex gap-12 font-bold text-[10px] tracking-[0.4em] uppercase">
          <Link to="/poems" className="hover:text-[#9d2933] active:text-[#9d2933] transition-all duration-300">一词一生</Link>
          <Link to="/crafts" className="hover:text-[#9d2933] active:text-[#9d2933] transition-all duration-300">一器一念</Link>
          <Link to="/about" className="hover:text-[#9d2933] active:text-[#9d2933] transition-all duration-300">他</Link>
        </div>

        <button onClick={() => setIsOpen(!isOpen)} className="md:hidden">
          {isOpen ? <X /> : <Menu />}
        </button>

      </nav>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[60] bg-[#fcfaf2] p-12 flex flex-col justify-center items-center text-center"
          >
            <button 
              onClick={() => setIsOpen(false)} 
              className="absolute top-8 right-8 p-4 text-black hover:rotate-90 transition-transform duration-500"
            >
              <X size={32} strokeWidth={1.5} />
            </button>

            <div className="flex flex-col gap-12">
              <div className="space-y-2 mb-8">
                <div className="w-8 h-[1px] bg-[#9d2933] mx-auto mb-4"></div>
                <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#9d2933]">导航目录</span>
              </div>
              
              <Link 
                onClick={() => setIsOpen(false)} 
                to="/poems" 
                className="text-5xl md:text-7xl font-black uppercase tracking-tighter hover:text-[#9d2933] transition-all duration-500 font-serif"
              >
                一词一生
              </Link>
              <Link 
                onClick={() => setIsOpen(false)} 
                to="/crafts" 
                className="text-5xl md:text-7xl font-black uppercase tracking-tighter hover:text-[#9d2933] transition-all duration-500 font-serif"
              >
                一器一念
              </Link>
              <Link 
                onClick={() => setIsOpen(false)} 
                to="/about" 
                className="text-5xl md:text-7xl font-black uppercase tracking-tighter hover:text-[#9d2933] transition-all duration-500 font-serif"
              >
                他
              </Link>
            </div>

            <div className="mt-24 space-y-6">
              <Link 
                onClick={() => setIsOpen(false)} 
                to="/admin" 
                className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 hover:opacity-100 hover:text-[#9d2933] transition-all"
              >
                后台管理 / ADMIN
              </Link>
              <p className="text-[8px] uppercase tracking-[0.3em] opacity-20">诗意琴心 · 听涛阁档案</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// --- Pages ---

const Home = () => {
  const { poems, crafts, about } = useData();
  const navigate = useNavigate();
  const [isNavigating, setIsNavigating] = React.useState<string | null>(null);

  const handleNav = (path: string, key: string) => {
    if (isNavigating) return;
    setIsNavigating(key);
    // 给动画留出一些感知时间
    setTimeout(() => {
      navigate(path);
    }, 600);
  };

  return (
    <div className="h-screen flex flex-col justify-center items-center text-center p-6 bg-[#fcfaf2] relative overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className="z-10"
      >
        <div className="flex items-center justify-center gap-1 mb-8">
          <div className="w-12 h-[1px] bg-black/20"></div>
          <span className="text-sm font-light tracking-[0.4em] text-zinc-500">一词一器 一念一生</span>
          <div className="w-12 h-[1px] bg-black/20"></div>
        </div>
        
        <h1 className="text-[15vw] md:text-[12vw] flex items-center justify-center gap-4 md:gap-8">
          <motion.button 
            animate={{ 
              color: isNavigating === 'poems' ? "#9d2933" : "#000000",
              scale: isNavigating === 'poems' ? 1.15 : 1
            }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            whileHover={{ scale: 1.05, color: "#9d2933" }}
            whileTap={{ scale: 0.95, color: "#9d2933" }}
            onClick={() => handleNav("/poems", "poems")}
            className="cursor-pointer transition-colors font-calligraphy outline-none"
            disabled={!!isNavigating}
          >
            诗意
          </motion.button>
          
          <motion.div
            animate={{ 
              scale: isNavigating === 'about' ? 1.2 : 1,
              opacity: isNavigating === 'about' ? 0.6 : 1
            }}
            transition={{ duration: 0.6 }}
          >
            {about.personalSeal ? (
              <img 
                src={about.personalSeal} 
                alt="个人印章" 
                onClick={() => handleNav("/about", "about")}
                className="w-[10vw] h-[10vw] md:w-16 md:h-16 object-contain transition-all hover:scale-110 active:scale-95 cursor-pointer" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="seal mt-4 grid grid-cols-2 text-[10px] items-center justify-center font-serif leading-none px-1.5 py-0.5 gap-1.5 cursor-pointer" onClick={() => handleNav("/about", "about")}>
                <div className="flex flex-col h-full justify-around"><span>琴</span><span>心</span></div>
                <div className="flex flex-col h-full justify-around"><span>詩</span><span>意</span></div>
              </div>
            )}
          </motion.div>

          <motion.button 
            animate={{ 
              color: isNavigating === 'crafts' ? "#9d2933" : "#000000",
              scale: isNavigating === 'crafts' ? 1.15 : 1
            }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            whileHover={{ scale: 1.05, color: "#9d2933" }}
            whileTap={{ scale: 0.95, color: "#9d2933" }}
            onClick={() => handleNav("/crafts", "crafts")}
            className="cursor-pointer transition-colors font-calligraphy outline-none"
            disabled={!!isNavigating}
          >
            琴心
          </motion.button>
        </h1>
      </motion.div>

      {/* Decorative Ink Wash Backgrounds */}
      <div className="absolute top-0 right-0 w-[50vw] h-full bg-gradient-to-l from-zinc-100/50 to-transparent -z-10 blur-[80px]"></div>
      <div className="absolute -bottom-20 left-1/4 w-80 h-80 bg-zinc-200/40 rounded-full blur-[100px] -z-10"></div>
    </div>
  );
};

const ListView = ({ title, type }: { title: string, type: string }) => {
  const { poems, crafts } = useData();
  const items = type === 'poem' ? poems : crafts;
  const navigate = useNavigate();
  const isPoem = type === 'poem';
  
  // Custom editorial quotes for each section
  const editorialQuotes = {
    poem: "",
    craft: ""
  };

  return (
    <section className="min-h-screen pt-40 pb-32 px-6 md:px-12 lg:px-20 max-w-[1400px] mx-auto">
      <div className="flex flex-col mb-24 max-w-2xl relative">
        <div className="absolute -left-12 top-0 text-[12vw] font-black text-black/[0.02] select-none -z-10 leading-none">
          {isPoem ? 'POETRY' : 'CRAFT'}
        </div>
        <h2 className="text-6xl md:text-8xl font-black uppercase tracking-tighter font-serif leading-[0.9]">
          {title.split('').map((char, i) => (
            <span key={i} className="inline-block">{char}</span>
          ))}
        </h2>
        <p className="mt-8 text-zinc-400 font-serif italic text-lg lg:text-xl max-w-md leading-relaxed opacity-80">
          {isPoem 
            ? "" 
            : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 lg:gap-x-16 gap-y-24">
        {items.map((item, idx) => {
          const isTextTop = idx % 2 === 1;

          return (
            <React.Fragment key={item.id}>
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.98 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: (idx % 3) * 0.1 }}
                className={`group cursor-pointer flex gap-6 ${isTextTop ? 'flex-col-reverse' : 'flex-col'}`}
                onClick={() => navigate(`/item/${type}/${item.id}`)}
              >
                <div className="aspect-[4/5] overflow-hidden bg-zinc-100 rounded-sm relative shadow-sm group-hover:shadow-2xl group-active:shadow-lg transition-all duration-500">
                  {item.images[0] && (
                    <img 
                      src={item.images[0]} 
                      alt={item.title} 
                      className="w-full h-full object-cover transition-all duration-1000 grayscale group-hover:grayscale-0 group-active:grayscale-0 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent group-active:bg-transparent transition-colors duration-500"></div>
                </div>

                <div className={`px-1 flex flex-col ${isTextTop ? 'mb-2' : ''}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#9d2933]/60"> {isPoem ? '听涛' : '嗅薇'} </span>
                    <div className="w-1 h-1 rounded-full bg-zinc-200"></div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300"> 0{idx + 1} </span>
                  </div>
                  <h3 className="text-3xl font-black tracking-tight mb-3 group-hover:text-[#9d2933] group-active:text-[#9d2933] transition-colors duration-500 leading-none">
                    {item.title}
                  </h3>
                  <p className="font-serif italic text-sm text-zinc-500 leading-relaxed max-w-[90%]">
                    {item.desc}
                  </p>
                  
                  <div className="mt-6 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0">
                    {isPoem && (
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                        <span>阅读全篇</span>
                        <ChevronRight size={10} />
                      </div>
                    )}
                    {!isPoem && (
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                        <span>查看详情</span>
                        <ChevronRight size={10} />
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Decorative End Line */}
      <div className="mt-40 border-t border-black/5 pt-12 flex justify-between items-center text-[10px] font-bold uppercase tracking-[0.4em] opacity-20">
        <span>POETIC ARCHIVE</span>
        <div className="w-12 h-[1px] bg-black"></div>
        <span>END OF SCROLL</span>
      </div>
    </section>
  );
};

const DetailView = () => {
  const { poems, crafts, about } = useData();
  const { type, id } = useParams();
  const navigate = useNavigate();
  const items = type === "poem" ? poems : crafts;
  const itemIndex = items.findIndex((i: any) => i.id === id);
  const item = items[itemIndex];

  if (!item) return <div className="p-40 text-center">未找到内容</div>;

  const isPoem = type === 'poem';
  const prevItem = itemIndex > 0 ? items[itemIndex - 1] : null;
  const nextItem = itemIndex < items.length - 1 ? items[itemIndex + 1] : null;

  return (
    <div className="min-h-screen bg-[#fcfaf2] pt-32 pb-40 px-6 md:px-12 overflow-x-hidden">
      {/* Top Header Label */}
      <div className="max-w-[1400px] mx-auto mb-16 flex justify-between items-end">
        <button 
          onClick={() => navigate(type === 'poem' ? '/poems' : '/crafts')} 
          className="group flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.4em] opacity-40 hover:opacity-100 transition-all"
        >
          <ChevronLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> 
          返回
        </button>
        <div className="hidden md:block text-[10px] font-bold uppercase tracking-[0.5em] opacity-20">
          Archive Series / {isPoem ? 'Poetry' : 'Craft'}
        </div>
      </div>
      
      <div className="max-w-[1400px] mx-auto">
        {/* Title Section - Immersive/Editorial Style */}
        <header className="mb-32 relative text-left">
          <div className="absolute -top-12 text-[15vw] font-black text-black/[0.02] select-none leading-none -z-10 -left-12">
            {isPoem ? 'VERSES' : 'VESSEL'}
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
            <div className="max-w-4xl">
               <motion.div
                 initial={{ opacity: 0, x: -20, y: 0 }}
                 animate={{ opacity: 1, x: 0, y: 0 }}
                 className="flex items-center gap-4 mb-6"
               >
                 <div className="w-12 h-[1px] bg-[#9d2933]"></div>
                 <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#9d2933]">
                   {isPoem ? '一词一生 · 听涛集' : '一器一念 · 嗅薇行'}
                 </span>
               </motion.div>
               <motion.h1 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8 }}
                className="text-7xl md:text-9xl font-black tracking-[-0.05em] uppercase leading-[0.85] mb-8"
               >
                 {item.title}
               </motion.h1>
            </div>
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               transition={{ delay: 0.4 }}
               className="flex items-center gap-6"
            >
              <p className="font-serif italic text-lg md:text-2xl text-zinc-400 border-l border-zinc-200 pl-8 py-2">
                {item.desc}
              </p>
              {about.personalSeal && (
                <img src={about.personalSeal} className="w-16 h-16 object-contain opacity-80" referrerPolicy="no-referrer" />
              )}
            </motion.div>
          </div>
        </header>

        {item.layout === 'narrative' ? (
          <div className="max-w-4xl mx-auto mb-40">
            <div className="flex justify-between items-center mb-12 text-[10px] font-bold uppercase tracking-widest opacity-40 border-b border-black/5 pb-4">
              <span>偶得于</span>
              <span>{item.date || "—"}</span>
            </div>
            <div className="space-y-24 md:space-y-40 text-left">
              {item.story?.map((block: any, i: number) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  className="px-4 md:px-0"
                >
                  {block.type === 'image' ? (
                    <div className="rounded-sm overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.25)] bg-white">
                      {item.images[block.index] && (
                        <img 
                          src={item.images[block.index]} 
                          className="w-full object-cover transition-transform duration-1000" 
                          referrerPolicy="no-referrer" 
                        />
                      )}
                    </div>
                  ) : (
                    <div className="max-w-3xl py-12">
                      <p className="font-serif text-xl md:text-2xl leading-[1.8] text-zinc-700 whitespace-pre-wrap">
                        {block.content}
                      </p>
                    </div>
                  )}
                </motion.div>
              ))}
              
              {item.notes && (
                <motion.div 
                   initial={{ opacity: 0 }}
                   whileInView={{ opacity: 1 }}
                   className="p-16 md:p-24 bg-zinc-50 rounded-sm relative overflow-hidden max-w-3xl text-left"
                >
                   <div className="absolute -right-4 -bottom-8 text-9xl font-serif text-black/[0.1] select-none opacity-20">”</div>
                   <Link 
                     to={type === 'poem' ? `/tides/${item.id}` : "/inquiry"} 
                     className="group block relative z-10 transition-all"
                   >
                     <p className="font-serif italic text-2xl text-zinc-500 leading-relaxed group-hover:text-[#9d2933] transition-colors">
                       {item.notes}
                     </p>
                   </Link>
                </motion.div>
              )}

              {isPoem && (
                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  className="mt-12 flex justify-end"
                >
                  <Link 
                    to={`/tides/${item.id}`} 
                    className="text-[14px] font-serif italic text-[#9d2933] hover:text-black transition-all inline-flex items-center gap-3 group"
                  >
                    倾听这段涛声
                    <ChevronRight size={14} className="translate-x-0 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </motion.div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-32 items-start mb-40">
            {/* Main Visual Column */}
            <div className="lg:col-span-7 space-y-32">
              {item.images.map((img: string, i: number) => {
                const isEven = i % 2 === 0;
                return (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    className={`relative ${isEven ? 'lg:pr-12' : 'lg:pl-12'}`}
                  >
                    <div className="group relative overflow-hidden rounded-sm shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)]">
                      {img && (
                        <img 
                          src={img} 
                          className="w-full transition-transform duration-1000 group-hover:scale-105"
                          referrerPolicy="no-referrer" 
                        />
                      )}
                      <div className="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none"></div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Contextual/Narrative Column */}
            <div className="lg:col-span-5 sticky top-32 space-y-12">
              <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest opacity-40 border-b border-black/5 pb-4">
                <span>偶得于</span>
                <span>{item.date || "—"}</span>
              </div>
              <div className="relative">
                <div className="absolute -left-8 top-0 w-[2px] h-12 bg-[#9d2933]"></div>
                <div className={`text-2xl md:text-3xl leading-[2.2] text-zinc-800 font-serif ${isPoem ? 'tracking-wide' : ''}`}>
                  {isPoem ? (
                    item.content.split(/([，。？！；])/).reduce((acc: string[], val, idx, array) => {
                      if (idx % 2 === 0 && val.trim()) {
                        acc.push(val + (array[idx + 1] || ""));
                      }
                      return acc;
                    }, []).map((line, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1 }}
                        className="mb-4 hover:text-[#9d2933] transition-colors cursor-default"
                      >
                        {line}
                      </motion.div>
                    ))
                  ) : (
                    <div className="space-y-8">
                      <div className="w-12 h-[1px] bg-zinc-200"></div>
                      <p className="whitespace-pre-wrap text-xl leading-relaxed text-zinc-600 font-serif font-light">
                        {item.content || "暂未添加详细描述，匠心随缘，偶得之作。每一个轮廓都是一种有意的省略。在此中寻觅那一抹宁静。"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Immersive Quote Block inserted here */}
              {item.notes && (
                <motion.div 
                   initial={{ opacity: 0 }}
                   whileInView={{ opacity: 1 }}
                   className="p-12 bg-zinc-50 rounded-sm relative overflow-hidden"
                >
                   <div className="absolute -right-4 -bottom-8 text-9xl font-serif text-black/[0.03] select-none">”</div>
                   <Link 
                     to={type === 'poem' ? `/tides/${item.id}` : "/inquiry"} 
                     className="group block relative z-10 transition-all"
                   >
                     <p className="font-serif italic text-xl text-zinc-500 leading-relaxed group-hover:text-[#9d2933] transition-colors">
                       {item.notes}
                     </p>
                   </Link>
                </motion.div>
              )}

              {isPoem && (
                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  className="mt-8 flex justify-end"
                >
                    <Link 
                    to={`/tides/${item.id}`} 
                    className="text-[14px] font-serif italic text-[#9d2933] hover:text-black transition-all inline-flex items-center gap-3 group"
                  >
                    倾听这段涛声
                    <ChevronRight size={14} className="translate-x-0 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </motion.div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <footer className="mt-40 pt-20 border-t border-black/10">
          <div className="grid grid-cols-2 gap-8 md:gap-24">
            <div className="text-left">
              {prevItem && (
                <Link to={`/item/${type}/${prevItem.id}`} className="group block">
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-30 mb-4 block group-hover:text-[#9d2933] group-hover:opacity-100 transition-all">上一件作品</span>
                  <div className="flex items-center gap-4">
                    <ChevronLeft size={20} className="opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    <span className="text-2xl md:text-4xl font-black uppercase tracking-tighter group-hover:text-[#9d2933] transition-colors">{prevItem.title}</span>
                  </div>
                </Link>
              )}
            </div>
            <div className="text-right">
              {nextItem && (
                <Link to={`/item/${type}/${nextItem.id}`} className="group block">
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-30 mb-4 block group-hover:text-[#9d2933] group-hover:opacity-100 transition-all">下一件作品</span>
                  <div className="flex items-center gap-4 justify-end">
                    <span className="text-2xl md:text-4xl font-black uppercase tracking-tighter group-hover:text-[#9d2933] transition-colors">{nextItem.title}</span>
                    <ChevronRight size={20} className="opacity-0 translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </div>
                </Link>
              )}
            </div>
          </div>
          <div className="mt-32 text-center">
            <button 
              onClick={() => navigate(`/${type}s`)} 
              className="px-12 py-4 border border-black/10 text-[10px] font-bold uppercase tracking-[0.5em] hover:bg-black hover:text-white transition-all rounded-full"
            >
              返回目錄
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

const About = () => {
  const { about } = useData();
  const data = about;
  return (
    <div className="pt-40 pb-32 min-h-screen px-8 bg-zinc-50 text-[#1a1a1a]">
      <div className="max-w-[900px] mx-auto space-y-24">
        {/* Title on Top */}
        <motion.div
           initial={{ opacity: 0, y: 10 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight font-serif leading-[1.3] md:leading-[1.2] whitespace-pre-line border-l-4 md:border-l-8 border-[#9d2933] pl-6 md:pl-8">
            {data.title.includes('\n') ? data.title : data.title.replace('，', '，\n')}
          </h2>
        </motion.div>

        {/* Image in Middle with Seal at Top-Right */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="relative"
        >
          {data.images[0] && (
            <div className="rounded-sm overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.15)] bg-white">
              <img src={data.images[0]} className="w-full h-auto block" referrerPolicy="no-referrer" />
            </div>
          )}
          
          <div className="absolute -top-6 -right-6 md:-top-10 md:-right-10 z-20">
            {data.personalSeal ? (
              <motion.img 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 1.2 }}
                src={data.personalSeal} 
                alt="个人印章" 
                className="w-24 h-24 md:w-32 md:h-32 object-contain drop-shadow-2xl" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="seal !w-24 !h-24 md:!w-32 md:!h-32 !text-4xl">生</div>
            )}
          </div>
        </motion.div>
        
        {/* Content Below */}
        <div className="space-y-16">
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xl md:text-2xl leading-[1.8] font-serif italic text-zinc-700 text-justify max-w-3xl"
          >
            {data.content}
          </motion.p>
          
          <div className="flex flex-col sm:flex-row gap-16 pt-16 border-t border-black/10">
            <div>
              <h4 className="text-[10px] uppercase tracking-[0.4em] font-bold mb-4 text-[#9d2933]">Contact</h4>
              <p className="text-xl font-serif">zhoutao20@gmail.com</p>
            </div>
            <div>
              <h4 className="text-[10px] uppercase tracking-[0.4em] font-bold mb-4 text-[#9d2933]">Studio</h4>
              <p className="text-xl font-serif"> 加拿大 听涛阁 </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TidesView = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { poems, crafts } = useData();
  
  const allItems = [...poems, ...crafts];
  const item = allItems.find(i => i.id === id);

  if (!item) {
    return (
      <div className="min-h-screen bg-[#fcfaf2] pt-40 px-8 flex flex-col items-center">
        <p className="text-zinc-400 font-serif italic">未找到相关故事内容</p>
        <button onClick={() => navigate(-1)} className="mt-8 text-[10px] font-bold uppercase tracking-widest">返回</button>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-[#fcfaf2] pt-40 px-8 pb-40 flex flex-col items-center">
      <div className="max-w-4xl w-full text-center space-y-12">
        <motion.button 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => navigate(-1)}
          className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-30 hover:opacity-100 transition-opacity flex items-center gap-2 mx-auto"
        >
          <ChevronLeft size={14} /> 返回作品
        </motion.button>
        
        <div className="py-24 space-y-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-[0.6em] font-bold text-[#9d2933] opacity-60">听涛集</span>
              <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tighter">{item.title}</h2>
              {item.subtitle && (
                <p className="text-xl md:text-2xl font-serif italic text-zinc-400 mt-4">{item.subtitle}</p>
              )}
            </div>
            <div className="w-12 h-[1px] bg-[#9d2933] mx-auto"></div>
          </motion.div>

          <div className="grid grid-cols-1 gap-24">
            {item.tidesAudio && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-12 bg-white rounded-sm border border-black/5 shadow-sm space-y-8"
              >
                <div className="flex items-center justify-center gap-4">
                  <div className="w-12 h-[1px] bg-black/10"></div>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">倾听那段涛声</span>
                  <div className="w-12 h-[1px] bg-black/10"></div>
                </div>
                <audio controls className="w-full h-12 grayscale opacity-80" src={item.tidesAudio}>
                  您的浏览器不支持音频播放。
                </audio>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="max-w-3xl mx-auto text-left"
            >
              <div className="relative">
                <div className="absolute -left-12 top-0 text-8xl font-serif text-black/[0.03] select-none">“</div>
                <div className="font-serif text-xl md:text-2xl leading-[2.2] text-zinc-700 whitespace-pre-wrap italic">
                  {item.tidesText || "请稍后回来倾听这段涛声，了解这首诗词背后的人和故事"}
                </div>
              </div>
            </motion.div>
          </div>
          
          <div className="pt-24 opacity-20">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto opacity-20 grayscale grayscale-100">
               {/* 可以在此放置印章 */}
            </div>
            <p className="text-[9px] uppercase tracking-[0.5em] font-bold mt-12">Archive of Emotions · 周涛作品</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const InquiryPage = () => {
  const [formData, setFormData] = useState({ name: '', contact: '', content: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [hpValue, setHpValue] = useState(""); // Honeypot field for bot detection
  const [lastSubmitTime, setLastSubmitTime] = useState<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem("last_inquiry_ts");
    if (saved) setLastSubmitTime(parseInt(saved, 10));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Honeypot check: Bots usually fill all fields
    if (hpValue) {
      console.warn("Bot detected via honeypot");
      setIsSuccess(true); // Fake success for bots
      return;
    }

    if (!formData.name || !formData.contact || !formData.content) {
      alert("请填写完整信息");
      return;
    }

    // 2. Cooldown check: Prevent multiple submissions (e.g., 10 mins cooldown)
    const now = Date.now();
    const COOLDOWN_MS = 10 * 60 * 1000; 
    if (now - lastSubmitTime < COOLDOWN_MS) {
      const minutesLeft = Math.ceil((COOLDOWN_MS - (now - lastSubmitTime)) / 60000);
      alert(`您提交得太频繁了，请稍候再试（大约还需要等待 ${minutesLeft} 分钟）。`);
      return;
    }

    setIsSubmitting(true);
    try {
      await setDoc(doc(collection(db, "inquiries")), {
        ...formData,
        createdAt: serverTimestamp()
      });
      
      // Save submission time to local storage
      const ts = Date.now();
      setLastSubmitTime(ts);
      localStorage.setItem("last_inquiry_ts", ts.toString());

      setIsSuccess(true);
      setFormData({ name: '', contact: '', content: '' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "inquiries");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-40 px-8 pb-40 max-w-2xl mx-auto min-h-screen">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-16"
      >
        <div className="space-y-4">
          <h1 className="text-4xl font-black uppercase tracking-tighter">意向预留 / INQUIRY</h1>
          <p className="text-zinc-500 font-serif leading-relaxed">想告诉我你的共鸣，想把一份特殊的心意赠送，或者想把一段人生以物品的形式珍藏</p>
        </div>

        {isSuccess ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-12 bg-zinc-50 border border-black/5 flex flex-col items-center text-center gap-6"
          >
            <div className="w-16 h-16 bg-[#9d2933] text-white rounded-full flex items-center justify-center">
              <Check size={32} />
            </div>
            <div className="space-y-2">
              <h3 className="font-bold uppercase tracking-widest text-sm">收到留言</h3>
              <p className="text-zinc-500 font-serif text-sm">感谢！我会尽快查阅并与你联系。</p>
            </div>
            <button 
              onClick={() => setIsSuccess(false)}
              className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity"
            >
              返回填写
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Honeypot field - Hidden from users */}
            <div style={{ display: 'none' }} aria-hidden="true">
              <input 
                type="text" 
                name="user_website_url" 
                value={hpValue} 
                onChange={e => setHpValue(e.target.value)} 
                tabIndex={-1} 
                autoComplete="off" 
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">如何称呼</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="姓名或雅称" 
                  className="w-full p-4 bg-zinc-50 border border-transparent focus:border-black/10 outline-none transition-all font-serif" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">联系方式</label>
                <input 
                  type="text" 
                  value={formData.contact}
                  onChange={e => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="微信 / 电话 / 邮箱" 
                  className="w-full p-4 bg-zinc-50 border border-transparent focus:border-black/10 outline-none transition-all font-serif" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">想法、意向描述</label>
              <textarea 
                value={formData.content}
                onChange={e => setFormData({ ...formData, content: e.target.value })}
                placeholder="你的感受，或想定制的物品。可以在这里讲述你的故事，或者我也愿稍后聆听你的倾诉。" 
                className="w-full p-4 h-48 bg-zinc-50 border border-transparent focus:border-black/10 outline-none transition-all font-serif leading-relaxed" 
              />
            </div>
            <button 
              disabled={isSubmitting}
              className="w-full bg-black text-white p-5 rounded-sm uppercase tracking-[0.4em] font-bold text-xs hover:bg-[#9d2933] transition-all disabled:opacity-50 flex justify-center items-center gap-4"
            >
              {isSubmitting ? "正在记录..." : (
                <>
                  <Send size={14} />
                  确认提交意向
                </>
              )}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

const Admin = () => {
  const { poems, crafts, about, user, isLoading } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const adminEmail = "zhoutao20@gmail.com";

  useEffect(() => {
    if (user && user.email === adminEmail && user.emailVerified) {
      setIsAdmin(true);
    } else {
      setIsAdmin(false);
    }
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error(err);
      // 提供更详细的错误信息，方便排查
      const errorMsg = err?.message || "未知错误";
      const errorCode = err?.code || "no-code";
      alert(`登录失败\n错误代码: ${errorCode}\n详情: ${errorMsg}\n\n建议：请检查是否被浏览器拦截了弹出窗口，或稍后重试。`);
    }
  };

  if (isLoading) return <div className="p-40 text-center font-serif text-xl opacity-20">加载中...</div>;

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-[#fcfaf2]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full p-12 bg-white shadow-2xl rounded-sm border border-black/5 text-center space-y-8"
        >
          <div className="w-16 h-16 bg-[#9d2933] rounded-full flex items-center justify-center mx-auto mb-4">
            <LogIn className="text-white" />
          </div>
          <h2 className="text-3xl font-black uppercase tracking-tighter">管理后台</h2>
          <p className="text-zinc-500 font-serif">仅允许作者 zhoutao20@gmail.com 登录以管理内容。</p>
          <button 
            onClick={handleLogin}
            className="w-full bg-[#1a1a1a] text-white py-4 rounded-full font-bold uppercase tracking-[0.4em] hover:bg-[#9d2933] transition-all flex items-center justify-center gap-3 shadow-xl"
          >
            <LogIn size={20} />
            Google 登录
          </button>
          {user && !isAdmin && (
            <p className="mt-8 text-red-500 font-bold text-xs uppercase tracking-widest bg-red-50 p-4 rounded">错误：您的账号 ({user.email}) 无权访问。</p>
          )}
        </motion.div>
      </div>
    );
  }

  return <AdminDashboard poems={poems} crafts={crafts} about={about} />;
};

const AdminDashboard = ({ poems, crafts, about }: { poems: any[], crafts: any[], about: any }) => {
  const [view, setView] = useState<'list' | 'edit_item' | 'edit_about' | 'inquiries'>('list');
  const [editingItem, setEditingItem] = useState<any>(null);
  const [activeType, setActiveType] = useState<'poem' | 'craft'>('poem');
  const [inquiries, setInquiries] = useState<any[]>([]);

  useEffect(() => {
    if (view === 'inquiries') {
      const q = query(collection(db, "inquiries"), orderBy("createdAt", "desc"));
      const unsub = onSnapshot(q, (snapshot) => {
        setInquiries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return unsub;
    }
  }, [view]);

  const handleDeleteInquiry = async (id: string) => {
    if (window.confirm("确定要删除这条意向记录吗？此操作不可撤销。")) {
      try {
        await deleteDoc(doc(db, "inquiries", id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
      }
    }
  };

  const handleNew = (type: 'poem' | 'craft') => {
    setEditingItem({
      title: "",
      date: "",
      desc: "",
      content: "",
      images: [""],
      layout: "standard",
      story: [],
      notes: "",
      order: undefined // Start empty to force user interaction
    });
    setActiveType(type);
    setView('edit_item');
  };

  const handleEdit = (item: any, type: 'poem' | 'craft') => {
    setEditingItem({ ...item });
    setActiveType(type);
    setView('edit_item');
  };

  const handleSave = async (item: any) => {
    if (item.order === undefined || item.order === null || isNaN(item.order)) {
      alert("请填写『显示权重』数字。数字越小，作品在首页越靠前。");
      return;
    }
    
    const coll = activeType === 'poem' ? 'poems' : 'crafts';
    const id = item.id || Math.random().toString(36).substr(2, 9);
    const docRef = doc(db, coll, id);
    
    const payload = {
      ...item,
      id,
      updatedAt: serverTimestamp(),
      createdAt: item.createdAt || serverTimestamp()
    };

    try {
      await setDoc(docRef, payload);
      setView('list');
      setEditingItem(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${coll}/${id}`);
    }
  };

  const handleDelete = async (id: string, type: 'poem' | 'craft') => {
    if (window.confirm("确定要删除这件作品吗？此操作不可撤销。")) {
      const coll = type === 'poem' ? 'poems' : 'crafts';
      try {
        await deleteDoc(doc(db, coll, id));
        alert("删除成功");
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${coll}/${id}`);
      }
    }
  };

  const handleSaveAbout = async (newAbout: any) => {
    await setDoc(doc(db, "siteSettings", "about"), newAbout);
    alert("关于页面已更新");
    setView('list');
  };

  const handleReorder = async (newOrder: any[], type: 'poem' | 'craft') => {
    const coll = type === 'poem' ? 'poems' : 'crafts';
    const batchPromises = newOrder.map((item, index) => {
      const docRef = doc(db, coll, item.id);
      return updateDoc(docRef, { order: index });
    });
    await Promise.all(batchPromises);
  };

  const handleMigrate = async () => {
    if (!window.confirm("确定要导入原有固有的初始数据吗？这会将之前代码中的默认诗词和工艺品同步到云端。")) return;
    
    try {
      const migrate = async (items: any[], type: 'poems' | 'crafts') => {
        let count = 0;
        for (const item of items) {
          const docRef = doc(db, type, item.id);
          // 检查文档是否已经存在，避免重复导入时因规则限制（createdAt不可变）报错
          const payload = {
            ...item,
            order: item.order ?? count,
            updatedAt: serverTimestamp(),
            createdAt: serverTimestamp() // 这里规则允许创建时设置，但更新时不许改
          };
          
          await setDoc(docRef, payload, { merge: true });
          count++;
        }
      };

      await migrate(LEGACY_INITIAL_DATA.poems, 'poems');
      await migrate(LEGACY_INITIAL_DATA.crafts, 'crafts');
      
      alert("迁移成功！由于数据是实时同步的，您现在应该能看到已发布的列表了。");
    } catch (err: any) {
      console.error("Migration Detail Error:", err);
      const msg = err?.message || "未知原因";
      alert(`数据迁移失败。\n原因: ${msg}\n\n建议：请确认您已成功登录并拥有管理员权限。`);
    }
  };

  return (
    <div className="pt-32 md:pt-40 px-6 md:px-8 pb-40 max-w-6xl mx-auto min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-16 md:mb-24">
        <div className="space-y-1">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter">匠心档案</h1>
          <p className="text-zinc-500 font-serif opacity-60 text-sm md:text-base">管理您的每一首诗与每一件器物</p>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <button 
            onClick={() => setView(view === 'inquiries' ? 'list' : 'inquiries')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-2 ${view === 'inquiries' ? 'bg-black text-white' : 'bg-[#9d2933]/10 text-[#9d2933] border border-[#9d2933]/20 hover:bg-[#9d2933] hover:text-white'}`}
          >
            <MessageSquare size={12} />
            {view === 'inquiries' ? '返回列表' : '意向管理'}
          </button>
          <button 
            onClick={handleMigrate}
            className="flex-1 md:flex-none bg-amber-50 text-amber-900 border border-amber-200 px-5 py-2.5 rounded-full text-[10px] font-bold tracking-widest uppercase hover:bg-amber-100 transition-all flex items-center justify-center gap-2"
          >
            同步/修复初始内容
          </button>
          <button onClick={() => signOut(auth)} className="p-3.5 border border-black/10 rounded-full hover:bg-black hover:text-white transition-all" title="退出登录"><LogOut size={16} /></button>
        </div>
      </div>

      {view === 'list' && (
        <div className="space-y-24">
          <div>
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-black uppercase tracking-widest border-l-4 border-[#9d2933] pl-6">一词一生 (诗词)</h2>
                <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest"> 拖动卡片可排序 </span>
              </div>
              <button onClick={() => handleNew('poem')} className="flex items-center gap-2 bg-black text-white px-6 py-2 rounded-full text-xs font-bold tracking-widest uppercase hover:bg-[#9d2933] transition-all">
                <Plus size={14} /> 新增诗词
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {poems.map(p => (
                <div 
                  key={p.id} 
                  className="group p-8 bg-white border border-black/[0.03] rounded-sm shadow-sm hover:shadow-xl transition-all relative"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-xl">{p.title}</h3>
                    <span className="text-[9px] font-bold bg-[#9d2933]/5 text-[#9d2933] px-2 py-1 rounded-full uppercase tracking-widest">
                      排序: {p.order ?? 0}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-6 font-serif h-8 overflow-hidden">{p.desc}</p>
                  <div className="flex gap-3 relative z-10">
                    <button onClick={() => handleEdit(p, 'poem')} className="text-xs font-bold uppercase tracking-widest hover:text-[#9d2933]">编辑</button>
                    <button onClick={() => handleDelete(p.id, 'poem')} className="text-xs font-bold uppercase tracking-widest text-zinc-200 hover:text-red-500">删除</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-black uppercase tracking-widest border-l-4 border-[#9d2933] pl-6">一器一念 (工艺)</h2>
                <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest"> 数字重排 · 稳健有序 </span>
              </div>
              <button onClick={() => handleNew('craft')} className="flex items-center gap-2 bg-black text-white px-6 py-2 rounded-full text-xs font-bold tracking-widest uppercase hover:bg-[#9d2933] transition-all">
                <Plus size={14} /> 新增器物
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {crafts.map(c => (
                <div 
                  key={c.id} 
                  className="group p-8 bg-white border border-black/[0.03] rounded-sm shadow-sm hover:shadow-xl transition-all relative"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-xl">{c.title}</h3>
                    <span className="text-[9px] font-bold bg-[#9d2933]/5 text-[#9d2933] px-2 py-1 rounded-full uppercase tracking-widest">
                      排序: {c.order ?? 0}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-6 font-serif h-8 overflow-hidden">{c.desc || "暂无描述"}</p>
                  <div className="flex gap-3 relative z-10">
                    <button onClick={() => handleEdit(c, 'craft')} className="text-xs font-bold uppercase tracking-widest hover:text-[#9d2933]">编辑</button>
                    <button onClick={() => handleDelete(c.id, 'craft')} className="text-xs font-bold uppercase tracking-widest text-zinc-200 hover:text-red-500">删除</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button 
            onClick={() => setView('edit_about')} 
            className="w-full py-12 border-2 border-dashed border-black/10 rounded-sm hover:border-black/30 transition-all text-xs font-bold uppercase tracking-[0.5em] text-zinc-400"
          >
            编辑“关于”页面内容
          </button>
        </div>
      )}

      {view === 'edit_item' && <BlockEditor item={editingItem} onSave={handleSave} onCancel={() => setView('list')} />}
      {view === 'edit_about' && <AboutEditor about={about} onSave={handleSaveAbout} onCancel={() => setView('list')} />}
      
      {view === 'inquiries' && (
        <div className="space-y-12">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-black uppercase tracking-widest border-l-4 border-[#9d2933] pl-6">
              意向预留管理 / INQUIRIES
            </h2>
          </div>

          {inquiries.length === 0 ? (
            <div className="p-24 text-center bg-zinc-50 border border-black/5 rounded-sm">
              <p className="font-serif text-zinc-400">暂无访客提交意向信息</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {inquiries.map(inq => (
                <motion.div 
                  key={inq.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-8 bg-white border border-black/5 rounded-sm shadow-sm flex flex-col md:flex-row justify-between gap-8"
                >
                  <div className="space-y-4 flex-1">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h3 className="font-bold text-lg">{inq.name}</h3>
                        <p className="text-[#9d2933] font-serif text-sm">{inq.contact}</p>
                      </div>
                      <span className="text-[10px] font-bold opacity-30 uppercase tracking-widest">
                        {inq.createdAt?.toDate ? inq.createdAt.toDate().toLocaleString() : "时间加载中..."}
                      </span>
                    </div>
                    <div className="p-6 bg-zinc-50 rounded-sm italic font-serif text-zinc-600 leading-relaxed border-l-2 border-black/5">
                      {inq.content}
                    </div>
                  </div>
                  <div className="flex md:flex-col justify-end gap-4 border-t md:border-t-0 md:border-l border-black/5 pt-6 md:pt-0 md:pl-8">
                    <button 
                      onClick={() => handleDeleteInquiry(inq.id)}
                      className="text-[10px] font-bold uppercase tracking-widest text-zinc-300 hover:text-red-500 transition-all flex items-center gap-2"
                    >
                      <Trash size={12} />
                      移除记录
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const BlockEditor = ({ item, onSave, onCancel }: { item: any, onSave: (item: any) => void, onCancel: () => void }) => {
  const [formData, setFormData] = useState({ ...item });
  const [story, setStory] = useState<StoryBlock[]>(item.story || []);

  const addBlock = (type: 'text' | 'image') => {
    if (type === 'image') {
      const idx = formData.images.length;
      setStory([...story, { type: 'image', index: idx }]);
      setFormData({ ...formData, images: [...formData.images, ""] });
    } else {
      setStory([...story, { type: 'text', content: "" }]);
    }
  };

  const updateBlock = (idx: number, val: string) => {
    const newStory = [...story];
    newStory[idx].content = val;
    setStory(newStory);
  };

  const updateImage = (imageIdx: number, url: string) => {
    const newImages = [...formData.images];
    newImages[imageIdx] = url;
    setFormData({ ...formData, images: newImages });
  };

  const removeBlock = (idx: number) => {
    setStory(story.filter((_, i) => i !== idx));
  };

  const moveBlock = (idx: number, dir: 'up' | 'down') => {
    const newStory = [...story];
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= newStory.length) return;
    [newStory[idx], newStory[target]] = [newStory[target], newStory[idx]];
    setStory(newStory);
  };

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-center bg-white p-6 rounded-sm shadow-sm sticky top-24 z-30 border border-black/5">
        <div className="flex gap-4">
          <button onClick={onCancel} className="text-xs font-bold uppercase tracking-widest opacity-40 hover:opacity-100">取消</button>
          <div className="w-[1px] h-4 bg-black/10"></div>
          <h2 className="text-xs font-bold uppercase tracking-widest">{formData.title || "未命名作品"}</h2>
        </div>
        <button 
          onClick={() => onSave({ ...formData, story })}
          className="bg-[#9d2933] text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg hover:bg-black transition-all flex items-center gap-2"
        >
          <Save size={14} /> 保存并发布
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8 bg-white p-10 rounded-sm border border-black/5 h-fit">
          <h3 className="text-sm font-bold uppercase tracking-widest border-b pb-4">基础信息</h3>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">作品标题</label>
              <input value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full text-2xl font-black uppercase tracking-tighter bg-transparent border-b border-black/5 focus:border-black outline-none py-2" placeholder="输入作品名..." />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">创作日期</label>
                <input value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} className="w-full font-serif bg-transparent border-b border-black/5 focus:border-black outline-none py-2" placeholder="癸卯年 2023..." />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">副标题</label>
                <input value={formData.desc} onChange={e => setFormData({ ...formData, desc: e.target.value })} className="w-full font-serif italic bg-transparent border-b border-black/5 focus:border-black outline-none py-2" placeholder="轻抿一口..." />
              </div>
            </div>
            <div className="flex gap-6">
              <div className="flex-1 space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">布局模式</label>
                <select value={formData.layout} onChange={e => setFormData({ ...formData, layout: e.target.value as 'standard' | 'narrative' })} className="w-full bg-zinc-50 p-3 rounded-md text-xs font-bold uppercase tracking-widest border border-black/5">
                  <option value="standard">常规布局 (图文分屏, 适合诗词)</option>
                  <option value="narrative">叙事布局 (流式图文, 适合长篇叙事)</option>
                </select>
              </div>
              <div className="w-32 space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">
                  显示权重 <span className="text-[#9d2933]">*</span>
                </label>
                <input 
                  type="number" 
                  value={formData.order ?? ""} 
                  onChange={e => setFormData({ ...formData, order: e.target.value === "" ? undefined : parseInt(e.target.value) })} 
                  className={`w-full bg-zinc-50 p-3 rounded-md text-xs font-bold text-center border outline-none focus:border-[#9d2933] ${formData.order === undefined ? 'border-red-200' : 'border-black/5'}`} 
                  placeholder="必填数字"
                />
              </div>
            </div>

            {formData.layout === 'standard' && (
              <div className="space-y-2 pt-4">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">正文内容 (常规布局下生效)</label>
                <textarea 
                  value={formData.content} 
                  onChange={e => setFormData({ ...formData, content: e.target.value })} 
                  className="w-full h-80 p-6 bg-zinc-50 rounded-md font-serif text-xl border border-black/5 focus:border-black outline-none leading-relaxed" 
                  placeholder="在此输入诗词正文，系统会自动识别标点符号进行优美的纵向排版..." 
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">引言/感悟 (Quote)</label>
              <textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full h-24 p-4 bg-zinc-50 rounded-md font-serif italic text-zinc-500 text-sm" placeholder="在白色引号框中的文字..." />
            </div>

            <div className="pt-8 border-t border-black/5 space-y-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#9d2933]">听涛集 · 创作背后的故事</h3>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">叙事文字 (Tides Narrative)</label>
                <textarea 
                  value={formData.tidesText || ""} 
                  onChange={e => setFormData({ ...formData, tidesText: e.target.value })} 
                  className="w-full h-48 p-4 bg-zinc-50 rounded-md font-serif text-sm leading-relaxed" 
                  placeholder="讲述作品背后的具体人生故事、创作契机等..." 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">音频附件 URL (Tides Audio)</label>
                <input 
                  value={formData.tidesAudio || ""} 
                  onChange={e => setFormData({ ...formData, tidesAudio: e.target.value })} 
                  className="w-full p-3 bg-zinc-50 rounded-md text-[10px] font-mono border border-black/5" 
                  placeholder="输入 MP3 音频链接..." 
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="flex justify-between items-center bg-zinc-50 p-4 rounded-sm border border-black/5">
            <h3 className="text-[10px] font-bold uppercase tracking-widest opacity-40">
              {formData.layout === 'standard' ? '作品图片库 (最多支持多图展示)' : '叙事排版块'}
            </h3>
            <div className="flex gap-2">
              {formData.layout === 'narrative' ? (
                <>
                  <button 
                    onClick={() => addBlock('text')} 
                    className="flex items-center gap-2 bg-white border border-black/5 px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all shadow-sm"
                  >
                    <Type size={12} /> 添加文字
                  </button>
                  <button 
                    onClick={() => addBlock('image')} 
                    className="flex items-center gap-2 bg-white border border-black/5 px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all shadow-sm"
                  >
                    <ImageIcon size={12} /> 添加图片
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => setFormData({ ...formData, images: [...formData.images, ""] })} 
                  className="flex items-center gap-2 bg-white border border-black/5 px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all shadow-sm"
                >
                  <Plus size={12} /> 添加图片
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {formData.layout === 'narrative' ? (
              <>
                {story.length === 0 && (
                  <div className="py-20 text-center border-2 border-dashed border-black/5 rounded-sm opacity-20 text-xs font-bold uppercase tracking-[0.4em]">
                    点击上方添加按钮进行编排
                  </div>
                )}
                {story.map((block, i) => (
                  <div key={i} className="group bg-white p-6 rounded-sm border border-black/5 shadow-sm space-y-4 relative">
                    <div className="flex justify-between items-center opacity-30 group-hover:opacity-100 transition-all border-b border-black/5 pb-2">
                      <span className="text-[9px] font-bold uppercase tracking-widest bg-zinc-50 px-2 py-1 rounded-sm">{block.type === 'text' ? 'TEXT' : 'IMAGE'}</span>
                      <div className="flex items-center gap-2">
                        <button onClick={() => moveBlock(i, 'up')} className="p-1 hover:bg-zinc-100 rounded" title="上移"><ArrowUp size={12} /></button>
                        <button onClick={() => moveBlock(i, 'down')} className="p-1 hover:bg-zinc-100 rounded" title="下移"><ArrowDown size={12} /></button>
                        <button onClick={() => removeBlock(i)} className="p-1 hover:text-red-500 rounded" title="移除"><Trash size={12} /></button>
                      </div>
                    </div>

                    {block.type === 'text' ? (
                      <textarea 
                        value={block.content} 
                        onChange={e => updateBlock(i, e.target.value)} 
                        className="w-full h-32 p-4 bg-zinc-50 rounded font-serif leading-relaxed text-sm outline-none border border-black/5" 
                        placeholder="在这里深度讲述您的创作心路..." 
                      />
                    ) : (
                      <div className="space-y-4">
                        <input 
                          value={formData.images[block.index!]} 
                          onChange={e => updateImage(block.index!, e.target.value)} 
                          className="w-full p-3 bg-zinc-50 rounded text-[9px] font-mono outline-none border border-black/5" 
                          placeholder="外部图片 URL (如 postimg 链接)..." 
                        />
                        {formData.images[block.index!] && (
                          <img src={formData.images[block.index!]} className="w-full h-32 object-cover rounded shadow-inner" referrerPolicy="no-referrer" />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {formData.images.length === 0 && (
                  <div className="py-20 text-center border-2 border-dashed border-black/5 rounded-sm opacity-20 text-xs font-bold uppercase tracking-[0.4em]">
                    暂无图片，请点击上方添加
                  </div>
                )}
                {formData.images.map((img: string, i: number) => (
                  <div key={i} className="group bg-white p-6 rounded-sm border border-black/5 shadow-sm space-y-4 relative">
                    <div className="flex justify-between items-center opacity-30 group-hover:opacity-100 transition-all border-b border-black/5 pb-2">
                      <span className="text-[9px] font-bold uppercase tracking-widest bg-zinc-50 px-2 py-1 rounded-sm">IMAGE #{i+1}</span>
                      <button 
                        onClick={() => setFormData({ ...formData, images: formData.images.filter((_: any, idx: number) => idx !== i) })} 
                        className="p-1 hover:text-red-500 rounded" 
                        title="移除"
                      >
                        <Trash size={12} />
                      </button>
                    </div>
                    <div className="flex gap-4 items-start">
                      <div className="flex-1 space-y-4">
                        <input 
                          value={img} 
                          onChange={e => updateImage(i, e.target.value)} 
                          className="w-full p-3 bg-zinc-50 rounded text-[9px] font-mono outline-none border border-black/5" 
                          placeholder="外部图片 URL..." 
                        />
                        {img && (
                          <img src={img} className="w-full h-64 object-cover rounded shadow-inner" referrerPolicy="no-referrer" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AboutEditor = ({ about, onSave, onCancel }: { about: any, onSave: (data: any) => void, onCancel: () => void }) => {
  const [data, setData] = useState({ ...about });
  return (
    <div className="bg-white p-12 rounded-sm shadow-xl border border-black/5 space-y-12">
       <h2 className="text-2xl font-black uppercase tracking-tighter">关于页面編輯</h2>
       <div className="space-y-8">
         <div className="space-y-2">
           <label className="text-xs font-bold tracking-widest uppercase opacity-40">主標題 (支持\n换行)</label>
           <textarea value={data.title} onChange={e => setData({ ...data, title: e.target.value })} className="w-full p-4 bg-zinc-50 font-serif text-2xl h-24 border border-black/5" />
         </div>
         <div className="space-y-2">
           <label className="text-xs font-bold tracking-widest uppercase opacity-40">個人簡介</label>
           <textarea value={data.content} onChange={e => setData({ ...data, content: e.target.value })} className="w-full p-4 bg-zinc-50 font-serif leading-[2] h-48 border border-black/5" />
         </div>
         <div className="grid grid-cols-2 gap-8">
           <div className="space-y-2">
             <label className="text-xs font-bold tracking-widest uppercase opacity-40">個人照片 URL</label>
             <input value={data.images[0]} onChange={e => setData({ ...data, images: [e.target.value] })} className="w-full p-3 bg-zinc-50 text-[10px] border border-black/5" />
           </div>
           <div className="space-y-2">
             <label className="text-xs font-bold tracking-widest uppercase opacity-40">個人印章 URL</label>
             <input value={data.personalSeal} onChange={e => setData({ ...data, personalSeal: e.target.value })} className="w-full p-3 bg-zinc-50 text-[10px] border border-black/5" />
           </div>
         </div>
       </div>
       <div className="flex gap-4">
         <button onClick={() => onSave(data)} className="bg-black text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2"><Check size={14} /> 保存修改</button>
         <button onClick={onCancel} className="px-8 py-3 border border-black/10 rounded-full text-xs font-bold uppercase tracking-widest opacity-40 hover:opacity-100">取消</button>
       </div>
    </div>
  );
};

// --- Main App Component ---

function App() {
  const location = useLocation();
  const { about } = useData();

  useEffect(() => {
    console.log("诗意琴心 App Initialized. Path:", location.pathname);
    window.scrollTo(0, 0);
    
    // Enable :active states on iOS
    document.addEventListener("touchstart", () => {}, {passive: true});
  }, [location.pathname]);

  const isHome = location.pathname === "/";

  return (
    <>
      <div className="paper-texture"></div>
      <Navbar />
      <AnimatePresence mode="wait">
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/poems" element={<ListView title="一词一生" type="poem" />} />
          <Route path="/crafts" element={<ListView title="一器一念" type="craft" />} />
          <Route path="/item/:type/:id" element={<DetailView />} />
          <Route path="/about" element={<About />} />
          <Route path="/tides/:id" element={<TidesView />} />
          <Route path="/inquiry" element={<InquiryPage />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </AnimatePresence>

      {!isHome && (
        <footer className="py-24 text-center border-t border-black/5 bg-[#fcfaf2]">
          <div className="mx-auto mb-6 flex justify-center">
            {about.personalSeal ? (
              <img 
                src={about.personalSeal} 
                alt="个人印章" 
                className="w-10 h-10 md:w-12 md:h-12 object-contain transition-all hover:scale-110 active:scale-95 cursor-pointer" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="seal">印</div>
            )}
          </div>
          <p className="text-xs uppercase tracking-[0.4em] font-bold opacity-30 mb-8">诗意琴心 © 2026 Archive</p>
          <Link 
            to="/admin" 
            className="text-[10px] uppercase tracking-widest font-bold opacity-10 hover:opacity-100 transition-opacity"
          >
            管理预览 / admin
          </Link>
        </footer>
      )}
    </>
  );
}

export default function Root() {
  return (
    <DataProvider>
      <Router>
        <App />
      </Router>
    </DataProvider>
  );
}
