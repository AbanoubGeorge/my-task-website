'use client'

import { useState, useEffect, useRef, useCallback } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  CheckCircle, Target, Zap, TrendingUp, Sparkles, ArrowRight, Rocket,
  BrainCircuit, Trophy, GripVertical, Plus, Trash2, Settings, Clock,
  Flame, Star, BarChart3, Users, FileText, Music, Sun, Play, Pause,
  RefreshCw, Award, X, Calendar, BookOpen, Layers, ChevronRight,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type WidgetType = "tasks" | "habits" | "timer" | "progress" | "motivation"
  | "calendar" | "focus" | "stats" | "music" | "weather" | "notes" | "goals";
type WidgetSize = "small" | "medium" | "large" | "wide" | "tall";
type LayoutMode = "grid" | "free" | "smart";

interface Widget {
  id: string;
  type: WidgetType;
  title: string;
  size: WidgetSize;
  col: number; // grid column (0-based)
  row: number; // grid row (0-based)
  data: Record<string, unknown>;
}

// ─── Grid constants ────────────────────────────────────────────────────────────
// The demo canvas is divided into a 12-col × 10-row grid.
// Each cell is CELL_W × CELL_H pixels.
const COLS = 12;
const ROWS = 10;
const CELL_W = 100; // px per column
const CELL_H = 80;  // px per row

const SIZE_CELLS: Record<WidgetSize, { cw: number; ch: number }> = {
  small:  { cw: 2, ch: 2 },
  medium: { cw: 3, ch: 3 },
  large:  { cw: 4, ch: 4 },
  wide:   { cw: 6, ch: 2 },
  tall:   { cw: 2, ch: 5 },
};

// ─── Smart layout preset ───────────────────────────────────────────────────────
// A hand-crafted arrangement that looks like the Life OS dashboard in the mockup.
const SMART_LAYOUT: Array<{ id: string; col: number; row: number; size: WidgetSize }> = [
  { id: "1",  col: 0,  row: 0, size: "wide"   }, // tasks   — top full-width strip
  { id: "2",  col: 0,  row: 2, size: "medium" }, // habits
  { id: "3",  col: 3,  row: 2, size: "small"  }, // timer
  { id: "4",  col: 5,  row: 2, size: "wide"   }, // progress
  { id: "5",  col: 0,  row: 5, size: "medium" }, // motivation
  { id: "6",  col: 3,  row: 5, size: "small"  }, // stats
  { id: "7",  col: 5,  row: 5, size: "small"  }, // weather
  { id: "8",  col: 7,  row: 5, size: "medium" }, // music
  { id: "9",  col: 0,  row: 8, size: "tall"   }, // notes
  { id: "10", col: 2,  row: 8, size: "large"  }, // goals
];

// ─── Static particles (deterministic to avoid hydration mismatch) ─────────────
const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: ((i * 37 + 13) % 100).toFixed(1),
  top:  ((i * 53 + 7)  % 100).toFixed(1),
  dur:  20 + (i % 10) * 2,
  delay: -(i % 5) * 4,
  size: i % 3 === 0 ? 2 : 1,
}));

// ─── Initial widget data ───────────────────────────────────────────────────────
const INITIAL_WIDGETS: Widget[] = [
  { id: "1",  type: "tasks",      title: "Today's Tasks",     size: "wide",   col: 0, row: 0,
    data: { tasks: [{ id:1, text:"Design homepage", done:true },{ id:2, text:"Implement auth", done:true },{ id:3, text:"Create widgets", done:false },{ id:4, text:"Deploy to production", done:false }] } },
  { id: "2",  type: "habits",     title: "Daily Habits",      size: "medium", col: 0, row: 2,
    data: { habits: [{ name:"Exercise", streak:5 },{ name:"Meditate", streak:3 },{ name:"Read", streak:7 }] } },
  { id: "3",  type: "timer",      title: "Focus Timer",       size: "small",  col: 3, row: 2,
    data: { time:25, sessions:3 } },
  { id: "4",  type: "progress",   title: "Weekly Progress",   size: "wide",   col: 5, row: 2,
    data: { progress:75, streak:12, goals:["Complete project","Exercise 5x","Read 3 books"] } },
  { id: "5",  type: "motivation", title: "Daily Motivation",  size: "medium", col: 0, row: 5,
    data: { quote:"The only way to do great work is to love what you do.", author:"Steve Jobs" } },
  { id: "6",  type: "stats",      title: "Your Stats",        size: "small",  col: 3, row: 5,
    data: { tasksCompleted:127, habitsMaintained:89, focusHours:42 } },
  { id: "7",  type: "weather",    title: "Weather",           size: "small",  col: 5, row: 5,
    data: { temp:72, condition:"Sunny", location:"San Francisco" } },
  { id: "8",  type: "music",      title: "Focus Music",       size: "medium", col: 7, row: 5,
    data: { playing:true, track:"Ambient Waves", artist:"Calm Collective" } },
  { id: "9",  type: "notes",      title: "Quick Notes",       size: "tall",   col: 0, row: 8,
    data: { notes:["Design meeting at 2pm","Send weekly report","Review PRs"] } },
  { id: "10", type: "goals",      title: "Quarterly Goals",   size: "large",  col: 2, row: 8,
    data: { goals:[{ text:"Launch MVP", progress:80 },{ text:"1000 users", progress:45 },{ text:"Raise funding", progress:20 }] } },
];

