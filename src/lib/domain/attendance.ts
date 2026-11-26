import type {
  Absence,
  AttendanceAlert,
  AttendanceCalculationResult,
  Subject,
} from "@/lib/types/academic";

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function calculateSubjectAttendance(
  subject: Pick<Subject, "totalClasses">,
  absences: Absence[]
): AttendanceCalculationResult {
  const totalClasses = subject.totalClasses > 0 ? subject.totalClasses : 40;
  const maxAllowedAbsences = Math.floor(totalClasses * 0.25);
  const totalAbsences = absences.reduce(
    (sum, item) => sum + (item.classesMissed || 0),
    0
  );

  const absencePercentage = round1((totalAbsences / totalClasses) * 100);
  const attendancePercentage = round1(Math.max(0, 100 - absencePercentage));
  const remainingAbsences = Math.max(0, maxAllowedAbsences - totalAbsences);
  const isExceeded = totalAbsences > maxAllowedAbsences;

  let alertLevel: AttendanceAlert = "safe";
  if (isExceeded || absencePercentage > 20) {
    alertLevel = "danger";
  } else if (absencePercentage >= 15) {
    alertLevel = "warning";
  }

  return {
    totalAbsences,
    totalClasses,
    maxAllowedAbsences,
    remainingAbsences,
    absencePercentage,
    attendancePercentage,
    alertLevel,
    isExceeded,
  };
}
