export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  return await getJwks()
})