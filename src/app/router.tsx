import { lazy, Suspense } from 'react';
import { PageSkeleton } from '@/ui/Skeleton';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './AppShell';
import { OnboardingGate } from './OnboardingGate';
import { NotFoundPage } from './NotFoundPage';

const HomePage = lazy(() => import('@/features/home/HomePage'));
const PlannerPage = lazy(() => import('@/features/planner/PlannerPage'));
const WeeklyPlanPage = lazy(() => import('@/features/planner/WeeklyPlanPage'));
const SessionDetailPage = lazy(() => import('@/features/planner/SessionDetailPage'));
const SessionEditorPage = lazy(() => import('@/features/planner/SessionEditorPage'));
const ActiveWorkoutPage = lazy(() => import('@/features/workout/ActiveWorkoutPage'));
const WorkoutSummaryPage = lazy(() => import('@/features/workout/WorkoutSummaryPage'));
const HistoryPage = lazy(() => import('@/features/history/HistoryPage'));
const WorkoutDetailPage = lazy(() => import('@/features/history/WorkoutDetailPage'));
const OnboardingPage = lazy(() => import('@/features/onboarding/OnboardingPage'));
const ExerciseProgressPage = lazy(() => import('@/features/progress/ExerciseProgressPage'));
const SettingsPage = lazy(() => import('@/features/profile/SettingsPage'));
const GoalsPage = lazy(() => import('@/features/profile/GoalsPage'));
const AchievementsPage = lazy(() => import('@/features/profile/AchievementsPage'));
const MeasurementsPage = lazy(() => import('@/features/measurements/MeasurementsPage'));
const DataPage = lazy(() => import('@/features/data/DataPage'));
const AnatomyPage = lazy(() => import('@/features/anatomy/AnatomyPage'));
const AssistantPage = lazy(() => import('@/features/assistant/AssistantPage'));
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage'));
const CoachPage = lazy(() => import('@/features/coach/CoachPage'));
const WeeklyReviewPage = lazy(() => import('@/features/coach/WeeklyReviewPage'));
const LibraryPage = lazy(() => import('@/features/library/LibraryPage'));
const ExerciseDetailPage = lazy(() => import('@/features/library/ExerciseDetailPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));

export const router = createBrowserRouter([
  {
    element: <OnboardingGate />,
    children: [
      { path: 'bienvenida', element: <Suspense fallback={<PageSkeleton />}><OnboardingPage /></Suspense> },
      { path: 'entrenamiento', element: <Suspense fallback={<PageSkeleton />}><ActiveWorkoutPage /></Suspense> },
      { path: 'entrenamiento/resumen/:id', element: <Suspense fallback={<PageSkeleton />}><WorkoutSummaryPage /></Suspense> },
      {
        element: <AppShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'plan', element: <PlannerPage /> },
          { path: 'plan/asistente', element: <AssistantPage /> },
          { path: 'plan/semanal', element: <WeeklyPlanPage /> },
          { path: 'plan/sesion/:id', element: <SessionDetailPage /> },
          { path: 'plan/editor', element: <SessionEditorPage /> },
          { path: 'ejercicios', element: <LibraryPage /> },
          { path: 'ejercicios/:id', element: <ExerciseDetailPage /> },
          { path: 'progreso', element: <AnatomyPage /> },
          { path: 'progreso/ejercicios', element: <ProgressPage /> },
          { path: 'progreso/ejercicio/:id', element: <ExerciseProgressPage /> },
          { path: 'progreso/anatomia', element: <Navigate to="/progreso" replace /> },
          { path: 'historial', element: <HistoryPage /> },
          { path: 'historial/:id', element: <WorkoutDetailPage /> },
          { path: 'coach', element: <CoachPage /> },
          { path: 'semana', element: <WeeklyReviewPage /> },
          { path: 'perfil', element: <ProfilePage /> },
          { path: 'perfil/ajustes', element: <SettingsPage /> },
          { path: 'objetivos', element: <GoalsPage /> },
          { path: 'perfil/objetivos', element: <Navigate to="/objetivos" replace /> },
          { path: 'perfil/logros', element: <AchievementsPage /> },
          { path: 'perfil/medidas', element: <MeasurementsPage /> },
          { path: 'perfil/datos', element: <DataPage /> },
          { path: 'inicio', element: <Navigate to="/" replace /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
