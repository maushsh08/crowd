/**
 * テストデータ投入スクリプト
 * 実行: pnpm tsx scripts/seed-data.ts
 */

import { drizzle } from "drizzle-orm/mysql2";
import { izakayas, seatAvailability, staff } from "../drizzle/schema";

async function seedData() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }

  const db = drizzle(process.env.DATABASE_URL);

  console.log("🌱 Seeding test data...");

  // 居酒屋データ
  const izakayaData = [
    {
      name: "居酒屋 やまと",
      address: "東京都千代田区丸の内1-9-1",
      phone: "03-1234-5678",
      latitude: "35.6812",
      longitude: "139.7671",
      totalSeats: 30,
      openingTime: "17:00",
      closingTime: "23:00",
    },
    {
      name: "酒処 さくら",
      address: "東京都千代田区有楽町2-5-1",
      phone: "03-2345-6789",
      latitude: "35.6751",
      longitude: "139.7638",
      totalSeats: 25,
      openingTime: "17:30",
      closingTime: "23:30",
    },
    {
      name: "居酒屋 ほたる",
      address: "東京都千代田区内幸町1-1-1",
      phone: "03-3456-7890",
      latitude: "35.6731",
      longitude: "139.7564",
      totalSeats: 20,
      openingTime: "17:00",
      closingTime: "22:30",
    },
    {
      name: "大衆酒場 かもめ",
      address: "東京都千代田区大手町1-6-1",
      phone: "03-4567-8901",
      latitude: "35.6862",
      longitude: "139.7648",
      totalSeats: 40,
      openingTime: "16:30",
      closingTime: "24:00",
    },
    {
      name: "居酒屋 つばめ",
      address: "東京都千代田区神田3-2-1",
      phone: "03-5678-9012",
      latitude: "35.6917",
      longitude: "139.7704",
      totalSeats: 15,
      openingTime: "17:00",
      closingTime: "23:00",
    },
  ];

  // 居酒屋を挿入
  for (const data of izakayaData) {
    const result = await db.insert(izakayas).values(data);
    const izakayaId = Number(result[0].insertId);
    console.log(`✅ Created izakaya: ${data.name} (ID: ${izakayaId})`);

    // 空席状況を初期化（ランダムな空席数）
    const randomSeats = Math.floor(Math.random() * (data.totalSeats + 1));
    await db.insert(seatAvailability).values({
      izakayaId,
      availableSeats: randomSeats,
      isFull: randomSeats === 0,
    });
    console.log(`   空席状況: ${randomSeats}/${data.totalSeats}席`);

    // 店員を作成（PIN: 1234）
    await db.insert(staff).values({
      izakayaId,
      name: `${data.name}の店長`,
      pin: "1234",
    });
    console.log(`   店員作成: PIN=1234`);
  }

  console.log("\n✨ Seeding completed!");
  console.log("\n📝 テストログイン情報:");
  console.log("   どの店舗でも PIN: 1234 でログインできます");

  process.exit(0);
}

seedData().catch((error) => {
  console.error("❌ Seeding failed:", error);
  process.exit(1);
});
