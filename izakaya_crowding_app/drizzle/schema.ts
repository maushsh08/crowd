import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// 居酒屋店舗テーブル
export const izakayas = mysqlTable("izakayas", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address").notNull(),
  phone: varchar("phone", { length: 20 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  totalSeats: int("totalSeats").notNull().default(20),
  openingTime: varchar("openingTime", { length: 5 }), // "17:00"
  closingTime: varchar("closingTime", { length: 5 }), // "23:00"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// 空席状況テーブル
export const seatAvailability = mysqlTable("seatAvailability", {
  id: int("id").autoincrement().primaryKey(),
  izakayaId: int("izakayaId").notNull(),
  availableSeats: int("availableSeats").notNull().default(0),
  isFull: boolean("isFull").default(false).notNull(),
  lastUpdatedBy: int("lastUpdatedBy"), // staffId
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// 店員テーブル
export const staff = mysqlTable("staff", {
  id: int("id").autoincrement().primaryKey(),
  izakayaId: int("izakayaId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  pin: varchar("pin", { length: 6 }).notNull(), // 4-6桁のPIN
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// Type exports
export type Izakaya = typeof izakayas.$inferSelect;
export type SeatAvailability = typeof seatAvailability.$inferSelect;
export type Staff = typeof staff.$inferSelect;

export type InsertIzakaya = typeof izakayas.$inferInsert;
export type InsertSeatAvailability = typeof seatAvailability.$inferInsert;
export type InsertStaff = typeof staff.$inferInsert;
