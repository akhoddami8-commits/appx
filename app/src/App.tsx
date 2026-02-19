import { useState, lazy, Suspense } from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { ActivityPulseProvider } from './contexts/ActivityPulse'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import { useAppSelector } from './store'
import { useInstantData } from './hooks/useInstantData'
import { useSync } from './hooks/useSync'
import { useSwipeBack } from './hooks/useSwipeBack'

// Core screens (eagerly loaded)
import HomeScreen from './screens/HomeScreen'
import TrainScreen from './screens/TrainScreen'
import FuelScreen from './screens/FuelScreen'
import AuthScreen from './screens/AuthScreen'
import OnboardingScreen from './screens/OnboardingScreen'

// Lazy-loaded screens
const SettingsScreen = lazy(() => import('./screens/SettingsScreen'))
const DisciplineLandingScreen = lazy(() => import('./screens/DisciplineLandingScreen'))
const WorkoutPreviewScreen = lazy(() => import('./screens/WorkoutPreviewScreen'))
const WorkoutActiveScreen = lazy(() => import('./screens/WorkoutActiveScreen'))
const RunningActiveScreen = lazy(() => import('./screens/RunningActiveScreen'))
const CyclingActiveScreen = lazy(() => import('./screens/CyclingActiveScreen'))
const BlankWorkoutScreen = lazy(() => import('./screens/BlankWorkoutScreen'))
const WarmupScreen = lazy(() => import('./screens/WarmupScreen'))
const PostWorkoutSummaryScreen = lazy(() => import('./screens/PostWorkoutSummaryScreen'))
const SleepInsightsScreen = lazy(() => import('./screens/SleepInsightsScreen'))
const VitalsScreen = lazy(() => import('./screens/VitalsScreen'))
const MetricDetailScreen = lazy(() => import('./screens/MetricDetailScreen'))
const AddActivityScreen = lazy(() => import('./screens/AddActivityScreen'))
const LogPastActivityScreen = lazy(() => import('./screens/LogPastActivityScreen'))
const PlateCalculatorScreen = lazy(() => import('./screens/PlateCalculatorScreen'))
const ExerciseQueueScreen = lazy(() => import('./screens/ExerciseQueueScreen'))
const StartActivityScreen = lazy(() => import('./screens/StartActivityScreen'))
const StrainDashboardScreen = lazy(() => import('./screens/StrainDashboardScreen'))
const StrengthDashboardScreen = lazy(() => import('./screens/StrengthDashboardScreen'))
const RunDashboardScreen = lazy(() => import('./screens/RunDashboardScreen'))
const CycleDashboardScreen = lazy(() => import('./screens/CycleDashboardScreen'))
const SwimDashboardScreen = lazy(() => import('./screens/SwimDashboardScreen'))
const EnduranceDashboardScreen = lazy(() => import('./screens/EnduranceDashboardScreen'))
const MissionDetailScreen = lazy(() => import('./screens/MissionDetailScreen'))
const MissionNewScreen = lazy(() => import('./screens/MissionNewScreen'))
const MissionBuildScreen = lazy(() => import('./screens/MissionBuildScreen'))
const MissionRaceSetupScreen = lazy(() => import('./screens/MissionRaceSetupScreen'))
const MissionGoalsScreen = lazy(() => import('./screens/MissionGoalsScreen'))
const MissionUploadScreen = lazy(() => import('./screens/MissionUploadScreen'))
const MyProgramsScreen = lazy(() => import('./screens/MyProgramsScreen'))
const ProgramOverviewScreen = lazy(() => import('./screens/ProgramOverviewScreen'))
const WorkoutDayBuilderScreen = lazy(() => import('./screens/WorkoutDayBuilderScreen'))
const ExerciseDetailScreen = lazy(() => import('./screens/ExerciseDetailScreen'))
const ExercisePickerScreen = lazy(() => import('./screens/ExercisePickerScreen'))
const MuscleMapScreen = lazy(() => import('./screens/MuscleMapScreen'))
const FoodScannerScreen = lazy(() => import('./screens/FoodScannerScreen'))
const ScanResultsScreen = lazy(() => import('./screens/ScanResultsScreen'))
const ScanLoggedScreen = lazy(() => import('./screens/ScanLoggedScreen'))
const AdjustMealScreen = lazy(() => import('./screens/AdjustMealScreen'))
const CommunityHomeScreen = lazy(() => import('./screens/CommunityHomeScreen'))
const GroupDetailScreen = lazy(() => import('./screens/GroupDetailScreen'))
const ChallengeDetailScreen = lazy(() => import('./screens/ChallengeDetailScreen'))
const CommunityJoinScreen = lazy(() => import('./screens/CommunityJoinScreen'))
const CreateGroupScreen = lazy(() => import('./screens/CreateGroupScreen'))
const CreateChallengeScreen = lazy(() => import('./screens/CreateChallengeScreen'))
const HeadToHeadScreen = lazy(() => import('./screens/HeadToHeadScreen'))
const MemberProfileScreen = lazy(() => import('./screens/MemberProfileScreen'))
const GroupChatScreen = lazy(() => import('./screens/GroupChatScreen'))
const MorningCheckInModal = lazy(() => import('./components/MorningCheckInModal'))
const AuthWhoopCallbackScreen = lazy(() => import('./screens/AuthWhoopCallbackScreen'))

