import { Router } from "express";
import { z } from "zod";
import { waitlistLimiter } from "@/common/middleware/rate-limit";
import { validate } from "@/common/middleware/validate";
import { asyncHandler } from "@/common/utils/async-handler";
import { prisma } from "@/db/prisma.client";

/**
 * POST /waitlist from the aaboo.tech website. Public (no account yet), rate
 * limited, and idempotent: joining twice with the same email just updates it,
 * so the response never reveals whether an address was already on the list.
 */
export const waitlistRouter = Router();

const joinSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().max(120).optional(),
  source: z.string().trim().max(60).optional(),
});

waitlistRouter.post(
  "/",
  waitlistLimiter,
  validate({ body: joinSchema }),
  asyncHandler(async (req, res) => {
    const { email, name, source } = req.body as z.infer<typeof joinSchema>;
    await prisma.waitlistSignup.upsert({
      where: { email },
      create: { email, name: name || null, source: source || null },
      update: { ...(name ? { name } : {}), ...(source ? { source } : {}) },
    });
    res.status(201).json({ joined: true });
  })
);
