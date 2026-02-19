import type { DisciplineProfile, HRZone } from '../types'

export const disciplineProfiles: DisciplineProfile[] = [
  {
    id: 'strength', label: 'Strength', icon: '🏋️', color: '#E5383B',
    goal: 'Build strength', goalMetric: '1RM',
    lastSession: '', totalSessions: 0, weeklyFrequency: 4,
    preferences: { focus: 'hypertrophy', timeLimit: 60 },
  },
  {
    id: 'running', label: 'Running', icon: '🏃', color: '#22C55E',
    goal: 'Improve endurance', goalMetric: '5K',
    lastSession: '', totalSessions: 0, weeklyFrequency: 3,
    preferences: { shoes: '', terrain: 'road', timeLimit: 45 },
  },
  {
    id: 'cycling', label: 'Cycling', icon: '🚴', color: '#FFFFFF',
    goal: 'Build FTP', goalMetric: 'FTP',
    lastSession: '', totalSessions: 0, weeklyFrequency: 2,
    preferences: { bikeType: 'road', ftpWatts: 0, timeLimit: 120 },
  },
  {
    id: 'swimming', label: 'Swimming', icon: '🏊', color: '#2563EB',
    goal: 'Improve endurance', goalMetric: '1500m',
    lastSession: '', totalSessions: 0, weeklyFrequency: 1,
    preferences: { timeLimit: 45 },
  },
  {
    id: 'yoga', label: 'Yoga', icon: '🧘', color: '#2563EB',
    goal: 'Daily mobility', goalMetric: 'Consistency',
    lastSession: '', totalSessions: 0, weeklyFrequency: 5,
    preferences: { timeLimit: 20 },
  },
]

export const hrZones: HRZone[] = [
  { zone: 1, name: 'Recovery', minBpm: 100, maxBpm: 124, color: '#555555' },
  { zone: 2, name: 'Base', minBpm: 124, maxBpm: 148, color: '#22C55E' },
  { zone: 3, name: 'Tempo', minBpm: 148, maxBpm: 162, color: '#888888' },
  { zone: 4, name: 'Threshold', minBpm: 162, maxBpm: 176, color: '#FF6B2C' },
  { zone: 5, name: 'Max', minBpm: 176, maxBpm: 200, color: '#E5383B' },
]