// ─── Widget content ────────────────────────────────────────────────────────────
function WidgetContent({ widget }: { widget: Widget }) {
  switch (widget.type) {
    case "tasks": {
      const tasks = widget.data.tasks as Array<{ id:number; text:string; done:boolean }>;
      return (
        <div className="h-full flex flex-col gap-1.5 overflow-hidden">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-green-400/80 uppercase tracking-widest font-medium">
              {tasks.filter(t=>t.done).length}/{tasks.length} complete
            </span>
          </div>
          {tasks.map(t => (
            <div key={t.id} className="flex items-center gap-2 text-xs py-0.5 border-b border-white/5">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${t.done ? "bg-green-400" : "border border-white/30"}`}/>
              <span className={t.done ? "line-through text-white/30" : "text-white/70"}>{t.text}</span>
            </div>
          ))}
        </div>
      );
    }
    case "habits": {
      const habits = widget.data.habits as Array<{name:string; streak:number}>;
      return (
        <div className="h-full flex flex-col gap-2">
          {habits.map(h => (
            <div key={h.name}>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-white/60">{h.name}</span>
                <span className="text-orange-400 flex items-center gap-0.5"><Flame className="w-2.5 h-2.5"/>{h.streak}d</span>
              </div>
              <div className="flex gap-0.5">
                {Array.from({length:7}).map((_,i)=>(
                  <div key={i} className={`flex-1 h-1.5 rounded-full ${i<h.streak%7?"bg-green-400":"bg-white/10"}`}/>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "timer":
      return (
        <div className="flex flex-col items-center justify-center h-full gap-2">
          <div className="text-2xl font-mono font-light text-white tracking-widest">25:00</div>
          <div className="flex gap-1.5">
            <button className="px-2.5 py-1 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 rounded-full text-[10px] text-green-300 transition-colors flex items-center gap-1">
              <Play className="w-2.5 h-2.5"/>Start
            </button>
            <button className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-[10px] text-white/50 transition-colors flex items-center gap-1">
              <RefreshCw className="w-2.5 h-2.5"/>Reset
            </button>
          </div>
          <div className="text-[10px] text-white/30 flex items-center gap-1">
            <Zap className="w-2.5 h-2.5 text-yellow-400"/>{String(widget.data.sessions)} sessions
          </div>
        </div>
      );
    case "progress": {
      const pct = widget.data.progress as number;
      const goals = widget.data.goals as string[];
      return (
        <div className="h-full flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-white/40 uppercase tracking-widest">Weekly</span>
            <span className="text-sm font-light text-green-400">{pct}%</span>
          </div>
          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all" style={{width:`${pct}%`}}/>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-orange-400">
            <Flame className="w-2.5 h-2.5"/>{widget.data.streak as number} day streak
          </div>
          <div className="space-y-0.5 mt-auto">
            {goals.map(g=>(
              <div key={g} className="flex items-center gap-1 text-[10px] text-white/40">
                <Target className="w-2.5 h-2.5 flex-shrink-0"/>{g}
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "motivation":
      return (
        <div className="flex flex-col items-center justify-center h-full text-center gap-2">
          <Sparkles className="w-5 h-5 text-yellow-400/60"/>
          <p className="text-xs italic text-white/50 leading-relaxed">&ldquo;{widget.data.quote as string}&rdquo;</p>
          <p className="text-[10px] text-green-400">— {widget.data.author as string}</p>
        </div>
      );
    case "stats": {
      const t = widget.data.tasksCompleted as number;
      const h = widget.data.habitsMaintained as number;
      const f = widget.data.focusHours as number;
      return (
        <div className="h-full grid grid-cols-1 gap-1.5">
          {[["Tasks",t,"text-green-400"],["Habits",h,"text-orange-400"],["Focus",`${f}h`,"text-blue-400"]].map(([l,v,c])=>(
            <div key={String(l)} className="flex justify-between items-center border-b border-white/5 pb-1">
              <span className="text-[10px] text-white/30">{l}</span>
              <span className={`text-sm font-light ${c}`}>{v}</span>
            </div>
          ))}
        </div>
      );
    }
    case "weather":
      return (
        <div className="flex flex-col items-center justify-center h-full">
          <Sun className="w-7 h-7 text-yellow-400 mb-1"/>
          <div className="text-xl font-light text-white">{widget.data.temp as number}°</div>
          <div className="text-[10px] text-white/40">{widget.data.condition as string}</div>
          <div className="text-[10px] text-white/20">{widget.data.location as string}</div>
        </div>
      );
    case "music":
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1.5">
          <Music className="w-5 h-5 text-green-400 animate-pulse"/>
          <div className="text-xs font-medium text-white/70">{widget.data.track as string}</div>
          <div className="text-[10px] text-white/30">{widget.data.artist as string}</div>
          <div className="w-full h-0.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full w-[45%] bg-green-400 rounded-full"/>
          </div>
          <div className="flex gap-2">
            <button className="p-1 hover:bg-white/10 rounded transition-colors"><Play className="w-3 h-3 text-white/50"/></button>
            <button className="p-1 hover:bg-white/10 rounded transition-colors"><Pause className="w-3 h-3 text-white/50"/></button>
          </div>
        </div>
      );
    case "notes": {
      const notes = widget.data.notes as string[];
      return (
        <div className="h-full flex flex-col gap-1.5 overflow-hidden">
          {notes.map((n,i)=>(
            <div key={i} className="flex items-start gap-1.5 text-[10px] text-white/40 border-b border-white/5 pb-1">
              <div className="w-1 h-1 rounded-full bg-green-400/50 mt-1 flex-shrink-0"/>
              {n}
            </div>
          ))}
        </div>
      );
    }
    case "goals": {
      const goals = widget.data.goals as Array<{text:string; progress:number}>;
      return (
        <div className="h-full flex flex-col gap-2">
          {goals.map(g=>(
            <div key={g.text}>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-white/50">{g.text}</span>
                <span className="text-green-400">{g.progress}%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full" style={{width:`${g.progress}%`}}/>
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "calendar":
      return (
        <div className="h-full flex flex-col gap-1">
          <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1">March 2026</div>
          <div className="grid grid-cols-7 gap-0.5">
            {["S","M","T","W","T","F","S"].map((d,i)=><div key={i} className="text-[8px] text-white/20 text-center">{d}</div>)}
            {Array.from({length:31}).map((_,i)=>(
              <div key={i} className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[8px] ${i<15?"bg-green-500/20 text-green-300":"bg-white/5 text-white/30"} ${i===12?"ring-1 ring-green-400":""}`}>
                {i+1}
              </div>
            ))}
          </div>
        </div>
      );
    case "focus":
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1">
          <BrainCircuit className="w-6 h-6 text-green-400/60"/>
          <div className="text-xl font-light text-white">1h 42m</div>
          <div className="text-[10px] text-white/30 flex items-center gap-1"><Zap className="w-2.5 h-2.5 text-yellow-400"/>Today&apos;s focus</div>
        </div>
      );
    default:
      return <div className="text-[10px] text-white/30">Widget</div>;
  }
}

