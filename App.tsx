import 'react-native-get-random-values'
import React, { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useQuotaStore } from './src/stores/quotaStore'
import { useSessionStore } from './src/stores/sessionStore'
import { useStravaStore } from './src/stores/stravaStore'
import { OnboardingNavigator } from './src/screens/onboarding/OnboardingNavigator'
import { AppNavigator } from './src/navigation/AppNavigator'
import {
  requestNotificationPermission,
  scheduleDailyNotifications,
} from './src/services/notificationService'
import { isStravaConnected, syncStravaRuns } from './src/services/stravaService'
import { registerBackgroundSync } from './src/services/backgroundSync'
import { getCurrentWeekStart } from './src/utils/weekUtils'

export default function App() {
  const { hasCompletedOnboarding } = useQuotaStore()
  const { sessions } = useSessionStore()
  const { setPendingRuns, setLastSyncedAt } = useStravaStore()

  useEffect(() => {
    if (!hasCompletedOnboarding) return

    const init = async () => {
      // Request notification permissions and schedule daily reminders
      const granted = await requestNotificationPermission()
      if (granted) await scheduleDailyNotifications(8, 21)

      // Sync Strava runs for this week (foreground)
      const connected = await isStravaConnected()
      if (connected) {
        const weekStart = getCurrentWeekStart()
        const loggedStravaIds = sessions.map((s) => s.stravaActivityId)
        const pending = await syncStravaRuns(weekStart, loggedStravaIds)
        setPendingRuns(pending)
        setLastSyncedAt(new Date().toISOString())
      }

      // Register periodic background sync (no-op in Expo Go)
      await registerBackgroundSync()
    }

    init()
  }, [hasCompletedOnboarding])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      {hasCompletedOnboarding ? <AppNavigator /> : <OnboardingNavigator />}
    </GestureHandlerRootView>
  )
}
