import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}

export function DELETE() {
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}
