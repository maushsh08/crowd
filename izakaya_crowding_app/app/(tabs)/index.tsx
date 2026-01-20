import { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
} from "react-native";
import * as Location from "expo-location";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IzakayaDetailSheet } from "@/components/izakaya-detail-sheet";
import { sortByDistance, formatDistance } from "@/lib/location-utils";

// Web版ではreact-native-mapsの代わりにリスト表示を使用
const isWeb = Platform.OS === "web";

// ネイティブ版のみMapViewをインポート
let MapView: any = null;
let Marker: any = null;
let PROVIDER_GOOGLE: any = null;

if (!isWeb) {
  const maps = require("react-native-maps");
  MapView = maps.default;
  Marker = maps.Marker;
  PROVIDER_GOOGLE = maps.PROVIDER_GOOGLE;
}

interface IzakayaWithAvailability {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  latitude: string;
  longitude: string;
  totalSeats: number;
  openingTime: string | null;
  closingTime: string | null;
  availableSeats: number | null;
  isFull: boolean | null;
  lastUpdated: Date | null;
}

type FilterType = "all" | "available" | "full";

export default function MapScreen() {
  const colors = useColors();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [selectedIzakaya, setSelectedIzakaya] = useState<IzakayaWithAvailability | null>(null);
  const [locationPermission, setLocationPermission] = useState<boolean>(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [sortByDistanceEnabled, setSortByDistanceEnabled] = useState<boolean>(true);

  // 居酒屋データを取得（5秒ごとにポーリング）
  const { data: izakayas, isLoading, refetch } = trpc.izakayas.list.useQuery(undefined, {
    refetchInterval: 5000,
  });

  // 位置情報パーミッション取得
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        setLocationPermission(true);
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
      }
    })();
  }, []);

  // フィルターとソートを適用
  const filteredAndSortedIzakayas = useMemo(() => {
    if (!izakayas) return [];

    // フィルター適用
    let filtered = izakayas;
    if (filter === "available") {
      filtered = izakayas.filter((i) => !i.isFull && (i.availableSeats ?? 0) > 0);
    } else if (filter === "full") {
      filtered = izakayas.filter((i) => i.isFull || i.availableSeats === 0);
    }

    // 距離でソート
    if (sortByDistanceEnabled && location) {
      return sortByDistance(
        filtered,
        location.coords.latitude,
        location.coords.longitude
      );
    }

    return filtered.map((item) => ({
      ...item,
      distance: location
        ? sortByDistance([item], location.coords.latitude, location.coords.longitude)[0].distance
        : undefined,
    }));
  }, [izakayas, filter, sortByDistanceEnabled, location]);

  // ピンの色を空席状況で決定
  const getMarkerColor = (availableSeats: number | null, isFull: boolean | null) => {
    if (isFull || availableSeats === 0) return colors.error; // 満席: 赤
    if (availableSeats && availableSeats <= 2) return colors.warning; // 残りわずか: 黄
    return colors.success; // 空席あり: 緑
  };

  // 空席状況のバッジ
  const getAvailabilityBadge = (availableSeats: number | null, isFull: boolean | null) => {
    if (isFull || availableSeats === 0) {
      return { text: "満席", color: colors.error };
    }
    if (availableSeats === null) {
      return { text: "情報なし", color: colors.muted };
    }
    if (availableSeats <= 2) {
      return { text: `残り${availableSeats}席`, color: colors.warning };
    }
    return { text: `残り${availableSeats}席`, color: colors.success };
  };

  if (isLoading || !izakayas) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="mt-4 text-foreground">データを読み込み中...</Text>
      </ScreenContainer>
    );
  }

  // フィルターボタンコンポーネント
  const FilterButtons = () => (
    <View style={[styles.filterContainer, { backgroundColor: colors.surface }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === "all" && { backgroundColor: colors.primary },
            { borderColor: colors.border },
          ]}
          onPress={() => setFilter("all")}
        >
          <Text style={[styles.filterText, filter === "all" && styles.filterTextActive]}>
            全て ({izakayas.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === "available" && { backgroundColor: colors.success },
            { borderColor: colors.border },
          ]}
          onPress={() => setFilter("available")}
        >
          <Text style={[styles.filterText, filter === "available" && styles.filterTextActive]}>
            空席あり ({izakayas.filter((i) => !i.isFull && (i.availableSeats ?? 0) > 0).length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === "full" && { backgroundColor: colors.error },
            { borderColor: colors.border },
          ]}
          onPress={() => setFilter("full")}
        >
          <Text style={[styles.filterText, filter === "full" && styles.filterTextActive]}>
            満席 ({izakayas.filter((i) => i.isFull || i.availableSeats === 0).length})
          </Text>
        </TouchableOpacity>

        {location && (
          <TouchableOpacity
            style={[
              styles.filterButton,
              sortByDistanceEnabled && { backgroundColor: colors.primary },
              { borderColor: colors.border },
            ]}
            onPress={() => setSortByDistanceEnabled(!sortByDistanceEnabled)}
          >
            <Text style={[styles.filterText, sortByDistanceEnabled && styles.filterTextActive]}>
              📍 近い順
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );

  // Web版: リスト表示
  if (isWeb) {
    return (
      <ScreenContainer className="p-4">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.webContainer}>
            <Text style={[styles.webTitle, { color: colors.foreground }]}>居酒屋一覧</Text>
            <Text style={[styles.webSubtitle, { color: colors.muted }]}>
              リアルタイムで空席状況を確認
            </Text>

            <FilterButtons />

            {filteredAndSortedIzakayas.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.muted }]}>
                  {filter === "available" && "現在空席のある居酒屋はありません"}
                  {filter === "full" && "現在満席の居酒屋はありません"}
                </Text>
              </View>
            ) : (
              filteredAndSortedIzakayas.map((izakaya) => {
                const badge = getAvailabilityBadge(izakaya.availableSeats, izakaya.isFull);
                return (
                  <TouchableOpacity
                    key={izakaya.id}
                    style={[
                      styles.webCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    onPress={() => setSelectedIzakaya(izakaya)}
                  >
                    <View style={styles.webCardHeader}>
                      <Text style={[styles.webCardTitle, { color: colors.foreground }]}>
                        {izakaya.name}
                      </Text>
                      <View style={[styles.webBadge, { backgroundColor: badge.color }]}>
                        <Text style={styles.webBadgeText}>{badge.text}</Text>
                      </View>
                    </View>
                    <Text style={[styles.webCardAddress, { color: colors.muted }]}>
                      📍 {izakaya.address}
                    </Text>
                    {izakaya.distance !== undefined && (
                      <Text style={[styles.webCardDistance, { color: colors.primary }]}>
                        🚶 {formatDistance(izakaya.distance)}
                      </Text>
                    )}
                    {izakaya.openingTime && izakaya.closingTime && (
                      <Text style={[styles.webCardTime, { color: colors.muted }]}>
                        🕐 {izakaya.openingTime} - {izakaya.closingTime}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>

        {selectedIzakaya && (
          <IzakayaDetailSheet izakaya={selectedIzakaya} onClose={() => setSelectedIzakaya(null)} />
        )}
      </ScreenContainer>
    );
  }

  // ネイティブ版: マップ表示
  const defaultRegion = {
    latitude: location?.coords.latitude || 35.6812,
    longitude: location?.coords.longitude || 139.7671,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={defaultRegion}
          showsUserLocation={locationPermission}
          showsMyLocationButton={false}
        >
          {filteredAndSortedIzakayas.map((izakaya) => (
            <Marker
              key={izakaya.id}
              coordinate={{
                latitude: parseFloat(izakaya.latitude),
                longitude: parseFloat(izakaya.longitude),
              }}
              pinColor={getMarkerColor(izakaya.availableSeats, izakaya.isFull)}
              onPress={() => setSelectedIzakaya(izakaya)}
            />
          ))}
        </MapView>

        {/* フィルターバー */}
        <View style={styles.mapFilterContainer}>
          <FilterButtons />
        </View>

        {/* 現在地ボタン */}
        <TouchableOpacity
          style={[styles.locationButton, { backgroundColor: colors.surface }]}
          onPress={async () => {
            if (!locationPermission) {
              const { status } = await Location.requestForegroundPermissionsAsync();
              if (status !== "granted") return;
              setLocationPermission(true);
            }
            const currentLocation = await Location.getCurrentPositionAsync({});
            setLocation(currentLocation);
          }}
        >
          <Text style={{ fontSize: 24 }}>📍</Text>
        </TouchableOpacity>

        {/* 店舗詳細ボトムシート */}
        {selectedIzakaya && (
          <IzakayaDetailSheet izakaya={selectedIzakaya} onClose={() => setSelectedIzakaya(null)} />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  locationButton: {
    position: "absolute",
    bottom: 24,
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  // フィルター
  filterContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterScroll: {
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  mapFilterContainer: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    textAlign: "center",
  },
  // Web版スタイル
  webContainer: {
    flex: 1,
    gap: 16,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 4,
  },
  webSubtitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  webCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    gap: 8,
  },
  webCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  webCardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    flex: 1,
  },
  webBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  webBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  webCardAddress: {
    fontSize: 14,
  },
  webCardDistance: {
    fontSize: 14,
    fontWeight: "600",
  },
  webCardTime: {
    fontSize: 14,
  },
});
