import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { ActivityPulseProvider } from './contexts/ActivityPulse'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import HomeScreen from './screens/HomeScreen'
import TrainScreen from './screens/TrainScreen'
import FuelScreen from './screens/FuelScreen'
import SettingsScreen from './screens/SettingsScreen'
import DisciplineLandingScreen from './screens/DisciplineLandingScreen'
import WorkoutPreviewScreen from './screens/WorkoutPreviewScreen'
import WorkoutActiveScreen from './screens/WorkoutActiveScreen'
import RunningActiveScreen from './screens/RunningActiveScreen'
import CyclingActiveScreen from './screens/CyclingActiveScreen'
import BlankWorkoutScreen from './screens/BlankWorkoutScreen'
import WarmupScreen from './screens/WarmupScreen'
import PostWorkoutSummaryScreen from './screens/PostWorkoutSummaryScreen'
import SleepInsightsScreen from './screens/SleepInsightsScreen'
import VitalsScreen from './screens/VitalsScreen'
import MetricDetailScreen from './screens/MetricDetailScreen'
import AddActivityScreen from './screens/AddActivityScreen'
import LogPastActivityScreen from './screens/LogPastActivityScreen'
import PlateCalculatorScreen from './screens/PlateCalculatorScreen'
import ExerciseQueueScreen from './screens/ExerciseQueueScreen'
import StartActivityScreen from './screens/StartActivityScreen'
import StrainDashboardScreen from './screens/StrainDashboardScreen'
import StrengthDashboardScreen from './screens/StrengthDashboardScreen'
import RunDashboardScreen from './screens/RunDashboardScreen'
import CycleDashboardScreen from './screens/CycleDashboardScreen'
import SwimDashboardScreen from './screens/SwimDashboardScreen'
import EnduranceDashboardScreen from './screens/EnduranceDashboardScreen'
import MissionDetailScreen from './screens/MissionDetailScreen'
import MissionNewScreen from './screens/MissionNewScreen'
import MissionBuildScreen from './screens/MissionBuildScreen'
import MissionRaceSetupScreen from './screens/MissionRaceSetupScreen'
import MissionGoalsScreen from './screens/MissionGoalsScreen'
import MissionUploadScreen from './screens/MissionUploadScreen'
import MyProgramsScreen from './screens/MyProgramsScreen'
import ProgramOverviewScreen from './screens/ProgramOverviewScreen'
import WorkoutDayBuilderScreen from './screens/WorkoutDayBuilderScreen'
import ExerciseDetailScreen from './screens/ExerciseDetailScreen'
import ExercisePickerScreen from './screens/ExercisePickerScreen'
import MuscleMapScreen from './screens/MuscleMapScreen'
import FoodScannerScreen from './screens/FoodScannerScreen'
import ScanResultsScreen from './screens/ScanResultsScreen'
import ScanLoggedScreen from './screens/ScanLoggedScreen'
import AdjustMealScreen from './screens/AdjustMealScreen'
import CommunityHomeScreen from './screens/CommunityHomeScreen'
import GroupDetailScreen from './screens/GroupDetailScreen'
import ChallengeDetailScreen from './screens/ChallengeDetailScreen'
import CommunityJoinScreen from './screens/CommunityJoinScreen'
import CreateGroupScreen from './screens/CreateGroupScreen'
import CreateChallengeScreen from './screens/CreateChallengeScreen'
import HeadToHeadScreen from './screens/HeadToHeadScreen'
import MemberProfileScreen from './screens/MemberProfileScreen'
import GroupChatScreen from './screens/GroupChatScreen'
import MorningCheckInModal from './components/MorningCheckInModal'
import AuthScreen from './screens/AuthScreen'
import { useAppSelector } from './store'
import { useInstantData } from './hooks/useInstantData'
import { useSync } from './hooks/useSync'

const fullScreenPrefixes = ['/workout', '/sleep', '/settings', '/post-workout', '/vitals', '/dashboard', '/train/', '/activity', '/strain', '/mission', '/programs', '/fuel/scan', '/crew/']

function AppContent() {
  const location = useLocation()
  const showCheckIn = useAppSelector(s => s.ui.showCheckInModal)
  const isFullScreen = fullScreenPrefixes.some(p => location.pathname.startsWith(p))
  const { user, loading, isOffline } = useAuth()

  useInstantData()
  useSync()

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

  return (
    <ActivityPulseProvider>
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
          {/* Community / Crew */}
          <Route path="/crew/new" element={<CommunityJoinScreen />} />
          <Route path="/crew/new/group" element={<CreateGroupScreen />} />
          <Route path="/crew/new/challenge" element={<CreateChallengeScreen />} />
          <Route path="/crew/:groupId" element={<GroupDetailScreen />} />
          <Route path="/crew/:groupId/challenges/:challengeId" element={<ChallengeDetailScreen />} />
          <Route path="/crew/:groupId/vs/:userId" element={<HeadToHeadScreen />} />
          <Route path="/crew/:groupId/member/:userId" element={<MemberProfileScreen />} />
          <Route path="/crew/:groupId/chat" element={<GroupChatScreen />} />
        </Routes>
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/train" element={<TrainScreen />} />
            <Route path="/fuel" element={<FuelScreen />} />
            <Route path="/crew" element={<CommunityHomeScreen />} />
            <Route path="/profile" element={<SettingsScreen />} />
          </Routes>
        </Layout>
      )}
      {showCheckIn && <MorningCheckInModal />}
    </ActivityPulseProvider>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
