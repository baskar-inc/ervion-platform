export type { ApplicationStatus } from './application'
import { ApplicationStatus } from './application'

// Define valid status transitions
// Key = current status, Value = array of valid next statuses
const VALID_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'WITHDRAWN', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED', 'WITHDRAWN'],
  SHORTLISTED: ['INTERVIEW_SCHEDULED', 'REJECTED', 'WITHDRAWN'],
  INTERVIEW_SCHEDULED: ['OFFERED', 'REJECTED', 'WITHDRAWN'],
  OFFERED: [], // Terminal state
  REJECTED: [], // Terminal state
  WITHDRAWN: [], // Terminal state
}

// Student-allowed transitions (for withdrawal)
const STUDENT_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ['WITHDRAWN'],
  UNDER_REVIEW: ['WITHDRAWN'],
  SHORTLISTED: ['WITHDRAWN'],
  INTERVIEW_SCHEDULED: ['WITHDRAWN'],
  OFFERED: [],
  REJECTED: [],
  WITHDRAWN: [],
}

// Admin-allowed transitions
const ADMIN_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['INTERVIEW_SCHEDULED', 'REJECTED'],
  INTERVIEW_SCHEDULED: ['OFFERED', 'REJECTED'],
  OFFERED: [],
  REJECTED: [],
  WITHDRAWN: [],
}

/**
 * Check if a status transition is valid
 */
export function isValidTransition(
  currentStatus: ApplicationStatus,
  newStatus: ApplicationStatus,
  isAdmin: boolean = false
): boolean {
  if (currentStatus === newStatus) return false // No change needed
  
  const transitions = isAdmin ? ADMIN_TRANSITIONS : STUDENT_TRANSITIONS
  return transitions[currentStatus]?.includes(newStatus) ?? false
}

/**
 * Get valid next statuses for a given current status
 */
export function getValidNextStatuses(currentStatus: ApplicationStatus, isAdmin: boolean = false): ApplicationStatus[] {
  const transitions = isAdmin ? ADMIN_TRANSITIONS : STUDENT_TRANSITIONS
  return transitions[currentStatus] ?? []
}

/**
 * Validate and throw if transition is invalid
 */
export function validateTransition(
  currentStatus: ApplicationStatus,
  newStatus: ApplicationStatus,
  isAdmin: boolean = false
): void {
  if (!isValidTransition(currentStatus, newStatus, isAdmin)) {
    const validNext = getValidNextStatuses(currentStatus, isAdmin)
    throw new Error(
      `Invalid status transition from ${currentStatus} to ${newStatus}. ` +
      `Valid next statuses: ${validNext.join(', ') || 'none (terminal state)'}`
    )
  }
}

/**
 * Check if a status is a terminal state
 */
export function isTerminalStatus(status: ApplicationStatus): boolean {
  return ['OFFERED', 'REJECTED', 'WITHDRAWN'].includes(status)
}

/**
 * Check if application can be withdrawn by student
 * Note: API only allows withdrawal for SUBMITTED and UNDER_REVIEW
 */
export function canStudentWithdraw(status: ApplicationStatus): boolean {
  return ['SUBMITTED', 'UNDER_REVIEW'].includes(status)
}

/**
 * Get all statuses in the workflow order
 */
export function getStatusWorkflow(): ApplicationStatus[] {
  return [
    'SUBMITTED',
    'UNDER_REVIEW',
    'SHORTLISTED',
    'INTERVIEW_SCHEDULED',
    'OFFERED',
    'REJECTED',
    'WITHDRAWN',
  ]
}