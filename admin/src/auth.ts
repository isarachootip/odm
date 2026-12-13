import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import LineProvider from "next-auth/providers/line";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import { authConfig } from "./auth.config";

export const { auth, handlers, signIn, signOut } = NextAuth({
    ...authConfig,
    adapter: PrismaAdapter(prisma),
    session: { strategy: "jwt" },
    providers: [
        LineProvider({
            clientId: process.env.LINE_CLIENT_ID || "",
            clientSecret: process.env.LINE_CLIENT_SECRET || "",
        }),
        Credentials({
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;

                const email = credentials.email as string;
                const password = credentials.password as string;

                const user = await prisma.user.findUnique({
                    where: { email },
                });

                if (!user || !user.password) return null;

                const passwordsMatch = await bcrypt.compare(password, user.password);

                if (passwordsMatch) return user;

                return null;
            },
        }),
    ],
    callbacks: {
        async signIn({ user, account, profile }) {
            // Allow email/password login unconditionally
            if (account?.provider === "credentials") {
                return true;
            }

            // For LINE Provider: allow both existing staff (matched by email) and LINE customers (matched by providerAccountId)
            if (account?.provider === "line") {
                const lineUserId = account.providerAccountId;
                if (!lineUserId) {
                    return "/login?error=LineIdMissing";
                }

                try {
                    await ensureFulfillmentSchema();
                    const displayName = user.name?.trim() || null;
                    const pictureUrl = user.image?.trim() || null;

                    await prisma.customerProfile.upsert({
                        where: { lineUserId },
                        update: {
                            ...(displayName ? { lineDisplayName: displayName } : {}),
                            ...(pictureUrl ? { linePictureUrl: pictureUrl } : {}),
                        },
                        create: {
                            lineUserId,
                            lineDisplayName: displayName,
                            linePictureUrl: pictureUrl,
                            nickname: displayName,
                            isConsent: false,
                            points: 0,
                        },
                    });
                } catch (err) {
                    console.error("[auth.signIn] Failed to sync CustomerProfile:", err);
                }

                return true;
            }

            return false;
        },
        async jwt({ token, user, account }) {
            if (account?.provider === "line" && account.providerAccountId) {
                token.lineUserId = account.providerAccountId;
            }

            if (user) {
                const typedUser = user as { role?: string; branchId?: string | null; email?: string | null };
                if (typedUser.role) {
                    token.role = typedUser.role as typeof token.role;
                }
                if (typedUser.branchId !== undefined) {
                    token.branchId = typedUser.branchId || null;
                }

                if (account?.provider === "line") {
                    const dbUser = typedUser.email
                        ? await prisma.user.findUnique({ where: { email: typedUser.email } })
                        : null;
                    token.role = dbUser?.role ?? "CUSTOMER";
                    token.branchId = dbUser?.branchId ?? null;
                }
            }
            return token;
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.role = (token.role ?? "CUSTOMER") as typeof session.user.role;
                session.user.branchId = typeof token.branchId === "string" ? token.branchId : null;
                session.user.lineUserId = typeof token.lineUserId === "string" ? token.lineUserId : null;
            }
            return session;
        },
    },
});
