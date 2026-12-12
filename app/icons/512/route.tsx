import { renderIcon } from "@/lib/app-icon"
export const dynamic = "force-static"
export function GET() { return renderIcon(512) }