function LazyFallback() {
  return (
    <div style={{
      minHeight: '100vh', background: '#000', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        width: 20, height: 20, borderRadius: '50%',
        border: '2px solid #222', borderTopColor: '#555',
        animation: 'spin 0.6s linear infinite',
      }} />
    </div>
  )
}

const fullScreenPrefixes = ['/workout', '/sleep', '/settings', '/post-workout', '/vitals', '/dashboard', '/train/', '/activity', '/strain', '/mission', '/programs', '/fuel/scan', '/crew/', '/auth/']

function AppContent() {
  const location = useLocation()
  const showCheckIn = useAppSelector(s => s.ui.showCheckInModal)
  const isFullScreen = fullScreenPrefixes.some(p => location.pathname.startsWith(p))
  const { user, loading, isOffline } = useAuth()
  const hydrated = useAppSelector(s => s.ui.hydrated)
  const onboardingComplete = useAppSelector(s => (s.ui.userSettings as any)?.onboardingComplete === true)
  const [onboardingDone, setOnboardingDone] = useState(false)

  useInstantData()
  useSync()
  useSwipeBack()

  /* Show loading spinner while checking session */
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', background: '#000', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{
          width: 24, height: 24, borderRadius: '50%',
          border: '2px solid #222', borderTopColor: '#FFF',
          animation: 'spin 0.6s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  /* If Supabase is configured and no user → show auth screen */
  if (!isOffline && !user) {
    return <AuthScreen />
  }

  /* Show onboarding for new users (after hydration completes) */
  if (hydrated && !onboardingComplete && !onboardingDone && !isOffline) {
    return <OnboardingScreen onComplete={() => setOnboardingDone(true)} />
  }

  return (
    <ActivityPulseProvider>
      <Suspense fallback={<LazyFallback />}>
      {isFullScreen ? (
        <Routes>
          {/* Sport dashboards (must be before :discipline catch-all) */}
          <Route path="/train/strength" element={<StrengthDashboardScreen />} />
          <Route path="/train/run" element={<RunDashboardScreen />} />
          <Route path="/train/cycle" element={<CycleDashboardScreen />} />
          <Route path="/train/swim" element={<SwimDashboardScreen />} />
          <Route path="/train/endurance/:sport" element={<EnduranceDashboardScreen />} />
          {/* Discipline landing pages */}
          <Route path="/train/:discipline" element={<DisciplineLandingScreen />} />
          {/* Strength flow */}
          <Route path="/workout/preview/:templateId?" element={<WorkoutPreviewScreen />} />
          <Route path="/workout/warmup" element={<WarmupScreen />} />
          <Route path="/workout/active" element={<WorkoutActiveScreen />} />
          {/* Running flow */}
          <Route path="/workout/run" element={<RunningActiveScreen />} />
          {/* Cycling flow */}
          <Route path="/workout/cycle" element={<CyclingActiveScreen />} />
          {/* Blank / quick start */}
          <Route path="/workout/blank" element={<BlankWorkoutScreen />} />
          {/* Post workout */}
          <Route path="/post-workout" element={<PostWorkoutSummaryScreen />} />
          {/* Sleep drill-down */}
          <Route path="/sleep" element={<SleepInsightsScreen />} />
          {/* Settings */}
          <Route path="/settings" element={<SettingsScreen />} />
          {/* Vitals — merged screen */}
          <Route path="/vitals" element={<VitalsScreen />} />
          <Route path="/vitals/metric/:metricId" element={<MetricDetailScreen />} />
          {/* Legacy dashboard routes → redirect to vitals */}
          <Route path="/dashboard" element={<Navigate to="/vitals" replace />} />
          <Route path="/dashboard/metric/:metricId" element={<MetricDetailScreen />} />
          {/* Activity */}
          <Route path="/activity/add" element={<AddActivityScreen />} />
          <Route path="/activity/start" element={<StartActivityScreen />} />
          <Route path="/train/log" element={<LogPastActivityScreen />} />
          {/* Plate calculator */}
          <Route path="/workout/plates" element={<PlateCalculatorScreen />} />
          {/* Exercise queue */}
          <Route path="/workout/queue" element={<ExerciseQueueScreen />} />
          {/* Strain */}
          <Route path="/strain" element={<StrainDashboardScreen />} />
          {/* Mission */}
          <Route path="/mission" element={<MissionDetailScreen />} />
          <Route path="/mission/new" element={<MissionNewScreen />} />
          <Route path="/mission/new/build" element={<MissionBuildScreen />} />
          <Route path="/mission/new/race/:type" element={<MissionRaceSetupScreen />} />
          <Route path="/mission/new/goals/:category" element={<MissionGoalsScreen />} />
          <Route path="/mission/new/upload" element={<MissionUploadScreen />} />
          {/* Workout Builder */}
          <Route path="/programs" element={<MyProgramsScreen />} />
          <Route path="/programs/:programId" element={<ProgramOverviewScreen />} />
          <Route path="/programs/:programId/day/:dayNumber" element={<WorkoutDayBuilderScreen />} />
          <Route path="/programs/:programId/day/:dayNumber/exercise/:exerciseEntryId" element={<ExerciseDetailScreen />} />
          <Route path="/programs/:programId/day/:dayNumber/add-exercise" element={<ExercisePickerScreen />} />
          <Route path="/programs/:programId/day/:dayNumber/muscle-map" element={<MuscleMapScreen />} />
          {/* Food Scanner flow */}
          <Route path="/fuel/scan" element={<FoodScannerScreen />} />
          <Route path="/fuel/scan/results" element={<ScanResultsScreen />} />
          <Route path="/fuel/scan/adjust" element={<AdjustMealScreen />} />
          <Route path="/fuel/scan/logged" element={<ScanLoggedScreen />} />
          {/* OAuth callbacks (no layout) */}
          <Route path="/auth/whoop/callback" element={<AuthWhoopCallbackScreen />} />
          {/* Community / Crew */}
          <Route path="/crew/new" element={<CommunityJoinScreen />} />
          <Route path="/crew/new/group" element={<CreateGroupScreen />} />
          <Route path="/crew/new/challenge" element={<CreateChallengeScreen />} />
          <Route path="/crew/:groupId" element={<GroupDetailScreen />} />
          <Route path="/crew/:groupId/challenges/:challengeId" element={<ChallengeDetailScreen />} />
          <Route path="/crew/:groupId/vs/:userId" element={<HeadToHeadScreen />} />
          <Route path="/crew/:groupId/member/:userId" element={<MemberProfileScreen />} />
          <Route path="/crew/:groupId/chat" element={<GroupChatScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/train" element={<TrainScreen />} />
            <Route path="/fuel" element={<FuelScreen />} />
            <Route path="/crew" element={<CommunityHomeScreen />} />
            <Route path="/profile" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
      {showCheckIn && <MorningCheckInModal />}
      </Suspense>
    </ActivityPulseProvider>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
