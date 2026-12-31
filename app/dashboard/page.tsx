'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import ThemeToggle from '@/components/ThemeToggle'
import toast from 'react-hot-toast'
import { useWebSocket } from '@/hooks/useWebSocket'
import { 
  Plus, Edit, X, Check, Search, Settings, Calendar as CalendarIcon, 
  Folder, FolderOpen, CheckSquare, TrendingUp, Target, Award,
  Sun, Moon, Briefcase, Home, Book, Heart, Music, ShoppingBag,
  Code, Coffee, Zap, Star, Clock, List, Inbox, Tag, Users, Trash2,
  Activity, BarChart3, Calendar, TrendingDown, Flame, Medal,
  Notebook, FileText, Smartphone, Cloud, CloudOff, Smile, Meh, Frown,
  Battery, BatteryCharging, Eye, Brain, Dumbbell, Bed, CoffeeIcon
} from 'lucide-react'

// ============ INTERFACES ============
interface Area {
  id: string
  name: string
  description: string | null
  icon: string
  color: string
  projects: Project[]
  habits?: Habit[]
}

interface Project {
  id: string
  name: string
  description: string | null
  status: string
  areaId: string | null
  area?: Area | null
  tasks: LifeTask[]
}

interface LifeTask {
  id: string
  title: string
  description: string | null
  completed: boolean
  priority: string
  dueDate: string | null
  projectId: string | null
  areaId: string | null
  project?: { id: string; name: string } | null
  area?: { id: string; name: string } | null
}

interface Habit {
  id: string
  name: string
  description: string | null
  targetDays: number
  color: string
  areaId?: string | null
  area?: { id: string; name: string } | null
  logs: HabitLog[]
}

interface HabitLog {
  id: string
  completed: boolean
  date: string
}

interface Stats {
  successRate: number
  totalCompleted: number
  totalPossible: number
  monthlyProgress: number
  noProgressDays: number
  last3DaysNoProgress: number
  daysInMonth: number
  totalHabits: number
}

interface Note {
  id: string
  title: string
  content: string
  isSynced: boolean
  updatedAt: string
}

interface Journal {
  id: string
  title: string
  content: string
  mood: string
  date: string
}

// ============ CONSTANTS ============
const iconMap: { [key: string]: any } = {
  Briefcase, Home, Book, Heart, Music, ShoppingBag, Code, Coffee, Zap, Star, Users, Folder, 
  FolderOpen, Target, Award, Activity, Flame, Medal, TrendingUp, BarChart3
}

const priorityColors = {
  LOW: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  HIGH: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
}

const quickHabitsList = ['Cold Shower', 'Sleep', 'Physical Activity', 'Workout', 'Social Media', 'Personal Goals']

