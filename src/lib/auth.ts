import { NextRequest } from 'next/server'
import { db } from './db'
import bcrypt from 'bcryptjs'
import { User, UserRole } from '@prisma/client'

// JWT-like simple token system (in production, use proper JWT)
export interface AuthToken {
  userId: string
  email: string
  role: UserRole
  exp: number
}

export function generateToken(user: User): string {
  const token: AuthToken = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
  }
  return Buffer.from(JSON.stringify(token)).toString('base64')
}

export function verifyToken(token: string): AuthToken | null {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString())
    if (decoded.exp < Date.now()) {
      return null // Token expired
    }
    return decoded as AuthToken
  } catch {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

export function getAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }
  return authHeader.substring(7)
}

export async function authenticateUser(request: NextRequest): Promise<User | null> {
  const token = getAuthToken(request)
  if (!token) return null

  const decoded = verifyToken(token)
  if (!decoded) return null

  try {
    const user = await db.user.findUnique({
      where: { id: decoded.userId, isActive: true }
    })
    return user
  } catch {
    return null
  }
}

export function requireAuth(allowedRoles?: UserRole[]) {
  return async (request: NextRequest): Promise<{ user: User } | { error: string; status: number }> => {
    const user = await authenticateUser(request)
    
    if (!user) {
      return { error: 'Authentication required', status: 401 }
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return { error: 'Insufficient permissions', status: 403 }
    }

    return { user }
  }
}
