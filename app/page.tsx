'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Switch } from '@/components/ui/switch'
import { FiHome, FiUsers, FiMessageSquare, FiFileText, FiClock, FiCheckCircle, FiAlertCircle, FiSearch, FiPlus, FiEdit, FiTrash2, FiSend, FiMenu, FiX, FiChevronRight, FiCalendar, FiList, FiBarChart2, FiSmile, FiMeh, FiFrown, FiStar, FiArrowRight, FiRefreshCw } from 'react-icons/fi'

// ======== TYPES ========

interface Employee {
  id: string
  name: string
  department: string
  role: string
}

interface AttendanceRecord {
  id: string
  employeeId: string
  employeeName: string
  date: string
  checkIn: string | null
  checkOut: string | null
  status: 'present' | 'absent' | 'late'
  totalHours: number | null
}

interface InterviewMessage {
  id: string
  role: 'agent' | 'user'
  content: string
  timestamp: string
}

interface CompletedInterview {
  id: string
  employeeId: string
  employeeName: string
  templateName: string
  date: string
  messages: InterviewMessage[]
  summary?: FeedbackSummary
}

interface FeedbackSummary {
  executive_summary: string
  overall_sentiment: string
  sentiment_score: number
  key_themes: string[]
  action_items: string[]
  areas_of_concern: string[]
  positive_highlights: string[]
  recommendations: string[]
}

interface QuestionTemplate {
  id: string
  name: string
  category: string
  questions: string[]
  lastUsed: string
}

// ======== CONSTANTS ========

const INTERVIEW_AGENT_ID = '699734ca953ca8351f0efe5b'
const SUMMARY_AGENT_ID = '699734cbb1d5fbf72e33cfec'

const mockEmployees: Employee[] = [
  { id: '1', name: 'Alice Johnson', department: 'Engineering', role: 'Senior Developer' },
  { id: '2', name: 'Bob Smith', department: 'Design', role: 'UI Designer' },
  { id: '3', name: 'Carol Williams', department: 'Marketing', role: 'Marketing Lead' },
  { id: '4', name: 'David Brown', department: 'Engineering', role: 'Backend Developer' },
  { id: '5', name: 'Eva Martinez', department: 'HR', role: 'HR Manager' },
  { id: '6', name: 'Frank Lee', department: 'Engineering', role: 'DevOps Engineer' },
  { id: '7', name: 'Grace Kim', department: 'Design', role: 'UX Researcher' },
  { id: '8', name: 'Henry Davis', department: 'Sales', role: 'Account Executive' },
]

const defaultTemplates: QuestionTemplate[] = [
  {
    id: '1',
    name: 'Weekly Check-in',
    category: 'General',
    questions: [
      'How was your week overall?',
      'What accomplishments are you most proud of?',
      'What challenges did you face?',
      'Is there anything blocking your progress?',
      'How can the team better support you?',
    ],
    lastUsed: '2026-02-14',
  },
  {
    id: '2',
    name: 'Project Retrospective',
    category: 'Project',
    questions: [
      'What went well in this project?',
      'What could have been improved?',
      'Did we meet our initial goals?',
      'What lessons can we carry forward?',
      'Rate your satisfaction with the project outcome.',
    ],
    lastUsed: '2026-02-10',
  },
  {
    id: '3',
    name: 'Career Development',
    category: 'Growth',
    questions: [
      'How do you feel about your current role?',
      'What skills would you like to develop?',
      'Are there any training opportunities you are interested in?',
      'Where do you see yourself in 6 months?',
      'How can management better support your growth?',
    ],
    lastUsed: '2026-02-07',
  },
]

const todayStr = '2026-02-19'

function generateMockAttendance(): AttendanceRecord[] {
  return [
    { id: 'a1', employeeId: '1', employeeName: 'Alice Johnson', date: todayStr, checkIn: '08:55', checkOut: '17:10', status: 'present', totalHours: 8.25 },
    { id: 'a2', employeeId: '2', employeeName: 'Bob Smith', date: todayStr, checkIn: '09:20', checkOut: '17:30', status: 'present', totalHours: 8.17 },
    { id: 'a3', employeeId: '3', employeeName: 'Carol Williams', date: todayStr, checkIn: null, checkOut: null, status: 'absent', totalHours: null },
    { id: 'a4', employeeId: '4', employeeName: 'David Brown', date: todayStr, checkIn: '09:45', checkOut: null, status: 'late', totalHours: null },
    { id: 'a5', employeeId: '5', employeeName: 'Eva Martinez', date: todayStr, checkIn: '08:50', checkOut: '17:05', status: 'present', totalHours: 8.25 },
    { id: 'a6', employeeId: '6', employeeName: 'Frank Lee', date: todayStr, checkIn: '09:35', checkOut: null, status: 'late', totalHours: null },
    { id: 'a7', employeeId: '7', employeeName: 'Grace Kim', date: todayStr, checkIn: '08:58', checkOut: null, status: 'present', totalHours: null },
    { id: 'a8', employeeId: '8', employeeName: 'Henry Davis', date: todayStr, checkIn: null, checkOut: null, status: 'absent', totalHours: null },
  ]
}

