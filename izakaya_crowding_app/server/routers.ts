import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import * as db from "./db";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ==================== 居酒屋店舗API ====================

  /**
   * 全居酒屋と空席状況を取得（公開API）
   */
  izakayas: router({
    list: publicProcedure.query(async () => {
      return await db.getAllIzakayasWithAvailability();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getIzakayaById(input.id);
      }),

    create: publicProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          address: z.string().min(1),
          phone: z.string().max(20).optional(),
          latitude: z.string(),
          longitude: z.string(),
          totalSeats: z.number().int().min(1).default(20),
          openingTime: z.string().max(5).optional(),
          closingTime: z.string().max(5).optional(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.createIzakaya(input);
      }),
  }),

  // ==================== 空席状況API ====================

  seats: router({
    get: publicProcedure
      .input(z.object({ izakayaId: z.number() }))
      .query(async ({ input }) => {
        return await db.getSeatAvailability(input.izakayaId);
      }),

    update: publicProcedure
      .input(
        z.object({
          izakayaId: z.number(),
          availableSeats: z.number().int().min(0),
          isFull: z.boolean(),
          staffId: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateSeatAvailability(
          input.izakayaId,
          input.availableSeats,
          input.isFull,
          input.staffId
        );
        return { success: true };
      }),
  }),

  // ==================== 店員認証API ====================

  staff: router({
    authenticate: publicProcedure
      .input(
        z.object({
          izakayaId: z.number(),
          pin: z.string().min(4).max(6),
        })
      )
      .mutation(async ({ input }) => {
        const staff = await db.authenticateStaff(input.izakayaId, input.pin);
        if (!staff) {
          throw new Error("Invalid PIN");
        }
        return staff;
      }),

    create: publicProcedure
      .input(
        z.object({
          izakayaId: z.number(),
          name: z.string().min(1).max(100),
          pin: z.string().min(4).max(6),
        })
      )
      .mutation(async ({ input }) => {
        return await db.createStaff(input);
      }),

    listByIzakaya: publicProcedure
      .input(z.object({ izakayaId: z.number() }))
      .query(async ({ input }) => {
        return await db.getStaffByIzakaya(input.izakayaId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
