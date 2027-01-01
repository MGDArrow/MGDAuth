import { assertMailProviderConfigured } from "../utils/mail"

export default defineNitroPlugin(() => {
  assertMailProviderConfigured()
})