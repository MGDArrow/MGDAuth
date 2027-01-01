// server/api/oidc/.well-known/openid-configuration.get.ts
export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const issuer = config.public.authServerUrl

  return {
    issuer,
    authorization_endpoint: `${issuer}/api/oidc/authorize`,
    token_endpoint: `${issuer}/api/oidc/token`,
    userinfo_endpoint: `${issuer}/api/oidc/userinfo`,
    jwks_uri: `${issuer}/api/oidc/jwks.json`,
    revocation_endpoint: `${issuer}/api/oidc/revoke`,
    introspection_endpoint: `${issuer}/api/oidc/introspect`,
    end_session_endpoint: `${issuer}/api/oidc/end_session`,
    ...(process.env.ENABLE_DCR === 'true'
      ? { registration_endpoint: `${issuer}/api/oidc/register` }
      : {}),
    response_types_supported: ['code'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    scopes_supported: ['openid', 'profile', 'email', 'roles', 'offline_access'],
    token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic'],
    revocation_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic'],
    introspection_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic'],
    claims_supported: ['sub', 'email', 'email_verified', 'name', 'roles'],
    code_challenge_methods_supported: ['S256'],
  }
})