// GET /api/health -> { status, db, email }.
export default async function healthRoutes(app) {
  const { db, emailProvider } = app.ctx;
  app.get('/health', async (req, reply) => {
    const email = emailProvider.name;
    try {
      await db.raw('SELECT 1');
      return { status: 'ok', db: 'ok', email };
    } catch (err) {
      req.log.error({ err }, 'health check: database unreachable');
      return reply.code(503).send({ status: 'error', db: 'error', email });
    }
  });
}
