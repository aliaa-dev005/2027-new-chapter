import React, {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {
  BookMarked,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  ImagePlus,
  Lightbulb,
  Link2,
  ListChecks,
  Loader2,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppState,
  CoachMessage,
  CoachNotebook,
  LinkedTool,
  MealEntry,
  NotebookLink,
  NotebookSource,
  PassportStamp,
  StudyLogEntry,
  StudyTask,
  ThemeWorld,
} from '../types';
import {getCopy} from '../i18n';
import {getUserProfessions} from '../utils/dreamEmojis';
import {apiFetch} from '../utils/apiKeys';
import {TrainersGuideModal} from './TrainersGuideModal';

interface CoacherViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  restMode: boolean;
  onAppendMessage: (coachId: string, msg: Omit<CoachMessage, 'id' | 'timestamp'>) => void;
  onAddMeals: (meals: Omit<MealEntry, 'id'>[]) => void;
  onReplaceMeals: (dateISO: string, meals: Omit<MealEntry, 'id'>[]) => void;
  onDeleteMeal: (id: string) => void;
  onUpdateNutritionGoals: (calorieGoal: number, proteinGoal: number) => void;
  onAddCustomCoach: (coach: Omit<CoachNotebook, 'id' | 'messages'>) => string;
  onUpdateCoachInstruction: (coachId: string, systemInstruction: string) => void;
  onUpdateChecklist: (tasks: StudyTask[]) => void;
  onAddNotebookLink: (link: Omit<NotebookLink, 'id'>) => void;
  onDeleteNotebookLink: (id: string) => void;
  onAddNotebookSource: (source: Omit<NotebookSource, 'id' | 'createdAt'>) => void;
  onUpdateNotebookSource: (id: string, patch: {title?: string; content?: string}) => void;
  onDeleteNotebookSource: (id: string) => void;
  onAddLinkedTool: (coachId: string, tool: Omit<LinkedTool, 'id'>) => void;
  onDeleteLinkedTool: (coachId: string, toolId: string) => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
  onOpenStudyCorner?: () => void;
}

function safeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

async function fileToBase64(file: File): Promise<{base64: string; mimeType: string; preview: string}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const preview = String(reader.result || '');
      const base64 = preview.includes(',') ? preview.split(',')[1] : preview;
      resolve({base64, mimeType: file.type || 'image/jpeg', preview});
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

const TOOL_PRESETS: Array<{name: string; url: string; emoji: string}> = [
  {name: 'NotebookLM', url: 'https://notebooklm.google.com', emoji: '📓'},
  {name: 'Google Drive', url: 'https://drive.google.com', emoji: '📁'},
  {name: 'Forest', url: 'https://www.forestapp.cc', emoji: '🌲'},
  {name: 'Duolingo', url: 'https://www.duolingo.com', emoji: '🦉'},
  {name: 'Lilo', url: 'https://www.google.com/search?q=Lilo+language+app', emoji: '💬'},
  {name: 'MyFitnessPal', url: 'https://www.myfitnesspal.com', emoji: '🔥'},
];

