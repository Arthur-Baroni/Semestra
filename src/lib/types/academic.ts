export type FormulaType = "weighted" | "arithmetic";
export type GradeRole = "exam" | "p1" | "p2" | "p3" | "work";
export type GradeStatus = "approved" | "at_risk" | "critical" | "pending";
export type AttendanceAlert = "safe" | "warning" | "danger";

export type TaskType = "trabalho" | "prova" | "seminario" | "atividade";
export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface SubjectLink {
  id: string;
  label: string;
  url: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Semester {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface ClassSchedule {
  id: string;
  subjectId: string;
  dayOfWeek: number; // 1 = Seg ... 6 = Sáb
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  room: string | null;
}

export interface GradeComponent {
  id: string;
  subjectId: string;
  name: string;
  role: GradeRole;
  weight: number; // 0..100
  score: number | null;
  maxScore: number;
  orderIndex: number;
}

export interface Absence {
  id: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  classesMissed: number; // 1, 2, 4
  reason: string | null;
  createdAt: string;
}

export interface Subject {
  id: string;
  semesterId: string;
  name: string;
  code: string;
  professor: string;
  room: string;
  totalClasses: number; // 40 ou 80 (ou personalizado)
  color: string;
  formulaType: FormulaType;
  hasP3: boolean;
  passingGrade: number;
  notes: string;
  links: SubjectLink[];
  createdAt: string;
}

export interface Task {
  id: string;
  subjectId: string;
  semesterId: string;
  title: string;
  type: TaskType;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  weight: number;
  priority: TaskPriority;
  description: string;
  subtasks: TaskSubtask[];
  createdAt: string;
}

export interface SubjectWithDetails extends Subject {
  schedules: ClassSchedule[];
  grades: GradeComponent[];
  absences: Absence[];
  tasks: Task[];
}

export interface WorkspaceData {
  semesters: Semester[];
  subjects: Subject[];
  schedules: ClassSchedule[];
  grades: GradeComponent[];
  absences: Absence[];
  tasks: Task[];
}

export interface GradeCalculationResult {
  currentAverage: number | null;
  projectedAverage: number;
  status: GradeStatus;
  hasAnyScore: boolean;
  p3Applied: boolean;
  p3ReplacedName: string | null;
  nextPendingComponent: GradeComponent | null;
  neededForSix: number | null;
  simulatorMessage: string;
  simulatorFeasible: boolean;
}

export interface AttendanceCalculationResult {
  totalAbsences: number;
  totalClasses: number;
  maxAllowedAbsences: number;
  remainingAbsences: number;
  absencePercentage: number;
  attendancePercentage: number;
  alertLevel: AttendanceAlert;
  isExceeded: boolean;
}

export interface BackupPayload {
  version: string;
  exportedAt: string;
  data: WorkspaceData;
}
