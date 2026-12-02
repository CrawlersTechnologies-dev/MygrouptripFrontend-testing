import { NextRequest, NextResponse } from "next/server";

/**
 * Handles Apple Sign-In OAuth popup response callback.
 * Apple's JS SDK loads this endpoint in the popup iframe/window to complete the handshake.
 */
export async function POST(req: NextRequest) {
  return new NextResponse(
    `<!DOCTYPE html>
<html>
  <head>
    <title>Apple Sign-In</title>
  </head>
  <body>
    <script>
      // Handled by Apple JS SDK in parent window
      if (window.opener) {
        window.close();
      }
    </script>
  </body>
</html>`,
    {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

export async function GET() {
  return new NextResponse(
    `<!DOCTYPE html>
<html>
  <head>
    <title>Apple Sign-In</title>
  </head>
  <body>
    <script>
      if (window.opener) {
        window.close();
      }
    </script>
  </body>
</html>`,
    {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}