// ============ MAIN COMPONENT ============
export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  // Core data states
  const [areas, setAreas] = useState<Area[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<LifeTask[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [journals, setJournals] = useState<Journal[]>([])
  
  // UI states
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeTab, setActiveTab] = useState('tasks')
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showHabitStats, setShowHabitStats] = useState<string | null>(null)
  
  // Daily overview
  const [dailyOverview, setDailyOverview] = useState({
    focusScore: 7,
    energyLevel: 7,
    notes: ''
  })
  
  // Form states
  const [showAreaForm, setShowAreaForm] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [showJournalForm, setShowJournalForm] = useState(false)
  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  
  // Form data
  const [newArea, setNewArea] = useState({ name: '', description: '', icon: 'Folder', color: '#3B82F6' })
  const [newProject, setNewProject] = useState({ name: '', description: '', status: 'active', areaId: '' })
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', dueDate: '', projectId: '', areaId: '' })
  const [newHabit, setNewHabit] = useState({ name: '', description: '', targetDays: 30, color: '#10B981', areaId: '' })
  const [newNote, setNewNote] = useState({ title: '', content: '' })
  const [newJournal, setNewJournal] = useState({ title: '', content: '', mood: 'neutral' })

  // ============ AUTH REDIRECT ============
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/')
    }
  }, [status, router])

  // ============ CLOCK TIMER ============
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // ============ WEBSOCKET ============
  const { isConnected, emit, on, off } = useWebSocket(!!session)

  // ============ DATA FETCHING ============
  const fetchData = async () => {
    try {
      const [areasRes, projectsRes, tasksRes, habitsRes, statsRes, notesRes, journalsRes] = await Promise.all([
        fetch('/api/areas'),
        fetch('/api/projects'),
        fetch('/api/life-tasks'),
        fetch('/api/habits'),
        fetch('/api/stats'),
        fetch('/api/notes'),
        fetch('/api/journals'),
      ])
      
      if (areasRes.ok) setAreas(await areasRes.json())
      if (projectsRes.ok) setProjects(await projectsRes.json())
      if (tasksRes.ok) setTasks(await tasksRes.json())
      if (habitsRes.ok) setHabits(await habitsRes.json())
      if (statsRes.ok) setStats(await statsRes.json())
      if (notesRes.ok) setNotes(await notesRes.json())
      if (journalsRes.ok) setJournals(await journalsRes.json())
    } catch (error) {
      console.error('Error fetching data:', error)
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session?.user?.id) {
      fetchData()
    }
  }, [session])

  // ============ CROSS-TAB SYNC ============
  // Any task mutation from another client triggers a refetch here.
  // The originating tab already refetched via fetchData().
  useEffect(() => {
    const handleChange = () => {
      fetchData()
    }

    on('new-task', handleChange)
    on('task-updated', handleChange)
    on('task-deleted', handleChange)

    return () => {
      off('new-task', handleChange)
      off('task-updated', handleChange)
      off('task-deleted', handleChange)
    }
  }, [on, off])

  // ============ CORE CRUD FUNCTIONS ============
  const createArea = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newArea.name.trim()) {
      toast.error('Please enter an area name')
      return
    }
    try {
      const response = await fetch('/api/areas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newArea),
      })
      if (response.ok) {
        toast.success('Area created!')
        setNewArea({ name: '', description: '', icon: 'Folder', color: '#3B82F6' })
        setShowAreaForm(false)
        fetchData()
      } else {
        toast.error('Failed to create area')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProject.name.trim()) {
      toast.error('Please enter a project name')
      return
    }
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProject),
      })
      if (response.ok) {
        toast.success('Project created!')
        setNewProject({ name: '', description: '', status: 'active', areaId: '' })
        setShowProjectForm(false)
        fetchData()
      } else {
        toast.error('Failed to create project')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.title.trim()) {
      toast.error('Please enter a task title')
      return
    }
    try {
      const response = await fetch('/api/life-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTask),
      })
      if (response.ok) {
        const createdTask = await response.json()
        toast.success('Task created!')
        setNewTask({ title: '', description: '', priority: 'MEDIUM', dueDate: '', projectId: '', areaId: '' })
        setShowTaskForm(false)
        emit('task-created', createdTask)
        fetchData()
      } else {
        toast.error('Failed to create task')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const createHabit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newHabit.name.trim()) {
      toast.error('Please enter a habit name')
      return
    }
    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newHabit, areaId: newHabit.areaId || null }),
      })
      if (response.ok) {
        toast.success('Habit created!')
        setNewHabit({ name: '', description: '', targetDays: 30, color: '#10B981', areaId: '' })
        setShowHabitForm(false)
        fetchData()
      } else {
        toast.error('Failed to create habit')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const createNote = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newNote),
      })
      if (res.ok) {
        toast.success('Note created!')
        setNewNote({ title: '', content: '' })
        setShowNoteForm(false)
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to create note')
    }
  }

  const createJournal = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/journals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newJournal),
      })
      if (res.ok) {
        toast.success('Journal entry saved!')
        setNewJournal({ title: '', content: '', mood: 'neutral' })
        setShowJournalForm(false)
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to save journal')
    }
  }

  const toggleHabitDay = async (habitId: string, date: Date, currentCompleted: boolean) => {
    try {
      const response = await fetch('/api/habit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habitId,
          date: date.toISOString(),
          completed: !currentCompleted,
        }),
      })
      if (response.ok) {
        fetchData()
        toast.success(currentCompleted ? 'Habit unmarked' : 'Habit completed!')
      }
    } catch (error) {
      toast.error('Failed to update habit')
    }
  }

  const updateTask = async (id: string, updates: Partial<LifeTask>) => {
    try {
      const response = await fetch(`/api/life-tasks?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (response.ok) {
        const updatedTask = await response.json()
        emit('task-updated', updatedTask)
        fetchData()
        toast.success('Task updated!')
      }
    } catch (error) {
      toast.error('Failed to update task')
    }
  }

  const toggleTask = async (id: string, completed: boolean) => {
    await updateTask(id, { completed: !completed })
  }

  const deleteTask = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return
    try {
      const response = await fetch(`/api/life-tasks?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        toast.success('Task deleted')
        emit('task-deleted', { taskId: id })
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to delete task')
    }
  }

  const deleteHabit = async (id: string) => {
    if (!confirm('Are you sure you want to delete this habit? All progress will be lost.')) return
    try {
      const response = await fetch(`/api/habits?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        toast.success('Habit deleted')
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to delete habit')
    }
  }

  const deleteArea = async (id: string) => {
    if (!confirm('Are you sure you want to delete this area? All projects, tasks, and habits will be lost.')) return
    try {
      const response = await fetch(`/api/areas?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        toast.success('Area deleted')
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to delete area')
    }
  }

  const deleteProject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return
    try {
      const response = await fetch(`/api/projects?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        toast.success('Project deleted')
        fetchData()
      }
    } catch (error) {
      toast.error('Failed to delete project')
    }
  }

  const deleteNote = async (id: string) => {
    if (!confirm('Delete this note?')) return
    try {
      await fetch(`/api/notes?id=${id}`, { method: 'DELETE' })
      toast.success('Note deleted')
      fetchData()
    } catch (error) {
      toast.error('Failed to delete note')
    }
  }

  const updateNoteSync = async (id: string, isSynced: boolean) => {
    try {
      await fetch(`/api/notes?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSynced: !isSynced }),
      })
      fetchData()
      toast.success(isSynced ? 'Note unsynced from phone' : 'Note synced to phone!')
    } catch (error) {
      toast.error('Sync failed')
    }
  }

  // ============ HELPER FUNCTIONS ============
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getMonthDays = () => {
    const daysInMonth = getDaysInMonth(selectedDate)
    const firstDayOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getDay()
    const days = []
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null)
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), i))
    return days
  }

  const isHabitCompletedOnDay = (habit: Habit, date: Date) => {
    return habit.logs.some(log => new Date(log.date).toDateString() === date.toDateString() && log.completed)
  }

  const getHabitProgress = (habit: Habit) => {
    const completedCount = habit.logs.filter(log => log.completed).length
    return Math.round((completedCount / habit.targetDays) * 100)
  }

  const previousMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1))
  }

  const filteredTasks = tasks.filter(task => 
    task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const todoTasks = filteredTasks.filter(t => !t.completed)
  const completedTasks = filteredTasks.filter(t => t.completed)

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  }

  const getIcon = (iconName: string) => {
    const IconComponent = iconMap[iconName] || Folder
    return <IconComponent className="w-5 h-5" style={{ color: iconName === 'Folder' ? '#6B7280' : undefined }} />
  }

  const getMoodIcon = (mood: string) => {
    switch (mood) {
      case 'happy': return <Smile className="w-4 h-4 text-yellow-500" />
      case 'energetic': return <BatteryCharging className="w-4 h-4 text-green-500" />
      case 'tired': return <CoffeeIcon className="w-4 h-4 text-gray-500" />
      default: return <Meh className="w-4 h-4 text-blue-500" />
    }
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthDays = getMonthDays()

  // ============ LOADING STATE ============
  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-xl text-gray-900 dark:text-white">Loading Life OS...</div>
      </div>
    )
  }

  if (!session) return null

  // ============ MAIN RENDER ============
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Life OS</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Organize your life into areas</p>
          </div>
          <div className="flex gap-2 items-center">
            <span className={`text-xs px-2 py-1 rounded-full ${isConnected ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
              {isConnected ? 'Live' : 'Offline'}
            </span>
            <ThemeToggle />
            <button
              onClick={() => signOut()}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Focus Section */}
        <div className="text-center mb-8 p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
          <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-400 mb-2">FOCUS</h2>
          <div className="text-5xl font-mono font-bold text-blue-600 dark:text-blue-400">{formatTime(currentTime)}</div>
          <div className="text-gray-500 dark:text-gray-400 mt-2">{formatDate(currentTime)}</div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <div className="text-3xl font-bold text-blue-600">{stats.successRate}%</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Success Rate</div>
              <div className="text-xs text-green-600 mt-2">Good Job!</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <div className="text-3xl font-bold text-green-600">{stats.monthlyProgress}%</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Monthly Progress</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <div className="text-3xl font-bold text-orange-600">{stats.noProgressDays}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Days of No Progress</div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <div className="text-3xl font-bold text-red-600">{stats.last3DaysNoProgress}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Last 3 Days</div>
            </div>
          </div>
        )}

        {/* Main Grid - 4 Columns Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* ========== LEFT SIDEBAR (Column 1) ========== */}
          <div className="lg:col-span-1 space-y-6">
            {/* Areas Section */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Areas</h2>
                <button onClick={() => setShowAreaForm(!showAreaForm)} className="text-blue-600">
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              {showAreaForm && (
                <form onSubmit={createArea} className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <input type="text" placeholder="Area name" value={newArea.name} onChange={(e) => setNewArea({ ...newArea, name: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg dark:bg-gray-600" required />
                  <textarea placeholder="Description" value={newArea.description} onChange={(e) => setNewArea({ ...newArea, description: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg dark:bg-gray-600" rows={2} />
                  <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg">Create Area</button>
                </form>
              )}
              <div className="space-y-3">
                {areas.map((area) => (
                  <div key={area.id} className="group">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                      <div className="flex items-center gap-2">
                        <div style={{ color: area.color }}>{getIcon(area.icon)}</div>
                        <span className="font-medium">{area.name}</span>
                      </div>
                      <button onClick={() => deleteArea(area.id)} className="text-red-600 opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    {projects.filter(p => p.areaId === area.id).length > 0 && (
                      <div className="ml-6 mt-2 space-y-1">
                        {projects.filter(p => p.areaId === area.id).map(project => (
                          <div key={project.id} className="flex items-center justify-between p-2 text-sm">
                            <span className="text-gray-600">{project.name}</span>
                            <button onClick={() => deleteProject(project.id)} className="text-red-600"><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Projects Section */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Projects</h2>
                <button onClick={() => setShowProjectForm(!showProjectForm)} className="text-blue-600"><Plus className="w-5 h-5" /></button>
              </div>
              {showProjectForm && (
                <form onSubmit={createProject} className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <input type="text" placeholder="Project name" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg" required />
                  <select value={newProject.areaId} onChange={(e) => setNewProject({ ...newProject, areaId: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg">
                    <option value="">No Area</option>
                    {areas.map(area => (<option key={area.id} value={area.id}>{area.name}</option>))}
                  </select>
                  <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg">Create Project</button>
                </form>
              )}
              <div className="space-y-2">
                {projects.map(project => (
                  <div key={project.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                    <div>
                      <div className="font-medium">{project.name}</div>
                      {project.area && <div className="text-xs text-gray-500">{project.area.name}</div>}
                    </div>
                    <button onClick={() => deleteProject(project.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            {/* Habits Section */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Habits</h2>
                <button onClick={() => setShowHabitForm(!showHabitForm)} className="text-green-600"><Plus className="w-5 h-5" /></button>
              </div>
              {showHabitForm && (
                <form onSubmit={createHabit} className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <input type="text" placeholder="Habit name" value={newHabit.name} onChange={(e) => setNewHabit({ ...newHabit, name: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg" required />
                  <select value={newHabit.areaId} onChange={(e) => setNewHabit({ ...newHabit, areaId: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg">
                    <option value="">No Area</option>
                    {areas.map(area => (<option key={area.id} value={area.id}>{area.name}</option>))}
                  </select>
                  <input type="number" placeholder="Target days per month" value={newHabit.targetDays} onChange={(e) => setNewHabit({ ...newHabit, targetDays: parseInt(e.target.value) })} className="w-full mb-2 px-3 py-2 border rounded-lg" min="1" max="31" />
                  <button type="submit" className="w-full bg-green-600 text-white py-2 rounded-lg">Create Habit</button>
                </form>
              )}
              <div className="space-y-3">
                {habits.map((habit) => (
                  <div key={habit.id} className="group">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                      <div className="flex-1 cursor-pointer" onClick={() => setShowHabitStats(showHabitStats === habit.id ? null : habit.id)}>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: habit.color }}></div>
                          <span className="font-medium">{habit.name}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5"><div className="h-1.5 rounded-full" style={{ width: `${getHabitProgress(habit)}%`, backgroundColor: habit.color }} /></div>
                          <span className="text-xs">{getHabitProgress(habit)}%</span>
                        </div>
                      </div>
                      <button onClick={() => deleteHabit(habit.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    {showHabitStats === habit.id && (
                      <div className="mt-2 p-3 bg-gray-100 rounded-lg">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>Completed: {habit.logs.filter(l => l.completed).length} days</div>
                          <div>Target: {habit.targetDays} days</div>
                          <div>Remaining: {habit.targetDays - habit.logs.filter(l => l.completed).length} days</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========== MAIN CONTENT (Columns 2-4) ========== */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input type="text" placeholder="Search tasks..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 border rounded-xl dark:bg-gray-800" />
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 border-b">
              <button onClick={() => setActiveTab('tasks')} className={`px-4 py-2 font-medium transition ${activeTab === 'tasks' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Tasks</button>
              <button onClick={() => setActiveTab('habits')} className={`px-4 py-2 font-medium transition ${activeTab === 'habits' ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-500'}`}>Habits Calendar</button>
              <button onClick={() => setActiveTab('create')} className={`px-4 py-2 font-medium transition ${activeTab === 'create' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>+ New Task</button>
              <button onClick={() => setActiveTab('daily')} className={`px-4 py-2 font-medium transition ${activeTab === 'daily' ? 'text-purple-600 border-b-2 border-purple-600' : 'text-gray-500'}`}>Daily Overview</button>
              <button onClick={() => setActiveTab('notes')} className={`px-4 py-2 font-medium transition ${activeTab === 'notes' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-500'}`}>Notes & Journal</button>
            </div>

            {/* Create Task Form */}
            {activeTab === 'create' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Create New Task</h2>
                <form onSubmit={createTask}>
                  <input type="text" placeholder="Task title *" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} className="w-full mb-4 px-3 py-2 border rounded-lg dark:bg-gray-700" required />
                  <textarea placeholder="Description" value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} rows={3} className="w-full mb-4 px-3 py-2 border rounded-lg dark:bg-gray-700" />
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="LOW">Low Priority</option>
                      <option value="MEDIUM">Medium Priority</option>
                      <option value="HIGH">High Priority</option>
                    </select>
                    <input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} className="px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <select value={newTask.areaId} onChange={(e) => setNewTask({ ...newTask, areaId: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="">Select Area</option>
                      {areas.map(area => (<option key={area.id} value={area.id}>{area.name}</option>))}
                    </select>
                    <select value={newTask.projectId} onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })} className="px-3 py-2 border rounded-lg">
                      <option value="">Select Project</option>
                      {projects.map(project => (<option key={project.id} value={project.id}>{project.name}</option>))}
                    </select>
                  </div>
                  <button type="submit" className="w-full bg-green-600 text-white py-2 rounded-lg">Create Task</button>
                </form>
              </div>
            )}

            {/* Habits Calendar View */}
            {activeTab === 'habits' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b flex justify-between items-center">
                  <button onClick={previousMonth} className="px-3 py-1 bg-gray-100 rounded">← Previous</button>
                  <h3 className="text-lg font-semibold">{selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                  <button onClick={nextMonth} className="px-3 py-1 bg-gray-100 rounded">Next →</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead><tr className="bg-gray-50">{weekDays.map(day => (<th key={day} className="p-3 text-center text-sm">{day}</th>))}</tr></thead>
                    <tbody>
                      {habits.map((habit) => (
                        <tr key={habit.id} className="border-t">
                          <td className="p-3 sticky left-0 bg-white"><div className="font-medium">{habit.name}</div><div className="text-xs text-gray-500">{getHabitProgress(habit)}%</div></td>
                          {monthDays.map((date, index) => (
                            <td key={index} className="p-2 text-center">
                              {date && (
                                <button onClick={() => toggleHabitDay(habit.id, date, isHabitCompletedOnDay(habit, date))} className={`w-8 h-8 rounded-full transition-all ${isHabitCompletedOnDay(habit, date) ? 'text-white' : 'bg-gray-200 hover:bg-gray-300'}`} style={{ backgroundColor: isHabitCompletedOnDay(habit, date) ? habit.color : undefined }}>
                                  {isHabitCompletedOnDay(habit, date) && <Check className="w-4 h-4 mx-auto" />}
                                </button>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Daily Overview Tab */}
            {activeTab === 'daily' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold mb-4">Daily Overview</h2>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Eye className="w-5 h-5 text-blue-500" /><span>Focus Score</span></div>
                      <div className="flex gap-1">{[...Array(10)].map((_, i) => (<button key={i} onClick={() => setDailyOverview({ ...dailyOverview, focusScore: i + 1 })} className={`w-8 h-8 rounded-full ${dailyOverview.focusScore === i + 1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>{i + 1}</button>))}</div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Battery className="w-5 h-5 text-green-500" /><span>Energy Level</span></div>
                      <div className="flex gap-1">{[...Array(10)].map((_, i) => (<button key={i} onClick={() => setDailyOverview({ ...dailyOverview, energyLevel: i + 1 })} className={`w-8 h-8 rounded-full ${dailyOverview.energyLevel === i + 1 ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>{i + 1}</button>))}</div>
                    </div>
                    <textarea placeholder="Daily notes..." value={dailyOverview.notes} onChange={(e) => setDailyOverview({ ...dailyOverview, notes: e.target.value })} className="w-full p-3 border rounded-lg" rows={4} />
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold mb-4">Quick Habits</h2>
                  <div className="space-y-3">
                    {quickHabitsList.map(habit => (
                      <div key={habit} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                        <span>{habit}</span>
                        <button className="w-6 h-6 rounded-full border-2 border-gray-300 hover:border-green-500"><Check className="w-4 h-4 text-green-500 opacity-0 hover:opacity-100" /></button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold mb-4">Focus Room</h2>
                  <button className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg mb-3">🎧 Start Focus Session</button>
                  <div className="grid grid-cols-2 gap-2">
                    <button className="p-2 bg-gray-100 rounded text-sm">Lofi Beats</button>
                    <button className="p-2 bg-gray-100 rounded text-sm">Nature Sounds</button>
                    <button className="p-2 bg-gray-100 rounded text-sm">White Noise</button>
                    <button className="p-2 bg-gray-100 rounded text-sm">Pomodoro</button>
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h2 className="text-xl font-bold mb-4">Goal Tracker</h2>
                  <div className="space-y-4">
                    <div><div className="flex justify-between text-sm mb-1"><span>Complete Life OS</span><span>75%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: '75%' }}></div></div></div>
                    <div><div className="flex justify-between text-sm mb-1"><span>Daily Habits</span><span>60%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-green-600 h-2 rounded-full" style={{ width: '60%' }}></div></div></div>
                    <div><div className="flex justify-between text-sm mb-1"><span>Projects Completed</span><span>40%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-purple-600 h-2 rounded-full" style={{ width: '40%' }}></div></div></div>
                  </div>
                </div>
              </div>
            )}

            {/* Notes & Journal Tab */}
            {activeTab === 'notes' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Notepad</h2>
                    <div className="flex items-center gap-2"><Smartphone className="w-4 h-4" /><span className="text-xs">Synced with Phone</span></div>
                  </div>
                  <button onClick={() => setShowNoteForm(!showNoteForm)} className="w-full mb-4 bg-gray-100 py-2 rounded-lg">+ New Note</button>
                  {showNoteForm && (
                    <form onSubmit={createNote} className="mb-4 p-4 bg-gray-50 rounded-lg">
                      <input type="text" placeholder="Note title" value={newNote.title} onChange={(e) => setNewNote({ ...newNote, title: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg" required />
                      <textarea placeholder="Note content" value={newNote.content} onChange={(e) => setNewNote({ ...newNote, content: e.target.value })} rows={3} className="w-full mb-2 px-3 py-2 border rounded-lg" />
                      <button type="submit" className="w-full bg-green-600 text-white py-2 rounded-lg">Save Note</button>
                    </form>
                  )}
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {notes.map(note => (
                      <div key={note.id} className="p-3 bg-gray-50 rounded-lg group">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 cursor-pointer" onClick={() => setSelectedNote(selectedNote?.id === note.id ? null : note)}><div className="font-medium text-sm">{note.title}</div><div className="text-xs text-gray-500 line-clamp-1">{note.content}</div></div>
                          <div className="flex items-center gap-1">
                            <button onClick={() => updateNoteSync(note.id, note.isSynced)} className="p-1 hover:bg-gray-200 rounded" title={note.isSynced ? 'Synced to phone' : 'Not synced'}>{note.isSynced ? <Cloud className="w-4 h-4 text-green-500" /> : <CloudOff className="w-4 h-4 text-gray-400" />}</button>
                            <button onClick={() => deleteNote(note.id)} className="p-1 hover:bg-gray-200 rounded text-red-500"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                        {selectedNote?.id === note.id && <div className="mt-2 p-2 bg-white rounded text-sm">{note.content}</div>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Productivity Journal</h2>
                    <button onClick={() => setShowJournalForm(!showJournalForm)} className="text-blue-600"><Plus className="w-5 h-5" /></button>
                  </div>
                  {showJournalForm && (
                    <form onSubmit={createJournal} className="mb-4 p-4 bg-gray-50 rounded-lg">
                      <input type="text" placeholder="Title" value={newJournal.title} onChange={(e) => setNewJournal({ ...newJournal, title: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg" required />
                      <textarea placeholder="What did you accomplish today?" value={newJournal.content} onChange={(e) => setNewJournal({ ...newJournal, content: e.target.value })} rows={3} className="w-full mb-2 px-3 py-2 border rounded-lg" />
                      <select value={newJournal.mood} onChange={(e) => setNewJournal({ ...newJournal, mood: e.target.value })} className="w-full mb-2 px-3 py-2 border rounded-lg">
                        <option value="happy">😊 Happy</option>
                        <option value="energetic">⚡ Energetic</option>
                        <option value="neutral">😐 Neutral</option>
                        <option value="tired">😴 Tired</option>
                      </select>
                      <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg">Save Entry</button>
                    </form>
                  )}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {journals.slice(0, 10).map(journal => (
                      <div key={journal.id} className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{journal.title}</span>
                          <div className="flex items-center gap-1">{getMoodIcon(journal.mood)}<span className="text-xs text-gray-500">{new Date(journal.date).toLocaleDateString()}</span></div>
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2">{journal.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tasks List - Original */}
            {activeTab === 'tasks' && (
              <>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600"><h2 className="text-lg font-semibold text-white">To Do</h2></div>
                  <div className="divide-y">
                    {todoTasks.length === 0 ? <div className="p-8 text-center text-gray-500">No tasks to do. Create a new task!</div> : todoTasks.map((task) => (
                      <div key={task.id} className="p-4 hover:bg-gray-50">
                        <div className="flex items-start gap-3">
                          <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id, task.completed)} className="mt-1 w-5 h-5 rounded" />
                          <div className="flex-1"><h3 className="font-semibold">{task.title}</h3>{task.description && <p className="text-sm text-gray-600 mt-1">{task.description}</p>}
                          <div className="flex flex-wrap gap-2 mt-2"><span className={`text-xs px-2 py-1 rounded ${priorityColors[task.priority as keyof typeof priorityColors]}`}>{task.priority}</span>{task.dueDate && <span className="text-xs text-gray-500">Due: {new Date(task.dueDate).toLocaleDateString()}</span>}{task.area && <span className="text-xs bg-gray-100 px-2 py-1 rounded">{task.area.name}</span>}</div></div>
                          <button onClick={() => deleteTask(task.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {completedTasks.length > 0 && (
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                    <div className="p-4 bg-gradient-to-r from-green-500 to-green-600"><h2 className="text-lg font-semibold text-white">Completed</h2></div>
                    <div className="divide-y">{completedTasks.map((task) => (
                      <div key={task.id} className="p-4 hover:bg-gray-50"><div className="flex items-start gap-3"><input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id, task.completed)} className="mt-1 w-5 h-5 rounded" /><div className="flex-1"><h3 className="font-semibold text-gray-500 line-through">{task.title}</h3>{task.description && <p className="text-sm text-gray-400 line-through">{task.description}</p>}</div><button onClick={() => deleteTask(task.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button></div></div>
                    ))}</div>
                  </div>
                )}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4 text-center"><p>{todoTasks.length} tasks remaining • {completedTasks.length} completed</p></div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}