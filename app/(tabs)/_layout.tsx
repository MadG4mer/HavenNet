import { Tabs, usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, StyleSheet, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { COLORS } from '@/constants/Theme';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useCallback, useMemo } from 'react';

const TAB_BAR_HEIGHT = 70;
const TAB_BAR_BOTTOM = 25;
const CONTENT_BOTTOM_PADDING = TAB_BAR_HEIGHT + TAB_BAR_BOTTOM + 10; // 105

const TAB_ROUTES = ['/', '/requests', '/create', '/chat', '/profile'] as const;

export default function TabLayout() {
  const pathname = usePathname();
  const router = useRouter();

  const currentTabIndex = useMemo(() => {
    const idx = TAB_ROUTES.findIndex(r => r === pathname);
    return idx >= 0 ? idx : 0;
  }, [pathname]);

  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-30, 30])
    .failOffsetY([-20, 20])
    .onEnd((event) => {
      const { translationX, velocityX } = event;
      const isSwipe = Math.abs(translationX) > 50 || Math.abs(velocityX) > 500;
      if (!isSwipe) return;

      if (translationX < 0 && currentTabIndex < TAB_ROUTES.length - 1) {
        // Swiped left → next tab
        router.replace(TAB_ROUTES[currentTabIndex + 1]);
      } else if (translationX > 0 && currentTabIndex > 0) {
        // Swiped right → previous tab
        router.replace(TAB_ROUTES[currentTabIndex - 1]);
      }
    })
    .runOnJS(true);

  return (
    <GestureDetector gesture={swipeGesture}>
      <View style={{ flex: 1 }}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarShowLabel: false,
            tabBarStyle: {
              position: 'absolute',
              bottom: TAB_BAR_BOTTOM,
              left: 20,
              right: 20,
              backgroundColor: 'transparent',
              borderRadius: 30,
              height: TAB_BAR_HEIGHT,
              borderTopWidth: 0,
              ...styles.shadow,
            },
            tabBarBackground: () => (
              <View style={{ borderRadius: 30, overflow: 'hidden', flex: 1 }}>
                <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,20,30,0.5)' }} />
              </View>
            ),
          }}>
          <Tabs.Screen
            name="index"
            options={{
              tabBarIcon: ({ focused }) => (
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={focused ? "home" : "home-outline"}
                    size={24}
                    color={focused ? COLORS.electricCyan : COLORS.textTertiary}
                  />
                  {focused && <View style={styles.indicator} />}
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="requests"
            options={{
              tabBarIcon: ({ focused }) => (
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={focused ? "list" : "list-outline"}
                    size={24}
                    color={focused ? COLORS.neonViolet : COLORS.textTertiary}
                  />
                  {focused && <View style={[styles.indicator, { backgroundColor: COLORS.neonViolet }]} />}
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="create"
            options={{
              tabBarIcon: ({ focused }) => (
                <View style={styles.createButton}>
                  <Ionicons name="add" size={32} color="#fff" />
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="chat"
            options={{
              tabBarIcon: ({ focused }) => (
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={focused ? "chatbubbles" : "chatbubbles-outline"}
                    size={24}
                    color={focused ? COLORS.hotPink : COLORS.textTertiary}
                  />
                  {focused && <View style={[styles.indicator, { backgroundColor: COLORS.hotPink }]} />}
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              tabBarIcon: ({ focused }) => (
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={focused ? "person" : "person-outline"}
                    size={24}
                    color={focused ? COLORS.brightBlue : COLORS.textTertiary}
                  />
                  {focused && <View style={[styles.indicator, { backgroundColor: COLORS.brightBlue }]} />}
                </View>
              ),
            }}
          />
        </Tabs>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: COLORS.electricCyan,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    elevation: 5,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    top: 10,
    height: 50,
  },
  indicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.electricCyan,
    marginTop: 4,
  },
  createButton: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.electricCyan,
    shadowColor: COLORS.electricCyan,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 5,
  },
});