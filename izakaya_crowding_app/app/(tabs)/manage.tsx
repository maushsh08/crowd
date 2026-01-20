import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STAFF_AUTH_KEY = "staff_auth";

interface StaffAuth {
  staffId: number;
  izakayaId: number;
  name: string;
}

export default function ManageScreen() {
  const colors = useColors();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [staffAuth, setStaffAuth] = useState<StaffAuth | null>(null);
  const [pin, setPin] = useState("");
  const [selectedIzakayaId, setSelectedIzakayaId] = useState<number>(1);
  const [availableSeats, setAvailableSeats] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const { data: izakayas } = trpc.izakayas.list.useQuery();
  const authenticateMutation = trpc.staff.authenticate.useMutation();
  const updateSeatsMutation = trpc.seats.update.useMutation();

  // 認証状態を確認
  useState(() => {
    (async () => {
      const stored = await AsyncStorage.getItem(STAFF_AUTH_KEY);
      if (stored) {
        const auth = JSON.parse(stored) as StaffAuth;
        setStaffAuth(auth);
        setIsAuthenticated(true);
        setSelectedIzakayaId(auth.izakayaId);
      }
    })();
  });

  // PIN認証
  const handleAuthenticate = async () => {
    if (!pin || pin.length < 4) {
      Alert.alert("エラー", "4桁以上のPINを入力してください");
      return;
    }

    setIsAuthenticating(true);
    try {
      const staff = await authenticateMutation.mutateAsync({
        izakayaId: selectedIzakayaId,
        pin,
      });

      const auth: StaffAuth = {
        staffId: staff.id,
        izakayaId: staff.izakayaId,
        name: staff.name,
      };

      await AsyncStorage.setItem(STAFF_AUTH_KEY, JSON.stringify(auth));
      setStaffAuth(auth);
      setIsAuthenticated(true);
      setPin("");
    } catch (error) {
      Alert.alert("認証失敗", "PINが正しくありません");
    } finally {
      setIsAuthenticating(false);
    }
  };

  // ログアウト
  const handleLogout = async () => {
    await AsyncStorage.removeItem(STAFF_AUTH_KEY);
    setStaffAuth(null);
    setIsAuthenticated(false);
    setPin("");
  };

  // 空席数を更新
  const handleUpdateSeats = async () => {
    if (!staffAuth) return;

    const seats = parseInt(availableSeats);
    if (isNaN(seats) || seats < 0) {
      Alert.alert("エラー", "正しい数値を入力してください");
      return;
    }

    try {
      await updateSeatsMutation.mutateAsync({
        izakayaId: staffAuth.izakayaId,
        availableSeats: seats,
        isFull: seats === 0,
        staffId: staffAuth.staffId,
      });

      Alert.alert("更新完了", `空席数を${seats}席に更新しました`);
      setAvailableSeats("");
    } catch (error) {
      Alert.alert("エラー", "更新に失敗しました");
    }
  };

  // 満席に設定
  const handleSetFull = async () => {
    if (!staffAuth) return;

    try {
      await updateSeatsMutation.mutateAsync({
        izakayaId: staffAuth.izakayaId,
        availableSeats: 0,
        isFull: true,
        staffId: staffAuth.staffId,
      });

      Alert.alert("更新完了", "満席に設定しました");
      setAvailableSeats("");
    } catch (error) {
      Alert.alert("エラー", "更新に失敗しました");
    }
  };

  // 現在の店舗情報
  const currentIzakaya = izakayas?.find((i) => i.id === (staffAuth?.izakayaId || selectedIzakayaId));

  // 認証前の画面
  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.authContainer}>
            <Text style={[styles.title, { color: colors.foreground }]}>店員ログイン</Text>

            <Text style={[styles.label, { color: colors.foreground }]}>店舗を選択</Text>
            <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {izakayas?.map((izakaya) => (
                <TouchableOpacity
                  key={izakaya.id}
                  style={[
                    styles.pickerItem,
                    selectedIzakayaId === izakaya.id && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setSelectedIzakayaId(izakaya.id)}
                >
                  <Text
                    style={[
                      styles.pickerText,
                      { color: selectedIzakayaId === izakaya.id ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {izakaya.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.foreground }]}>PIN（4〜6桁）</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, color: colors.foreground, borderColor: colors.border }]}
              value={pin}
              onChangeText={setPin}
              placeholder="PINを入力"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              maxLength={6}
              secureTextEntry
            />

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleAuthenticate}
              disabled={isAuthenticating}
            >
              {isAuthenticating ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>ログイン</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  // 認証後の管理画面
  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.manageContainer}>
          <Text style={[styles.title, { color: colors.foreground }]}>空席管理</Text>

          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoLabel, { color: colors.muted }]}>ログイン中</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{staffAuth?.name}</Text>
            <Text style={[styles.infoLabel, { color: colors.muted }]}>店舗</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{currentIzakaya?.name}</Text>
          </View>

          <Text style={[styles.label, { color: colors.foreground }]}>現在の空席状況</Text>
          <View style={[styles.statusCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.statusText, { color: colors.foreground }]}>
              {currentIzakaya?.isFull
                ? "満席"
                : currentIzakaya?.availableSeats !== null && currentIzakaya?.availableSeats !== undefined
                ? `残り${currentIzakaya.availableSeats}席`
                : "情報なし"}
            </Text>
          </View>

          <Text style={[styles.label, { color: colors.foreground }]}>空席数を更新</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.foreground, borderColor: colors.border }]}
            value={availableSeats}
            onChangeText={setAvailableSeats}
            placeholder="空席数を入力"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
          />

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleUpdateSeats}
            disabled={updateSeatsMutation.isPending}
          >
            {updateSeatsMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>更新</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.fullButton, { backgroundColor: colors.error }]}
            onPress={handleSetFull}
            disabled={updateSeatsMutation.isPending}
          >
            <Text style={styles.buttonText}>満席に設定</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.logoutButton, { borderColor: colors.border }]} onPress={handleLogout}>
            <Text style={[styles.logoutText, { color: colors.muted }]}>ログアウト</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    flex: 1,
    justifyContent: "center",
    gap: 16,
  },
  manageContainer: {
    flex: 1,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  pickerContainer: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  pickerText: {
    fontSize: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  button: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  fullButton: {
    marginTop: 0,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
  },
  infoValue: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  statusCard: {
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  statusText: {
    fontSize: 24,
    fontWeight: "bold",
  },
  logoutButton: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 16,
  },
  logoutText: {
    fontSize: 16,
  },
});
