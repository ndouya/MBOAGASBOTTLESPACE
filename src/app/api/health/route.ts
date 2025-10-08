import { NextResponse } from "next/server";
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Test database connection
    await db.user.count()
    
    return NextResponse.json({ 
      status: "healthy",
      message: "MBao Gas Bot API is running",
      timestamp: new Date().toISOString(),
      database: "connected",
      version: "1.0.0"
    });
  } catch (error) {
    return NextResponse.json({ 
      status: "unhealthy",
      message: "Database connection failed",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 503 });
  }
}