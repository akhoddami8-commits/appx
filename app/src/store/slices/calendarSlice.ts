import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface CalendarEvent {
  id: string
  title: string
  description: string | null
  location: string | null
  start: string | null
  end: string | null
  allDay: boolean
  color: string | null
  htmlLink: string | null
}

interface CalendarState {
  connected: boolean
  events: CalendarEvent[]
  lastFetched: string | null
  loading: boolean
}

const initialState: CalendarState = {
  connected: false,
  events: [],
  lastFetched: null,
  loading: false,
}

const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    setCalendarConnected(state, action: PayloadAction<boolean>) {
      state.connected = action.payload
    },
    setCalendarEvents(state, action: PayloadAction<CalendarEvent[]>) {
      state.events = action.payload
      state.lastFetched = new Date().toISOString()
      state.loading = false
    },
    setCalendarLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload
    },
    clearCalendar(state) {
      state.connected = false
      state.events = []
      state.lastFetched = null
      state.loading = false
    },
  },
})

export const { setCalendarConnected, setCalendarEvents, setCalendarLoading, clearCalendar } = calendarSlice.actions
export default calendarSlice.reducer
