// Webhook endpoint - Stripe removed
// This endpoint can be used for future webhook integrations if needed
export async function POST(req: Request) {
  // Simple webhook handler - returns success
  // TODO: Implement webhook handling with your backend API if needed
  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}
