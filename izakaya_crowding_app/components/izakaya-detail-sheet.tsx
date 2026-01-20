import { View, Text, TouchableOpacity, StyleSheet, Linking, Platform } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { formatDistance } from "@/lib/location-utils";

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
  distance?: number;
}

interface IzakayaDetailSheetProps {
  izakaya: IzakayaWithAvailability;
  onClose: () => void;
}

export function IzakayaDetailSheet({ izakaya, onClose }: IzakayaDetailSheetProps) {
  const colors = useColors();

  // 空席状況のテキストと色
  const getAvailabilityInfo = () => {
    if (izakaya.isFull || izakaya.availableSeats === 0) {
      return { text: "満席", color: colors.error };
    }
    if (izakaya.availableSeats === null) {
      return { text: "情報なし", color: colors.muted };
    }
    return { text: `残り${izakaya.availableSeats}席`, color: colors.success };
  };

  const availabilityInfo = getAvailabilityInfo();

  // 電話をかける
  const handleCall = () => {
    if (izakaya.phone) {
      Linking.openURL(`tel:${izakaya.phone}`);
    }
  };

  // Googleマップでルート案内
  const handleDirections = () => {
    const url = Platform.select({
      ios: `maps:0,0?q=${izakaya.latitude},${izakaya.longitude}`,
      android: `geo:0,0?q=${izakaya.latitude},${izakaya.longitude}(${izakaya.name})`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${izakaya.latitude},${izakaya.longitude}`,
    });
    Linking.openURL(url);
  };

  // 最終更新時刻のフォーマット
  const formatLastUpdated = (date: Date | null) => {
    if (!date) return "更新情報なし";
    const now = new Date();
    const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 1000 / 60);
    if (diff < 1) return "たった今更新";
    if (diff < 60) return `${diff}分前に更新`;
    return `${Math.floor(diff / 60)}時間前に更新`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      {/* スワイプインジケーター */}
      <View style={[styles.swipeIndicator, { backgroundColor: colors.border }]} />

      {/* 閉じるボタン */}
      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Text style={{ fontSize: 24 }}>✕</Text>
      </TouchableOpacity>

      {/* 店舗名 */}
      <Text style={[styles.title, { color: colors.foreground }]}>{izakaya.name}</Text>

      {/* 空席状況 */}
      <View style={[styles.availabilityBadge, { backgroundColor: availabilityInfo.color }]}>
        <Text style={styles.availabilityText}>{availabilityInfo.text}</Text>
      </View>

      {/* 最終更新時刻 */}
      <Text style={[styles.lastUpdated, { color: colors.muted }]}>
        {formatLastUpdated(izakaya.lastUpdated)}
      </Text>

      {/* 住所 */}
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>📍</Text>
        <Text style={[styles.infoText, { color: colors.foreground }]}>{izakaya.address}</Text>
      </View>

      {/* 距離 */}
      {izakaya.distance !== undefined && (
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>🚶</Text>
          <Text style={[styles.infoText, { color: colors.primary, fontWeight: "600" }]}>
            現在地から {formatDistance(izakaya.distance)}
          </Text>
        </View>
      )}

      {/* 電話番号 */}
      {izakaya.phone && (
        <TouchableOpacity style={styles.infoRow} onPress={handleCall}>
          <Text style={styles.infoLabel}>📞</Text>
          <Text style={[styles.infoText, styles.linkText, { color: colors.primary }]}>
            {izakaya.phone}
          </Text>
        </TouchableOpacity>
      )}

      {/* 営業時間 */}
      {izakaya.openingTime && izakaya.closingTime && (
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>🕐</Text>
          <Text style={[styles.infoText, { color: colors.foreground }]}>
            {izakaya.openingTime} - {izakaya.closingTime}
          </Text>
        </View>
      )}

      {/* ルート案内ボタン */}
      <TouchableOpacity
        style={[styles.directionsButton, { backgroundColor: colors.primary }]}
        onPress={handleDirections}
      >
        <Text style={styles.directionsButtonText}>ルート案内</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  swipeIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
  },
  availabilityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  availabilityText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  lastUpdated: {
    fontSize: 12,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    fontSize: 16,
    flex: 1,
  },
  linkText: {
    textDecorationLine: "underline",
  },
  directionsButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  directionsButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
