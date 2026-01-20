/**
 * 2つの座標間の距離を計算（Haversine公式）
 * @param lat1 緯度1
 * @param lon1 経度1
 * @param lat2 緯度2
 * @param lon2 経度2
 * @returns 距離（メートル）
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // 地球の半径（メートル）
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // メートル単位
}

/**
 * 距離を人間が読みやすい形式にフォーマット
 * @param meters 距離（メートル）
 * @returns フォーマットされた文字列（例: "500m", "1.2km"）
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * 居酒屋を現在地からの距離でソート
 */
export function sortByDistance<T extends { latitude: string; longitude: string }>(
  items: T[],
  currentLat: number,
  currentLon: number
): (T & { distance: number })[] {
  return items
    .map((item) => ({
      ...item,
      distance: calculateDistance(
        currentLat,
        currentLon,
        parseFloat(item.latitude),
        parseFloat(item.longitude)
      ),
    }))
    .sort((a, b) => a.distance - b.distance);
}
