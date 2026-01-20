import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  izakayas,
  seatAvailability,
  staff,
  type Izakaya,
  type InsertIzakaya,
  type InsertSeatAvailability,
  type InsertStaff,
  type SeatAvailability,
  type Staff,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== 居酒屋店舗関連 ====================

/**
 * 全居酒屋と空席状況を取得
 */
export async function getAllIzakayasWithAvailability() {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: izakayas.id,
      name: izakayas.name,
      address: izakayas.address,
      phone: izakayas.phone,
      latitude: izakayas.latitude,
      longitude: izakayas.longitude,
      totalSeats: izakayas.totalSeats,
      openingTime: izakayas.openingTime,
      closingTime: izakayas.closingTime,
      availableSeats: seatAvailability.availableSeats,
      isFull: seatAvailability.isFull,
      lastUpdated: seatAvailability.updatedAt,
    })
    .from(izakayas)
    .leftJoin(seatAvailability, eq(izakayas.id, seatAvailability.izakayaId));

  return result;
}

/**
 * 特定の居酒屋情報を取得
 */
export async function getIzakayaById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(izakayas).where(eq(izakayas.id, id));
  return result[0] || null;
}

/**
 * 居酒屋を新規作成
 */
export async function createIzakaya(data: InsertIzakaya) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(izakayas).values(data);
  const insertId = Number(result[0].insertId);

  // 空席状況も初期化
  await db.insert(seatAvailability).values({
    izakayaId: insertId,
    availableSeats: data.totalSeats || 20,
    isFull: false,
  });

  return insertId;
}

// ==================== 空席状況関連 ====================

/**
 * 特定の居酒屋の空席状況を取得
 */
export async function getSeatAvailability(izakayaId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(seatAvailability)
    .where(eq(seatAvailability.izakayaId, izakayaId));

  return result[0] || null;
}

/**
 * 空席状況を更新
 */
export async function updateSeatAvailability(
  izakayaId: number,
  availableSeats: number,
  isFull: boolean,
  staffId?: number
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 既存レコードがあるか確認
  const existing = await getSeatAvailability(izakayaId);

  if (existing) {
    await db
      .update(seatAvailability)
      .set({
        availableSeats,
        isFull,
        lastUpdatedBy: staffId,
        updatedAt: new Date(),
      })
      .where(eq(seatAvailability.izakayaId, izakayaId));
  } else {
    await db.insert(seatAvailability).values({
      izakayaId,
      availableSeats,
      isFull,
      lastUpdatedBy: staffId,
    });
  }
}

// ==================== 店員関連 ====================

/**
 * PIN認証
 */
export async function authenticateStaff(izakayaId: number, pin: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(staff)
    .where(sql`${staff.izakayaId} = ${izakayaId} AND ${staff.pin} = ${pin}`);

  return result[0] || null;
}

/**
 * 店員を新規作成
 */
export async function createStaff(data: InsertStaff) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(staff).values(data);
  return Number(result[0].insertId);
}

/**
 * 特定の居酒屋の店員一覧を取得
 */
export async function getStaffByIzakaya(izakayaId: number) {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(staff).where(eq(staff.izakayaId, izakayaId));
}