export const CoacherView: React.FC<CoacherViewProps> = ({
  state,
  theme,
  todayISO,
  restMode,
  onAppendMessage,
  onAddMeals,
  onReplaceMeals,
  onDeleteMeal,
  onUpdateNutritionGoals,
  onAddCustomCoach,
  onUpdateCoachInstruction,
  onUpdateChecklist,
  onAddNotebookLink,
  onDeleteNotebookLink,
  onAddNotebookSource,
  onUpdateNotebookSource,
  onDeleteNotebookSource,
  onAddLinkedTool,
  onDeleteLinkedTool,
  onTranscribeAudio,
  onOpenStudyCorner,
}) => {
  const c = getCopy(state.language, state.gender, state.userName);
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const onPrimary = theme.onPrimary;
  // Slightly deeper label accent for text placed directly on light glass with Sunny Yellow
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [activeId, setActiveId] = useState(state.coaches[0]?.id || 'coach-study');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');

  // Custom coach builder & visual guide modal
  const [showBuilder, setShowBuilder] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('🤖');
  const [newPrompt, setNewPrompt] = useState('');

  // Linked tools modal
  const [showToolModal, setShowToolModal] = useState(false);
  const [toolName, setToolName] = useState('');
  const [toolUrl, setToolUrl] = useState('');
  const [toolEmoji, setToolEmoji] = useState('🔗');
  const [toolError, setToolError] = useState('');

  // Study Coach: NotebookLM drawer & summary import modal
  const [nlmOpen, setNlmOpen] = useState(true);
  const [nlmSubject, setNlmSubject] = useState('');
  const [nlmTitle, setNlmTitle] = useState('');
  const [nlmUrl, setNlmUrl] = useState('');
  const [nlmLinkError, setNlmLinkError] = useState('');

  const [showImportModal, setShowImportModal] = useState(false);
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceContent, setSourceContent] = useState('');
  const [alsoExtractGoals, setAlsoExtractGoals] = useState(true);
  const [extractingGoalsId, setExtractingGoalsId] = useState<string | null>(null);
  const [studyFeedback, setStudyFeedback] = useState('');

  // Nutrition Coach: inline goal editor & screenshot/text sync modal
  const [editingGoals, setEditingGoals] = useState(false);
  const [calDraft, setCalDraft] = useState(String(state.dailyCalorieGoal || 1850));
  const [protDraft, setProtDraft] = useState(String(state.dailyProteinGoal || 100));

  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncText, setSyncText] = useState('');
  const [syncImageFile, setSyncImageFile] = useState<{base64: string; mimeType: string; preview: string} | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState('');
  const syncFileRef = useRef<HTMLInputElement | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const activeCoach = state.coaches.find((ch) => ch.id === activeId) ?? state.coaches[0];
  const todayMeals = state.meals.filter((m) => m.date === todayISO);
  const totalCalories = todayMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + m.protein, 0);
  const totalCarbs = todayMeals.reduce((sum, m) => sum + m.carbs, 0);
  const totalFat = todayMeals.reduce((sum, m) => sum + m.fat, 0);
  const calPct = Math.min(100, Math.round((totalCalories / Math.max(1, state.dailyCalorieGoal)) * 100));
  const protPct = Math.min(100, Math.round((totalProtein / Math.max(1, state.dailyProteinGoal || 100)) * 100));

  const buildNotebookContext = () => {
    if (state.notebookSources.length === 0) return '';
    return state.notebookSources
      .slice(0, 5)
      .map((s) => `### ${s.title}\n${s.content.slice(0, 2000)}`)
      .join('\n\n');
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || !activeCoach || sending) return;
    setInput('');
    setError('');
    onAppendMessage(activeCoach.id, {role: 'user', content: text});
    setSending(true);
    try {
      const history = [
        ...activeCoach.messages.map((m) => ({role: m.role, content: m.content})),
        {role: 'user' as const, content: text},
      ];
      const res = await apiFetch('/api/coach/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          coachType: activeCoach.type,
          coachName: isAr ? activeCoach.nameAr : activeCoach.nameEn,
          customInstruction: activeCoach.systemInstruction || '',
          notebookContext: activeCoach.type === 'study' ? buildNotebookContext() : '',
          messages: history,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
          professions: getUserProfessions(state),
          restMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Coach could not reply.');

      const extractedMeals: Omit<MealEntry, 'id'>[] = Array.isArray(data.meals)
        ? data.meals.map((m: Omit<MealEntry, 'id' | 'date'>) => ({
            ...m,
            date: todayISO,
          }))
        : [];
      if (extractedMeals.length > 0) {
        if (data.syncMode === 'replace_total') {
          onReplaceMeals(todayISO, extractedMeals);
        } else {
          onAddMeals(extractedMeals);
        }
      }

      onAppendMessage(activeCoach.id, {
        role: 'assistant',
        content: data.reply || '...',
        mealsLogged: extractedMeals.map((m, i) => ({...m, id: `preview-${i}`})),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error contacting coach.');
    } finally {
      setSending(false);
    }
  };

  const toggleMic = async () => {
    if (recording) {
      mediaRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, {type: rec.mimeType || 'audio/webm'});
        setSending(true);
        try {
          const text = await onTranscribeAudio(blob);
          if (text) await sendMessage(text);
        } finally {
          setSending(false);
        }
      };
      mediaRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      // Mic declined
    }
  };

  const createCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPrompt.trim()) return;
    const id = onAddCustomCoach({
      type: 'custom',
      nameAr: newName.trim(),
      nameEn: newName.trim(),
      subtitleAr: 'كوتش مخصص بتعليماتك الخاصة',
      subtitleEn: 'Custom coach with your instructions',
      emoji: newEmoji,
      systemInstruction: newPrompt.trim(),
      linkedTools: [],
    });
    setActiveId(id);
    setNewName('');
    setNewPrompt('');
    setShowBuilder(false);
  };

  const handleSaveTool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCoach) return;
    const cleanUrl = safeHttpUrl(toolUrl);
    if (!toolName.trim() || !cleanUrl) {
      setToolError(isAr ? 'اكتب اسم الأداة ورابط صحيح (https://...)' : 'Enter a name and valid http/https URL.');
      return;
    }
    onAddLinkedTool(activeCoach.id, {
      name: toolName.trim(),
      url: cleanUrl,
      emoji: toolEmoji.trim() || '🔗',
    });
    setToolName('');
    setToolUrl('');
    setToolEmoji('🔗');
    setToolError('');
    setShowToolModal(false);
  };

  const handleAddNlmLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = safeHttpUrl(nlmUrl);
    if (!nlmSubject.trim() || !cleanUrl) {
      setNlmLinkError(isAr ? 'أدخل اسم المادة ورابط NotebookLM صحيح.' : 'Enter subject name and valid URL.');
      return;
    }
    onAddNotebookLink({
      subject: nlmSubject.trim(),
      title: nlmTitle.trim() || nlmSubject.trim(),
      url: cleanUrl,
    });
    setNlmSubject('');
    setNlmTitle('');
    setNlmUrl('');
    setNlmLinkError('');
  };

  const extractGoalsFromNotes = async (sourceId: string, title: string, content: string) => {
    setExtractingGoalsId(sourceId);
    setStudyFeedback('');
    try {
      const res = await apiFetch('/api/coach/extract-study-goals', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title,
          content,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not extract study goals.');
      const tasks: string[] = Array.isArray(data.tasks) ? data.tasks.filter(Boolean) : [];
      if (tasks.length > 0) {
        const stamped = tasks.map((t, i) => ({
          id: `st-nlm-${Date.now()}-${i}`,
          text: String(t).trim(),
          done: false,
        }));
        onUpdateChecklist([...stamped, ...state.studyChecklist]);
        setStudyFeedback(
          isAr
            ? `✨ تمت إضافة ${tasks.length} أهداف جلسة جديدة لركن المذاكرة!`
            : `✨ Added ${tasks.length} session goals to the Study Corner!`
        );
      }
    } catch (err) {
      setStudyFeedback(err instanceof Error ? err.message : 'Failed to extract goals.');
    } finally {
      setExtractingGoalsId(null);
    }
  };

  const handleImportSource = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sourceTitle.trim() || (isAr ? 'ملخص NotebookLM' : 'NotebookLM Summary');
    const content = sourceContent.trim();
    if (!content) return;
    onAddNotebookSource({title, content});
    setShowImportModal(false);
    setSourceTitle('');
    setSourceContent('');
    setStudyFeedback(
      isAr
        ? '✅ تم حفظ الملخص! كوتش الدراسة جاهز يشرح أو يختبرك فيه.'
        : '✅ Notes saved! Study Coach now uses them as context.'
    );
    if (alsoExtractGoals) {
      await extractGoalsFromNotes('import-now', title, content);
    }
  };

  const handleSaveNutritionGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const cal = Math.max(500, Math.min(10000, Math.round(Number(calDraft) || 1850)));
    const prot = Math.max(20, Math.min(500, Math.round(Number(protDraft) || 100)));
    onUpdateNutritionGoals(cal, prot);
    setEditingGoals(false);
  };

  const handleSyncImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const converted = await fileToBase64(file);
      setSyncImageFile(converted);
      setSyncError('');
    } catch {
      setSyncError(isAr ? (state.arabicTone === 'msa' ? 'تعذر قراءة الصورة.' : 'معرفتش أقرا الصورة دي، جرّب صورة أوضح.') : 'Could not read image.');
    }
  };

  const handleRunNutritionSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!syncImageFile && !syncText.trim()) {
      setSyncError(
        isAr
          ? 'ارفع سكرين شوت أو الصق ملخص السعرات من التطبيق.'
          : 'Upload a screenshot or paste a summary from your calorie app.'
      );
      return;
    }
    setSyncLoading(true);
    setSyncError('');
    try {
      const res = await apiFetch('/api/nutrition/extract-screenshot', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          imageBase64: syncImageFile?.base64,
          mimeType: syncImageFile?.mimeType,
          textSummary: syncText.trim(),
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sync extraction failed.');
      const extracted: Omit<MealEntry, 'id'>[] = Array.isArray(data.meals)
        ? data.meals.map((m: Omit<MealEntry, 'id' | 'date'>) => ({
            name: m.name || data.appName || 'Synced Log',
            calories: Math.max(0, Math.round(Number(m.calories) || 0)),
            protein: Math.max(0, Math.round(Number(m.protein) || 0)),
            carbs: Math.max(0, Math.round(Number(m.carbs) || 0)),
            fat: Math.max(0, Math.round(Number(m.fat) || 0)),
            date: todayISO,
          }))
        : [];
      if (extracted.length === 0) {
        setSyncError(
          isAr ? 'ملقيتش أرقام واضحة للسعرات، جرب صورة أو نص أوضح.' : 'No clear calorie numbers found. Try a clearer image or text.'
        );
        return;
      }
      if (data.mode === 'replace_total') {
        onReplaceMeals(todayISO, extracted);
      } else {
        onAddMeals(extracted);
      }
      if (activeCoach) {
        onAppendMessage(activeCoach.id, {
          role: 'assistant',
          content:
            data.summary ||
            (isAr
              ? `تمت المزامنة من ${data.appName || 'تطبيق السعرات'} بنجاح!`
              : `Synced from ${data.appName || 'your calorie app'}!`),
          mealsLogged: extracted.map((m, i) => ({...m, id: `sync-${i}`})),
        });
      }
      setShowSyncModal(false);
      setSyncText('');
      setSyncImageFile(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncLoading(false);
    }
  };

  const linkedTools = activeCoach?.linkedTools || [];

  return (
    <div className="space-y-6 pb-28">
      {/* Header & Coach Tabs */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">{c.coacherTitle}</h1>
            <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
              {c.coacherSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="min-h-[42px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                color: labelAccent,
                border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
              }}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>
                {isAr
                  ? 'إزاي أربط الـ AI والأدوات بالمدربين؟ 💡'
                  : 'How to Connect AI & Tools? 💡'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowBuilder(true)}
              className="min-h-[42px] px-4 rounded-2xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {c.newCoach}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {state.coaches.map((coach) => {
            const active = coach.id === activeCoach?.id;
            return (
              <button
                key={coach.id}
                type="button"
                onClick={() => {
                  setActiveId(coach.id);
                  setError('');
                  setStudyFeedback('');
                }}
                className="min-h-[44px] px-4 rounded-2xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                  color: active ? onPrimary : 'var(--theme-ink)',
                  boxShadow: active ? `0 6px 18px rgba(${theme.primaryRgb}, 0.34)` : 'none',
                }}
              >
                <span>{coach.emoji}</span>
                <span>{isAr ? coach.nameAr : coach.nameEn}</span>
              </button>
            );
          })}
        </div>

        {/* Universal "My Linked Apps / أدواتي المرتبطة" Bar per Coach */}
        {activeCoach && (
          <div className="pt-3 border-t flex flex-wrap items-center gap-2" style={{borderColor: 'var(--theme-hairline)'}}>
            <div className="flex items-center gap-1.5 text-xs font-semibold me-1" style={{color: 'var(--theme-muted)'}}>
              <Link2 className="w-3.5 h-3.5" style={{color: labelAccent}} />
              <span>{isAr ? 'أدواتي المرتبطة:' : 'My Linked Apps:'}</span>
            </div>

            {linkedTools.map((tool) => {
              const safeUrl = safeHttpUrl(tool.url);
              if (!safeUrl) return null;
              return (
                <div
                  key={tool.id}
                  className="inline-flex items-center rounded-xl text-xs font-medium overflow-hidden transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: 'var(--theme-glass-strong)',
                    border: `1.5px solid var(--theme-border)`,
                  }}
                >
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 hover:opacity-85"
                    style={{color: 'var(--theme-ink)'}}
                  >
                    <span>{tool.emoji}</span>
                    <span>{tool.name}</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onDeleteLinkedTool(activeCoach.id, tool.id)}
                    className="px-1.5 py-1.5 opacity-45 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    aria-label={`Remove ${tool.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setToolError('');
                setShowToolModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: labelAccent,
                border: `1px dashed ${theme.primary}`,
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'أداة' : 'Add App'}</span>
            </button>
          </div>
        )}
      </section>

      {/* Study Coach + Google NotebookLM Integration */}
      {activeCoach?.type === 'study' && (
        <>
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setNlmOpen((v) => !v)}
                className="flex items-center gap-2.5 text-start cursor-pointer"
              >
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{backgroundColor: theme.primary, color: onPrimary}}
                >
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold flex items-center gap-2">
                    <span>{isAr ? 'مصادر وروابط المذاكرة (NotebookLM)' : 'Study Sources & NotebookLM Links'}</span>
                    {nlmOpen ? <ChevronUp className="w-4 h-4 opacity-60" /> : <ChevronDown className="w-4 h-4 opacity-60" />}
                  </h2>
                  <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? `${state.notebookLinks.length} روابط · ${state.notebookSources.length} ملخصات محفوظة كسياق للكوتش`
                      : `${state.notebookLinks.length} links · ${state.notebookSources.length} notes saved as coach context`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="min-h-[40px] px-4 rounded-2xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{isAr ? 'استيراد ملخص من NotebookLM' : 'Import NotebookLM Summary'}</span>
              </button>
            </div>

            {studyFeedback && (
              <div
                className="rounded-2xl px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                <span>{studyFeedback}</span>
                <button type="button" onClick={() => setStudyFeedback('')} className="opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <AnimatePresence initial={false}>
              {nlmOpen && (
                <motion.div
                  initial={{opacity: 0, height: 0}}
                  animate={{opacity: 1, height: 'auto'}}
                  exit={{opacity: 0, height: 0}}
                  className="overflow-hidden space-y-5"
                >
                  {/* Saved NotebookLM Links */}
                  <div className="space-y-2.5 pt-1">
                    {state.notebookLinks.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {state.notebookLinks.map((link) => {
                          const safeUrl = safeHttpUrl(link.url);
                          return (
                            <div
                              key={link.id}
                              className="rounded-2xl p-3 flex items-center justify-between gap-2"
                              style={{backgroundColor: 'var(--theme-soft)'}}
                            >
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wide" style={{color: labelAccent}}>
                                  {link.subject}
                                </div>
                                <div className="text-sm font-semibold truncate">{link.title}</div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {safeUrl && (
                                  <a
                                    href={safeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[34px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1"
                                    style={{backgroundColor: theme.primary, color: onPrimary}}
                                  >
                                    <span>{isAr ? 'فتح' : 'Open'}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDeleteNotebookLink(link.id)}
                                  className="p-2 opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                                  aria-label="Delete link"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <form onSubmit={handleAddNlmLink} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={nlmSubject}
                        onChange={(e) => setNlmSubject(e.target.value)}
                        placeholder={isAr ? 'المادة (مثلاً: أحياء)' : 'Subject (e.g., Biology)'}
                        className="sm:col-span-3 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                      />
                      <input
                        type="text"
                        value={nlmTitle}
                        onChange={(e) => setNlmTitle(e.target.value)}
                        placeholder={isAr ? 'عنوان الدفتر' : 'Notebook title'}
                        className="sm:col-span-3 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                      />
                      <input
                        type="text"
                        value={nlmUrl}
                        onChange={(e) => setNlmUrl(e.target.value)}
                        placeholder="https://notebooklm.google.com/..."
                        dir="ltr"
                        className="sm:col-span-4 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                      />
                      <button
                        type="submit"
                        className="sm:col-span-2 min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        style={{backgroundColor: theme.primary, color: onPrimary}}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حفظ' : 'Save'}</span>
                      </button>
                    </form>
                    {nlmLinkError && <p className="text-[11px] text-rose-500">{nlmLinkError}</p>}
                  </div>

                  {/* Imported NotebookLM Notes / Context Cards */}
                  {state.notebookSources.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
                      <div className="text-xs font-bold" style={{color: 'var(--theme-muted)'}}>
                        {isAr ? 'الملخصات المستوردة (نشطة في ذاكرة الكوتش)' : 'Imported Notes (Active in Coach Context)'}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {state.notebookSources.map((src) => (
                          <div
                            key={src.id}
                            className="rounded-2xl p-3.5 space-y-2.5"
                            style={{
                              backgroundColor: 'var(--theme-glass-strong)',
                              border: `1.5px solid var(--theme-border)`,
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0 space-y-1.5">
                                <input
                                  type="text"
                                  value={src.title}
                                  onChange={(e) =>
                                    onUpdateNotebookSource(src.id, {title: e.target.value})
                                  }
                                  placeholder={isAr ? 'عنوان الملخص...' : 'Note title...'}
                                  className="w-full bg-transparent text-sm font-bold outline-none rounded-lg px-1.5 py-0.5 focus:bg-black/5 dark:focus:bg-white/10"
                                />
                                <textarea
                                  rows={2}
                                  value={src.content}
                                  onChange={(e) => {
                                    e.target.style.height = 'auto';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                    onUpdateNotebookSource(src.id, {content: e.target.value});
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.height = 'auto';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                  }}
                                  placeholder={isAr ? 'محتوى الملخص...' : 'Note content...'}
                                  className="w-full bg-transparent text-xs leading-relaxed outline-none resize-none rounded-lg px-1.5 py-1 focus:bg-black/5 dark:focus:bg-white/10"
                                  style={{color: 'var(--theme-muted)'}}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteNotebookSource(src.id)}
                                className="p-1.5 opacity-50 hover:opacity-100 hover:text-rose-500 shrink-0 cursor-pointer"
                                aria-label="Delete note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  sendMessage(
                                    isAr
                                      ? `اختبرني في 4 أسئلة ذكية من ملخص "${src.title}" وخليها تفاعلية.`
                                      : `Quiz me with 4 short interactive questions from my "${src.title}" notes.`
                                  )
                                }
                                className="min-h-[32px] px-3 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                style={{backgroundColor: theme.primary, color: onPrimary}}
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>{isAr ? (isF ? 'اختبرني فيه' : 'اختبرني فيه') : 'Quiz me'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={extractingGoalsId === src.id}
                                onClick={() => extractGoalsFromNotes(src.id, src.title, src.content)}
                                className="min-h-[32px] px-3 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                              >
                                {extractingGoalsId === src.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <ListChecks className="w-3 h-3" />
                                )}
                                <span>{isAr ? 'حوّل لأهداف جلسة' : 'Turn into goals'}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {onOpenStudyCorner && (
            <section
              className="glass-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
              style={{border: `1px solid rgba(${theme.primaryRgb}, 0.25)`}}
            >
              <div className="space-y-0.5">
                <h3 className="font-display text-sm sm:text-base font-bold flex items-center gap-2">
                  <span aria-hidden="true">✈️</span>
                  <span>{isAr ? 'ركن المذاكرة بقى في تبويب لوحده!' : 'Study Corner has its own tab!'}</span>
                </h3>
                <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'افتح خريطة الطيران، فليب كلوك، وعدادات ساعات المذاكرة بسهولة من القائمة الجانبية أو من هنا.'
                    : 'Open Flight Map, Flip Clock, and custom study counters right from the sidebar or here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenStudyCorner}
                className="min-h-[40px] px-4 rounded-2xl text-xs font-bold theme-btn-primary cursor-pointer"
              >
                {isAr ? 'افتح ركن المذاكرة ✨' : 'Open Study Corner ✨'}
              </button>
            </section>
          )}
        </>
      )}

      {/* Daily Nutrition & Calorie App Sync Dashboard */}
      {activeCoach?.type === 'nutrition' && (
        <section className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold">{c.nutritionLog}</h2>
              <p className="text-[11px] mt-0.5" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'زامن من MyFitnessPal / Lose It / Yazio بالصوت أو النص أو السكرين شوت'
                  : 'Sync from MyFitnessPal / Lose It / Yazio via voice, text, or screenshot'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCalDraft(String(state.dailyCalorieGoal || 1850));
                  setProtDraft(String(state.dailyProteinGoal || 100));
                  setEditingGoals((v) => !v);
                }}
                className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعديل الأهداف' : 'Edit Goals'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSyncError('');
                  setShowSyncModal(true);
                }}
                className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'مزامنة من التطبيق' : 'Sync App / Screenshot'}</span>
              </button>
            </div>
          </div>

          <AnimatePresence>
            {editingGoals && (
              <motion.form
                initial={{opacity: 0, height: 0}}
                animate={{opacity: 1, height: 'auto'}}
                exit={{opacity: 0, height: 0}}
                onSubmit={handleSaveNutritionGoals}
                className="overflow-hidden rounded-2xl p-3.5 flex flex-wrap items-end gap-3"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <label className="text-xs space-y-1 flex-1 min-w-[120px]">
                  <span className="font-semibold block">{isAr ? 'هدف السعرات اليومي' : 'Daily Calories Goal'}</span>
                  <input
                    type="number"
                    min={500}
                    max={10000}
                    value={calDraft}
                    onChange={(e) => setCalDraft(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl px-3 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                </label>
                <label className="text-xs space-y-1 flex-1 min-w-[120px]">
                  <span className="font-semibold block">{isAr ? 'هدف البروتين (جم)' : 'Daily Protein Goal (g)'}</span>
                  <input
                    type="number"
                    min={20}
                    max={500}
                    value={protDraft}
                    onChange={(e) => setProtDraft(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl px-3 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl text-xs font-semibold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Dual Bold Progress Bars: Calories & Protein */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs font-semibold">
                <span>🔥 {isAr ? 'السعرات الحرارية' : 'Calories'}</span>
                <span className="tabular-nums font-bold" style={{color: labelAccent}}>
                  {totalCalories} / {state.dailyCalorieGoal} {c.calories} ({calPct}%)
                </span>
              </div>
              <div className="h-3 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${calPct}%`,
                    background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs font-semibold">
                <span>💪 {c.protein}</span>
                <span className="tabular-nums font-bold" style={{color: labelAccent}}>
                  {totalProtein}g / {state.dailyProteinGoal || 100}g ({protPct}%)
                </span>
              </div>
              <div className="h-3 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${protPct}%`,
                    backgroundColor: theme.secondary,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              {label: c.protein, value: `${totalProtein}g`},
              {label: c.carbs, value: `${totalCarbs}g`},
              {label: c.fat, value: `${totalFat}g`},
            ].map((macro) => (
              <div key={macro.label} className="rounded-2xl p-3" style={{backgroundColor: 'var(--theme-soft)'}}>
                <div className="text-base font-bold tabular-nums">{macro.value}</div>
                <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>{macro.label}</div>
              </div>
            ))}
          </div>

          {/* Quick Text Sync Prompt Chip */}
          <button
            type="button"
            onClick={() => setInput('MyFitnessPal total: 1400 kcal, 90g protein')}
            className="w-full text-start rounded-2xl px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-opacity hover:opacity-90"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          >
            <span>
              <strong style={{color: labelAccent}}>{isAr ? 'مزامنة سريعة:' : 'Quick sync:'}</strong>{' '}
              <span dir="ltr">"MyFitnessPal total: 1400 kcal, 90g protein"</span>
            </span>
            <span className="text-[11px] font-semibold" style={{color: labelAccent}}>
              {isAr ? 'جرّب الآن ←' : 'Try it →'}
            </span>
          </button>

          {todayMeals.length > 0 && (
            <ul className="divide-y" style={{borderColor: 'var(--theme-hairline)'}}>
              {todayMeals.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{m.name}</div>
                    <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                      {m.calories} {c.calories} · P {m.protein}g · C {m.carbs}g · F {m.fat}g
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMeal(m.id)}
                    className="p-2 opacity-55 hover:opacity-100 cursor-pointer"
                    aria-label="Delete meal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Persistent Coach Chat Notebook */}
      {activeCoach && (
        <section className="glass-card rounded-3xl p-5 space-y-4">
          <div className="space-y-2">
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <span>{activeCoach.emoji}</span>
                <span>{isAr ? activeCoach.nameAr : activeCoach.nameEn}</span>
              </h2>
              <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                {isAr ? activeCoach.subtitleAr : activeCoach.subtitleEn}
              </p>
            </div>
            {(activeCoach.type === 'custom' || (activeCoach.systemInstruction || '').trim().length > 0) && (
              <div
                className="rounded-2xl px-3 py-2 space-y-1"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <div className="text-[10px] font-bold" style={{color: labelAccent}}>
                  {isAr ? 'تعليمات وملاحظات الكوتش (اضغط وعدّل مباشرة)' : 'Coach instructions & notes (edit inline)'}
                </div>
                <textarea
                  rows={2}
                  value={activeCoach.systemInstruction || ''}
                  onChange={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = `${e.target.scrollHeight}px`;
                    onUpdateCoachInstruction(activeCoach.id, e.target.value);
                  }}
                  onFocus={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = `${e.target.scrollHeight}px`;
                  }}
                  placeholder={
                    isAr
                      ? 'اكتب هنا أسلوب أو ملاحظات الكوتش اللي عايزه يلتزم بيها...'
                      : 'Write custom style or notes for this coach...'
                  }
                  className="w-full bg-transparent text-xs leading-relaxed outline-none resize-none"
                  style={{color: 'var(--theme-ink)'}}
                />
              </div>
            )}
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pe-1">
            {activeCoach.messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap"
                    style={{
                      backgroundColor: isUser ? theme.primary : 'var(--theme-soft)',
                      color: isUser ? onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {m.content}
                    {m.mealsLogged && m.mealsLogged.length > 0 && (
                      <div className="mt-2 pt-2 text-[11px] opacity-90 border-t border-black/10">
                        {isAr ? 'تم تحديث سجل اليوم:' : 'Updated today’s log:'}{' '}
                        {m.mealsLogged.map((ml) => `${ml.name} (${ml.calories} kcal)`).join(' · ')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 text-xs flex items-center gap-2" style={{backgroundColor: 'var(--theme-soft)'}}>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isAr ? 'الكوتش بيفكر...' : 'Coach is thinking...'}</span>
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: recording ? '#E63946' : 'var(--theme-soft)',
                color: recording ? '#FFFFFF' : labelAccent,
              }}
              aria-label="Voice message"
            >
              {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                activeCoach.type === 'nutrition'
                  ? isAr
                    ? 'اوصف وجبتك أو اكتب: MyFitnessPal total: 1400 kcal, 90g protein'
                    : 'Describe a meal or type: MyFitnessPal total: 1400 kcal, 90g protein'
                  : c.coachPlaceholder
              }
              className="flex-1 min-h-[44px] rounded-2xl px-4 text-sm outline-none"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="min-w-[44px] min-h-[44px] rounded-2xl theme-btn-primary flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
              aria-label={c.send}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Modal 1: Add Linked App / Tool */}
      <ModalPortal open={Boolean(showToolModal && activeCoach)}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowToolModal(false)}
        >
          <motion.form
            onSubmit={handleSaveTool}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'إضافة أداة مرتبطة' : 'Add Linked App'}
                </h3>
                <button type="button" onClick={() => setShowToolModal(false)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'اختيارات سريعة:' : 'Quick presets:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TOOL_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setToolName(p.name);
                        setToolUrl(p.url);
                        setToolEmoji(p.emoji);
                        setToolError('');
                      }}
                      className="px-2.5 py-1 rounded-xl text-xs font-medium cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    >
                      {p.emoji} {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={toolEmoji}
                  onChange={(e) => setToolEmoji(e.target.value)}
                  className="w-14 min-h-[44px] rounded-2xl text-center text-xl outline-none"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  maxLength={2}
                />
                <input
                  type="text"
                  required
                  value={toolName}
                  onChange={(e) => setToolName(e.target.value)}
                  placeholder={isAr ? 'اسم التطبيق (مثل: Duolingo)' : 'App name (e.g., Duolingo)'}
                  className="flex-1 min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              <input
                type="text"
                required
                value={toolUrl}
                onChange={(e) => setToolUrl(e.target.value)}
                dir="ltr"
                placeholder="https://..."
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {toolError && <p className="text-xs text-rose-500">{toolError}</p>}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowToolModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer">
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal 2: Import NotebookLM Summary */}
      <ModalPortal open={showImportModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowImportModal(false)}
        >
          <motion.form
            onSubmit={handleImportSource}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-lg space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'استيراد ملخص من NotebookLM' : 'Import NotebookLM Summary'}
                </h3>
                <button type="button" onClick={() => setShowImportModal(false)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الملخص (مثلاً: الفصل 3 - الجهاز العصبي)' : 'Summary title (e.g., Chapter 3 - Nervous System)'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <textarea
                rows={7}
                required
                value={sourceContent}
                onChange={(e) => setSourceContent(e.target.value)}
                placeholder={
                  isAr
                    ? 'الصق هنا الملخص، دليل المذاكرة، أو الأسئلة والأجوبة من NotebookLM...'
                    : 'Paste your notes, study guide, or Q&As generated in NotebookLM...'
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoExtractGoals}
                  onChange={(e) => setAlsoExtractGoals(e.target.checked)}
                  style={{accentColor: theme.primary}}
                />
                <span>
                  {isAr
                    ? 'حوّل الملخص تلقائياً لأهداف جلسة داخل ركن المذاكرة المرئي'
                    : 'Also extract session checklist goals into the Visual Study Corner'}
                </span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer">
                  {isAr ? 'حفظ في ذاكرة الكوتش' : 'Save to Coach Context'}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal 3: Nutrition App Sync (Screenshot Vision or Pasted Text Summary) */}
      <ModalPortal open={showSyncModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowSyncModal(false)}
        >
          <motion.form
            onSubmit={handleRunNutritionSync}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-lg space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'مزامنة تطبيق السعرات' : 'Sync Calorie App'}
                </h3>
                <button type="button" onClick={() => setShowSyncModal(false)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'ارفع سكرين شوت من MyFitnessPal أو Lose It أو Yazio أو الصق ملخص يومك، والذكاء الاصطناعي هيستخرج السعرات والبروتين تلقائياً.'
                  : 'Upload a screenshot from MyFitnessPal, Lose It, or Yazio—or paste your daily summary—to extract calories & macros automatically.'}
              </p>

              <div>
                <input
                  ref={syncFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSyncImageChange}
                  className="hidden"
                />
                {syncImageFile ? (
                  <div className="relative rounded-2xl overflow-hidden border" style={{borderColor: 'var(--theme-border)'}}>
                    <img
                      src={syncImageFile.preview}
                      alt="Calorie app screenshot"
                      className="w-full max-h-48 object-contain bg-black/10"
                    />
                    <button
                      type="button"
                      onClick={() => setSyncImageFile(null)}
                      className="absolute top-2 end-2 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => syncFileRef.current?.click()}
                    className="w-full min-h-[78px] rounded-2xl flex flex-col items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      border: `1.5px dashed ${theme.primary}`,
                      color: labelAccent,
                    }}
                  >
                    <ImagePlus className="w-5 h-5" />
                    <span>{isAr ? (state.arabicTone === 'msa' ? 'اختر سكرين شوت من تطبيق السعرات' : isF ? 'اختاري سكرين شوت من تطبيق السعرات' : 'اختار سكرين شوت من تطبيق السعرات') : 'Choose calorie app screenshot'}</span>
                  </button>
                )}
              </div>

              <textarea
                rows={4}
                value={syncText}
                onChange={(e) => setSyncText(e.target.value)}
                placeholder={
                  isAr
                    ? 'أو الصق الملخص هنا، مثلاً: MyFitnessPal total: 1450 kcal, 95g protein, 140g carbs, 45g fat'
                    : 'Or paste summary text, e.g., MyFitnessPal total: 1450 kcal, 95g protein, 140g carbs, 45g fat'
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {syncError && <p className="text-xs text-rose-500">{syncError}</p>}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSyncModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button
                  type="submit"
                  disabled={syncLoading}
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {syncLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{isAr ? 'استخراج ومزامنة' : 'Extract & Sync'}</span>
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Custom Coach Builder Modal */}
      <ModalPortal open={showBuilder}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowBuilder(false)}
        >
          <motion.form
            onSubmit={createCustom}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <h3 className="font-display text-lg font-bold">{c.newCoach}</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newEmoji}
                  onChange={(e) => setNewEmoji(e.target.value)}
                  className="w-14 min-h-[44px] rounded-2xl text-center text-xl outline-none"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  maxLength={2}
                />
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={isAr ? 'اسم الكوتش (مثلاً: كوتش الكتابة)' : 'Coach name (e.g., Writing Coach)'}
                  className="flex-1 min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>
              <textarea
                rows={4}
                required
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب تعليمات وشخصية الكوتش (مثلاً: ساعدني أراجع أفكار مقالاتي بأسلوب بسيط)...'
                    : 'Define your coach instructions and persona...'
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBuilder(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer">
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Visual Step-by-Step Guide Modal: Connecting AI & Tools to Trainers */}
      <TrainersGuideModal
        open={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        theme={theme}
        language={state.language}
        arabicTone={state.arabicTone}
        gender={state.gender}
        onOpenNotebookImport={() => {
          const study = state.coaches.find((ch) => ch.type === 'study');
          if (study) setActiveId(study.id);
          setNlmOpen(true);
          setShowImportModal(true);
        }}
        onOpenNutritionSync={() => {
          const nut = state.coaches.find((ch) => ch.type === 'nutrition');
          if (nut) setActiveId(nut.id);
          setSyncError('');
          setShowSyncModal(true);
        }}
        onOpenCustomBuilder={() => setShowBuilder(true)}
      />
    </div>
  );
};