function generateSampleInterviews(): CompletedInterview[] {
  return [
    {
      id: 'ci1',
      employeeId: '1',
      employeeName: 'Alice Johnson',
      templateName: 'Weekly Check-in',
      date: '2026-02-14',
      messages: [
        { id: 'm1', role: 'agent', content: 'Hi Alice! Let us start your weekly check-in. How was your week overall?', timestamp: '10:00' },
        { id: 'm2', role: 'user', content: 'It was a productive week! I managed to complete the API refactoring ahead of schedule.', timestamp: '10:01' },
        { id: 'm3', role: 'agent', content: 'That is great to hear! What accomplishments are you most proud of?', timestamp: '10:02' },
        { id: 'm4', role: 'user', content: 'Definitely the API refactoring. Also, I mentored a junior developer on testing best practices.', timestamp: '10:03' },
        { id: 'm5', role: 'agent', content: 'Excellent! What challenges did you face this week?', timestamp: '10:04' },
        { id: 'm6', role: 'user', content: 'The database migration was trickier than expected. Had to coordinate with the DevOps team.', timestamp: '10:05' },
        { id: 'm7', role: 'agent', content: 'Is there anything currently blocking your progress?', timestamp: '10:06' },
        { id: 'm8', role: 'user', content: 'Not really, but I could use more documentation on the new deployment pipeline.', timestamp: '10:07' },
        { id: 'm9', role: 'agent', content: 'How can the team better support you?', timestamp: '10:08' },
        { id: 'm10', role: 'user', content: 'More pair programming sessions and earlier code reviews would be helpful.', timestamp: '10:09' },
      ],
      summary: {
        executive_summary: 'Alice had a highly productive week, completing API refactoring ahead of schedule and mentoring junior colleagues. Minor coordination challenges with DevOps were noted but resolved.',
        overall_sentiment: 'positive',
        sentiment_score: 8,
        key_themes: ['API refactoring', 'Mentorship', 'Cross-team collaboration', 'Documentation needs'],
        action_items: ['Improve deployment pipeline documentation', 'Schedule more pair programming sessions', 'Expedite code review turnaround'],
        areas_of_concern: ['Database migration complexity', 'Deployment pipeline documentation gaps'],
        positive_highlights: ['Completed API refactoring ahead of schedule', 'Proactive mentoring of junior developers', 'Strong problem-solving with DevOps coordination'],
        recommendations: ['Create a knowledge base for deployment procedures', 'Establish regular pair programming slots', 'Consider Alice for tech lead responsibilities'],
      },
    },
    {
      id: 'ci2',
      employeeId: '5',
      employeeName: 'Eva Martinez',
      templateName: 'Career Development',
      date: '2026-02-12',
      messages: [
        { id: 'm11', role: 'agent', content: 'Hello Eva! Let us discuss your career development. How do you feel about your current role?', timestamp: '14:00' },
        { id: 'm12', role: 'user', content: 'I enjoy it but feel ready for more strategic responsibilities.', timestamp: '14:01' },
        { id: 'm13', role: 'agent', content: 'What skills would you like to develop?', timestamp: '14:02' },
        { id: 'm14', role: 'user', content: 'Data analytics and people management frameworks.', timestamp: '14:03' },
        { id: 'm15', role: 'agent', content: 'Are there any training opportunities you are interested in?', timestamp: '14:04' },
        { id: 'm16', role: 'user', content: 'The SHRM certification program and a data analytics bootcamp.', timestamp: '14:05' },
      ],
    },
  ]
}

// ======== HELPERS ========

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'present':
      return <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">Present</Badge>
    case 'late':
      return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-100">Late</Badge>
    case 'absent':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">Absent</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function getInterviewStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">Completed</Badge>
    case 'pending':
      return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-100">Pending</Badge>
    case 'scheduled':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Scheduled</Badge>
    case 'in_progress':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">In Progress</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function getSentimentIcon(sentiment: string) {
  if (sentiment === 'positive' || sentiment === 'mostly_positive') {
    return <FiSmile className="w-5 h-5 text-green-600" />
  }
  if (sentiment === 'negative' || sentiment === 'mostly_negative') {
    return <FiFrown className="w-5 h-5 text-red-600" />
  }
  return <FiMeh className="w-5 h-5 text-yellow-600" />
}

function getSentimentColor(sentiment: string) {
  if (sentiment === 'positive' || sentiment === 'mostly_positive') return 'text-green-600'
  if (sentiment === 'negative' || sentiment === 'mostly_negative') return 'text-red-600'
  return 'text-yellow-600'
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase()
}

// ======== ERROR BOUNDARY ========

class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ======== NAV ITEMS ========

type NavScreen = 'dashboard' | 'attendance' | 'feedback' | 'history' | 'templates'

const navItems: { key: NavScreen; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <FiHome className="w-5 h-5" /> },
  { key: 'attendance', label: 'Attendance', icon: <FiUsers className="w-5 h-5" /> },
  { key: 'feedback', label: 'Feedback', icon: <FiMessageSquare className="w-5 h-5" /> },
  { key: 'history', label: 'History', icon: <FiFileText className="w-5 h-5" /> },
  { key: 'templates', label: 'Templates', icon: <FiList className="w-5 h-5" /> },
]

// ======== SIDEBAR COMPONENT ========

