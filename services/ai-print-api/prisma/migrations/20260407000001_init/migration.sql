CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'OPERATOR');

CREATE TABLE "User" (
  "id"          TEXT NOT NULL,
  "email"       TEXT,
  "phone"       TEXT,
  "password"    TEXT,
  "name"        TEXT NOT NULL,
  "role"        "Role" NOT NULL DEFAULT 'OPERATOR',
  "isActive"    BOOLEAN NOT NULL DEFAULT true,
  "lastLoginAt" TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

CREATE TABLE "OTP" (
  "id"        TEXT NOT NULL,
  "mobile"    TEXT NOT NULL,
  "code"      TEXT NOT NULL,
  "isUsed"    BOOLEAN NOT NULL DEFAULT false,
  "attempts"  INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OTP_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OTP_mobile_idx" ON "OTP"("mobile");
