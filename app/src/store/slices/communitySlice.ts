import { createSlice, PayloadAction } from '@reduxjs/toolkit'

/* ── Types ── */

export interface GroupMember {
  id: string
  displayName: string
  wearableDevice: string
  dayScore: number
  bodyScore: number
  convRate: number
  protein: number
  streak: number
  sevenDayAvg: number
  isYou?: boolean
  isActive: boolean
  sleep: { score: number; duration: string; cycles: number }
  hrv: { value: number; avg: number; trend: string }
  rhr: { value: number; avg: number; trend: string }
  strain: { value: number; target: number }
  vo2max: { value: number; label: string; percentile: string }
  calories: { total: number; active: number; bmr: number }
  lastWorkout: {
    name: string; emoji: string; time: string; duration: string
    dayScoreEarned: number; avgHr: number; maxHr: number; calBurn: number; strain: number
  } | null
  nutrition: { calories: number; protein: number; carbs: number; fat: number; mealsLogged: number; dayScore: number }
}

export interface Group {
  id: string
  name: string
  iconEmoji: string
  inviteCode: string
  members: GroupMember[]
  createdAt: string
}

export interface ChallengeParticipant {
  userId: string
  displayName: string
  wearableDevice: string
  currentValue: number
  dailyAverage: number
}

export interface Challenge {
  id: string
  groupId: string
  groupName: string
  name: string
  description: string
  iconEmoji: string
  metric: string
  aggregation: string
  startDate: string
  endDate: string
  participants: ChallengeParticipant[]
}

export interface ActivityItem {
  id: string
  groupId: string
  userId: string
  userName: string
  wearableDevice: string
  actionType: string
  actionText: string
  createdAt: string
}

export interface ChatMessage {
  id: string
  groupId: string
  userId: string
  userName: string
  text: string
  type: 'message' | 'system'
  createdAt: string
}

interface CommunityState {
  groups: Group[]
  challenges: Challenge[]
  activityFeed: ActivityItem[]
  messages: ChatMessage[]
}

/* ── Initial State (empty — populated from Supabase on login) ── */

const initialState: CommunityState = {
  groups: [],
  challenges: [],
  activityFeed: [],
  messages: [],
}

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    addGroup(state, action: PayloadAction<Group>) {
      if (!state.groups.find(g => g.id === action.payload.id)) {
        state.groups.push(action.payload)
      }
    },
    createChallenge(state, action: PayloadAction<Challenge>) {
      state.challenges.push(action.payload)
    },
    sendMessage(state, action: PayloadAction<{ groupId: string; text: string; userId: string; userName: string }>) {
      const msg: ChatMessage = {
        id: `m-${Date.now()}`,
        groupId: action.payload.groupId,
        userId: action.payload.userId,
        userName: action.payload.userName,
        text: action.payload.text,
        type: 'message',
        createdAt: new Date().toISOString(),
      }
      state.messages.push(msg)
    },
    addFeedItem(state, action: PayloadAction<ActivityItem>) {
      state.activityFeed.unshift(action.payload)
    },
    hydrateCommunity(state, action: PayloadAction<Partial<CommunityState>>) {
      if (action.payload.groups) state.groups = action.payload.groups
      if (action.payload.challenges) state.challenges = action.payload.challenges
      if (action.payload.activityFeed) state.activityFeed = action.payload.activityFeed
      if (action.payload.messages) state.messages = action.payload.messages
    },
  },
})

export const { addGroup, createChallenge, sendMessage, addFeedItem, hydrateCommunity } = communitySlice.actions
export default communitySlice.reducer