function Sidebar({ activeScreen, setActiveScreen, sidebarOpen, setSidebarOpen }: {
  activeScreen: NavScreen
  setActiveScreen: (s: NavScreen) => void
  sidebarOpen: boolean
  setSidebarOpen: (v: boolean) => void
}) {
  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col transition-transform duration-300 lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <FiFileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">OfficeHub</h1>
          </div>
          <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(false)}>
            <FiX className="w-5 h-5" />
          </button>
        </div>
        <Separator />
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => { setActiveScreen(item.key); setSidebarOpen(false) }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                activeScreen === item.key
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <Card className="bg-secondary/50 border-border shadow-none">
            <CardContent className="p-3">
              <p className="text-xs font-medium text-foreground mb-1">Agent Status</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-xs text-muted-foreground">Interview Agent</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-xs text-muted-foreground">Summary Agent</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </aside>
    </>
  )
}

// ======== DASHBOARD SCREEN ========

function DashboardScreen({ attendance, sampleMode, onCheckIn, onCheckOut, currentUserCheckedIn }: {
  attendance: AttendanceRecord[]
  sampleMode: boolean
  onCheckIn: () => void
  onCheckOut: () => void
  currentUserCheckedIn: boolean
}) {
  const presentCount = attendance.filter(a => a.status === 'present').length
  const absentCount = attendance.filter(a => a.status === 'absent').length
  const lateCount = attendance.filter(a => a.status === 'late').length
  const pendingFeedback = sampleMode ? 4 : 0

  const stats = [
    { label: 'Total Present', value: presentCount, icon: <FiCheckCircle className="w-6 h-6" />, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Absent', value: absentCount, icon: <FiX className="w-6 h-6" />, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Late', value: lateCount, icon: <FiClock className="w-6 h-6" />, color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Pending Feedback', value: pendingFeedback, icon: <FiMessageSquare className="w-6 h-6" />, color: 'text-blue-600', bg: 'bg-blue-50' },
  ]

  const upcomingFeedback = sampleMode ? [
    { name: 'Bob Smith', date: 'Feb 20', template: 'Weekly Check-in' },
    { name: 'David Brown', date: 'Feb 20', template: 'Project Retrospective' },
    { name: 'Grace Kim', date: 'Feb 21', template: 'Career Development' },
    { name: 'Frank Lee', date: 'Feb 22', template: 'Weekly Check-in' },
  ] : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">Overview for {todayStr}</p>
        </div>
        <Button onClick={currentUserCheckedIn ? onCheckOut : onCheckIn} className={cn("gap-2 shadow-md", currentUserCheckedIn ? "bg-destructive hover:bg-destructive/90" : "bg-primary hover:bg-primary/90")}>
          {currentUserCheckedIn ? <><FiClock className="w-4 h-4" /> Check Out</> : <><FiCheckCircle className="w-4 h-4" /> Check In</>}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="shadow-md hover:shadow-lg transition-shadow duration-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                </div>
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", stat.bg)}>
                  <span className={stat.color}>{stat.icon}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><FiUsers className="w-5 h-5 text-primary" /> Today&apos;s Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[320px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead>Check-out</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendance.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell className="font-medium">{rec.employeeName}</TableCell>
                        <TableCell>{rec.checkIn ?? '--:--'}</TableCell>
                        <TableCell>{rec.checkOut ?? '--:--'}</TableCell>
                        <TableCell>{getStatusBadge(rec.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2"><FiCalendar className="w-5 h-5 text-primary" /> Upcoming Interviews</CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingFeedback.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FiCalendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="text-sm">No upcoming interviews</p>
                  <p className="text-xs mt-1">Enable sample data to preview</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingFeedback.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                      <Avatar className="w-9 h-9">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{getInitials(item.name)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.template}</p>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">{item.date}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ======== ATTENDANCE SCREEN ========

function AttendanceScreen({ attendance }: { attendance: AttendanceRecord[] }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = attendance.filter(rec => {
    const matchName = rec.employeeName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchStatus = statusFilter === 'all' || rec.status === statusFilter
    return matchName && matchStatus
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Attendance</h2>
        <p className="text-sm text-muted-foreground mt-1">Track daily attendance records</p>
      </div>

      <Card className="shadow-md">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="present">Present</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
                <SelectItem value="late">Late</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Check-In</TableHead>
                  <TableHead>Check-Out</TableHead>
                  <TableHead>Total Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No attendance records found</TableCell>
                  </TableRow>
                ) : (
                  filtered.map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">{getInitials(rec.employeeName)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{rec.employeeName}</span>
                        </div>
                      </TableCell>
                      <TableCell>{rec.date}</TableCell>
                      <TableCell>{rec.checkIn ?? '--:--'}</TableCell>
                      <TableCell>{rec.checkOut ?? '--:--'}</TableCell>
                      <TableCell>{rec.totalHours != null ? `${rec.totalHours.toFixed(1)}h` : '--'}</TableCell>
                      <TableCell>{getStatusBadge(rec.status)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

// ======== FEEDBACK SCREEN ========

function FeedbackScreen({ employees, templates, completedInterviews, setCompletedInterviews, activeAgentId, setActiveAgentId }: {
  employees: Employee[]
  templates: QuestionTemplate[]
  completedInterviews: CompletedInterview[]
  setCompletedInterviews: React.Dispatch<React.SetStateAction<CompletedInterview[]>>
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?.id ?? '')
  const [messages, setMessages] = useState<InterviewMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isInterviewing, setIsInterviewing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [interviewStatus, setInterviewStatus] = useState('')
  const [currentQ, setCurrentQ] = useState(0)
  const [totalQ, setTotalQ] = useState(0)
  const [keyPoints, setKeyPoints] = useState<string[]>([])
  const [sessionId, setSessionId] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const getEmployeeInterviewStatus = useCallback((empId: string) => {
    if (isInterviewing && selectedEmployee?.id === empId) return 'in_progress'
    const completed = completedInterviews.find(ci => ci.employeeId === empId)
    if (completed) return 'completed'
    return 'pending'
  }, [isInterviewing, selectedEmployee, completedInterviews])

  const startInterview = async (emp: Employee) => {
    const template = templates.find(t => t.id === selectedTemplateId)
    if (!template) {
      setStatusMsg('Please select a question template first.')
      return
    }

    setSelectedEmployee(emp)
    setIsInterviewing(true)
    setMessages([])
    setKeyPoints([])
    setCurrentQ(0)
    setTotalQ(template.questions.length)
    setStatusMsg('')

    const newSessionId = Date.now().toString()
    setSessionId(newSessionId)

    setLoading(true)
    setActiveAgentId(INTERVIEW_AGENT_ID)

    const startMessage = `Start a feedback interview with ${emp.name}. Use this question template: ${template.questions.join(', ')}. There are ${template.questions.length} questions total.`

    try {
      const result = await callAIAgent(startMessage, INTERVIEW_AGENT_ID, { session_id: newSessionId })
      if (result.success) {
        const data = result?.response?.result
        const agentMsg = data?.message ?? result?.response?.message ?? 'Hello! Let us begin the interview.'
        const newMsg: InterviewMessage = {
          id: Date.now().toString(),
          role: 'agent',
          content: agentMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages([newMsg])
        setInterviewStatus(data?.interview_status ?? 'greeting')
        setCurrentQ(typeof data?.current_question_number === 'number' ? data.current_question_number : 1)
        setTotalQ(typeof data?.total_questions === 'number' ? data.total_questions : template.questions.length)
        setKeyPoints(Array.isArray(data?.key_points_so_far) ? data.key_points_so_far : [])
      } else {
        setStatusMsg('Failed to start interview. Please try again.')
      }
    } catch {
      setStatusMsg('Error starting interview. Please try again.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const sendMessage = async () => {
    if (!inputValue.trim() || loading) return

    const userMsg: InterviewMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setLoading(true)
    setActiveAgentId(INTERVIEW_AGENT_ID)
    setStatusMsg('')

    try {
      const result = await callAIAgent(inputValue.trim(), INTERVIEW_AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = result?.response?.result
        const agentMsg = data?.message ?? result?.response?.message ?? 'Thank you for your response.'
        const newMsg: InterviewMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: agentMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages(prev => [...prev, newMsg])
        const status = data?.interview_status ?? interviewStatus
        setInterviewStatus(status)
        setCurrentQ(typeof data?.current_question_number === 'number' ? data.current_question_number : currentQ)
        setTotalQ(typeof data?.total_questions === 'number' ? data.total_questions : totalQ)
        setKeyPoints(Array.isArray(data?.key_points_so_far) ? data.key_points_so_far : keyPoints)

        if (status === 'completed' && selectedEmployee) {
          const allMsgs = [...messages, userMsg, newMsg]
          const completed: CompletedInterview = {
            id: Date.now().toString(),
            employeeId: selectedEmployee.id,
            employeeName: selectedEmployee.name,
            templateName: templates.find(t => t.id === selectedTemplateId)?.name ?? 'Custom',
            date: todayStr,
            messages: allMsgs,
          }
          setCompletedInterviews(prev => [...prev, completed])
          setStatusMsg('Interview completed and saved!')
        }
      } else {
        setStatusMsg('Failed to get response. Please try again.')
      }
    } catch {
      setStatusMsg('Error communicating with agent.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const endInterview = () => {
    if (selectedEmployee && messages.length > 0) {
      const completed: CompletedInterview = {
        id: Date.now().toString(),
        employeeId: selectedEmployee.id,
        employeeName: selectedEmployee.name,
        templateName: templates.find(t => t.id === selectedTemplateId)?.name ?? 'Custom',
        date: todayStr,
        messages: messages,
      }
      setCompletedInterviews(prev => [...prev, completed])
      setStatusMsg('Interview saved!')
    }
    setIsInterviewing(false)
    setMessages([])
    setSelectedEmployee(null)
    setInterviewStatus('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Feedback Interviews</h2>
        <p className="text-sm text-muted-foreground mt-1">Conduct structured feedback sessions with team members</p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-secondary border border-border text-sm text-foreground flex items-center gap-2">
          <FiAlertCircle className="w-4 h-4 text-primary shrink-0" />
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Template</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId} disabled={isInterviewing}>
                <SelectTrigger>
                  <SelectValue placeholder="Select template" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Team Members</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[400px]">
                <div className="p-3 space-y-1">
                  {employees.map((emp) => {
                    const status = getEmployeeInterviewStatus(emp.id)
                    return (
                      <button
                        key={emp.id}
                        onClick={() => {
                          if (!isInterviewing) setSelectedEmployee(emp)
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200",
                          selectedEmployee?.id === emp.id ? "bg-primary/10 border border-primary/20" : "hover:bg-secondary"
                        )}
                      >
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{getInitials(emp.name)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{emp.name}</p>
                          <p className="text-xs text-muted-foreground">{emp.role}</p>
                        </div>
                        {getInterviewStatusBadge(status)}
                      </button>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="shadow-md h-full flex flex-col">
            {!isInterviewing && !selectedEmployee && (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center">
                  <FiMessageSquare className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Start a Feedback Interview</h3>
                  <p className="text-sm text-muted-foreground mb-4 max-w-sm">Select a team member from the list and choose a question template to begin a structured feedback session.</p>
                </div>
              </div>
            )}

            {!isInterviewing && selectedEmployee && (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center">
                  <Avatar className="w-16 h-16 mx-auto mb-4">
                    <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">{getInitials(selectedEmployee.name)}</AvatarFallback>
                  </Avatar>
                  <h3 className="text-lg font-semibold text-foreground">{selectedEmployee.name}</h3>
                  <p className="text-sm text-muted-foreground mb-1">{selectedEmployee.role}</p>
                  <p className="text-xs text-muted-foreground mb-6">{selectedEmployee.department}</p>
                  <Button onClick={() => startInterview(selectedEmployee)} className="gap-2 shadow-md">
                    <FiMessageSquare className="w-4 h-4" /> Start Feedback Interview
                  </Button>
                </div>
              </div>
            )}

            {isInterviewing && selectedEmployee && (
              <>
                <CardHeader className="pb-3 border-b border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{getInitials(selectedEmployee.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base">{selectedEmployee.name}</CardTitle>
                        <CardDescription>{templates.find(t => t.id === selectedTemplateId)?.name ?? 'Interview'}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {totalQ > 0 && (
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Progress</p>
                          <p className="text-sm font-semibold text-foreground">{currentQ} / {totalQ}</p>
                        </div>
                      )}
                      <Button variant="outline" size="sm" onClick={endInterview}>End</Button>
                    </div>
                  </div>
                  {totalQ > 0 && (
                    <Progress value={totalQ > 0 ? (currentQ / totalQ) * 100 : 0} className="mt-3 h-1.5" />
                  )}
                </CardHeader>

                <CardContent className="flex-1 p-0 overflow-hidden">
                  <ScrollArea className="h-[360px] p-4">
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <div key={msg.id} className={cn("flex", msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                          <div className={cn(
                            "max-w-[80%] rounded-xl px-4 py-3 shadow-sm",
                            msg.role === 'user'
                              ? "bg-primary text-primary-foreground rounded-br-sm"
                              : "bg-secondary text-foreground rounded-bl-sm"
                          )}>
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            <p className={cn("text-xs mt-1 opacity-70", msg.role === 'user' ? "text-primary-foreground/70" : "text-muted-foreground")}>{msg.timestamp}</p>
                          </div>
                        </div>
                      ))}
                      {loading && (
                        <div className="flex justify-start">
                          <div className="bg-secondary rounded-xl px-4 py-3 rounded-bl-sm shadow-sm">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <FiRefreshCw className="w-4 h-4 animate-spin" />
                              Thinking...
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  </ScrollArea>
                </CardContent>

                {interviewStatus !== 'completed' && (
                  <CardFooter className="p-3 border-t border-border">
                    <div className="flex w-full gap-2">
                      <Input
                        placeholder="Type your response..."
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                        disabled={loading}
                        className="flex-1"
                      />
                      <Button onClick={sendMessage} disabled={loading || !inputValue.trim()} size="icon" className="shrink-0">
                        <FiSend className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardFooter>
                )}

                {keyPoints.length > 0 && (
                  <div className="px-4 pb-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Key Points</p>
                    <div className="flex flex-wrap gap-1">
                      {keyPoints.map((kp, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">{kp}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

// ======== HISTORY SCREEN ========

function HistoryScreen({ completedInterviews, setCompletedInterviews, activeAgentId, setActiveAgentId }: {
  completedInterviews: CompletedInterview[]
  setCompletedInterviews: React.Dispatch<React.SetStateAction<CompletedInterview[]>>
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [selectedInterview, setSelectedInterview] = useState<CompletedInterview | null>(null)
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState('')

  const generateSummary = async (interview: CompletedInterview) => {
    setGeneratingId(interview.id)
    setActiveAgentId(SUMMARY_AGENT_ID)
    setStatusMsg('')

    const transcriptText = interview.messages.map(m => `${m.role === 'agent' ? 'Interviewer' : 'Employee'}: ${m.content}`).join('\n')

    try {
      const result = await callAIAgent(
        `Analyze this interview transcript and generate a structured summary:\n\n${transcriptText}`,
        SUMMARY_AGENT_ID
      )
      if (result.success) {
        const data = result?.response?.result
        const summary: FeedbackSummary = {
          executive_summary: data?.executive_summary ?? 'Summary not available.',
          overall_sentiment: data?.overall_sentiment ?? 'neutral',
          sentiment_score: typeof data?.sentiment_score === 'number' ? data.sentiment_score : 5,
          key_themes: Array.isArray(data?.key_themes) ? data.key_themes : [],
          action_items: Array.isArray(data?.action_items) ? data.action_items : [],
          areas_of_concern: Array.isArray(data?.areas_of_concern) ? data.areas_of_concern : [],
          positive_highlights: Array.isArray(data?.positive_highlights) ? data.positive_highlights : [],
          recommendations: Array.isArray(data?.recommendations) ? data.recommendations : [],
        }
        setCompletedInterviews(prev =>
          prev.map(ci => ci.id === interview.id ? { ...ci, summary } : ci)
        )
        setSelectedInterview(prev => prev?.id === interview.id ? { ...interview, summary } : prev)
        setStatusMsg('Summary generated successfully!')
      } else {
        setStatusMsg('Failed to generate summary. Please try again.')
      }
    } catch {
      setStatusMsg('Error generating summary.')
    }
    setGeneratingId(null)
    setActiveAgentId(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Interview History</h2>
        <p className="text-sm text-muted-foreground mt-1">Review past feedback interviews and generate summaries</p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-secondary border border-border text-sm text-foreground flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 text-green-600 shrink-0" />
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div>
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Completed Interviews</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[520px]">
                <div className="p-3 space-y-1">
                  {completedInterviews.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FiFileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
                      <p className="text-sm">No completed interviews yet</p>
                    </div>
                  ) : (
                    completedInterviews.map((ci) => (
                      <button
                        key={ci.id}
                        onClick={() => setSelectedInterview(ci)}
                        className={cn(
                          "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200",
                          selectedInterview?.id === ci.id ? "bg-primary/10 border border-primary/20" : "hover:bg-secondary"
                        )}
                      >
                        <Avatar className="w-9 h-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{getInitials(ci.employeeName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{ci.employeeName}</p>
                          <p className="text-xs text-muted-foreground">{ci.date}</p>
                        </div>
                        {ci.summary ? getInterviewStatusBadge('completed') : getInterviewStatusBadge('pending')}
                      </button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {!selectedInterview ? (
            <Card className="shadow-md h-full flex items-center justify-center min-h-[400px]">
              <div className="text-center p-8">
                <FiBarChart2 className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Select an Interview</h3>
                <p className="text-sm text-muted-foreground">Choose a completed interview to view the transcript and generate a summary.</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card className="shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{selectedInterview.employeeName}</CardTitle>
                      <CardDescription>{selectedInterview.templateName} - {selectedInterview.date}</CardDescription>
                    </div>
                    {!selectedInterview.summary && (
                      <Button onClick={() => generateSummary(selectedInterview)} disabled={generatingId === selectedInterview.id} className="gap-2 shadow-md">
                        {generatingId === selectedInterview.id ? (
                          <><FiRefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
                        ) : (
                          <><FiBarChart2 className="w-4 h-4" /> Generate Summary</>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="transcript">
                      <AccordionTrigger className="text-sm font-medium">
                        <span className="flex items-center gap-2"><FiMessageSquare className="w-4 h-4" /> Interview Transcript ({selectedInterview.messages.length} messages)</span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ScrollArea className="h-[300px]">
                          <div className="space-y-3 pr-4">
                            {selectedInterview.messages.map((msg) => (
                              <div key={msg.id} className={cn("flex", msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                                <div className={cn(
                                  "max-w-[80%] rounded-xl px-4 py-3",
                                  msg.role === 'user'
                                    ? "bg-primary/10 text-foreground"
                                    : "bg-secondary text-foreground"
                                )}>
                                  <p className="text-xs font-medium text-muted-foreground mb-1">{msg.role === 'agent' ? 'Interviewer' : 'Employee'}</p>
                                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>

              {selectedInterview.summary && (
                <SummaryPanel summary={selectedInterview.summary} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ======== SUMMARY PANEL ========

function SummaryPanel({ summary }: { summary: FeedbackSummary }) {
  const themes = Array.isArray(summary?.key_themes) ? summary.key_themes : []
  const actions = Array.isArray(summary?.action_items) ? summary.action_items : []
  const concerns = Array.isArray(summary?.areas_of_concern) ? summary.areas_of_concern : []
  const highlights = Array.isArray(summary?.positive_highlights) ? summary.positive_highlights : []
  const recs = Array.isArray(summary?.recommendations) ? summary.recommendations : []

  const sentimentLabel = (summary?.overall_sentiment ?? 'neutral').replace('_', ' ')
  const sentimentScore = typeof summary?.sentiment_score === 'number' ? summary.sentiment_score : 5

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2"><FiBarChart2 className="w-5 h-5 text-primary" /> Feedback Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="p-4 rounded-lg bg-secondary/50 border border-border">
          <p className="text-sm font-medium text-muted-foreground mb-2">Executive Summary</p>
          <div className="text-sm text-foreground">{renderMarkdown(summary?.executive_summary ?? '')}</div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <Card className="flex-1 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              {getSentimentIcon(summary?.overall_sentiment ?? 'neutral')}
              <div>
                <p className="text-xs text-muted-foreground">Sentiment</p>
                <p className={cn("text-sm font-semibold capitalize", getSentimentColor(summary?.overall_sentiment ?? 'neutral'))}>{sentimentLabel}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="flex-1 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <FiStar className="w-5 h-5 text-yellow-500" />
              <div>
                <p className="text-xs text-muted-foreground">Score</p>
                <p className="text-sm font-semibold text-foreground">{sentimentScore} / 10</p>
              </div>
              <Progress value={sentimentScore * 10} className="flex-1 h-2" />
            </CardContent>
          </Card>
        </div>

        {themes.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2"><FiList className="w-4 h-4 text-primary" /> Key Themes</p>
            <div className="flex flex-wrap gap-2">
              {themes.map((theme, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">{theme}</Badge>
              ))}
            </div>
          </div>
        )}

        {highlights.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2"><FiSmile className="w-4 h-4 text-green-600" /> Positive Highlights</p>
            <ul className="space-y-1">
              {highlights.map((h, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                  <FiCheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {concerns.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2"><FiAlertCircle className="w-4 h-4 text-red-500" /> Areas of Concern</p>
            <ul className="space-y-1">
              {concerns.map((c, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                  <FiAlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {actions.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2"><FiChevronRight className="w-4 h-4 text-blue-500" /> Action Items</p>
            <ul className="space-y-1">
              {actions.map((a, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                  <FiArrowRight className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {recs.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2"><FiStar className="w-4 h-4 text-yellow-500" /> Recommendations</p>
            <ul className="space-y-1">
              {recs.map((r, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                  <FiStar className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ======== TEMPLATES SCREEN ========

function TemplatesScreen({ templates, setTemplates }: {
  templates: QuestionTemplate[]
  setTemplates: React.Dispatch<React.SetStateAction<QuestionTemplate[]>>
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<QuestionTemplate | null>(null)
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState('')
  const [formQuestions, setFormQuestions] = useState<string[]>([''])
  const [statusMsg, setStatusMsg] = useState('')

  const openNew = () => {
    setEditingTemplate(null)
    setFormName('')
    setFormCategory('General')
    setFormQuestions([''])
    setDialogOpen(true)
  }

  const openEdit = (template: QuestionTemplate) => {
    setEditingTemplate(template)
    setFormName(template.name)
    setFormCategory(template.category)
    setFormQuestions([...template.questions])
    setDialogOpen(true)
  }

  const addQuestion = () => {
    setFormQuestions(prev => [...prev, ''])
  }

  const removeQuestion = (idx: number) => {
    setFormQuestions(prev => prev.filter((_, i) => i !== idx))
  }

  const updateQuestion = (idx: number, value: string) => {
    setFormQuestions(prev => prev.map((q, i) => i === idx ? value : q))
  }

  const saveTemplate = () => {
    const validQuestions = formQuestions.filter(q => q.trim() !== '')
    if (!formName.trim() || validQuestions.length === 0) {
      setStatusMsg('Please provide a name and at least one question.')
      return
    }

    if (editingTemplate) {
      setTemplates(prev => prev.map(t =>
        t.id === editingTemplate.id
          ? { ...t, name: formName.trim(), category: formCategory.trim(), questions: validQuestions }
          : t
      ))
      setStatusMsg('Template updated successfully!')
    } else {
      const newTemplate: QuestionTemplate = {
        id: Date.now().toString(),
        name: formName.trim(),
        category: formCategory.trim() || 'General',
        questions: validQuestions,
        lastUsed: 'Never',
      }
      setTemplates(prev => [...prev, newTemplate])
      setStatusMsg('Template created successfully!')
    }
    setDialogOpen(false)
  }

  const deleteTemplate = (id: string) => {
    setTemplates(prev => prev.filter(t => t.id !== id))
    setStatusMsg('Template deleted.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Question Templates</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage feedback interview question templates</p>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-secondary border border-border text-sm text-foreground flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 text-green-600 shrink-0" />
          {statusMsg}
          <button className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => setStatusMsg('')}><FiX className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="shadow-md border-dashed border-2 hover:border-primary/40 transition-colors cursor-pointer" onClick={openNew}>
          <CardContent className="flex flex-col items-center justify-center p-8 min-h-[200px]">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
              <FiPlus className="w-6 h-6 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">Create New Template</p>
            <p className="text-xs text-muted-foreground mt-1">Add a custom question set</p>
          </CardContent>
        </Card>

        {templates.map((template) => (
          <Card key={template.id} className="shadow-md hover:shadow-lg transition-shadow duration-200">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <CardDescription className="mt-1">
                    <Badge variant="outline" className="text-xs">{template.category}</Badge>
                  </CardDescription>
                </div>
                <div className="flex gap-1">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(template)}>
                          <FiEdit className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit template</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteTemplate(template.id)}>
                          <FiTrash2 className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete template</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pb-3">
              <ul className="space-y-1.5">
                {template.questions.map((q, idx) => (
                  <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-xs font-medium text-primary mt-0.5">{idx + 1}.</span>
                    <span className="line-clamp-1">{q}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="pt-0 pb-4 px-6 flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><FiList className="w-3 h-3" /> {template.questions.length} questions</span>
              <span className="flex items-center gap-1"><FiClock className="w-3 h-3" /> {template.lastUsed}</span>
            </CardFooter>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create New Template'}</DialogTitle>
            <DialogDescription>
              {editingTemplate ? 'Modify the template name, category, and questions.' : 'Define a new question template for feedback interviews.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="template-name">Template Name</Label>
              <Input id="template-name" placeholder="e.g. Weekly Check-in" value={formName} onChange={(e) => setFormName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="template-category">Category</Label>
              <Input id="template-category" placeholder="e.g. General, Project, Growth" value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className="mt-1" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Questions</Label>
                <Button variant="outline" size="sm" onClick={addQuestion} className="gap-1 text-xs">
                  <FiPlus className="w-3 h-3" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {formQuestions.map((q, idx) => (
                  <div key={idx} className="flex gap-2">
                    <span className="text-xs font-medium text-muted-foreground mt-3 w-5 shrink-0">{idx + 1}.</span>
                    <Input
                      placeholder="Enter a question..."
                      value={q}
                      onChange={(e) => updateQuestion(idx, e.target.value)}
                      className="flex-1"
                    />
                    {formQuestions.length > 1 && (
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive shrink-0" onClick={() => removeQuestion(idx)}>
                        <FiTrash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveTemplate} className="gap-2">
              <FiCheckCircle className="w-4 h-4" /> {editingTemplate ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ======== MAIN PAGE ========

export default function Page() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [templates, setTemplates] = useState<QuestionTemplate[]>(defaultTemplates)
  const [completedInterviews, setCompletedInterviews] = useState<CompletedInterview[]>([])
  const [currentUserCheckedIn, setCurrentUserCheckedIn] = useState(false)

  useEffect(() => {
    if (sampleMode) {
      setAttendance(generateMockAttendance())
      setCompletedInterviews(generateSampleInterviews())
    } else {
      setAttendance([])
      setCompletedInterviews([])
    }
  }, [sampleMode])

  const handleCheckIn = () => {
    setCurrentUserCheckedIn(true)
    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    const isLate = now.getHours() >= 9 && now.getMinutes() > 15
    const newRecord: AttendanceRecord = {
      id: 'self-' + Date.now(),
      employeeId: 'self',
      employeeName: 'You',
      date: todayStr,
      checkIn: timeStr,
      checkOut: null,
      status: isLate ? 'late' : 'present',
      totalHours: null,
    }
    setAttendance(prev => [...prev, newRecord])
  }

  const handleCheckOut = () => {
    setCurrentUserCheckedIn(false)
    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    setAttendance(prev => prev.map(rec => {
      if (rec.employeeId === 'self' && rec.checkOut === null) {
        const checkInParts = rec.checkIn?.split(':')
        let hours: number | null = null
        if (checkInParts && checkInParts.length === 2) {
          const checkInMin = parseInt(checkInParts[0]) * 60 + parseInt(checkInParts[1])
          const checkOutMin = now.getHours() * 60 + now.getMinutes()
          hours = Math.round((checkOutMin - checkInMin) / 60 * 100) / 100
        }
        return { ...rec, checkOut: timeStr, totalHours: hours }
      }
      return rec
    }))
  }

  return (
    <PageErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex h-screen overflow-hidden">
          <Sidebar
            activeScreen={activeScreen}
            setActiveScreen={setActiveScreen}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
          />

          <main className="flex-1 overflow-y-auto">
            <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
              <div className="flex items-center justify-between px-4 sm:px-6 py-3">
                <div className="flex items-center gap-3">
                  <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(true)}>
                    <FiMenu className="w-5 h-5" />
                  </button>
                  <h2 className="text-lg font-semibold text-foreground lg:hidden">OfficeHub</h2>
                </div>
                <div className="flex items-center gap-3">
                  {activeAgentId && (
                    <Badge variant="outline" className="gap-1 text-xs animate-pulse">
                      <FiRefreshCw className="w-3 h-3 animate-spin" />
                      {activeAgentId === INTERVIEW_AGENT_ID ? 'Interview Agent' : 'Summary Agent'}
                    </Badge>
                  )}
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                    <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
                  </div>
                </div>
              </div>
            </header>

            <div className="p-4 sm:p-6 lg:p-8">
              {activeScreen === 'dashboard' && (
                <DashboardScreen
                  attendance={attendance}
                  sampleMode={sampleMode}
                  onCheckIn={handleCheckIn}
                  onCheckOut={handleCheckOut}
                  currentUserCheckedIn={currentUserCheckedIn}
                />
              )}
              {activeScreen === 'attendance' && (
                <AttendanceScreen attendance={attendance} />
              )}
              {activeScreen === 'feedback' && (
                <FeedbackScreen
                  employees={mockEmployees}
                  templates={templates}
                  completedInterviews={completedInterviews}
                  setCompletedInterviews={setCompletedInterviews}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}
              {activeScreen === 'history' && (
                <HistoryScreen
                  completedInterviews={completedInterviews}
                  setCompletedInterviews={setCompletedInterviews}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}
              {activeScreen === 'templates' && (
                <TemplatesScreen templates={templates} setTemplates={setTemplates} />
              )}
            </div>
          </main>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