// ─── Collision detection ───────────────────────────────────────────────────────
function overlaps(
  aCol: number, aRow: number, aCw: number, aCh: number,
  bCol: number, bRow: number, bCw: number, bCh: number,
): boolean {
  return !(
    aCol + aCw <= bCol || bCol + bCw <= aCol ||
    aRow + aCh <= bRow || bRow + bCh <= aRow
  );
}

function isPlacementValid(
  widgets: Widget[], movingId: string,
  newCol: number, newRow: number, size: WidgetSize,
): boolean {
  const { cw, ch } = SIZE_CELLS[size];
  if (newCol < 0 || newRow < 0 || newCol + cw > COLS || newRow + ch > ROWS) return false;
  return !widgets.some(w => {
    if (w.id === movingId) return false;
    const { cw: wcw, ch: wch } = SIZE_CELLS[w.size];
    return overlaps(newCol, newRow, cw, ch, w.col, w.row, wcw, wch);
  });
}

// ─── Constants ──────────────────────────────────────────────────────────────────
const lifeAreas: ReadonlyArray<{
  label: string;
  Icon: LucideIcon;
}> = [
  { label: "Journals", Icon: BookOpen },
  { label: "Habit Tracker", Icon: Flame },
  { label: "Projects & Tasks", Icon: Target },
  { label: "Calendar", Icon: Calendar },
  { label: "Life Areas", Icon: Layers },
];

