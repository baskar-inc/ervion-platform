// This file is generated from Prisma schema
// Run `npx prisma generate` to update

import { Prisma } from '@prisma/client'
import type { Role, CourseLevel, VideoProvider, EnrollmentStatus, AssessmentType, QuestionType, AttemptStatus, InternshipType, ApplicationStatus, NotificationType } from '@prisma/client'

// User model (maps to Supabase auth.users + public extension)
export type User = Prisma.UserGetPayload<{}>

// Profile model
export type Profile = Prisma.ProfileGetPayload<{}>

// Category model
export type Category = Prisma.CategoryGetPayload<{}>

// Course model
export type Course = Prisma.CourseGetPayload<{}>
export type CourseWithCategory = Prisma.CourseGetPayload<{ include: { category: true } }>
export type CourseWithSections = Prisma.CourseGetPayload<{ include: { sections: { include: { lessons: true } } } }>

// Section model
export type Section = Prisma.SectionGetPayload<{}>

// Lesson model
export type Lesson = Prisma.LessonGetPayload<{}>

// Enrollment model
export type Enrollment = Prisma.EnrollmentGetPayload<{}>
export type EnrollmentWithCourse = Prisma.EnrollmentGetPayload<{ include: { course: true } }>

// LessonProgress model
export type LessonProgress = Prisma.LessonProgressGetPayload<{}>

// Assessment model
export type Assessment = Prisma.AssessmentGetPayload<{}>
export type AssessmentWithQuestions = Prisma.AssessmentGetPayload<{ include: { questions: true } }>

// Question model
export type Question = Prisma.QuestionGetPayload<{}>

// AssessmentAttempt model
export type AssessmentAttempt = Prisma.AssessmentAttemptGetPayload<{}>

// Certificate model
export type Certificate = Prisma.CertificateGetPayload<{}>
export type CertificateWithCourse = Prisma.CertificateGetPayload<{ include: { course: true } }>

// Internship model
export type Internship = Prisma.InternshipGetPayload<{}>

// InternshipApplication model
export type InternshipApplication = Prisma.InternshipApplicationGetPayload<{}>
export type InternshipApplicationWithInternship = Prisma.InternshipApplicationGetPayload<{ include: { internship: true } }>

// Notification model
export type Notification = Prisma.NotificationGetPayload<{}>

// Enums
export type { Role, CourseLevel, VideoProvider, EnrollmentStatus, AssessmentType, QuestionType, AttemptStatus, InternshipType, ApplicationStatus, NotificationType }

// Database type for Supabase client
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Prisma.ProfileUncheckedCreateInput
        Update: Prisma.ProfileUncheckedUpdateInput
      }
      categories: {
        Row: Category
        Insert: Prisma.CategoryUncheckedCreateInput
        Update: Prisma.CategoryUncheckedUpdateInput
      }
      courses: {
        Row: Course
        Insert: Prisma.CourseUncheckedCreateInput
        Update: Prisma.CourseUncheckedUpdateInput
      }
      sections: {
        Row: Section
        Insert: Prisma.SectionUncheckedCreateInput
        Update: Prisma.SectionUncheckedUpdateInput
      }
      lessons: {
        Row: Lesson
        Insert: Prisma.LessonUncheckedCreateInput
        Update: Prisma.LessonUncheckedUpdateInput
      }
      enrollments: {
        Row: Enrollment
        Insert: Prisma.EnrollmentUncheckedCreateInput
        Update: Prisma.EnrollmentUncheckedUpdateInput
      }
      lesson_progress: {
        Row: LessonProgress
        Insert: Prisma.LessonProgressUncheckedCreateInput
        Update: Prisma.LessonProgressUncheckedUpdateInput
      }
      assessments: {
        Row: Assessment
        Insert: Prisma.AssessmentUncheckedCreateInput
        Update: Prisma.AssessmentUncheckedUpdateInput
      }
      questions: {
        Row: Question
        Insert: Prisma.QuestionUncheckedCreateInput
        Update: Prisma.QuestionUncheckedUpdateInput
      }
      assessment_attempts: {
        Row: AssessmentAttempt
        Insert: Prisma.AssessmentAttemptUncheckedCreateInput
        Update: Prisma.AssessmentAttemptUncheckedUpdateInput
      }
      certificates: {
        Row: Certificate
        Insert: Prisma.CertificateUncheckedCreateInput
        Update: Prisma.CertificateUncheckedUpdateInput
      }
      internships: {
        Row: Internship
        Insert: Prisma.InternshipUncheckedCreateInput
        Update: Prisma.InternshipUncheckedUpdateInput
      }
      internship_applications: {
        Row: InternshipApplication
        Insert: Prisma.InternshipApplicationUncheckedCreateInput
        Update: Prisma.InternshipApplicationUncheckedUpdateInput
      }
      notifications: {
        Row: Notification
        Insert: Prisma.NotificationUncheckedCreateInput
        Update: Prisma.NotificationUncheckedUpdateInput
      }
    }
    Views: {}
    Functions: {}
    Enums: {
      role: Role
      course_level: CourseLevel
      video_provider: VideoProvider
      enrollment_status: EnrollmentStatus
      assessment_type: AssessmentType
      question_type: QuestionType
      attempt_status: AttemptStatus
      internship_type: InternshipType
      application_status: ApplicationStatus
      notification_type: NotificationType
    }
  }
}