const legendItems: ReadonlyArray<{
  label: string;
  Icon: LucideIcon;
}> = [
  { Icon: GripVertical, label: "Drag to move" },
  { Icon: Settings, label: "Customise widget" },
  { Icon: Plus, label: "Add a widget" },
  { Icon: Trash2, label: "Remove widget" },
];

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // ── Auth ─────────────────────────────────────────────────────────────────────
  const [isLogin, setIsLogin]   = useState(true);
  const [loading, setLoading]   = useState(false);
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [name, setName]         = useState("");
  const [showAuth, setShowAuth] = useState(false);

  // ── Scroll animations ─────────────────────────────────────────────────────────
  // useScroll() with no target = window scroll, safe with SSR
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 25 });

  // Section 1: hero
  const heroOpacity = useTransform(smooth, [0, 0.12], [1, 0]);
  const heroY       = useTransform(smooth, [0, 0.12], [0, -80]);
  const heroScale   = useTransform(smooth, [0, 0.12], [1, 0.92]);

  // Section 2: tagline
  const tag1Opacity = useTransform(smooth, [0.08, 0.18, 0.28, 0.38], [0, 1, 1, 0]);
  const tag1Y       = useTransform(smooth, [0.08, 0.18, 0.28, 0.38], [60, 0, 0, -60]);

  // Section 3: feature callouts
  const feat1Opacity = useTransform(smooth, [0.32, 0.40, 0.48, 0.56], [0, 1, 1, 0]);
  const feat1Y       = useTransform(smooth, [0.32, 0.40, 0.48, 0.56], [50, 0, 0, -50]);
  const feat2Opacity = useTransform(smooth, [0.40, 0.48, 0.58, 0.66], [0, 1, 1, 0]);
  const feat2Y       = useTransform(smooth, [0.40, 0.48, 0.58, 0.66], [50, 0, 0, -50]);
  const feat3Opacity = useTransform(smooth, [0.50, 0.58, 0.68, 0.76], [0, 1, 1, 0]);
  const feat3Y       = useTransform(smooth, [0.50, 0.58, 0.68, 0.76], [50, 0, 0, -50]);

  // Section 4: demo
  const demoOpacity = useTransform(smooth, [0.72, 0.82], [0, 1]);
  const demoY       = useTransform(smooth, [0.72, 0.82], [60, 0]);

  // Section 5: stats/cta
  const ctaOpacity = useTransform(smooth, [0.88, 0.96], [0, 1]);
  const ctaY       = useTransform(smooth, [0.88, 0.96], [40, 0]);

  // ── Widget state ──────────────────────────────────────────────────────────────
  const [widgets, setWidgets]           = useState<Widget[]>(INITIAL_WIDGETS);
  const [layout, setLayout]             = useState<LayoutMode>("grid");
  const [showLibrary, setShowLibrary]   = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [activeFeature, setActiveFeature] = useState(0);

  // Drag state
  const [dragging, setDragging]       = useState<string | null>(null);
  const [dragPos, setDragPos]         = useState({ x: 0, y: 0 }); // pixel pos relative to canvas
  const [dragOrigin, setDragOrigin]   = useState({ x: 0, y: 0 }); // mousedown offset within widget
  const [ghostCell, setGhostCell]     = useState<{ col: number; row: number; valid: boolean } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // ── Layout switching ──────────────────────────────────────────────────────────
  const applyLayout = useCallback((mode: LayoutMode) => {
    setLayout(mode);
    if (mode === "smart") {
      setWidgets(prev => prev.map(w => {
        const preset = SMART_LAYOUT.find(s => s.id === w.id);
        return preset ? { ...w, col: preset.col, row: preset.row, size: preset.size } : w;
      }));
    }
    if (mode === "grid") {
      // Reset to initial tidy grid positions
      setWidgets(INITIAL_WIDGETS);
    }
    // free = no change, user places freely
  }, []);

  // Feature carousel
  const features = [
    { icon: <CheckCircle className="w-8 h-8"/>, title: "Smart Task Management", desc: "Organize, prioritize, and complete tasks with AI-powered suggestions" },
    { icon: <TrendingUp  className="w-8 h-8"/>, title: "Habit Tracking",         desc: "Build lasting habits with daily streaks, milestones, and visual streaks" },
    { icon: <BrainCircuit className="w-8 h-8"/>, title: "AI Motivation",          desc: "Personalized encouragement and intelligent reminders that adapt to you" },
    { icon: <Trophy      className="w-8 h-8"/>, title: "Gamified Progress",       desc: "Earn achievements, level up, and compete with your past self" },
  ];
  useEffect(() => {
    const t = setInterval(() => setActiveFeature(p => (p + 1) % features.length), 4000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Drag handlers ─────────────────────────────────────────────────────────────
  const handleDragStart = useCallback((e: React.MouseEvent, widgetId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const w = widgets.find(x => x.id === widgetId);
    if (!w) return;
    // Offset = where within the widget the user clicked
    const widgetLeft = w.col * CELL_W;
    const widgetTop  = w.row * CELL_H;
    setDragOrigin({
      x: e.clientX - canvasRect.left - widgetLeft,
      y: e.clientY - canvasRect.top  - widgetTop,
    });
    setDragPos({ x: widgetLeft, y: widgetTop });
    setDragging(widgetId);
  }, [widgets]);

  useEffect(() => {
    if (!dragging) return;

    const onMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left - dragOrigin.x;
      const py = e.clientY - rect.top  - dragOrigin.y;
      setDragPos({ x: px, y: py });

      // Compute target grid cell
      const targetCol = Math.round(px / CELL_W);
      const targetRow = Math.round(py / CELL_H);
      const w = widgets.find(x => x.id === dragging);
      if (!w) return;

      if (layout === "free") {
        // In free mode just update position directly (pixel snapped to nearest cell for cleanliness)
        setGhostCell({ col: targetCol, row: targetRow, valid: true });
      } else {
        // Grid snap: check validity
        const valid = isPlacementValid(widgets, dragging, targetCol, targetRow, w.size);
        setGhostCell({ col: Math.max(0, targetCol), row: Math.max(0, targetRow), valid });
      }
    };

    const onUp = () => {
      if (ghostCell) {
        const w = widgets.find(x => x.id === dragging);
        if (w && (ghostCell.valid || layout === "free")) {
          const { cw, ch } = SIZE_CELLS[w.size];
          const clampedCol = Math.max(0, Math.min(ghostCell.col, COLS - cw));
          const clampedRow = Math.max(0, Math.min(ghostCell.row, ROWS - ch));
          setWidgets(prev => prev.map(x =>
            x.id === dragging ? { ...x, col: clampedCol, row: clampedRow } : x
          ));
        }
      }
      setDragging(null);
      setGhostCell(null);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, dragOrigin, ghostCell, widgets, layout]);

  // ── Add / remove widget ───────────────────────────────────────────────────────
  const addWidget = useCallback((type: WidgetType) => {
    // Find first open slot
    let placed = false;
    for (let row = 0; row < ROWS && !placed; row++) {
      for (let col = 0; col < COLS && !placed; col++) {
        if (isPlacementValid(widgets, "__new__", col, row, "medium")) {
          setWidgets(prev => [...prev, {
            id: Date.now().toString(), type, title: type.charAt(0).toUpperCase() + type.slice(1),
            size: "medium", col, row, data: {},
          }]);
          placed = true;
        }
      }
    }
    setShowLibrary(false);
    toast.success(`Added ${type} widget`);
  }, [widgets]);

  const removeWidget = useCallback((id: string) => {
    setWidgets(prev => prev.filter(w => w.id !== id));
    toast.success("Widget removed");
  }, []);

  // ── Auth submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (isLogin) {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) { toast.error("Invalid email or password"); }
      else { toast.success("Welcome back! 🚀"); router.push("/dashboard"); }
    } else {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name }),
        });
        const data = await res.json();
        if (res.ok) { toast.success("Account created! 🎉"); setIsLogin(true); setEmail(""); setPassword(""); setName(""); }
        else { toast.error(data.error || "Registration failed"); }
      } catch { toast.error("Something went wrong"); }
    }
    setLoading(false);
  };

  // ── Loading shell ─────────────────────────────────────────────────────────────
  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-white/20 text-sm animate-pulse tracking-widest uppercase">Loading</div>
      </div>
    );
  }

  // ── Canvas pixel dimensions ───────────────────────────────────────────────────
  const CANVAS_W = COLS * CELL_W; // 1200px
  const CANVAS_H = ROWS * CELL_H; // 800px

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#0a0a0a] text-white selection:bg-green-500/30">

      {/* ── Subtle particles ────────────────────────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {PARTICLES.map((p, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-green-400/5"
            style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size }}
            animate={{ y: [-20, 20, -20], x: [10, -10, 10] }}
            transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "linear" }}
          />
        ))}
        {/* Top vignette */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0a0a0a] to-transparent"/>
        {/* Subtle green glow top-center */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-green-500/5 rounded-full blur-3xl"/>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          The page is 600vh tall. Each ~100–120vh is a scroll-driven "scene".
          All sections use position:fixed-style sticky pinning via large
          min-height + scroll-driven opacity/transform from useTransform.
      ═══════════════════════════════════════════════════════════════════════ */}

      {/* ── SCENE 1 — Hero (0–15% scroll) ──────────────────────────────────── */}
      <div className="relative z-10 h-[150vh] flex items-start justify-center pt-[30vh]">
        <motion.div
          style={{ opacity: heroOpacity, y: heroY, scale: heroScale }}
          className="fixed top-0 left-0 w-full h-screen flex flex-col items-center justify-center px-6 text-center pointer-events-none"
        >
          {/* Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="flex items-center gap-2 mb-8 pointer-events-auto"
          >
            <div className="w-8 h-8 rounded-lg bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Rocket className="w-4 h-4 text-green-400"/>
            </div>
            <span className="text-green-400/80 text-xs tracking-[0.3em] uppercase font-medium">Life OS</span>
          </motion.div>

          {/* Main headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="text-[clamp(3rem,10vw,8rem)] font-bold leading-[0.95] tracking-tight mb-6 pointer-events-auto"
          >
            <span className="block text-white">One dashboard.</span>
            <span className="block bg-gradient-to-r from-green-400 via-emerald-300 to-green-500 text-transparent bg-clip-text">
              Your whole life.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.8 }}
            className="text-white/40 text-lg md:text-xl max-w-xl mx-auto mb-10 font-light leading-relaxed pointer-events-auto"
          >
            Tasks, habits, goals, calendar — all in one intelligent, fully customisable workspace.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0, duration: 0.8 }}
            className="flex flex-col sm:flex-row gap-3 pointer-events-auto"
          >
            <button
              onClick={() => setShowAuth(true)}
              className="px-8 py-3.5 bg-green-500 hover:bg-green-400 text-black font-semibold rounded-xl transition-all text-sm tracking-wide flex items-center gap-2 shadow-lg shadow-green-500/20"
            >
              Get started free <ArrowRight className="w-4 h-4"/>
            </button>
            <button className="px-8 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all text-sm text-white/60 hover:text-white/80">
              See how it works
            </button>
          </motion.div>

          {/* Scroll hint */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto"
          >
            <span className="text-[10px] text-white/20 uppercase tracking-[0.3em]">Scroll to explore</span>
            <div className="w-px h-10 bg-gradient-to-b from-white/20 to-transparent"/>
          </motion.div>
        </motion.div>
      </div>

      {/* ── SCENE 2 — Tagline (12–38% scroll) ──────────────────────────────── */}
      <div className="relative z-10 h-[200vh]">
        <div className="sticky top-0 h-screen flex items-center justify-center px-6 overflow-hidden">
          <motion.div style={{ opacity: tag1Opacity, y: tag1Y }} className="text-center max-w-4xl">
            <p className="text-[clamp(1.5rem,4vw,3.5rem)] font-light text-white/20 leading-tight mb-4">
              Most productivity tools make you manage the tool.
            </p>
            <p className="text-[clamp(1.5rem,4vw,3.5rem)] font-light leading-tight">
              <span className="text-white">Life OS makes the tool </span>
              <span className="bg-gradient-to-r from-green-400 to-emerald-300 text-transparent bg-clip-text font-semibold">disappear.</span>
            </p>
            <div className="flex flex-wrap justify-center gap-6 mt-12">
              {lifeAreas.map(({ label, Icon }) => (
                <div key={label} className="flex items-center gap-2 px-4 py-2 border border-white/10 rounded-full text-sm text-white/40 hover:text-white/70 hover:border-white/20 transition-colors cursor-default">
                  <Icon className="w-3.5 h-3.5 text-green-400/60"/>
                  {label}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── SCENE 3 — Feature callouts (32–76% scroll) ──────────────────────── */}
      <div className="relative z-10 h-[300vh]">
        <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden px-6">
          <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">

            {/* Left: animated feature text */}
            <div className="relative h-48 flex items-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`feat-${activeFeature}`}
                  initial={{ opacity:0, y:30 }}
                  animate={{ opacity:1, y:0 }}
                  exit={{ opacity:0, y:-30 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute"
                >
                  <div className="text-green-400/60 mb-3">{features[activeFeature].icon}</div>
                  <h3 className="text-3xl md:text-4xl font-bold text-white mb-3">{features[activeFeature].title}</h3>
                  <p className="text-white/40 text-base leading-relaxed">{features[activeFeature].desc}</p>
                </motion.div>
              </AnimatePresence>
              {/* Dots */}
              <div className="absolute -bottom-8 flex gap-2">
                {features.map((_,i) => (
                  <button key={i} onClick={() => setActiveFeature(i)}
                    className={`h-0.5 rounded-full transition-all ${i===activeFeature?"bg-green-400 w-8":"bg-white/20 w-2"}`}/>
                ))}
              </div>
            </div>

            {/* Right: mini dashboard preview tiles */}
            <motion.div
              style={{ opacity: feat1Opacity, y: feat1Y }}
              className="grid grid-cols-2 gap-3"
            >
              {[
                { label: "Tasks done", val: "127", color: "text-green-400", sub: "this month" },
                { label: "Habit streak", val: "12d", color: "text-orange-400", sub: "personal best" },
                { label: "Focus time", val: "42h", color: "text-blue-400", sub: "this week" },
                { label: "Goals active", val: "8", color: "text-purple-400", sub: "on track" },
              ].map(({label, val, color, sub}) => (
                <div key={label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 hover:bg-white/[0.06] transition-colors">
                  <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1">{label}</div>
                  <div className={`text-2xl font-light ${color}`}>{val}</div>
                  <div className="text-[10px] text-white/20 mt-0.5">{sub}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* ── SCENE 4 — Interactive Demo (72–100% scroll) ──────────────────────── */}
      <div className="relative z-10 h-[200vh]">
        <div className="sticky top-0 h-screen flex flex-col items-center justify-center overflow-hidden px-4">
          <motion.div style={{ opacity: demoOpacity, y: demoY }} className="w-full max-w-[1260px]">

            {/* Demo header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4 px-1">
              <div>
                <p className="text-[10px] text-green-400/60 uppercase tracking-[0.3em] mb-1">Interactive demo</p>
                <h2 className="text-2xl md:text-3xl font-bold text-white">Build your dashboard</h2>
              </div>
              <div className="flex items-center gap-2">
                {/* Layout mode switcher */}
                <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
                  {(["grid", "free", "smart"] as LayoutMode[]).map((m, i) => (
                    <button
                      key={m}
                      onClick={() => applyLayout(m)}
                      className={`px-3 py-1.5 rounded-md text-xs transition-all font-medium ${
                        layout === m
                          ? "bg-green-500/20 text-green-300 border border-green-500/30"
                          : "text-white/30 hover:text-white/60"
                      }`}
                    >
                      {["Grid snap", "Free form", "Smart"][i]}
                    </button>
                  ))}
                </div>
                {/* Add widget */}
                <div className="relative">
                  <button
                    onClick={() => setShowLibrary(p => !p)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/50 hover:text-white/80 transition-all"
                  >
                    <Plus className="w-3 h-3"/> Add widget
                  </button>
                  <AnimatePresence>
                    {showLibrary && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="absolute right-0 top-full mt-1 z-30 bg-[#151515] border border-white/10 rounded-xl p-3 w-44 shadow-2xl"
                      >
                        {(["tasks","habits","timer","progress","motivation","stats","calendar","focus","music","weather","notes","goals"] as WidgetType[]).map(t => (
                          <button key={t} onClick={() => addWidget(t)}
                            className="w-full px-2 py-1.5 text-left text-xs text-white/40 hover:text-white/80 hover:bg-white/5 rounded-lg transition-colors capitalize flex items-center gap-2">
                            <div className="w-1 h-1 rounded-full bg-green-400/60"/>
                            {t}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Canvas */}
            <div
              ref={canvasRef}
              className="relative rounded-2xl border border-white/[0.06] bg-[#0d0d0d] overflow-hidden shadow-2xl"
              style={{ width: "100%", height: "520px" }}
            >
              {/* Subtle grid lines */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.04]">
                {Array.from({length: COLS + 1}).map((_,i) => (
                  <line key={`v${i}`} x1={`${(i/COLS)*100}%`} y1="0" x2={`${(i/COLS)*100}%`} y2="100%" stroke="white" strokeWidth="0.5"/>
                ))}
                {Array.from({length: ROWS + 1}).map((_,i) => (
                  <line key={`h${i}`} x1="0" y1={`${(i/ROWS)*100}%`} x2="100%" y2={`${(i/ROWS)*100}%`} stroke="white" strokeWidth="0.5"/>
                ))}
              </svg>

              {/* Ghost drop zone */}
              {dragging && ghostCell && (
                <div
                  className={`absolute rounded-xl border-2 transition-colors pointer-events-none z-10 ${
                    ghostCell.valid || layout === "free"
                      ? "border-green-400/50 bg-green-400/5"
                      : "border-red-400/50 bg-red-400/5"
                  }`}
                  style={{
                    left:   `${(ghostCell.col / COLS) * 100}%`,
                    top:    `${(ghostCell.row / ROWS) * 100}%`,
                    width:  `${(SIZE_CELLS[widgets.find(w=>w.id===dragging)?.size ?? "medium"].cw / COLS) * 100}%`,
                    height: `${(SIZE_CELLS[widgets.find(w=>w.id===dragging)?.size ?? "medium"].ch / ROWS) * 100}%`,
                  }}
                />
              )}

              {/* Widgets */}
              {widgets.map(widget => {
                const { cw, ch } = SIZE_CELLS[widget.size];
                const isDragging = dragging === widget.id;
                // In free mode, dragged widget follows mouse precisely
                const left = isDragging && layout !== "grid"
                  ? dragPos.x
                  : `${(widget.col / COLS) * 100}%`;
                const top = isDragging && layout !== "grid"
                  ? dragPos.y
                  : `${(widget.row / ROWS) * 100}%`;

                return (
                  <motion.div
                    key={widget.id}
                    className={`absolute select-none ${isDragging ? "z-20" : "z-10"}`}
                    style={{
                      left: isDragging && layout !== "grid" ? dragPos.x : `${(widget.col / COLS) * 100}%`,
                      top:  isDragging && layout !== "grid" ? dragPos.y : `${(widget.row / ROWS) * 100}%`,
                      width:  `${(cw / COLS) * 100}%`,
                      height: `${(ch / ROWS) * 100}%`,
                      padding: "3px",
                    }}
                    animate={isDragging ? { scale: 1.03 } : { scale: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  >
                    <div
                      className={`w-full h-full rounded-xl border bg-[#111] flex flex-col overflow-hidden transition-colors ${
                        isDragging
                          ? "border-green-400/40 shadow-lg shadow-green-400/10"
                          : "border-white/[0.07] hover:border-white/[0.14]"
                      }`}
                    >
                      {/* Widget header */}
                      <div
                        onMouseDown={(e) => handleDragStart(e, widget.id)}
                        className="flex items-center justify-between px-3 pt-2 pb-1 cursor-grab active:cursor-grabbing flex-shrink-0"
                      >
                        <div className="flex items-center gap-1.5">
                          <GripVertical className="w-2.5 h-2.5 text-white/20 hover:text-white/40 transition-colors"/>
                          <span className="text-[10px] font-medium text-white/40 uppercase tracking-widest truncate">
                            {widget.title}
                          </span>
                        </div>
                        <div className="flex gap-0.5">
                          <button
                            onMouseDown={e => e.stopPropagation()}
                            onClick={() => setEditingId(editingId === widget.id ? null : widget.id)}
                            className="p-1 hover:bg-white/10 rounded transition-colors"
                          >
                            <Settings className="w-2.5 h-2.5 text-white/20 hover:text-white/50 transition-colors"/>
                          </button>
                          <button
                            onMouseDown={e => e.stopPropagation()}
                            onClick={() => removeWidget(widget.id)}
                            className="p-1 hover:bg-red-500/10 rounded transition-colors"
                          >
                            <Trash2 className="w-2.5 h-2.5 text-white/20 hover:text-red-400 transition-colors"/>
                          </button>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 px-3 pb-3 min-h-0">
                        <WidgetContent widget={widget}/>
                      </div>

                      {/* Edit overlay */}
                      <AnimatePresence>
                        {editingId === widget.id && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-[#0d0d0d]/95 rounded-xl p-4 flex flex-col items-center justify-center gap-3 backdrop-blur-sm z-20"
                            onMouseDown={e => e.stopPropagation()}
                          >
                            <Settings className="w-4 h-4 text-white/40"/>
                            <input
                              type="text" value={widget.title}
                              onChange={e => setWidgets(prev => prev.map(w => w.id===widget.id ? {...w, title: e.target.value} : w))}
                              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-center text-white/70 focus:ring-1 focus:ring-green-500 outline-none"
                              placeholder="Widget title"
                            />
                            <select
                              value={widget.size}
                              onChange={e => setWidgets(prev => prev.map(w => w.id===widget.id ? {...w, size: e.target.value as WidgetSize} : w))}
                              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-center text-white/70 focus:ring-1 focus:ring-green-500 outline-none"
                            >
                              <option value="small">Small (2×2)</option>
                              <option value="medium">Medium (3×3)</option>
                              <option value="large">Large (4×4)</option>
                              <option value="wide">Wide (6×2)</option>
                              <option value="tall">Tall (2×5)</option>
                            </select>
                            <button onClick={() => setEditingId(null)}
                              className="px-4 py-1.5 bg-green-500/20 border border-green-500/30 rounded-full text-[10px] text-green-300 transition-colors hover:bg-green-500/30">
                              Done
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}

              {/* Mode badge */}
              <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/60 border border-white/10 rounded-full text-[10px] text-white/30 flex items-center gap-1.5 pointer-events-none">
                <div className="w-1 h-1 rounded-full bg-green-400"/>
                {layout === "grid" ? "Grid snap — widgets lock to grid" : layout === "free" ? "Free form — place anywhere" : "Smart layout — auto arranged"}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap justify-center gap-5 mt-4 text-[10px] text-white/25">
              {legendItems.map(({ Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <Icon className="w-3 h-3"/>
                  {label}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── SCENE 5 — Stats / CTA (88–100% scroll) ──────────────────────────── */}
      <div className="relative z-10 py-32 border-t border-white/[0.05]">
        <motion.div style={{ opacity: ctaOpacity, y: ctaY }} className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-24">
            {[
              { val: "10K+", label: "Active users",    icon: Users },
              { val: "1M+",  label: "Tasks completed", icon: CheckCircle },
              { val: "95%",  label: "Success rate",    icon: TrendingUp },
              { val: "4.9★", label: "User rating",     icon: Star },
            ].map(({ val, label, icon: Icon }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-light text-white mb-1">{val}</div>
                <div className="text-[10px] text-white/30 uppercase tracking-widest flex items-center justify-center gap-1">
                  <Icon className="w-3 h-3 text-green-400/60"/>{label}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Ready to take control?
            </h2>
            <p className="text-white/30 mb-8 max-w-md mx-auto">
              Join thousands building their second brain — free forever, no credit card required.
            </p>
            <button
              onClick={() => setShowAuth(true)}
              className="px-10 py-4 bg-green-500 hover:bg-green-400 text-black font-semibold rounded-xl transition-all text-sm shadow-lg shadow-green-500/20 flex items-center gap-2 mx-auto"
            >
              Start for free <ChevronRight className="w-4 h-4"/>
            </button>
          </div>
        </motion.div>

        {/* Footer */}
        <div className="max-w-5xl mx-auto px-6 mt-20 pt-8 border-t border-white/[0.05] flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Rocket className="w-2.5 h-2.5 text-green-400"/>
            </div>
            <span className="text-xs text-white/20">Life OS</span>
          </div>
          <span className="text-[10px] text-white/15">© 2026. Built for people who ship.</span>
        </div>
      </div>

      {/* ── Auth modal ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showAuth && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center px-4"
            onClick={() => setShowAuth(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="relative bg-[#111] border border-white/10 rounded-2xl p-8 max-w-sm w-full shadow-2xl"
            >
              <button onClick={() => setShowAuth(false)}
                className="absolute top-4 right-4 text-white/30 hover:text-white/60 transition-colors">
                <X className="w-4 h-4"/>
              </button>
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold mb-1">{isLogin ? "Welcome back" : "Create account"}</h2>
                <p className="text-white/30 text-xs">{isLogin ? "Sign in to continue" : "Free forever, no card needed"}</p>
              </div>
              <form onSubmit={handleSubmit} className="space-y-3">
                {!isLogin && (
                  <input type="text" value={name} onChange={e=>setName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:ring-1 focus:ring-green-500 focus:outline-none placeholder-white/20"
                    placeholder="Your name"/>
                )}
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:ring-1 focus:ring-green-500 focus:outline-none placeholder-white/20"
                  placeholder="you@example.com"/>
                <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:ring-1 focus:ring-green-500 focus:outline-none placeholder-white/20"
                  placeholder="••••••••"/>
                <button type="submit" disabled={loading}
                  className="w-full py-2.5 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-semibold rounded-lg text-sm transition-all">
                  {loading ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
                </button>
              </form>
              <div className="mt-4 text-center">
                <button onClick={() => setIsLogin(!isLogin)} className="text-xs text-white/30 hover:text-white/60 transition-colors">
                  {isLogin ? "No account? Sign up free" : "Already have an account? Sign in"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}